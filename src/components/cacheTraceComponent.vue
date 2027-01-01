<script setup>
  import FirstTimeTip from '@/components/FirstTimeTip.vue'
  // Panel Cache: the accesses of the program to the cache in a sequential execution, without time
  // (only the LOADs and STOREs, in program order). The space of the panel is shared, without a scroll
  // of the whole panel (each part scrolls by itself):
  //   1 title and model (one line)          2 controls
  //   3 explanation of the last access (one line, scrolled with ◀ ▶)
  //   4 memory map (the arrays side by side)   5 lines of the cache, with the counters
  //   6 grid (lines × steps) or 7 table of the accesses
  //   8 totals of the whole program
  // Two modes: "global" (after a new program or cache: the totals, the map and the cache empty, the
  // controls dimmed) and "trace" (any control: step by step; Σ goes back to the totals).
  import { hasLabels, pathText } from '@/controlFlow'
  import { t, tNames } from '@/i18n'
  import { ref, reactive, computed, watch, inject, onMounted, onUnmounted, nextTick, toRaw } from 'vue'
  import HelpComponent from '@/components/helpComponent.vue'
  import { useRVCAT_Api } from '@/rvcatAPI'
  import { getLogicalElementCount, executionFields } from '@/common'
  import { registersAt, writesAt, elementValue, accessValue } from '@/values'
  import { textScale } from '@/textScale'
  import { blockLabel, blockId, blockText, longestBlockLabel, cacheStateAt, countsUpTo, nextMiss, memoryStateAt, arrayLayout } from '@/cacheTrace'

  const simState = inject('simulationState')
  const { registerHandler, isReady } = inject('worker')
  const { getCacheTrace } = useRVCAT_Api()

  const trace = ref(null)
  const error = ref('')
  const loading = ref(false)
  const step = ref(0)                 // accesses done: the cache after them
  const mode = ref('global')          // 'global' (totals) or 'trace' (step by step)
  const tracing = computed(() => mode.value === 'trace')
  const opts = reactive({ hex: false, grid: false, speed: 4 })
  try { Object.assign(opts, JSON.parse(localStorage.getItem('cacheTraceOptions') ?? '{}')) } catch { /* defaults */ }
  watch(opts, () => { try { localStorage.setItem('cacheTraceOptions', JSON.stringify({ hex: opts.hex, grid: opts.grid, speed: opts.speed })) } catch { /* ignore */ } })

  const proc = computed(() => simState.simulatedProcess ?? {})
  const hasCache = computed(() => (Number(proc.value.nBlocks) || 0) > 0)
  const steps = computed(() => trace.value?.steps ?? [])
  const total = computed(() => steps.value.length)

  // ---- request -------------------------------------------------------------------------------
  const signature = computed(() => JSON.stringify({
    list: proc.value.instruction_list, iters: proc.value.iters, rep: proc.value.rep, repStrides: proc.value.repStrides,
    epilogue: proc.value.epilogue, data: proc.value.data, nBlocks: proc.value.nBlocks, blkSize: proc.value.blkSize }))
  let timer = null, requested = ''
  function request() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!isReady.value || !hasCache.value || !Array.isArray(proc.value.instruction_list)) return
      const p = proc.value
      const N = getLogicalElementCount(p.instruction_list, p.iters)
      requested = signature.value
      loading.value = true
      getCacheTrace(JSON.stringify({ instruction_list: toRaw(p.instruction_list), rep: p.rep ?? 1,
                                     repStrides: toRaw(p.repStrides ?? {}), epilogue: toRaw(p.epilogue ?? []),
                                     ...executionFields(toRaw(p)) }),
                    N, Number(p.nBlocks), Number(p.blkSize)).catch(() => { loading.value = false })
    }, 150)
  }
  function handleTrace(data, dataType) {
    loading.value = false
    if (dataType === 'error') { error.value = (String(data).split('\n').filter(Boolean).pop() ?? String(data)).replace(/^[\w.]*Error: /, ''); trace.value = null; return }
    try {
      trace.value = JSON.parse(data)
      error.value = ''
      step.value = 0
      mode.value = 'global'                // a new program or cache: its totals first
      stop()
      simState.cacheTraceReady = (simState.cacheTraceReady ?? 0) + 1
      applyRequest()
      nextTick(measure)
    } catch (e) { error.value = String(e) }
  }
  watch(signature, () => { if (signature.value !== requested) request() })
  watch(isReady, (r) => { if (r) request() })

  // ---- requests of the tutorial cards (action cacheTrace) -----------------------------------------
  function applyRequest() {
    const r = simState.cacheTraceRequest
    if (!r || !trace.value) return
    if (loading.value || signature.value !== requested) return      // a new trace is coming: applied to it
    if (r.mode !== undefined) { if (r.mode === 'global') toGlobal(true); else mode.value = 'trace' }
    if (r.grid !== undefined) opts.grid = r.grid
    if (r.hex !== undefined) opts.hex = r.hex
    if (r.step !== undefined) { mode.value = 'trace'; stop(); go(r.step === 'end' ? total.value : Number(r.step) || 0) }
    if (r.play !== undefined) { stop(); if (r.play) play(r.play) }
    simState.cacheTraceRequest = null
  }
  watch(() => simState.cacheTraceRequest, applyRequest, { deep: true })

  // ---- navigation (any control enters the trace mode) --------------------------------------------
  const playing = ref(false)
  let playTimer = null
  function go(n) { step.value = Math.max(0, Math.min(total.value, Math.round(n))) }
  function enter() { mode.value = 'trace' }
  function stepBy(d) { enter(); stop(); go(step.value + d) }
  function toMiss(dir) { enter(); stop(); const n = nextMiss(trace.value ?? {}, step.value, dir); if (n !== null) go(n) }
  function toStart() { enter(); stop(); go(0) }
  function toEnd() { enter(); stop(); go(total.value) }
  function stop() { playing.value = false; clearInterval(playTimer) }
  function play(perSecond) {               // (a card can ask for its own speed)
    enter()
    if (playing.value) return stop()
    if (step.value >= total.value) go(0)
    playing.value = true
    playTimer = setInterval(() => { if (step.value >= total.value) stop(); else go(step.value + 1) }, 1000 / (typeof perSecond === 'number' ? perSecond : opts.speed))
  }
  function toGlobal(byCard = false) { if (byCard !== true && cardLock('cacheTotals')) return; stop(); mode.value = 'global' }
  // the card of a lesson can lock the totals (Σ): "lock": ["cacheTotals"]
  const cardLock = (what) => !!simState.lesson && (simState.lessonLock ?? []).includes(what)
  watch(() => opts.speed, () => { if (playing.value) { stop(); play() } })
  watch(playing, (p) => { simState.cacheTracePlaying = p })        // (for the demos of the cards)

  // the initials of hit and miss in the language of the interface (the row Result of the grid)
  const hitKey  = computed(() => t('key: hit'))
  const missKey = computed(() => t('key: miss'))
  function onKey(e) {
    // (the keys of a field are its own; the check boxes of the panel do not take them)
    if (!trace.value || e.target?.closest?.('input:not([type=checkbox]), select, textarea, [contenteditable]')) return
    if (!document.getElementById('cache-trace-root')) return
    const k = e.key
    if (k === 'ArrowRight') { stepBy(1); e.preventDefault() }
    else if (k === 'ArrowLeft') { stepBy(-1); e.preventDefault() }
  }

  // ---- what is shown (in the global mode: the map and the cache empty) ---------------------------
  const shownStep = computed(() => (tracing.value ? step.value : 0))
  const current = computed(() => (shownStep.value > 0 ? steps.value[shownStep.value - 1] : null))   // the last access done
  const marked = current             // the last access, marked in the map, the cache and the table
  const lines = computed(() => (trace.value ? cacheStateAt(trace.value, shownStep.value) : []))
  const mem = computed(() => (trace.value ? memoryStateAt(trace.value, shownStep.value) : { blocks: new Map(), used: new Set() }))
  // the access shown, for the cards of the lessons (0: none, or the global mode)
  watch([step, mode], () => { simState.cacheTraceStep = tracing.value ? step.value : 0 }, { immediate: true })
  // the instruction of the access shown, marked in the Program panel; at access 0, the one of the
  // first access, marked faintly (the next one); nothing in the global mode
  watch([step, mode, trace], () => {
    const s = tracing.value ? (step.value > 0 ? steps.value[step.value - 1] : steps.value[0]) : null
    simState.cacheTraceInstr = s ? { index: s.index, next: step.value === 0 } : null
  }, { immediate: true })
  onUnmounted(() => { simState.cacheTraceStep = 0; simState.cacheTraceInstr = null })
  // the program writes (STOREs): the updates of main memory are counted
  const hasStores = computed(() => (trace.value?.steps ?? []).some(s => s.oper === 'STORE'))
  const sofar = computed(() => (trace.value ? countsUpTo(trace.value, shownStep.value) : { accesses: 0, hit: 0, cold: 0, capacity: 0 }))
  const label = (block) => (trace.value ? blockLabel(trace.value, block) : { label: '', short: '' })
  // the name of a block (B6), and with its addresses (B6 (384–447)); what = its elements (V[16–23])
  const bId   = (block) => blockId(block, proc.value.blkSize)
  const bText = (block) => blockText(block, proc.value.blkSize, opts.hex)
  const bWith = (block) => `${bId(block)} ${label(block).label}`.trim()
  const addr = (a) => (opts.hex ? '0x' + Number(a).toString(16).toUpperCase() : String(a))

  const instrText = (index) => {
    const p = proc.value, n = p.instruction_list?.length ?? 0
    const inst = index < n ? p.instruction_list?.[index] : p.epilogue?.[index - n]
    return inst?.text ?? `#${index}`
  }
  const resultText = (r) => (r === 'hit' ? t('hit') : r === 'cold' ? t('cold miss') : t('capacity miss'))
  // the result in capitals, for the badge: ✓ HIT, ✗ COLD MISS, ✗ CAPACITY MISS
  const resultUpper = (r) => (r === 'hit' ? t('HIT') : r === 'cold' ? t('COLD MISS') : t('CAPACITY MISS'))
  const resultBadge = (r) => (r === 'hit' ? '✓ ' : '✗ ') + resultUpper(r)
  const isHit = (r) => r === 'hit'
  const elemText = (s) => `${s.array}[${s.elem}]`
  // the values (an executable program): the registers after the access shown, and the memory
  const registers = computed(() => (tracing.value ? registersAt(trace.value, shownStep.value) : null))
  const writes = computed(() => writesAt(trace.value, shownStep.value))
  const valueOf = (s) => accessValue(trace.value, s)
  // the kind of access: R (LOAD), W (STORE), P (PREFETCH: it brings the block, as a LOAD, for a later access)
  const kindOf = (s) => (s.oper === 'STORE' ? 'W' : s.oper === 'PREFETCH' ? 'P' : 'R')
  const kindBadge = (s) => ({ W: t('WRITE'), P: t('PREFETCH'), R: t('READ') })[kindOf(s)]
  const kindTitle = (s) => ({ W: t('A write (STORE): the block becomes modified'), P: t('A prefetch (PREFETCH): it brings the block for a later access'),
                              R: t('A read (LOAD)') })[kindOf(s)]

  // 3: the explanation of the last access
  const message = computed(() => {
    const s = current.value
    if (!s) return t('The cache is empty. Step forward (▶ or →) to execute the first access.')
    const v = valueOf(s)
    const value = v === null ? '' : (s.oper === 'STORE' ? t('It writes {v}.', { v }) : t('It reads {v}.', { v })) + ' '
    const where = value + t('{e} (address {a}) is in the block {b}, which holds {blk}.', { e: elemText(s), a: addr(s.addr), b: bText(s.block), blk: label(s.block).label })
    if (s.result === 'hit') return `${where} ${t('The block is in line L{l}: hit.', { l: s.line })}`
    const why = s.result === 'cold' ? t('The block was never in the cache: cold miss.')
                                    : t('The block was in the cache, but it was evicted: capacity miss.')
    const into = s.victim === null ? t('It goes into line L{l}, which was free.', { l: s.line })
               : t('It goes into line L{l}, replacing {v}, the least recently used{d}.', { l: s.line, v: bWith(s.victim), d: s.dirty ? t(' (modified: it is written back to memory)') : '' })
    return `${where} ${why} ${into}`
  })
  // one line: the arrows at its ends scroll it
  const msgEl = ref(null)
  const msgScroll = reactive({ left: false, right: false })
  function updateMsgArrows() {
    const el = msgEl.value
    if (!el) return
    msgScroll.left = el.scrollLeft > 0
    msgScroll.right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
  }
  function scrollMsg(dir) {
    const el = msgEl.value
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' })
    setTimeout(updateMsgArrows, 350)
  }
  watch(message, () => nextTick(() => { if (msgEl.value) msgEl.value.scrollLeft = 0; updateMsgArrows() }))

  // ---- The size of the text: the one of A−/A+, limited by the width of the panel (it needs about
  // PANEL_EM ems of width: a narrow panel keeps a smaller text). When it is limited, a button folds the
  // Processor and Program panels to give it room. Sizes in pixels (cells, rows) follow it. ----
  const PANEL_EM = 45
  const rootEl = ref(null)
  const panelW = ref(0)
  const scale = computed(() => {
    const k = textScale.value
    if (!panelW.value) return k
    return Math.min(k, Math.max(0.875, panelW.value / (16 * PANEL_EM)))
  })
  const limited = computed(() => scale.value < textScale.value - 0.001)
  const sideOpen = ref(true)
  function foldSide() { document.getElementById('side-panel-toggle')?.click() }
  const px = (n) => Math.round(n * scale.value)
  const rootStyle = computed(() => ({ fontSize: `${16 * scale.value}px`, '--cell': `${px(13)}px` }))

  // ---- 4: memory map: the arrays side by side; each one scrolls by itself, and follows the element
  // accessed. When they do not fit in the width, all of them but the one of the last access are
  // compressed (narrower cells) -----------------------------------------------------------------
  const CELL_BASE = 13, ROWLABEL_BASE = 34, GAP = 14, SWATCHES_W = 24
  const CELL = computed(() => px(CELL_BASE))
  const ROWLABEL = computed(() => px(ROWLABEL_BASE))
  const mapEl = ref(null)
  const mapSize = reactive({ w: 0, h: 0 })
  const bottomEl = ref(null)
  const bottomSize = reactive({ w: 0, h: 0 })
  function measure() {
    if (rootEl.value) panelW.value = rootEl.value.clientWidth
    sideOpen.value = !!document.getElementById('side-panel-toggle')
    if (mapEl.value) { mapSize.w = mapEl.value.clientWidth; mapSize.h = mapEl.value.clientHeight }
    if (bottomEl.value) { bottomSize.w = bottomEl.value.clientWidth; bottomSize.h = bottomEl.value.clientHeight }
    updateMsgArrows()
  }
  const layouts = computed(() => {
    if (!trace.value) return []
    const arrays = trace.value.arrays ?? []
    // (the space of the legend, at the right of the arrays, is kept in the trace mode)
    const room = mapSize.w - (tracing.value ? px(SWATCHES_W) + GAP : 0)
    const each = Math.max(CELL.value, (room - GAP * arrays.length) / Math.max(1, arrays.length) - ROWLABEL.value)
    return arrays.map(a => arrayLayout(trace.value, a, proc.value.mapWidth, proc.value.repStrides, Math.floor(each / CELL.value)))
  })
  const activeArray = computed(() => current.value?.array ?? null)
  // the width of the cells of each array
  const cellWidths = computed(() => {
    const ls = layouts.value
    const cell = CELL.value, rowLabel = ROWLABEL.value
    const natural = ls.reduce((s, l) => s + rowLabel + GAP + (l.width ?? 0) * cell, 0)
    if (natural <= mapSize.w || !mapSize.w) return Object.fromEntries(ls.map(l => [l.name, cell]))
    const active = ls.find(l => l.name === activeArray.value)
    const others = ls.filter(l => l !== active)
    const room = mapSize.w - ls.length * (rowLabel + GAP) - (active ? (active.width ?? 0) * cell : 0)
    const cw = Math.max(2, Math.min(cell, Math.floor(room / Math.max(1, others.reduce((s, l) => s + (l.width ?? 0), 0)))))
    return Object.fromEntries(ls.map(l => [l.name, l === active ? cell : cw]))
  })
  // the legend (swatches) only when there is room for it between the arrays and the table of the cache
  const swatchRoom = computed(() => {
    const used = layouts.value.reduce((s, l) => s + ROWLABEL.value + GAP + (l.width ?? 0) * (cellWidths.value[l.name] ?? CELL.value), 0)
    return mapSize.w - used >= px(SWATCHES_W) - 4
  })
  // the cells of the block evicted by the last access (a miss): a rectangle around the whole block
  // (top and bottom borders on every cell, left on its first one, right on its last one); a dirty
  // block (written back to MM) is hatched too. It lasts until the next access
  function victimClasses(cell) {
    const s = marked.value
    if (!s || s.victim === null || cell.block !== s.victim) return {}
    return { 'ct-vic': true, 'ct-vic-dirty': !!s.dirty, 'ct-vic-first': cell.blockStart, 'ct-vic-last': cell.blockEnd }
  }
  function cellClass(name, cell) {
    const st = mem.value.blocks.get(cell.block)
    const s = marked.value
    const vic = victimClasses(cell)
    if (cell.pad) return { ...vic, 'ct-pad': true, 'ct-in': st === 'in', 'ct-out': st === 'out', 'ct-bstart': cell.blockStart,
                           'ct-nowblock': !!s && s.block === cell.block }
    return {
      ...vic,
      'ct-in': st === 'in', 'ct-out': st === 'out', 'ct-used': mem.value.used.has(`${name}:${cell.elem}`),
      'ct-now': !!s && s.array === name && s.elem === cell.elem,
      'ct-zoom': z('map') && !!s && s.array === name && s.elem === cell.elem,
      'ct-now-hit': !!s && s.array === name && s.elem === cell.elem && isHit(s.result),
      'ct-now-miss': !!s && s.array === name && s.elem === cell.elem && !isHit(s.result),
      'ct-nowblock': !!s && s.block === cell.block && !(s.array === name && s.elem === cell.elem),
      'ct-bstart': cell.blockStart,
    }
  }
  // 5: the table of the cache has a fixed width (its widest possible contents), so that the map does
  // not move when the lines fill: the longest name of a block (A[first–last]) and address
  const cacheCols = computed(() => {
    const arrays = trace.value?.arrays ?? []
    const digits = (n) => String(Math.max(0, Math.floor(n))).length
    const name = Math.max(6, trace.value ? longestBlockLabel(trace.value) : 0)
    const top = Math.max(0, ...arrays.map(a => a.base + a.bytes))
    const id = 1 + digits(top / (Number(proc.value.blkSize) || 1))
    return { line: 5, tag: Math.max(id, t('Tag').length) + 1, block: name + 1, lru: 4, m: 3 }
  })
  const cacheWidth = computed(() => { const c = cacheCols.value; return `calc(${c.line + c.tag + c.block + c.lru + c.m}ch + 70px)` })
  // an address of a block (its first or last byte), for the tooltip of its tag
  const blockAddress = (block) => (opts.hex ? '0x' + Number(block).toString(16).toUpperCase() : String(block))
  // the tooltip of a cell of the map: the element and its block, and the state of the block (the line
  // and the access that brought it, or the access that evicted it)
  const blockLines = computed(() => new Map(lines.value.filter(l => l.block !== null).map(l => [l.block, l])))
  const evictedAt = computed(() => {
    const at = new Map()
    steps.value.slice(0, shownStep.value).forEach((s, i) => { if (s.victim !== null) at.set(s.victim, i + 1) })
    return at
  })
  function cellTitle(name, c) {
    const blk = label(c.block).label
    const what = c.pad ? t('A position of the block {b}, which holds {blk}, outside {a}', { b: bText(c.block), blk, a: name })
                       : `${name}[${c.elem}] · ${t('block')} ${bText(c.block)}: ${blk}`
    const st = mem.value.blocks.get(c.block), l = blockLines.value.get(c.block)
    const state = st === 'in' && l ? t('in the cache, line L{l}, since access {n}', { l: l.line, n: l.since + 1 })
                : st === 'out' ? t('evicted at access {n}', { n: evictedAt.value.get(c.block) ?? '?' })
                : t('never in the cache')
    const v = c.pad ? null : elementValue(trace.value, writes.value, name, c.elem)
    return `${v === null ? '' : `${name}[${c.elem}] = ${v}\n`}${what}: ${state}`
  }
  // a scroll box shows its marked element (inside the box only)
  function keepInView(box, el) {
    if (!box || !el) return
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect()
    if (r.top < b.top) box.scrollTop -= b.top - r.top + 4
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 4
  }
  const cacheBox = ref(null)
  watch(() => [shownStep.value, mode.value], () => nextTick(() => {
    for (const box of document.querySelectorAll('#ct-map .ct-array-rows')) keepInView(box, box.querySelector('.ct-now'))
    keepInView(cacheBox.value, cacheBox.value?.querySelector('.ct-line-now'))
  }))

  // ---- 7: table of the accesses: as many rows as fit, around the current one ----------------------
  const rowsFit = computed(() => Math.max(3, Math.floor((bottomSize.h - px(26)) / px(21))))
  // (the current row at 75 % of the rows shown: most of them are accesses already done)
  const windowStart = computed(() => Math.max(0, Math.min(total.value - rowsFit.value, step.value - Math.round(rowsFit.value * 0.75))))
  const tableRows = computed(() => steps.value.slice(windowStart.value, windowStart.value + rowsFit.value).map((s, j) => ({ s, i: windowStart.value + j })))
  function onTableWheel(e) { enter(); stop(); go(step.value + (e.deltaY > 0 ? 1 : -1)) }

  // ---- 6: grid: lines × the steps that fit in the width (the current one at the right) --------------
  const gridOk = computed(() => (trace.value?.nBlocks ?? 0) <= 16)
  const showGrid = computed(() => opts.grid && gridOk.value)
  const gridCols = computed(() => {
    if (!trace.value || !showGrid.value) return []
    const fit = Math.max(8, Math.floor((bottomSize.w - px(60)) / px(46)))
    const end = Math.max(step.value, Math.min(total.value, fit)), start = Math.max(0, end - fit)
    const cols = []
    for (let n = start + 1; n <= end; n++) {
      const st = cacheStateAt(trace.value, n), s = steps.value[n - 1]
      cols.push({ n, s, lines: st.map(l => (l.block === null ? '' : label(l.block).short)), future: n > step.value })
    }
    return cols
  })

  // ---- 8: totals of the whole program, per instruction ---------------------------------------------
  const perInstruction = computed(() => Object.entries(trace.value?.totals?.per_instruction ?? {})
    .map(([index, c]) => ({ index: Number(index), text: instrText(Number(index)), ...c }))
    .sort((a, b) => a.index - b.index))
  const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + ' %' : '—')

  // highlight of the instruction in the Program panel while the pointer is on a row
  // the iteration of an access: with labels, the one of each loop around it
  const labels = computed(() => hasLabels(proc.value.instruction_list))
  const iterText = (s) => (labels.value && s.path ? pathText(s.path) || '—' : `${s.k}(${s.rep})`)
  function hoverRow(s) { simState.instrHighlightedIdx = s ? s.index : -1 }

  // help: of the panel, and of each of its parts (the map, the cache, the accesses or the grid)
  const showHelp = ref(false)
  const helpPosition = ref({ top: '0%', left: '0%' })
  const subHelp = ref(null)
  const SUB_HELP = { map: ['help.cacheTrace.map', 'Memory map'], cache: ['help.cacheTrace.cache', 'The cache'],
                     accesses: ['help.cacheTrace.accesses', 'Table of accesses and grid'] }
  function openSubHelp(k) { showHelp.value = false; subHelp.value = k }

  // ---- the sizes of the parts: the height of the upper part (map and cache) and the width of the
  // table of the cache, set by dragging the separators (double click: automatic again) -----------------
  const split = reactive({ top: null, cacheW: null })
  try { Object.assign(split, JSON.parse(localStorage.getItem('cacheTraceSplit') ?? '{}')) } catch { /* automatic */ }
  watch(split, () => { try { localStorage.setItem('cacheTraceSplit', JSON.stringify(split)) } catch { /* ignore */ } })
  const middleStyle = computed(() => (tracing.value && split.top ? { flex: `0 0 ${split.top}px` } : {}))
  const cacheStyle = computed(() => (split.cacheW ? { width: `${split.cacheW}px`, maxWidth: '70%' } : { width: cacheWidth.value }))
  const middleEl = ref(null), cacheEl = ref(null)
  function dragSplit(e, which) {
    if (e.button !== 0) return
    e.preventDefault()
    const y0 = e.clientY, x0 = e.clientX
    const h0 = middleEl.value?.getBoundingClientRect().height ?? 200, w0 = cacheEl.value?.getBoundingClientRect().width ?? 250
    const total = rootEl.value?.getBoundingClientRect() ?? { height: 600, width: 800 }
    document.body.classList.add('ct-dragging')
    const move = (ev) => {
      if (which === 'top') split.top = Math.round(Math.max(90, Math.min(total.height - 160, h0 + ev.clientY - y0)))
      else split.cacheW = Math.round(Math.max(170, Math.min(total.width * 0.7, w0 - (ev.clientX - x0))))
    }
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.classList.remove('ct-dragging'); nextTick(measure) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  function resetSplit(which) { if (which === 'top') split.top = null; else split.cacheW = null; nextTick(measure) }

  // ---- the zoom of what changed in a step: the element of the access, the cells of the cache that
  // changed, the row of the table and the counters that changed grow for a moment. Not when the steps
  // come quickly (playing at more than 2 accesses per second, a key held): only the result is shown --
  const zoom = ref(new Set())
  let lastStepAt = 0, zoomTimer = null
  const linesAt = (n) => (trace.value ? cacheStateAt(trace.value, n) : [])
  watch(shownStep, (n, before) => {
    const now = performance.now(), quick = now - lastStepAt < 350 || (playing.value && opts.speed > 2)
    lastStepAt = now
    clearTimeout(zoomTimer)
    zoom.value = new Set()
    if (quick || !tracing.value || before === undefined || n === before) return
    const keys = new Set(['map', 'row'])
    const a = linesAt(before), b = linesAt(n), s = current.value
    for (const l of b) {
      const o = a.find(x => x.line === l.line) ?? {}
      if (o.block !== l.block) { keys.add(`L${l.line}-tag`); keys.add(`L${l.line}-contents`) }
      if (!!o.dirty !== !!l.dirty) keys.add(`L${l.line}-m`)
      if (s && s.line === l.line && o.rank !== l.rank) keys.add(`L${l.line}-lru`)
    }
    const c0 = countsUpTo(trace.value, before), c1 = countsUpTo(trace.value, n)
    for (const k of ['hit', 'cold', 'capacity', 'writebacks']) if (c0[k] !== c1[k]) keys.add(`count-${k}`)
    nextTick(() => {
      zoom.value = keys
      zoomTimer = setTimeout(() => { zoom.value = new Set() }, 650)
    })
  })
  const z = (key) => zoom.value.has(key)

  let cleanup = null, observer = null
  onMounted(() => {
    cleanup = registerHandler('get_cache_trace', handleTrace)
    window.addEventListener('keydown', onKey)
    observer = new ResizeObserver(measure)
    observer.observe(document.getElementById('cache-trace-root'))
    nextTick(() => { request(); measure() })
  })
  watch(scale, () => nextTick(measure))
  watch(() => [mode.value, showGrid.value, !!trace.value], () => nextTick(() => {
    for (const el of [mapEl.value, bottomEl.value]) if (el) observer?.observe(el)
    measure()
  }))
  onUnmounted(() => {
    cleanup?.(); stop(); clearTimeout(timer)
    observer?.disconnect()
    window.removeEventListener('keydown', onKey)
    simState.instrHighlightedIdx = -1
  })
</script>

<template>
  <div class="main ct-main" id="cache-trace-root" ref="rootEl" :style="rootStyle">
    <!-- 1: title, options and the model (one line each) -->
    <div class="ct-head">
      <span class="info-icon" @click="showHelp = true" :title="t('Show Help')"><img src="/img/info.png" class="info-img"></span>
      <span class="ct-title" v-html="tNames('Cache trace: program {program} executed on {processor}', { program: proc.name, processor: simState.processorName })"></span>
      <span class="ct-model" :title="t('Sequential execution, without time: only the LOADs and STOREs, in program order. The cache is fully associative with LRU replacement.')">
        <template v-if="hasCache">{{ Number(proc.nBlocks) === 1 ? t('Cache: 1 line of {b} B, LRU · sequential, no time: LOADs, STOREs and PREFETCHes', { b: proc.blkSize })
                                       : t('Cache: {n} lines × blocks of {b} B, fully associative, LRU · sequential, no time: LOADs, STOREs and PREFETCHes', { n: proc.nBlocks, b: proc.blkSize }) }}</template>
      </span>
      <button v-if="limited && sideOpen" class="ct-room" id="ct-more-room" @click="foldSide"
              :title="t('The text of this panel is smaller than the size chosen (A+): fold the Processor and Program panels to give it room')">⇤ A+</button>
      <span class="ct-options">
        <label v-if="gridOk" :title="t('The lines of the cache in the last steps (a column per access), instead of the table of the accesses')"><input type="checkbox" id="ct-grid" v-model="opts.grid"> {{ t('Grid') }}</label>
        <label :title="t('Addresses in hexadecimal')"><input type="checkbox" id="ct-hex" v-model="opts.hex"> hex</label>
      </span>
    </div>

    <div v-if="!hasCache" class="ct-note" id="ct-no-cache">{{ t('The processor has no cache: give it lines in the Memory box of the Processor panel.') }}</div>
    <div v-else-if="error" class="ct-note ct-error">{{ error }}</div>
    <div v-else-if="!trace" class="ct-note">{{ loading ? t('Computing the accesses…') : '' }}</div>

    <template v-else>
      <!-- 2: controls (dimmed in the global mode: any of them starts the trace) -->
      <div class="ct-controls" id="ct-controls" :class="{ 'ct-dimmed': !tracing }">
        <button id="ct-global" class="ct-sigma" :class="{ on: !tracing }" @click="toGlobal" :disabled="cardLock('cacheTotals')"
                :title="cardLock('cacheTotals') ? t('The totals of the whole program are not available in this card') : t('Whole program: the totals (leave the trace)')">Σ</button>
        <button id="ct-first" @click="toStart" :title="t('Back to the start (empty cache)')">⏮</button>
        <button id="ct-prev-miss" @click="toMiss(-1)" :title="t('Previous miss')">◀F</button>
        <button id="ct-prev" @click="stepBy(-1)" :title="t('Previous access (←)')">◀</button>
        <button id="ct-next" @click="stepBy(1)" :title="t('Next access (→)')">▶</button>
        <button id="ct-next-miss" @click="toMiss(1)" :title="t('Next miss')">F▶</button>
        <button id="ct-last" @click="toEnd" :title="t('To the end')">⏭</button>
        <button id="ct-play" class="ct-play" @click="play" :title="t('Play the accesses')">{{ playing ? '⏸' : '▶▶' }}</button>
        <select id="ct-speed" v-model.number="opts.speed" @change="enter" :title="t('Accesses per second')"><option v-for="v in [1, 2, 4, 8, 16]" :key="v" :value="v">{{ v }}/s</option></select>
        <input type="range" class="ct-range" min="0" :max="total" :value="step" @input="enter(); stop(); go(Number($event.target.value))">
        <span class="ct-pos" id="ct-step">{{ t('Access {n} of {t}', { n: shownStep, t: total }) }}</span>
      </div>

      <!-- 3: the last access (one line) -->
      <div v-if="tracing" class="ct-message" id="ct-message" :class="marked ? (isHit(marked.result) ? 'ct-msg-hit' : 'ct-msg-miss') : ''">
        <span v-if="marked" :key="step" class="ct-badge" id="ct-badge" :class="isHit(marked.result) ? 'ct-badge-hit' : 'ct-badge-miss'">{{ resultBadge(marked.result) }}</span>
        <span v-if="marked" class="ct-badge ct-badge-rw" :class="'ct-badge-' + kindOf(marked).toLowerCase()"
              :title="kindTitle(marked)">{{ kindBadge(marked) }}</span>
        <span v-if="marked && marked.dirty" :key="'wb' + step" class="ct-badge ct-badge-wb" id="ct-badge-wb"
              :title="t('The block evicted was modified: it is written back to main memory')">✎ → MM: {{ bId(marked.victim) }}</span>
        <button v-show="msgScroll.left" class="ct-msg-arrow" @click="scrollMsg(-1)" :title="t('Scroll the text')">◀</button>
        <div ref="msgEl" class="ct-msg-text" @scroll="updateMsgArrows" :title="message">{{ message }}</div>
        <button v-show="msgScroll.right" class="ct-msg-arrow" @click="scrollMsg(1)" :title="t('Scroll the text')">▶</button>
      </div>

      <!-- the registers after the access (an executable program) -->
      <div v-if="registers" class="ct-registers" id="ct-registers"
           :title="t('The registers after this access, executing the instructions in program order; marked: written since the previous access')">
        <span class="ct-dim">{{ t('Registers') }}:</span>
        <span v-for="r in registers" :key="r.name" :class="{ 'ct-reg-new': r.changed }">{{ r.name }} = {{ r.value }}</span>
      </div>

      <!-- 8: totals of the whole program (global mode) -->
      <div v-if="!tracing" class="ct-summary" id="ct-summary">
        <div class="ct-totals">
          <b>{{ t('Whole program') }}</b>
          <span>{{ t('Accesses') }}: <b id="ct-total-accesses">{{ trace.totals.accesses }}</b></span>
          <span>{{ t('Hits') }}: <b id="ct-total-hits">{{ trace.totals.hit }}</b></span>
          <span>{{ t('Cold misses') }}: <b id="ct-total-cold">{{ trace.totals.cold }}</b></span>
          <span>{{ t('Capacity misses') }}: <b id="ct-total-capacity">{{ trace.totals.capacity }}</b></span>
          <span>{{ t('Miss rate') }}: <b id="ct-miss-rate">{{ pct(trace.totals.cold + trace.totals.capacity, trace.totals.accesses) }}</b></span>
          <span :title="t('Modified blocks evicted (the ones left in the cache at the end are not counted)')">{{ t('Blocks written back') }}: <b id="ct-total-writebacks">{{ trace.totals.writebacks }}</b></span>
        </div>
        <div class="ct-per-box">
          <table class="ct-per">
            <thead><tr><th>{{ t('Instruction') }}</th><th>{{ t('Accesses') }}</th><th>{{ t('Hits') }}</th><th>{{ t('Cold misses') }}</th><th>{{ t('Capacity misses') }}</th><th>{{ t('Miss rate') }}</th></tr></thead>
            <tbody><tr v-for="p in perInstruction" :key="p.index" :id="'ct-instr-' + p.index">
              <td class="ct-instr">{{ p.text }}</td><td>{{ p.accesses }}</td><td>{{ p.hit }}</td><td>{{ p.cold }}</td><td>{{ p.capacity }}</td><td>{{ pct(p.cold + p.capacity, p.accesses) }}</td></tr></tbody>
          </table>
        </div>
        <FirstTimeTip name="cache-trace-steps" tag="div" class="ct-dim ct-hint">{{ t('Step through the accesses with the controls above (▶, →); Σ comes back here.') }}</FirstTimeTip>
        <div v-if="trace.truncated" class="ct-dim ct-hint">{{ t('Only the first {n} accesses can be shown step by step.', { n: total }) }}</div>
      </div>

      <!-- 4 and 5: memory map and lines of the cache (the same height) -->
      <div v-if="!tracing" class="ct-legend" id="ct-legend">
        <span><i class="ct-sw"></i>{{ t('never in the cache') }}</span>
        <span><i class="ct-sw ct-in"></i>{{ t('in the cache') }}</span>
        <span><i class="ct-sw ct-out"></i>{{ t('evicted') }}</span>
        <span><i class="ct-sw ct-now"></i>{{ t('element accessed') }}</span>
        <span>│ {{ t('start of a block') }}</span>
      </div>
      <div class="ct-middle" ref="middleEl" :style="middleStyle">
        <div class="ct-mapcol" data-help-area>
          <span class="info-icon ct-subhelp" @click="openSubHelp('map')" :title="t('Help: {w}', { w: t('Memory map') })"><img src="/img/info.png" class="info-img"></span>
          <div class="ct-map" id="ct-map" ref="mapEl">
            <div v-for="lay in layouts" :key="lay.name" class="ct-array" :class="{ 'ct-array-active': lay.name === activeArray }">
              <div class="ct-array-name" :title="t('{n} elements', { n: lay.count })">{{ lay.name }}</div>
              <div v-if="lay.tooLarge" class="ct-dim">{{ t('too large to draw') }}</div>
              <div v-else class="ct-array-rows">
                <div v-for="row in lay.rows" :key="row.start" class="ct-row">
                  <span class="ct-rowlabel">{{ row.start }}</span>
                  <span v-for="c in row.cells" :key="c.elem" class="ct-cell" :class="cellClass(lay.name, c)"
                        :style="{ width: cellWidths[lay.name] + 'px' }"
                        :title="cellTitle(lay.name, c)"></span>
                </div>
              </div>
            </div>
            <div v-if="tracing && swatchRoom" class="ct-swatches" id="ct-swatches">
              <i class="ct-sw" :title="t('never in the cache')"></i>
              <i class="ct-sw ct-in" :title="t('in the cache')"></i>
              <i class="ct-sw ct-out" :title="t('evicted')"></i>
              <i class="ct-sw ct-now" :title="t('element accessed')"></i>
              <i class="ct-sw ct-sw-bstart" :title="t('start of a block')"></i>
            </div>
          </div>
        </div>

        <div class="ct-vsplit" id="ct-split-cache" @pointerdown="dragSplit($event, 'cache')" @dblclick="resetSplit('cache')"
             :title="t('Drag to change the width of the table of the cache; double click: automatic')"></div>
        <div class="ct-cache" id="ct-cache" ref="cacheEl" :style="cacheStyle" data-help-area>
          <span class="info-icon ct-subhelp" @click="openSubHelp('cache')" :title="t('Help: {w}', { w: t('The cache') })"><img src="/img/info.png" class="info-img"></span>
          <div class="ct-counters" id="ct-sofar">
            <div>{{ t('Hits') }} <b :class="{ 'ct-zoom': z('count-hit') }">{{ sofar.hit }}</b> · {{ t('cold') }} <b :class="{ 'ct-zoom': z('count-cold') }">{{ sofar.cold }}</b> · {{ t('capacity') }} <b :class="{ 'ct-zoom': z('count-capacity') }">{{ sofar.capacity }}</b></div>
            <div v-if="hasStores" id="ct-sofar-mm" :class="{ 'ct-mm-now': current?.dirty }"
                 :title="t('Updates of main memory so far: modified blocks evicted from the cache (✎ → MM)')">{{ t('MM updates') }} <b :class="{ 'ct-zoom': z('count-writebacks') }">{{ sofar.writebacks }}</b></div>
          </div>
          <div class="ct-cache-rows" ref="cacheBox">
            <table class="ct-cache-table" :title="t('The lines of the cache after this access: the block held by each one and its order of use (LRU)')">
              <colgroup><col :style="{ width: cacheCols.line + 2 + 'ch' }"><col :style="{ width: cacheCols.tag + 2 + 'ch' }"><col><col :style="{ width: cacheCols.lru + 2 + 'ch' }"><col :style="{ width: cacheCols.m + 2 + 'ch' }"></colgroup>
              <thead><tr><th :title="t('A line of the cache holds a copy of one block of the memory')">{{ t('Line') }}</th><th :title="t('The block held by the line (B3: the block 3 of the memory); —: an empty line')">{{ t('Tag') }}</th><th :title="t('The elements of the arrays held by the block')">{{ t('Contents') }}</th><th :title="t('Order of use: 1 = the most recently used; a miss with the cache full replaces the line with the largest number')">LRU</th><th :title="t('Modified (dirty): a STORE wrote in the block; when it is evicted, it is written back to main memory')">M</th></tr></thead>
              <tbody>
                <tr v-for="l in lines" :key="l.line" :id="'ct-line-' + l.line"
                    :class="{ 'ct-line-now': marked && marked.line === l.line, ['ct-line-' + (marked?.result ?? '')]: marked && marked.line === l.line }">
                  <td>L{{ l.line }}</td>
                  <td :class="{ 'ct-zoom': z(`L${l.line}-tag`) }" :title="l.block === null ? '' : t('Memory addresses {a} to {b}', { a: blockAddress(l.block), b: blockAddress(l.block + Number(proc.blkSize) - 1) })"><b v-if="l.block !== null">{{ bId(l.block) }}</b><template v-else>—</template></td>
                  <td :class="{ 'ct-zoom': z(`L${l.line}-contents`) }" :title="l.block === null ? '' : bText(l.block)">{{ l.block === null ? '' : label(l.block).label }}</td>
                  <td :class="{ 'ct-zoom': z(`L${l.line}-lru`) }">{{ l.rank ?? '' }}</td>
                  <td :class="{ 'ct-zoom': z(`L${l.line}-m`) }">{{ l.dirty ? 'M' : '' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 6 or 7: the grid, or the table of the accesses (trace mode) -->
      <div v-if="tracing" class="ct-hsplit" id="ct-split-top" @pointerdown="dragSplit($event, 'top')" @dblclick="resetSplit('top')"
           :title="t('Drag to change the height of the map and of the table of the cache; double click: automatic')"></div>
      <div v-if="tracing" class="ct-bottom" ref="bottomEl" data-help-area>
        <span class="info-icon ct-subhelp" @click="openSubHelp('accesses')" :title="t('Help: {w}', { w: t('Table of accesses and grid') })"><img src="/img/info.png" class="info-img"></span>
        <div v-if="showGrid" class="ct-grid" id="ct-grid">
          <table>
            <thead><tr><th>{{ t('Access') }}</th><th v-for="c in gridCols" :key="c.n" :class="{ 'ct-g-now': c.n === step, 'ct-g-now-hit': c.n === step && isHit(c.s.result), 'ct-g-now-miss': c.n === step && !isHit(c.s.result), 'ct-future': c.future }">{{ c.n }}</th></tr>
              <tr><th></th><th v-for="c in gridCols" :key="'e' + c.n" :class="{ 'ct-future': c.future }" class="ct-g-elem">{{ elemText(c.s) }}</th></tr></thead>
            <tbody>
              <tr v-for="(l, li) in lines" :key="li"><th>L{{ li }}</th>
                <td v-for="c in gridCols" :key="c.n" :class="{ 'ct-g-new': !c.future && c.s.line === li && c.s.result !== 'hit', 'ct-g-hit': !c.future && c.s.line === li && c.s.result === 'hit', 'ct-g-now': c.n === step, 'ct-future': c.future }">{{ c.future ? '' : c.lines[li] }}</td></tr>
              <tr><th>{{ t('Result') }}</th><td v-for="c in gridCols" :key="'r' + c.n" :class="{ 'ct-future': c.future, 'ct-g-res-hit': !c.future && isHit(c.s.result), 'ct-g-res-miss': !c.future && !isHit(c.s.result) }">{{ c.future ? '' : (c.s.result === 'hit' ? hitKey : missKey) }}</td></tr>
            </tbody>
          </table>
        </div>
        <div v-else class="ct-table" id="ct-table" @wheel.prevent="onTableWheel" :title="t('The accesses of the program in program order, one per row: the current one is framed (green: hit; red: miss), and the next ones are grey. Click a row to go to that access; the wheel moves one access.')">
          <table>
            <colgroup><col style="width: calc(10ch + 18px)"><col style="width: 6.5ch"><col><col style="width: 12ch"><col v-if="trace.registers" style="width: 12ch"><col style="width: 10ch"><col style="width: 8ch"><col style="width: 21ch"><col style="width: 7ch"><col style="width: 11ch"></colgroup>
            <thead><tr><th :title="labels ? t('Iteration of each loop, from the outermost to the innermost') : t('Iteration of the loop and, in parentheses, the repetition (a call of the function, or an iteration of an outer loop)')">{{ labels ? t('It.') : t('It.(rep.)') }}</th><th :title="t('R: read (LOAD) · W: write (STORE) · P: prefetch (PREFETCH)')">R/W</th>
              <th :title="t('The instruction of the program (Program panel) that makes the access')">{{ t('Instruction') }}</th><th :title="t('The element of the array accessed: V[3] is the element 3 of V')">{{ t('Element') }}</th><th v-if="trace.registers" :title="t('The value read (LOAD) or written (STORE)')">{{ t('Value') }}</th><th :title="t('Memory address of the element, in bytes: the start of its array + index × size of an element (hex: in hexadecimal)')">{{ t('Address') }}</th><th :title="t('The memory block that holds the element: address ÷ size of a block')">{{ t('Block') }}</th>
              <th :title="t('Hit: the block is in the cache. Cold miss: the first access to the block. Capacity miss: the block was in the cache, but it was evicted')">{{ t('Result') }}</th><th :title="t('The line of the cache that holds the block (on a miss, where it is copied)')">{{ t('Line') }}</th><th :title="t('On a miss with the cache full: the block replaced, the least recently used (LRU); ✎: it was modified, and it is written back to main memory')">{{ t('Evicted') }}</th></tr></thead>
            <tbody>
              <tr v-for="r in tableRows" :key="r.i" :class="{ 'ct-row-zoom': z('row') && r.i === step - 1, 'ct-row-now': r.i === step - 1, 'ct-row-hit': r.i === step - 1 && isHit(r.s.result), 'ct-row-miss': r.i === step - 1 && !isHit(r.s.result), 'ct-future': r.i >= step }"
                  @click="stop(); go(r.i + 1)" @mouseenter="hoverRow(r.s)" @mouseleave="hoverRow(null)">
                <td :title="t('access {n}', { n: r.i + 1 })">{{ iterText(r.s) }}</td>
                <td :class="'ct-' + kindOf(r.s).toLowerCase()">{{ kindOf(r.s) }}</td>
                <td class="ct-instr">{{ instrText(r.s.index) }}</td>
                <td>{{ elemText(r.s) }}</td>
                <td v-if="trace.registers" class="ct-value">{{ r.i < step ? valueOf(r.s) ?? '' : '·' }}</td>
                <td>{{ addr(r.s.addr) }}</td>
                <td :title="t('Memory addresses {a} to {b}', { a: blockAddress(r.s.block), b: blockAddress(r.s.block + Number(proc.blkSize) - 1) })">{{ bId(r.s.block) }}</td>
                <td :class="r.i < step ? 'ct-res-' + r.s.result : ''">{{ r.i < step ? resultText(r.s.result) : '·' }}</td>
                <td>{{ r.i < step ? 'L' + r.s.line : '' }}</td>
                <td :class="{ 'ct-evicted-dirty': r.i < step && r.s.dirty }"
                    :title="r.i < step && r.s.victim !== null ? bWith(r.s.victim) + (r.s.dirty ? ' · ' + t('modified: written back to MM') : '') : ''">{{ r.i < step && r.s.victim !== null ? bId(r.s.victim) + (r.s.dirty ? ' ✎' : '') : '' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>

  <Teleport to="body">
    <HelpComponent v-if="showHelp" :position="helpPosition" :text="t('help.cacheTrace')" :title="t('Cache trace')" @close="showHelp = false"/>
    <HelpComponent v-if="subHelp" :key="subHelp" :position="helpPosition" :text="t(SUB_HELP[subHelp][0])" :title="t(SUB_HELP[subHelp][1])" @close="subHelp = null"/>
  </Teleport>
</template>

<style scoped>
  .ct-main { display: flex; flex-direction: column; overflow: hidden; padding: 2px 6px 4px; gap: 4px; }
  /* 1 */
  .ct-head { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 0 0 auto; }
  .ct-title { white-space: nowrap; font-size: 1.05em; }
  .ct-model { flex: 1 1 0; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #555; font-size: 0.85em; }
  .ct-room { flex: 0 0 auto; border: 1px solid #1565c0; color: #1565c0; background: #fff; border-radius: 4px; padding: 0 0.4em; font-size: 0.8em; cursor: pointer; }
  .ct-room:hover { background: #e3f2fd; }
  .ct-options { display: flex; gap: 10px; font-size: 0.85em; white-space: nowrap; }
  .ct-options label { cursor: pointer; }
  .ct-note { padding: 14px; border: 1px dashed #bbb; border-radius: 6px; color: #555; }
  .ct-error { color: #c62828; }
  /* 2 */
  .ct-controls { display: flex; align-items: center; gap: 4px; flex: 0 0 auto; min-width: 0; }
  .ct-controls button { min-width: 1.9em; height: 1.75em; padding: 0 0.4em; border: 1px solid #90a4ae; border-radius: 4px; background: #fff; cursor: pointer; font-size: 0.85em; line-height: 1; }
  .ct-controls button:hover:not(:disabled) { background: #e3f2fd; }
  .ct-controls button:disabled { opacity: 0.4; cursor: default; }
  .ct-controls select { height: 1.75em; font-size: 0.85em; }
  .ct-controls.ct-dimmed > :not(.ct-sigma) { opacity: 0.45; }
  .ct-controls.ct-dimmed > :not(.ct-sigma):hover { opacity: 0.8; }
  .ct-sigma { font-weight: 700; }
  .ct-sigma.on { background: #1565c0 !important; color: #fff; border-color: #1565c0 !important; }
  .ct-play { font-weight: 700; }
  .ct-range { flex: 1 1 60px; min-width: 50px; }
  .ct-pos { font-size: 0.82em; color: #444; white-space: nowrap; }
  /* 3 */
  .ct-message { display: flex; align-items: center; flex: 0 0 auto; height: 1.6em; border-left: 4px solid #90a4ae; background: #f5f7f8; border-radius: 4px; min-width: 0; }
  .ct-msg-text { flex: 1 1 0; min-width: 0; overflow: hidden; white-space: nowrap; padding: 0 8px; font-size: 0.9em; }
  .ct-msg-arrow { flex: 0 0 auto; border: none; background: transparent; cursor: pointer; color: #37474f; padding: 0 4px; font-size: 0.8em; }
  .ct-registers { flex: 0 0 auto; display: flex; flex-wrap: wrap; gap: 0 1.1em; padding: 0 8px; font-family: monospace; font-size: 0.85em; }
  .ct-reg-new { font-weight: 700; color: #1565c0; }
  .ct-msg-hit { border-left-color: #2e7d32; background: #eef7ee; }
  .ct-msg-miss { border-left-color: #c62828; background: #fcefee; }
  .ct-badge { flex: 0 0 auto; margin-left: 4px; padding: 0 0.6em; border-radius: 4px; font-weight: 800; font-size: 0.85em; color: #fff; letter-spacing: 0.02em; animation: ct-flash 0.6s ease-out; }
  .ct-badge-hit { background: #2e7d32; }
  .ct-badge-miss { background: #c62828; }
  .ct-badge-rw { animation: none; font-weight: 700; }
  .ct-badge-r { background: #607d8b; }
  .ct-badge-w { background: #ef6c00; }
  .ct-badge-p { background: #00838f; }
  .ct-badge-wb { background: #6a1b9a; }
  /* the block evicted by the last access: a thick strong lilac rectangle; hatched if it was dirty */
  .ct-cell.ct-vic { border-top: 3px solid #7b1fa2 !important; border-bottom: 3px solid #7b1fa2 !important; opacity: 1; }
  .ct-cell.ct-vic-first { border-left: 3px solid #7b1fa2 !important; }
  .ct-cell.ct-vic-last { border-right: 3px solid #7b1fa2 !important; }
  .ct-cell.ct-vic-dirty { background: repeating-linear-gradient(45deg, #ffb74d 0 3px, #d9cdee 3px 6px) !important; }
  @keyframes ct-flash { 0% { transform: scale(1.35); filter: brightness(1.4); } 100% { transform: scale(1); filter: none; } }
  /* 8 */
  .ct-summary { flex: 0 1 auto; max-height: 50%; display: flex; flex-direction: column; align-items: center; min-height: 0; margin: 0.6em 0; padding: 0.7em 1.2em; border: 1px solid #cfd8dc; border-radius: 6px; background: #fafafa; }
  .ct-totals { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.3em 1.2em; font-size: 0.9em; }
  .ct-per-box { overflow: auto; min-height: 0; margin-top: 0.6em; max-width: 100%; }
  .ct-per { font-size: 0.85em; border-collapse: collapse; margin: 0 auto; }
  .ct-per th, .ct-per td { border-bottom: 1px solid #eee; padding: 0.15em 0.8em; text-align: center; white-space: nowrap; }
  .ct-hint { font-size: 0.82em; margin-top: 0.6em; text-align: center; }
  /* 4 and 5 */
  .ct-middle { flex: 1 1 0; min-height: 90px; display: flex; gap: 0; min-width: 0; }
  /* the parts: a thin border and a light background of their own */
  .ct-mapcol { border: 1px solid #dfe6ef; border-radius: 5px; background: #fbfcfe; padding: 2px 4px; }
  .ct-cache  { border: 1px solid #e6e0d0; border-radius: 5px; background: #fdfcf7; padding: 2px 4px; }
  .ct-bottom { border: 1px solid #d9e8da; border-radius: 5px; background: #fbfdfb; }
  /* the separators: dragged to resize the parts */
  .ct-vsplit { flex: 0 0 8px; cursor: col-resize; position: relative; }
  .ct-hsplit { flex: 0 0 6px; cursor: row-resize; position: relative; margin: -2px 0; }
  .ct-vsplit::after, .ct-hsplit::after { content: ''; position: absolute; background: #cfd8e3; border-radius: 2px; }
  .ct-vsplit::after { left: 3px; width: 2px; top: 30%; height: 40%; }
  .ct-hsplit::after { top: 2px; height: 2px; left: 45%; width: 10%; }
  .ct-vsplit:hover::after, .ct-hsplit:hover::after { background: #1a4fb3; }
  /* what changed in a step grows for a moment */
  .ct-zoom { animation: ct-zoom 0.6s ease-out; position: relative; z-index: 4; }
  .ct-row-zoom td { animation: ct-zoom-row 0.6s ease-out; }
  @keyframes ct-zoom { 0% { transform: scale(1); } 30% { transform: scale(1.7); box-shadow: 0 0 0 4px rgba(255, 193, 7, 0.7); background-color: #fff3c4; } 100% { transform: scale(1); } }
  @keyframes ct-zoom-row { 0% { transform: scale(1); } 30% { transform: scale(1.18); background-color: #fff3c4; } 100% { transform: scale(1); } }
  /* the help of each part: an icon at its top left corner */
  .ct-subhelp { position: absolute; left: 0; top: 0; z-index: 3; opacity: 0.75; }
  .ct-subhelp:hover { opacity: 1; }
  .ct-subhelp .info-img { width: 14px; height: 14px; }
  .ct-cache, .ct-bottom { position: relative; }
  .ct-bottom .ct-subhelp { top: 3px; left: 2px; }
  .ct-bottom thead th:first-child, .ct-bottom .ct-grid th:first-child { padding-left: 18px; }
  .ct-mapcol { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; min-height: 0; position: relative; }
  .ct-swatches { flex: 1 1 0; min-width: 1em; overflow: hidden; display: flex; flex-direction: column; align-items: center; gap: 0.35em; padding-top: 1.6em; }
  .ct-swatches .ct-sw { margin: 0; cursor: help; flex: 0 0 auto; }
  .ct-sw-bstart { background: #fff !important; border-left: 2px solid #455a64 !important; }
  .ct-legend { display: flex; flex-wrap: nowrap; gap: 12px; font-size: 0.78em; color: #555; flex: 0 0 auto; white-space: nowrap; overflow: hidden; }
  .ct-sw { display: inline-block; width: 0.8em; height: 0.8em; border: 1px solid #bbb; background: #eceff1; margin-right: 3px; vertical-align: -1px; }
  .ct-map { flex: 1 1 0; min-height: 0; display: flex; gap: 14px; align-items: stretch; overflow: hidden; }
  .ct-array { display: flex; flex-direction: column; min-height: 0; flex: 0 0 auto; }
  .ct-array-name { font-weight: 700; font-size: 0.85em; white-space: nowrap; text-align: center; padding-left: calc(var(--cell) * 2.3 + 4px); }
  .ct-array-active .ct-array-name { color: #e65100; }
  .ct-array-rows { overflow-y: auto; overflow-x: hidden; min-height: 0; flex: 1 1 0; }
  .ct-row { display: flex; align-items: center; line-height: 0; margin: 1px 0; }
  .ct-rowlabel { width: calc(var(--cell) * 2.3); flex: 0 0 calc(var(--cell) * 2.3); font-size: 0.68em; color: #888; text-align: right; padding-right: 4px; line-height: 1; }
  .ct-cell { display: inline-block; flex: 0 0 auto; height: var(--cell); border: 1px solid #fff; background: #eceff1; box-sizing: border-box; }
  .ct-cell.ct-bstart { border-left: 2px solid #455a64; }
  /* positions of a block outside the array (another array, or nothing): the colour of the block, dimmed */
  .ct-cell.ct-pad { opacity: 0.35; background: transparent; border-top-style: dashed; }
  .ct-cell.ct-pad:not(.ct-in):not(.ct-out) { background: repeating-linear-gradient(45deg, #eceff1 0 2px, #fff 2px 4px); }
  .ct-in { background: #a5d6a7 !important; }
  .ct-out { background: #d9cdee !important; }       /* evicted: pale lilac (red is a miss) */
  .ct-cell.ct-used::after { content: ''; display: block; width: 3px; height: 3px; margin: calc(var(--cell) / 2 - 2.5px) auto 0; border-radius: 50%; background: #37474f; }
  /* the element of the access: a thick ring, green (hit) or red (miss), that grows for a moment */
  .ct-now { position: relative; z-index: 2; outline: 3px solid #455a64; outline-offset: 0; }
  .ct-now-hit { outline-color: #2e7d32; animation: ct-ring 0.35s ease-out; }
  .ct-now-miss { outline-color: #d32f2f; animation: ct-ring 0.35s ease-out; }
  @keyframes ct-ring { 0% { transform: scale(1.7); } 100% { transform: scale(1); } }
  .ct-sw.ct-now { outline-width: 2px; outline-offset: 0; background: linear-gradient(90deg, #2e7d32 50%, #d32f2f 50%) !important; outline-color: #455a64; }
  .ct-nowblock { box-shadow: inset 0 0 0 1px #455a64; }
  .ct-cache { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; font-size: 0.85em; max-width: 50%; }
  .ct-cache-table { table-layout: fixed; width: 100%; }
  .ct-counters > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ct-counters { flex: 0 0 auto; line-height: 1.25; text-align: center; }
  .ct-counters .ct-mm-now b { color: #fff; background: #b26a00; border-radius: 3px; padding: 0 4px; }
  .ct-cache-rows { flex: 1 1 0; min-height: 0; overflow-y: auto; }
  .ct-cache table, .ct-table table, .ct-grid table { border-collapse: collapse; }
  .ct-cache th, .ct-cache td { border: 1px solid #ddd; padding: 1px 4px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ct-cache thead th { background: #eceff1; position: sticky; top: 0; }
  .ct-line-now.ct-line-hit td { background: #c8e6c9; }
  .ct-line-now.ct-line-cold td { background: #ffcdd2; }
  .ct-line-now.ct-line-capacity td { background: #ffcdd2; }
  .ct-dim { color: #888; font-weight: normal; }
  /* 6 and 7 */
  .ct-bottom { flex: 1 1 0; min-height: 80px; min-width: 0; overflow: hidden; display: flex; flex-direction: column; }
  .ct-grid { overflow: auto; font-size: 0.8em; flex: 1 1 0; min-height: 0; }
  .ct-grid th, .ct-grid td { border: 1px solid #ddd; padding: 1px 4px; text-align: center; min-width: 2.6em; }
  .ct-grid thead th { background: #eceff1; }
  .ct-g-elem { font-weight: normal; }
  .ct-g-new { background: #ffcdd2; font-weight: 700; }
  .ct-g-hit { background: #c8e6c9; }
  .ct-g-now { outline: 2px solid #455a64; outline-offset: -2px; }
  .ct-g-now-hit { outline-color: #2e7d32; background: #c8e6c9; } .ct-g-now-miss { outline-color: #d32f2f; background: #ffcdd2; }
  .ct-g-res-hit { color: #2e7d32; font-weight: 700; } .ct-g-res-miss { color: #c62828; font-weight: 700; }
  .ct-table { font-size: 0.85em; overflow-x: auto; overflow-y: hidden; flex: 1 1 0; min-height: 0; }
  .ct-table table { width: 100%; table-layout: fixed; }
  .ct-table td, .ct-table th { overflow: hidden; text-overflow: ellipsis; }
  .ct-r { color: #455a64; } .ct-w { color: #ef6c00; font-weight: 700; } .ct-p { color: #00838f; font-weight: 700; }
  .ct-evicted-dirty { background: #ede7f6; color: #6a1b9a; font-weight: 700; }
  .ct-table th, .ct-table td { border-bottom: 1px solid #eee; padding: 1px 6px; text-align: center; white-space: nowrap; height: 1.45em; }
  .ct-table thead th { background: #eceff1; }
  .ct-table tbody tr { cursor: pointer; }
  .ct-row-now td { font-weight: 700; }
  .ct-row-hit td { background: #c8e6c9; } .ct-row-miss td { background: #ffcdd2; }
  .ct-future td { color: #aaa; }
  .ct-instr { font-family: monospace; }
  .ct-res-hit { color: #2e7d32; } .ct-res-cold { color: #c62828; font-weight: 600; } .ct-res-capacity { color: #c62828; font-weight: 600; }
</style>
