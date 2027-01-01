<script setup>
  // The guide of a card ("guide": { "stops": [...] }): it leads the eyes of the student over the
  // simulator, one stop after the other, at the pace of the student. Everything is dark but what the
  // stop points at (its "targets", a hole for each selector), with a message next to it. A stop goes on:
  //  - with its button (Understood);
  //  - with "pick": the student clicks the right element of "options". Each element has its reply
  //    ("replies", by order); after the right one, the button goes on;
  //  - with "next": true (last stop): its button goes on to the next card;
  //  - with "click": true: the student clicks the target itself, and the click is passed to it.
  //  - with "press": [actions]: nothing to do for the student: a large cursor goes to the target and presses
  //    it (the actions run then, e.g. runSimulation), and the guide goes on by itself. Skip: without waiting.
  //    With "then": [selectors], the stop stays after the press, with the same text, and those elements lit
  //    (what the press has changed): the text is read while the cursor presses and while its result is seen.
  //    Over a list (select) and with selectProgram:X or selectProcessor:X, the list opens and X is chosen in it.
  //  - with "point": true: the cursor points at the first target and stays there, as the mouse of the student
  //    would do (e.g. a line of the C code marks its instructions).
  //  - with "walk": [[2, 7, 13], [3, 13, 17]]: a cursor goes along the timeline (the row 2, from cycle 7 to 13; then
  //    the row 3), and the letters appear with it: one cell for each press of the button, Enter or Space
  //    (Shift+Enter or ← go back), at the pace of the student. An element of the text with data-from="12"
  //    appears when the cursor gets to cycle 12. When something new appears (a text of the box, or a value of the
  //    panel Program state of the Timeline), the walk stops a moment (HOLD) with it highlighted: the key goes on after
  //    it (a key held down must be pressed again).
  // "wait": { "ms": 3000, "press": [actions] }: a question to think about, without an answer to give: the text with
  //    ("answer": true: no time; the button Answer shows it, and then it is Continue)
  //    data-wait and the button appear after ms (or at once, with any key or click); then the cursor presses the
  //    first target ("press", optional), and the elements of "hide" appear.
  // "ask": true: the text ends with a question to think about: the button is Next, not Understood.
  // "hide": [selectors]: elements of the panels that are not seen while the stop is shown (with "wait": until it ends),
  //    e.g. a result that the student must think about first.
  // "actions" of a stop run when it is shown. While they play the accesses of the Cache panel
  // (cacheTrace:play), the button is Skip: the student can go on at any moment.
  // A card with "style": "guide" is shown here too, after its stops: its own stop (phase "card"), with the
  // contents and the buttons of the slots. The same box and the same dark layer for all the lesson.
  // The panels under the dark layer get no events: the elements to click are covered by buttons. In the
  // record of the student, the click on the target itself has its name (data-track): the replay repeats it.
  import { ref, computed, inject, onMounted, onUnmounted, onUpdated, nextTick, watch } from 'vue'
  import { t } from '@/i18n'
  import { unionRect, clipRect, placeBox } from '@/cardGuide'
  import { canvasRects } from '@/guideTargets'
  import { firstTermsOnly } from '@/glossaryLinks'
  import { textScale } from '@/textScale'
  import { undoSmaller } from '@/cardFit'

  const props = defineProps({
    stops: { type: Array, required: true },
    rt:    { type: Function, required: true },     // text of the card -> HTML in the language
    intro: { type: String, default: '' },          // HTML before the first stop (the reply to a prediction)
    phase: { type: String, default: 'guide' },     // 'guide', 'card' (one stop, with the slots) or 'doneGuide'
    from:  { type: Number, default: 0 },           // the stop where a phase starts
    total: { type: Number, default: 0 },           // stops for the counter (0: no counter)
    title: { type: String, default: '' },          // HTML over the text of every stop
    back:  { type: Boolean, default: false },      // with a button Previous
    run:   { type: Function, default: async () => {} },   // runs the actions of a stop
  })
  const emit = defineEmits(['done', 'event', 'back'])

  const simState = inject('simulationState')
  const PAD = 5
  const k = ref(props.from)
  const list = ref(props.stops)  // the stops of the phase shown (the next phase comes with its first stop)
  const stop = computed(() => list.value[k.value] ?? {})
  const onCard = computed(() => !!stop.value.card)
  const size = ref({ w: window.innerWidth, h: window.innerHeight, top: 0 })
  const holes = ref([])          // a rectangle for each selector of the stop
  const marks = ref([])          // frames inside the holes ("mark")
  const picks = ref([])          // the elements that can be clicked
  const picked = ref(null)       // { index, right }
  const started = ref(!!props.title)   // the first hole closes in from the whole window (style "guide": it is dark before)
  const boxEl = ref(null), rootEl = ref(null)
  onUpdated(() => firstTermsOnly(boxEl.value))   // (each term of the glossary underlined once in a box)
  const boxPlace = ref({ left: 0, top: 0, side: 'right' })

  const visible = (selector) => {
    if (typeof selector !== 'string') return []
    try { return [...document.querySelectorAll(selector)].filter(e => e.getClientRects().length > 0) } catch { return [] }
  }
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }
  // what is seen of it: a list with a scroll bar (e.g. the rows of an array) hides a part
  const seenRect = (el) => {
    let r = rectOf(el)
    for (let p = el.parentElement; p && p !== document.body && r; p = p.parentElement)
      if (getComputedStyle(p).overflowY !== 'visible') r = clipRect(r, rectOf(p))
    return r
  }
  const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p })
  // "seq": [[targets], [targets], ...]: groups of targets marked one after the other, by themselves (SEQ_MS),
  // e.g. the E of some instructions in the order they execute; an element of the text with data-seq="n"
  // appears with the group n. The button skips to the end.
  const SEQ_MS = 1100
  const seqAt = ref(-1)          // the last group shown
  const seqGroups = computed(() => stop.value.seq ?? [])
  const sequencing = computed(() => seqAt.value + 1 < seqGroups.value.length)
  const pressed = ref(false)      // a stop with "press" and "then": the press is done (its "then" lit)
  const targets = computed(() => [].concat((pressed.value && stop.value.then) || stop.value.targets || [], ...seqGroups.value.slice(0, seqAt.value + 1)))
  let seqTimer = null
  function seqText() {
    for (const e of boxEl.value?.querySelectorAll('[data-seq]') ?? []) e.style.visibility = Number(e.dataset.seq) <= seqAt.value ? '' : 'hidden'
  }
  function seqTo(n) {
    clearTimeout(seqTimer)
    seqAt.value = n
    seqText()
    nextTick(measure)
    if (n + 1 < seqGroups.value.length) seqTimer = setTimeout(() => seqTo(n + 1), SEQ_MS)
    else nextTick(() => rootEl.value?.querySelector('#guide-next')?.focus({ preventScroll: true }))
  }
  // "criticalBack": true, or { "from": 20, "ms": 250 }: the critical path of the Timeline appears in red from its
  // last cycle back to the first one ("from": the last cycle; by default, the cycles shown), one cycle every
  // "ms" (simState.timelineLesson.criticalFrom: the cycles before it are not red yet). The button skips to the end.
  const backAt = ref(null)       // the first cycle drawn in red (null: no such stop)
  const backing = computed(() => backAt.value !== null && backAt.value > 0)
  let backTimer = null
  function criticalFrom(cycle) {
    const lesson = { ...(simState.timelineLesson ?? {}) }
    if (cycle === null) delete lesson.criticalFrom
    else lesson.criticalFrom = cycle
    simState.timelineLesson = lesson
  }
  function backTo(cycle) {
    clearTimeout(backTimer)
    backAt.value = cycle
    criticalFrom(cycle)
    if (cycle > 0) backTimer = setTimeout(() => backTo(cycle - 1), stop.value.criticalBack?.ms ?? 250)
    else nextTick(() => rootEl.value?.querySelector('#guide-next')?.focus({ preventScroll: true }))
  }
  function startBack(last) {
    const opt = stop.value.criticalBack
    const from = Number(opt?.from) || Number(simState.timelineLesson?.cycles) || 30
    if (last) backTo(0)
    else { criticalFrom(from + 1); backTimer = setTimeout(() => backTo(from), 600) }
  }
  // "arrows": [[a, b], ...]: an arrow from the target a to the target b (indexes of "targets"), e.g. from the
  // last E of an instruction to the first E of the one that uses its result
  const zonesOf = ref([])        // the rectangle of each target
  const arrows = computed(() => [].concat(stop.value.arrows ?? []).map(([a, b]) => {
    const p = zonesOf.value[a], q = zonesOf.value[b]
    if (!p || !q) return ''
    const x1 = p.x + p.w, y1 = p.y + p.h / 2, x2 = q.x, y2 = q.y + q.h / 2, bend = Math.max(28, Math.abs(y2 - y1) / 3)
    return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2 - 3} ${y2}`
  }).filter(Boolean))

  let placed = false             // the box has its place beside the zones of this stop
  // The places are measured all the time: the window, the size of the text or the panels can change
  function measure() {
    const bar = document.getElementById('lesson-bar') ?? document.querySelector('header')
    size.value = { w: window.innerWidth, h: window.innerHeight, top: Math.max(0, bar?.getBoundingClientRect().bottom ?? 0) }
    // (a target of a canvas, e.g. cells of the timeline, can have many zones: with less room around them)
    const zones = (list) => list.flatMap(s => typeof s === 'string' ? [unionRect(visible(s).map(seenRect).filter(Boolean))].filter(Boolean).map(r => pad(r, PAD))
      : canvasRects(s).map(r => pad(r, 2)))
    holes.value = zones(targets.value)
    zonesOf.value = stop.value.arrows ? targets.value.map(s => unionRect(zones([s]))) : []
    // (a walk: the box goes beside the rows of the timeline, its first target, not beside all of them)
    // (and the other targets at its right, e.g. the panel State, are not covered: the box stays at their left)
    const placeBy = stop.value.walk ? zones(targets.value.slice(0, 1)) : holes.value
    const others = stop.value.walk ? holes.value.filter(h => !placeBy.some(p => p.x === h.x && p.y === h.y)) : []
    const first = unionRect(placeBy), right = others.filter(h => first && h.x >= first.x + first.w - 1).map(h => h.x)
    const room = right.length ? { ...size.value, w: Math.min(...right) } : size.value
    if (!holes.value.length) holes.value = zones([].concat(stop.value.otherTargets ?? []))
    marks.value = [].concat(stop.value.mark ?? []).map(s => unionRect(visible(s).map(rectOf))).filter(Boolean)
    const list = stop.value.pick ? visible(stop.value.pick.options) : stop.value.click ? visible(targets.value[0]).slice(0, 1) : []
    picks.value = list.map(el => ({ ...rectOf(el), id: el.id, text: el.textContent.trim().replace(/\s+/g, ' ') }))
    const b = boxEl.value?.getBoundingClientRect()
    // (what it speaks of is hidden for a moment, e.g. simulating: the box stays where it was)
    if (b && stop.value.place === 'bottom-right')        // (the box in a corner, not beside its targets)
      boxPlace.value = { side: 'corner', left: Math.round(size.value.w - b.width - 16), top: Math.round(size.value.h - b.height - 16) }
    else if (b && stop.value.place === 'bottom-left-of' && holes.value.length) {  // (at the left of its last target, at the bottom: e.g. the panel Program state, or the panel of details)
      const last = unionRect(zones(targets.value.slice(-1))) ?? unionRect(holes.value)
      boxPlace.value = { side: 'corner', left: Math.round(Math.max(16, last.x - b.width - 16)), top: Math.round(size.value.h - b.height - 16) }
    }
    else if (b && (holes.value.length || !placed || !targets.value.length)) boxPlace.value = placeBox(unionRect(placeBy), { w: b.width, h: b.height }, room, 64, holes.value)
    if (b && holes.value.length) placed = true
  }
  const shownHoles = computed(() => started.value ? holes.value
    : holes.value.map(() => ({ x: 0, y: size.value.top, w: size.value.w, h: size.value.h - size.value.top })))

  // from the first hole to the second one: e.g. a line of C and its instructions
  const link = computed(() => {
    if (!stop.value.link || holes.value.length < 2) return ''
    const [a, b] = holes.value
    const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x + b.w, y2 = b.y + b.h / 2, out = Math.max(x1, x2) + 46
    return `M ${x1 + 2} ${y1} C ${out} ${y1}, ${out} ${y2}, ${x2 + 6} ${y2}`
  })

  const reply = computed(() => picked.value ? stop.value.pick?.replies?.[picked.value.index] : null)
  // (without anything to click, the button goes on)
  const waiting = computed(() => picks.value.length > 0 && ((!!stop.value.pick && !picked.value?.right) || !!stop.value.click))

  const playing = computed(() => !!stop.value.actions && simState.cacheTracePlaying)
  let busy = false, closed = false
  // The cursor of a stop with "press" (null: not shown)
  const cursor = ref(null)       // { x, y, down }
  // The options of a list (the browser does not let a page open a real one): { x, y, w, options, now }
  const menu = ref(null)
  let pointed = null             // the element under the cursor of a stop with "point"
  function pointAt(el) {
    pointed?.dispatchEvent(new MouseEvent('mouseleave'))
    pointed = el
    pointed?.dispatchEvent(new MouseEvent('mouseenter'))
  }
  const centre = (el) => { const r = el?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
  // a cell of a canvas (e.g. { timeline: { cell: [2, 3] } }): the cursor goes to it, and the canvas gets the
  // movement of the mouse there (what a student who points at it sees); "pin": it also clicks
  async function pointCell(target, pin) {
    const now = visit, r = canvasRects(target)[0]
    if (!r) return
    cursor.value = { x: size.value.w / 2, y: size.value.h * 0.7, down: false }
    await new Promise(res => setTimeout(res, 400))
    if (closed || now !== visit) return
    const x = r.x + r.w / 2, y = r.y + r.h / 2
    cursor.value = { x, y, down: false }
    await new Promise(res => setTimeout(res, 900))
    if (closed || now !== visit) return
    const canvases = document.elementsFromPoint(x, y).filter(e => e.tagName === 'CANVAS' && !rootEl.value?.contains(e))
    // (the click of a guide is marked: it pins the cell, also when the student had pinned it before; a real
    //  click on the pinned cell releases it)
    const send = (type) => canvases.forEach(c => {
      const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true })
      event.guidePin = true
      c.dispatchEvent(event)
    })
    send('mousemove')
    if (!pin) return
    await new Promise(res => setTimeout(res, 700))
    if (closed || now !== visit) return
    cursor.value = { x, y, down: true }
    send('mousedown')
    send('click')
    await new Promise(res => setTimeout(res, 250))
    if (!closed && now === visit) cursor.value = { x, y, down: false }
    measure()
  }
  async function pointTarget() {
    if (typeof targets.value[0] !== 'string') return pointCell(targets.value[0], !!stop.value.pin)
    const now = visit, el = visible(targets.value[0])[0]
    if (!el) return
    cursor.value = { x: size.value.w / 2, y: size.value.h * 0.7, down: false }
    await new Promise(r => setTimeout(r, 400))
    if (closed || now !== visit) return
    const r = el.getBoundingClientRect()
    cursor.value = { x: r.left + Math.min(r.width * 0.75, 330), y: r.top + r.height / 2, down: false }
    await new Promise(r => setTimeout(r, 900))
    if (!closed && now === visit) pointAt(el)
  }
  // opens the list and takes the cursor to the option chosen
  async function openMenu(el, value, current) {
    const r = el.getBoundingClientRect()
    menu.value = { x: r.left, y: r.bottom, w: r.width, options: [...el.options].map(o => o.text), now: el.selectedIndex }
    await pause(700)
    const n = [...el.options].findIndex(o => o.value === value || o.text === value)
    if (!current() || n < 0) return
    await nextTick()
    cursor.value = { ...(centre(rootEl.value?.querySelectorAll('.guide-menu > div')[n]) ?? cursor.value), down: false }
    await pause(900)
    if (!current()) return
    menu.value = { ...menu.value, now: n }
    cursor.value = { ...cursor.value, down: true }
    await pause(450)
  }
  let hurry = false, visit = 0
  async function pause(ms) {
    for (const end = performance.now() + ms; performance.now() < end && !hurry && !closed;) await new Promise(r => setTimeout(r, 40))
  }
  // "wait" and "hide" ('waiting': the time to think; 'pressing': the cursor goes to press the target)
  const waitState = ref(null)
  const byButton = computed(() => !!stop.value.wait?.answer)     // (the answer comes with the button Answer)
  let waitTimer = null, hidden = []
  function hideAll(selectors) {
    unhide()
    hidden = (selectors ?? []).flatMap(s => [...document.querySelectorAll(s)])
    for (const e of hidden) e.style.visibility = 'hidden'
  }
  function unhide() { for (const e of hidden) e.style.visibility = ''; hidden = [] }
  async function endWait() {
    if (waitState.value !== 'waiting') { if (waitState.value === 'pressing') hurry = true; return }
    clearTimeout(waitTimer)
    const now = visit
    const press = stop.value.wait?.press
    if (press?.length) { waitState.value = 'pressing'; await pressTarget(press, false) }
    if (closed || now !== visit) return
    waitState.value = null
    unhide()
    await nextTick()
    measure()
    focusNext()
  }
  async function pressTarget(actions, advance = true) {
    const now = visit, current = () => !closed && now === visit
    hurry = false
    const at = () => centre(visible(targets.value[0])[0])
    cursor.value = { x: size.value.w / 2, y: size.value.h * 0.7, down: false }
    await pause(700)
    if (!current()) return
    cursor.value = { ...(at() ?? cursor.value), down: false }
    await pause(1000)
    if (!current()) return
    cursor.value = { ...(at() ?? cursor.value), down: true }
    await pause(350)
    if (!current()) return
    const el = visible(targets.value[0])[0], option = actions.map(a => /^select(?:Program|Processor):(.+)$/.exec(a)?.[1]).find(Boolean)
    if (el?.tagName === 'SELECT' && option && !hurry) await openMenu(el, option, current)
    if (!current()) return
    busy = true
    try { await props.run(actions) } finally { busy = false; cursor.value = null; menu.value = null }
    if (!current() || !advance) return
    if (stop.value.then) {
      pressed.value = true
      await nextTick()
      measure()
      focusNext()
      return
    }
    if (k.value + 1 < list.value.length) show(k.value + 1)
    else emit('done')
  }
  // The walk along the timeline, cell by cell (simState.timelineLesson: "cursor", and "reveal", its cycle)
  const at = ref(0)              // the cell of a stop with "walk"
  const cellsOf = (s) => (s?.walk ?? []).flatMap(([row, from, to]) => Array.from({ length: to - from + 1 }, (_, i) => ({ row, col: from + i })))
  const steps = computed(() => cellsOf(stop.value))
  const stepping = computed(() => list.value.some(s => s.walk))
  let steppedAt = -Infinity
  const HOLD = 1200               // (ms that the button waits after something new; a stop can give its own "hold")
  const holding = ref(false)
  let holdTimer = null, fresh = false        // (fresh: after a hold, a key held down must be pressed again)
  async function upTo(n, forward = false) {
    at.value = n
    steppedAt = performance.now()
    const cursor = steps.value[n]
    simState.timelineLesson = { ...(simState.timelineLesson ?? {}), reveal: cursor.col, cursor }
    // (data-new: in red in the cycle when it appears)
    const news = []
    for (const e of boxEl.value?.querySelectorAll('[data-from]') ?? []) {
      e.style.visibility = Number(e.dataset.from) <= cursor.col ? '' : 'hidden'
      if (e.hasAttribute('data-new')) e.classList.toggle('guide-new', Number(e.dataset.from) === cursor.col)
      if (forward && Number(e.dataset.from) === cursor.col) news.push(e)
    }
    if (!forward) return
    await nextTick()
    await nextTick()
    const changed = [...document.querySelectorAll('#timeline-state .changed')]
    if (!news.length && !changed.length) return
    // what is new, highlighted a moment (the values of the panel flash by themselves: timelineComponent.vue)
    for (const e of news) { e.classList.remove('guide-flash'); void e.offsetWidth; e.classList.add('guide-flash') }
    holding.value = true
    fresh = true
    clearTimeout(holdTimer)
    holdTimer = setTimeout(() => { holding.value = false; for (const e of news) e.classList.remove('guide-flash') }, stop.value.hold ?? HOLD)
  }
  // (a stop before the walk: nothing of it is there yet)
  function beforeWalk() {
    at.value = 0
    const first = cellsOf(list.value.slice(k.value).find(s => s.walk))[0]
    if (first) simState.timelineLesson = { ...(simState.timelineLesson ?? {}), reveal: first.col - 1, cursor: null }
  }
  async function show(n, last = false) {        // (last: coming back, at its last step)
    if (busy) return
    busy = true
    visit++
    cursor.value = null
    menu.value = null
    pointAt(null)
    const stops = props.stops
    try { if (stops[n].actions) await props.run(stops[n].actions) } finally { busy = false }
    if (closed) return
    placed = false
    clearTimeout(seqTimer)
    seqAt.value = -1
    clearTimeout(backTimer)
    if (backAt.value !== null) { backAt.value = null; criticalFrom(null) }
    clearTimeout(waitTimer)
    // (coming back: the wait has been done, and nothing is hidden)
    waitState.value = stops[n].wait && !last ? 'waiting' : null
    if (stops[n].hide && !(stops[n].wait && last)) hideAll(stops[n].hide)
    else unhide()
    list.value = stops
    k.value = n
    picked.value = null
    pressed.value = false
    await nextTick()
    seqText()
    if (stop.value.walk) upTo(last ? steps.value.length - 1 : 0)
    else if (stepping.value) beforeWalk()
    for (const s of targets.value) {          // the whole target in view: its end, and then its start
      const els = visible(s)                  // (at once: a smooth scroll would stop at the second one)
      for (const el of [els.at(-1), els[0]]) el?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
    measure()
    await nextTick()
    measure()
    // (a card with a question: no answer is marked)
    const main = rootEl.value?.querySelector(waiting.value ? '.guide-pick' : onCard.value ? '.guide-next:not(:disabled)' : '#guide-next')
    ;(main ?? boxEl.value)?.focus({ preventScroll: true })
    if (stop.value.press) pressTarget(stop.value.press)
    else if (stop.value.point || stop.value.pin) pointTarget()
    if (stop.value.criticalBack) startBack(last)
    if (seqGroups.value.length) {             // (coming back: all of it at once)
      if (last) seqTo(seqGroups.value.length - 1)
      else seqTimer = setTimeout(() => seqTo(0), SEQ_MS)
    }
    if (waitState.value === 'waiting' && !byButton.value) { boxEl.value?.focus({ preventScroll: true }); waitTimer = setTimeout(endWait, stop.value.wait.ms ?? 3000) }
  }
  watch(() => props.phase, () => show(props.from))
  function next() {
    if (waiting.value) return
    if (waitState.value) return endWait()
    if (stop.value.press && !pressed.value) { hurry = true; return }
    if (busy) return
    if (holding.value) return
    if (sequencing.value) return seqTo(seqGroups.value.length - 1)
    if (backing.value) return backTo(0)
    if (at.value + 1 < steps.value.length) return upTo(at.value + 1, true)
    if (k.value + 1 < list.value.length) show(k.value + 1)
    else emit('done')
  }
  function previous() {
    if (busy) return
    if (steps.value.length && at.value > 0) { upTo(at.value - 1); focusNext(); return }
    let n = k.value - 1
    while (n >= 0 && list.value[n].press && !list.value[n].then) n--        // (it would go on again by itself)
    if (n >= 0) show(n, true)
    else if (props.back) emit('back')
  }
  const focusNext = () => rootEl.value?.querySelector('#guide-next')?.focus({ preventScroll: true })
  async function choose(index) {
    if (stop.value.click) {
      const el = visible(targets.value[0])[0]
      emit('done')
      await nextTick()
      el?.click()
      return
    }
    if (picked.value?.right) return
    const right = index === stop.value.pick.right
    picked.value = { index, right }
    emit('event', { stop: k.value, pick: index, right })
    await nextTick()
    measure()
    if (right) rootEl.value?.querySelector('#guide-next')?.focus({ preventScroll: true })
  }

  // the keys stay in the guide: Tab goes round its buttons, and the arrows move over the elements to click
  function keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !rootEl.value) return
    if (/^F\d+$/.test(e.key)) return
    // (the bar of the lesson, the header and their dialogs, e.g. a comment for the teacher, keep their keys)
    if (document.activeElement?.closest('#lesson-bar, header, .lesson-overlay') || document.querySelector('.lesson-overlay')) return
    // (the time to think: any key ends it)
    if (waitState.value && !byButton.value && !['Shift', 'Tab'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) endWait(); return }
    const inside = rootEl.value.contains(document.activeElement)
    // (a walk: Enter or Space go on, and Shift+Enter or ← go back, wherever the focus is. A key held down goes
    // at a pace that can be followed, and it stops at the end of the stop, whose text must be read)
    if (stepping.value && !onCard.value && (['Enter', ' ', 'ArrowRight', 'ArrowLeft'].includes(e.key)) && !document.activeElement?.matches('.guide-back')) {
      e.preventDefault()
      e.stopPropagation()
      const back = e.key === 'ArrowLeft' || e.shiftKey
      if (!back && (holding.value || (e.repeat && fresh))) return
      if (!e.repeat) fresh = false
      if (e.repeat && (performance.now() - steppedAt < 110 || (back ? at.value <= 0 : at.value + 1 >= steps.value.length))) return
      back ? previous() : next()
      return
    }
    if (inside && (e.key === 'Enter' || e.key === ' ')) { e.stopPropagation(); return }
    e.preventDefault()
    e.stopPropagation()
    const step = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    const buttons = [...rootEl.value.querySelectorAll('button:not(:disabled)')]
    if (!step || !buttons.length) return
    const now = buttons.indexOf(document.activeElement)
    buttons[now < 0 ? 0 : (now + step + buttons.length) % buttons.length].focus({ preventScroll: true })
  }
  // (some browsers press the button when the Space key goes up)
  const keysUp = (e) => { if (e.key === ' ' && stepping.value && !onCard.value && document.activeElement?.matches('#guide-next')) e.preventDefault() }
  let timer = null, opening = null
  onMounted(async () => {
    window.addEventListener('keydown', keys, true)
    window.addEventListener('keyup', keysUp, true)
    timer = setInterval(measure, 150)
    opening = setTimeout(() => { started.value = true }, 80)
    await show(props.from)
  })
  onUnmounted(() => { clearTimeout(holdTimer); clearTimeout(seqTimer); clearTimeout(backTimer); if (backAt.value !== null) criticalFrom(null); clearTimeout(waitTimer); unhide(); closed = true; pointAt(null); window.removeEventListener('keydown', keys, true); window.removeEventListener('keyup', keysUp, true); clearInterval(timer); clearTimeout(opening) })
  watch([k, list], ([n]) => { if (!onCard.value) emit('event', { stop: n }) }, { immediate: true })
</script>

<template>
  <div class="tutorial-guide" id="tutorial-guide" ref="rootEl" role="dialog" aria-modal="true" aria-labelledby="guide-text"
       :style="{ top: `${size.top}px` }" @pointerdown="waitState && !byButton && endWait()">
    <svg class="guide-dark" :width="size.w" :height="size.h">
      <defs>
        <mask id="guide-mask" maskUnits="userSpaceOnUse" x="0" y="0" :width="size.w" :height="size.h">
          <rect x="0" :y="size.top" :width="size.w" :height="size.h" fill="white" />
          <rect v-for="(h, i) in shownHoles" :key="i" class="guide-hole" rx="6" fill="black"
                :style="{ x: `${h.x}px`, y: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` }" />
        </mask>
        <marker id="guide-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff9800" />
        </marker>
      </defs>
      <rect x="0" :y="size.top" :width="size.w" :height="size.h" fill="rgba(15, 23, 42, 0.72)" mask="url(#guide-mask)" />
      <rect v-for="(h, i) in shownHoles" :key="'f' + i" class="guide-hole guide-frame" rx="6"
            :style="{ x: `${h.x}px`, y: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` }" />
      <rect v-for="(m, i) in marks" :key="'m' + i" class="guide-mark" rx="3" :x="m.x" :y="m.y" :width="m.w" :height="m.h" />
      <path v-if="link" class="guide-link" :d="link" marker-end="url(#guide-arrow)" />
      <path v-for="(a, i) in arrows" :key="'a' + i" class="guide-link guide-arrow" :d="a" marker-end="url(#guide-arrow)" />
    </svg>
    <button v-for="(p, i) in picks" :key="i" class="guide-pick" :data-k="i" :aria-label="p.text"
            :data-track="stop.click && p.id ? p.id : `guide-pick-${i}`"
            :class="{ right: picked?.index === i && picked.right, wrong: picked?.index === i && !picked.right }"
            :disabled="!!picked?.right"
            :style="{ left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` }" @click="choose(i)"></button>
    <div v-if="menu" class="guide-menu" :style="{ left: `${menu.x}px`, top: `${menu.y}px`, minWidth: `${menu.w}px` }" aria-hidden="true">
      <div v-for="(o, i) in menu.options" :key="i" :class="{ now: i === menu.now }">{{ o }}</div>
    </div>
    <div v-if="cursor" class="guide-cursor" id="guide-cursor" :class="{ down: cursor.down }" :style="{ left: `${cursor.x}px`, top: `${cursor.y}px` }">
      <span class="guide-ripple"></span>
      <svg viewBox="0 0 32 32" width="46" height="46"><path d="M5 2 L5 26 L11 20 L15 29 L19 27 L15 18 L23 18 Z" fill="#fff" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round"/></svg>
    </div>
    <div class="guide-box" id="guide-box" ref="boxEl" :class="{ wide: stop.wide, thinking: waitState }" tabindex="-1" :style="{ left: `${boxPlace.left}px`, top: `${boxPlace.top}px`, '--guide-print': undoSmaller(textScale) }">
      <div v-if="title" class="guide-title" v-html="title"></div>
      <div v-if="intro && k === 0 && !onCard" class="guide-intro" v-html="intro"></div>
      <div class="guide-text" id="guide-text" v-html="rt(stop.text)"></div>
      <div v-if="stop.pick" class="guide-question" v-html="rt(stop.pick.question)"></div>
      <div aria-live="polite">
        <div v-if="reply" class="guide-reply" id="guide-reply" :class="picked.right ? 'right' : 'wrong'">
          {{ picked.right ? '✓' : '✗' }} <span v-html="rt(reply)"></span>
        </div>
      </div>
      <slot v-if="onCard" name="card"></slot>
      <div class="guide-actions">
        <button v-if="back || (stepping && !onCard && (k > 0 || at > 0))" class="guide-back" :id="onCard ? 'tutorial-previous' : 'guide-previous'" :data-track="onCard ? 'tutorial-previous' : 'guide-previous'" @click="previous">{{ t('Previous') }}</button>
        <span class="guide-count">{{ total > 1 && (!onCard || phase === 'card') ? `${onCard ? total : k + 1} / ${total}` : '' }}</span>
        <slot v-if="onCard" name="buttons"></slot>
        <button v-else-if="!waiting" v-show="!waitState || byButton" class="guide-next" id="guide-next" data-track="guide-next" :disabled="holding && stepping" @click="next">{{ byButton && waitState ? t('Answer') : stop.wait?.answer ? t('Continue') + ' ▶' : playing || (stop.press && !pressed) || sequencing || backing ? t('Skip') + ' ⏭' : stepping ? t('Next') + ' ⏎' : stop.ask ? t('Next') + ' ▶' : stop.next ? t('Continue') + ' ▶' : t('Understood') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .tutorial-guide { position: fixed; left: 0; right: 0; bottom: 0; z-index: 3300; }
  .guide-dark { position: fixed; left: 0; top: 0; pointer-events: none; }
  .guide-hole { transition: x 0.45s ease, y 0.45s ease, width 0.45s ease, height 0.45s ease; }
  .guide-frame { fill: none; stroke: #ff9800; stroke-width: 3; }
  .guide-mark { fill: none; stroke: #ff9800; stroke-width: 2.5; stroke-dasharray: 6 3; }
  .guide-link { fill: none; stroke: #ff9800; stroke-width: 4; }
  .guide-arrow { stroke-width: 3; }
  .guide-box.thinking :deep([data-wait]) { visibility: hidden; }
  .guide-cursor { position: fixed; z-index: 2; pointer-events: none; transition: left 0.85s ease, top 0.85s ease; }
  .guide-cursor svg { display: block; position: relative; transform-origin: 5px 2px; transition: transform 0.12s; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.5)); margin: -2px 0 0 -7px; }
  .guide-cursor.down svg { transform: scale(0.8); }
  .guide-ripple { position: absolute; left: -24px; top: -24px; width: 48px; height: 48px; border-radius: 50%; border: 4px solid #ff9800; box-sizing: border-box; opacity: 0; }
  .guide-cursor.down .guide-ripple { animation: guide-ripple 0.5s ease-out; }
  @keyframes guide-ripple { from { opacity: 1; transform: scale(0.3); } to { opacity: 0; transform: scale(1.7); } }
  .guide-menu { position: fixed; box-sizing: border-box; background: white; color: #222; border: 1px solid #555; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4); font-size: 1rem; }
  .guide-menu > div { padding: 3px 8px; }
  .guide-menu > .now { background: #1a4fb3; color: white; }
  .guide-pick {
    position: fixed; padding: 0; margin: 0; background: transparent; border: 2px solid transparent;
    border-radius: 4px; cursor: pointer; box-sizing: border-box;
  }
  .guide-pick:hover:not(:disabled), .guide-pick:focus-visible { border-color: #1a4fb3; background: rgba(26, 79, 179, 0.15); outline: none; }
  .guide-pick.right:disabled { border-color: #2e7d32; background: rgba(46, 125, 50, 0.25); }
  .guide-pick.wrong:not(:disabled) { border-color: #c62828; background: rgba(198, 40, 40, 0.15); }
  .guide-box {
    position: fixed; width: min(480px, calc(100vw - 24px)); max-height: calc(100vh - 90px); overflow-y: auto;
    box-sizing: border-box; background: white; color: #222; text-align: left;
    border: 3px solid #ff9800; border-radius: 10px; padding: 14px 18px; font-size: 1.25rem; line-height: 1.4;
    box-shadow: 0 10px 36px rgba(0, 0, 0, 0.5);
  }
  .guide-box :deep(.guide-new) { color: #c62828; }
  .guide-box :deep(.guide-flash) { animation: guide-flash 1.2s ease-out; border-radius: 4px; }
  @keyframes guide-flash { 0%, 35% { background: #fff176; box-shadow: 0 0 0 3px #fff176; } 100% { background: transparent; box-shadow: 0 0 0 3px transparent; } }
  .guide-box.wide { width: min(760px, calc(100vw - 24px)); }
  .guide-box :deep(p) { margin: 0 0 8px; }
  .guide-box :deep(.guide-table) { border-collapse: collapse; font-size: 0.8em; line-height: 1.3; margin: 2px 0 8px; width: 100%; }
  .guide-box :deep(.guide-table th), .guide-box :deep(.guide-table td) { padding: 3px 8px; text-align: left; vertical-align: top; border-bottom: 1px solid #e3e3e3; }
  .guide-box :deep(.guide-table th) { color: #1a4fb3; border-bottom: 2px solid #c5d3ec; }
  .guide-box :deep(.guide-table td:first-child) { font-weight: 600; }
  .guide-title { font-weight: 700; color: #1a4fb3; margin-bottom: 6px; }
  .guide-box:focus { outline: none; }
  .guide-intro { font-weight: 600; margin-bottom: 6px; }
  .guide-question { margin-top: 6px; padding-top: 8px; border-top: 1px solid #ddd; }
  .guide-box :deep(.asm) {
    display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: center; margin: 6px 0 10px;
    padding: 8px 10px; background: #f3f6fb; border-radius: 6px; font-size: 1.1rem;
  }
  .guide-box :deep(code) { font-family: Consolas, monospace; white-space: nowrap; }
  /* a variable of the program in a text: <code class="var">b</code> */
  .guide-box :deep(code.var) { background: #e3eaf5; padding: 0 4px; border-radius: 3px; font-weight: 600; }
  .guide-reply { margin-top: 8px; padding: 6px 10px; border-radius: 6px; font-size: 1.1rem; }
  .guide-reply.right { background: #e6f4e7; color: #1b5e20; }
  .guide-reply.wrong { background: #fdecea; color: #8e1b1b; }
  .guide-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; min-height: 2.2em; }
  .guide-count { flex: 1 1 auto; color: #666; font-size: 0.9rem; }
  /* (with the text of the page smaller than normal, A−, the box keeps the normal print: cardFit.undoSmaller) */
  .guide-box > * { zoom: var(--guide-print, 1); }
  /* the choices and the buttons of a card (they come in the slots) */
  .guide-box :deep(.guide-choices) { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin: 16px 0 8px; }
  .guide-box :deep(.guide-choice) {
    flex: 1 1 0; padding: 10px 14px; font-size: 1.25rem; font-weight: 600; white-space: nowrap; cursor: pointer;
    border: 2px solid #1a4fb3; border-radius: 6px; background: #f4f8ff; color: #1a4fb3;
  }
  .guide-box :deep(.guide-choice:hover:not(:disabled)) { background: #dbe7fd; }
  .guide-box :deep(.guide-choice.chosen) { background: #1a4fb3; color: white; }
  .guide-box :deep(.guide-choice:disabled) { cursor: default; }
  .guide-box :deep(.guide-choice:disabled:not(.chosen)) { opacity: 0.5; }
  .guide-box :deep(.guide-choice:focus-visible) { outline: 3px solid #ff9800; outline-offset: 2px; }
  .guide-box :deep(.guide-done) { margin-top: 10px; }
  .guide-box :deep(#tutorial-choice-reply) { display: block; text-align: center; font-size: 1.3em; }
  .guide-box :deep(ul) { margin: 0 0 8px; padding-left: 1.2em; }
  .guide-box :deep(.guide-again) { display: block; margin: 10px auto 0; background: none; border: none; padding: 4px 0; font-size: 1.05rem; color: #1a4fb3; cursor: pointer; text-decoration: underline; }
  .guide-back {
    background: white; color: #1a4fb3; border: 1.5px solid #9db8e8; border-radius: 6px; padding: 7px 14px; font-size: 1.1rem; cursor: pointer;
  }
  .guide-back:hover { background: #f0f5ff; }
  .guide-back:focus-visible { outline: 3px solid #ff9800; outline-offset: 2px; }
  .guide-box :deep(.guide-next:disabled) { background: #cfd8dc; color: #607d8b; cursor: default; }
  .guide-next, .guide-box :deep(.guide-next) {
    background: #1a4fb3; color: white; border: none; border-radius: 6px; padding: 8px 18px; font-size: 1.1rem;
    font-weight: 600; cursor: pointer;
  }
  .guide-next:hover, .guide-box :deep(.guide-next:hover:not(:disabled)) { background: #153f8f; }
  .guide-next:focus-visible, .guide-box :deep(.guide-next:focus-visible) { outline: 3px solid #ff9800; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .guide-hole, .guide-cursor { transition: none; } }
</style>
