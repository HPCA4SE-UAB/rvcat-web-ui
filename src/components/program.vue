<script setup>
  import { t, localized, fmtNum } from '@/i18n'
  import { ref, onMounted, onUnmounted, nextTick, inject, reactive, watch, computed } from "vue"
  import HelpComponent                                     from '@/components/helpComponent.vue'
  import ProgramSource                                     from '@/components/ProgramSource.vue'
  import { instrLines }                                    from '@/programSource'
  import { uploadJSON, initResource, saveToLocalStorage, removeFromLocalStorage,
           updateProcess, MAX_LOGICAL_ELEMENT_COUNT, MAX_REP_INSTRUCTIONS, maxRepetitions,
           normalizeProgramDefaults, isExecutable, usageColor }                                     from '@/common'
  import { replaceProgram }                                       from '@/resourceFields'
  import { checkDeclarations }                                      from '@/instructionText'
  import { conditionalDepth }                                     from '@/branches'
  import { flowOf, flowStripWidth, programStride, foldKey, foldedRows }                from '@/controlFlow'
  import FlowOverlay                                              from '@/components/FlowOverlay.vue'
  import { instructionSummary }                                   from '@/instructionSummary'
  import { programDraftFrom }                                         from '@/editDrafts'
  import { uiLocked }             from '@/authorMode'
  import { chainMarks }           from '@/chainMarks'
  const simState = inject('simulationState');

  // ---- Lessons: only the programs of the lesson (and those saved during it), and its locks ----
  const visiblePrograms = computed(() => simState.lesson
    ? [...simState.lesson.programs, ...(simState.lesson.extraPrograms ?? [])]
    : programOptions.availablePrograms)
  const locked = (what) => uiLocked(simState.lesson, what, simState.lessonAllow ?? [])
  // a card of the lesson can fix the program, N or Rep while it is shown ("lock")
  const cardLocked = (what) => !!simState.lesson && (simState.lessonLock ?? []).includes(what)
  const lockTitle = computed(() => t('Fixed by the lesson in this card'))
  const nLimits = computed(() => {
    const n = simState.lesson?.locks?.N
    if (!n || (simState.lessonAllow ?? []).includes('N')) return null
    return n.fixed ? { min: n.fixed, max: n.fixed } : { min: n.min ?? 1, max: n.max ?? MAX_LOGICAL_ELEMENT_COUNT }
  })

  const props = defineProps({
    activeView: String
  })

  // Relation source code <-> instructions (cLine): lines pointed in the source, or the lines of the
  // instruction pointed in the table
  const cHover = reactive({ from: null, lines: [] })
  const hoverSource = (lines) => Object.assign(cHover, { from: lines.length ? 'source' : null, lines })
  const hoverRow = (inst) => {
    const lines = instrLines(inst)
    Object.assign(cHover, { from: lines.length ? 'row' : null, lines })
  }
  const leaveRow = () => { if (cHover.from === 'row') Object.assign(cHover, { from: null, lines: [] }) }
  const cLinked = (inst) => cHover.from === 'source' && instrLines(inst).some(n => cHover.lines.includes(n))
  // the instruction of the access shown by the Cache panel (simState.cacheTraceInstr)
  const cacheAccessClass = (index) => {
    const c = simState.cacheTraceInstr
    return c && c.index === index ? { [c.next ? 'ct-access-next' : 'ct-access']: true } : {}
  }
  const markedLines = computed(() => cHover.from === 'row' ? cHover.lines : [])
  // how each program was compiled (sourceNote): tooltip of its name in the list
  const programNote = (name) => {
    try { return localized(JSON.parse(localStorage.getItem(`program.${name}`))?.sourceNote) || '' } catch { return '' }
  }

// ============================================================================
// Program options & localStorage
// ============================================================================

  const STORAGE_KEY = 'programOptions'

  const MAX_N = MAX_LOGICAL_ELEMENT_COUNT

  const defaultOptions = {
    currentProgram:    '',
    availablePrograms: [],
    N:                 100,
    rep:               1,   // repetitions of the loop (calls of the function), from the program
    stride:            1,
    show:              0  // 0: type/operation/size, 1: latency/ports
 }

  const programOptions = reactive(defaultOptions)

  const loadOptions = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        Object.assign(programOptions, JSON.parse(saved))
        if (![0, 1].includes(programOptions.show)) programOptions.show = 0   // old views (operands, memory)
        console.log('📄load options')
      }
      else {
        saveOptions() // Save defaults if no options were saved before
        console.log('📄default load options')
      }
    } catch (error) {
      console.error('📄❌ Failed to load:', error)
    }
  }

  const saveOptions = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(programOptions))
    } catch (error) {
      console.error('📄❌ Failed to save:', error)
    }
  }

// ============================================================================
// WATCHES: program, globalStat  HANDLERS: setProgram, showProgram
// ============================================================================
 const ADD_NEW_OPTION = '_add_new_'

  // Watch for program changes
  watch(() => programOptions.currentProgram, (newProgram, oldProgram) => {
    if (newProgram === ADD_NEW_OPTION)
      return uploadProgram(oldProgram)

    console.log(`📄✅ Program changed from "${oldProgram}" to "${newProgram}"`);
    saveOptions()
    if (newProgram && simState.state > 1)
      reloadProgram(true)
  })

  watch( () => [programOptions.show],
    () => { saveOptions() }
  )

  // N limited by the lesson (fixed, or a range)
  watch([() => programOptions.N, nLimits], () => {
    const lim = nLimits.value
    if (lim && (programOptions.N < lim.min || programOptions.N > lim.max))
      programOptions.N = Math.min(Math.max(programOptions.N, lim.min), lim.max)
  })

  // Reload the current program (its stored version may have changed: lessons)
  // (one that is no longer stored, of a lesson that ended, is replaced at once by the caller)
  watch(() => simState.reloadNonce, () => {
    if (simState.state > 1 && localStorage.getItem(`program.${programOptions.currentProgram}`)) reloadProgram(true)
  })

  // A program saved in the program editor is added to the list and selected
  watch(() => simState.programSaved?.nonce, () => {
    const name = simState.programSaved?.name
    if (!name) return
    if (!programOptions.availablePrograms.includes(name)) programOptions.availablePrograms.push(name)
    if (simState.lesson && !visiblePrograms.value.includes(name))
      simState.lesson.extraPrograms = [...(simState.lesson.extraPrograms ?? []), name]
    if (programOptions.currentProgram === name) reloadProgram(true)
    else programOptions.currentProgram = name
  })

  watch( () => programOptions.N, (newN, oldN) => {
    if (newN !== oldN) {
      console.log('📄🔄 N modified from', oldN, 'to', newN);
      inputValue.value = newN ?? '';
      isInvalid.value  = false;
      programOptions.N = programOptions.N - (programOptions.N % programOptions.stride);
      if (!programOptions.N) programOptions.N = programOptions.stride;
      simState.simulatedProcess.iters = programOptions.N / programOptions.stride
      saveOptions()
    }
  })

  watch( () => simState.state, (newValue, oldValue) => {
      if (newValue === 2 && oldValue !== 2) {
        initProgram()
      }
    }
  )

  watch( () => simState.simulatedProcess, () => {
      if (simState.state > 2) {
        console.log('📄🔄 Refreshing program latencies & ports on simulated process');
        updateProcess(simState.simulatedProcess) // recompute instruction latencies & ports
      }
    },
    { deep: true, immediate: false }
  )

// ============================================================================
// LIFECYCLE:  Mount/unMount
// ============================================================================

  onMounted(() => {
    loadOptions()
    console.log('📄🎯 Program Component mounted')
  });

  onUnmounted(() => {
    console.log('📄👋 Program Component unmounted')
  });

// ============================================================================
// PROGRAM ACTIONS: load, edit, remove, toggle latency/ports, upload
// ============================================================================

  const initProgram = async () => {
    const savedProgram = programOptions.currentProgram
    await initResource('program', programOptions, 'currentProgram', 'availablePrograms')
    if (savedProgram === programOptions.currentProgram)
      reloadProgram()   // On initialization, if currentProgram not modified, force program reloading
  };

  // A program may store its own N (algorithmic operations): it becomes the current N when the
  // program is selected or uploaded (not when the page is reloaded, which keeps the last N)
  function applyProgramN(data) {
    const n = Math.round(Number(data?.N))
    if (Number.isFinite(n) && n >= 1) programOptions.N = Math.min(n, MAX_N)
    programOptions.rep = Math.max(1, Math.round(Number(data?.rep) || 1))
  }

  // Repetitions of the loop: at most MAX_REP_INSTRUCTIONS simulated instructions in all
  // the block of instructions after each call of the loop (rows after the loop body)
  const epilogue  = computed(() => simState.simulatedProcess?.epilogue ?? [])
  const summaryOptions = computed(() => ({ executable: isExecutable(simState.simulatedProcess),
                                           repStrides: simState.simulatedProcess?.repStrides ?? {},
                                           predictor: !simState.lesson?.hidden?.includes('branchPrediction') }))
  const bodyCount = computed(() => simState.simulatedProcess?.instruction_list?.length ?? 0)
  const maxRep = computed(() => {
    const iters = programOptions.N / (programOptions.stride || 1)
    return maxRepetitions(iters, bodyCount.value, epilogue.value.length)
  })
  const repModel = computed({
    get: () => programOptions.rep ?? 1,
    set: (value) => {
      const r = Math.round(Number(value))
      programOptions.rep = Number.isFinite(r) ? Math.min(Math.max(r, 1), maxRep.value) : 1
    },
  })
  function syncRep() {
    if (programOptions.rep > maxRep.value) programOptions.rep = maxRep.value
    simState.simulatedProcess.rep = programOptions.rep ?? 1
  }
  watch(() => programOptions.rep, () => { syncRep(); saveOptions() })
  watch(maxRep, syncRep)

  // The program replaces the previous one in the simulated process: every field is written, the ones
  // that the file does not have with their empty value (nothing of the previous program is left)
  function setSimulatedProgram(data) {
    replaceProgram(simState.simulatedProcess, normalizeProgramDefaults(data))
  }

  const reloadProgram = async (useProgramN = false) => { // reload program data from localStorage to simState.simulatedProcess, and trigger next initialization step if we are in the right state
    console.log('📄🔄 Reloading program with:', programOptions.currentProgram);
    try {
      const jsonString = localStorage.getItem(`program.${programOptions.currentProgram}`)
      const data       = JSON.parse(jsonString)
      setSimulatedProgram(data)
      if (useProgramN) applyProgramN(data)
      programOptions.stride = programStride(simState.simulatedProcess.instruction_list)
      console.log('📄✅ Program reloaded. STRIDE:', programOptions.stride)
      programOptions.N = programOptions.N - (programOptions.N % programOptions.stride);
      if (!programOptions.N) programOptions.N = programOptions.stride;
      simState.simulatedProcess.iters = programOptions.N / programOptions.stride
      syncRep()
      if (simState.state == 2) {  // This is an initialization step
        simState.state = 3;       // Change to next initialization step
        console.log('📄✅ Initialization step (3): program loaded')
      }
    } catch (error) {
      console.error('📄❌ Failed to set program:', error)
    }
  }

  // The highlights asked by the timeline (the instruction pointed, its dependences, its latency or
  // ports, the perf view) are shown when the pointer rests on a cell: moving it across the timeline
  // does not make the rows of the table flicker
  const tl = reactive({ idx: -1, dep: null, prog: null, view: null })
  let settleTimer = null
  watch(() => [simState.instrHighlightedIdx, simState.dependenceHighlight, simState.programHighlight, simState.programViewOverride],
    ([idx, dep, prog, view]) => {
      clearTimeout(settleTimer)
      if (simState.highlightNoDelay) Object.assign(tl, { idx, dep, prog, view })      // a deliberate step
      else settleTimer = setTimeout(() => Object.assign(tl, { idx, dep, prog, view }), 300)
    })
  onUnmounted(() => clearTimeout(settleTimer))

  // View of the table: the one chosen (type | perf), or perf while the timeline highlights the
  // latency or the ports of an instruction (simState.programViewOverride)
  // "INT.ARITH.word", as the operations of the processor ("BRANCH" has neither operation nor size)
  const operationName = (inst) => [inst.type, inst.oper, inst.size].filter(Boolean).join('.')
  const shownView = computed(() => tl.view === 'perf' ? 1 : programOptions.show)
  // type / perf: the button also releases the cell pinned in the timeline that asked for the perf view
  function chooseView(v) {
    if (v === 0 && tl.view === 'perf') {
      simState.timelineReleaseNonce = Date.now()
      simState.programViewOverride = null
      tl.view = null
    }
    programOptions.show = v
  }

  // instructions inside conditional blocks ("if c skip k"): indented
  const blockDepth = computed(() => conditionalDepth(simState.simulatedProcess?.instruction_list ?? []))

  // A program with labels (controlFlow.js): its loops and basic blocks, the ones folded,
  // and the rows of the table: an instruction, or a folded loop or block
  const flow = computed(() => flowOf(simState.simulatedProcess?.instruction_list))
  const foldedParts = ref(new Set())
  watch(() => simState.simulatedProcess?.name, () => { foldedParts.value = new Set() })
  function toggleFold(part) {
    const now = new Set(foldedParts.value), key = foldKey(part)
    if (!now.delete(key)) now.add(key)
    foldedParts.value = now
  }
  // the button "inner loop only": all the blocks out of the innermost loops, folded
  const outerBlocks = computed(() => (flow.value?.loops.length ? flow.value.blocks.filter(b => !b.inner) : []))
  const onlyInner = computed(() => outerBlocks.value.every(b => foldedParts.value.has(foldKey(b))))
  function toggleInner() {
    foldedParts.value = new Set(onlyInner.value ? [] : outerBlocks.value.map(foldKey))
  }
  const tableRows = computed(() => {
    const list = simState.simulatedProcess?.instruction_list ?? []
    return foldedRows(flow.value, list.length, foldedParts.value).map(r => ({ ...r, inst: list[r.index] }))
  })
  const instrTable = ref(null)
  const rowPointed = ref(-1)
  const stripWidth = computed(() => flow.value ? flowStripWidth(flow.value.loops) : 0)
  // (a folded row: the marks and the part of the critical path of all its instructions)
  const rowHas = (row, test) => {
    for (let i = row.index; i <= (row.fold?.last ?? row.index); i++) if (test(i)) return true
    return false
  }
  function rowPercentage(row) {
    if (!row.fold) return getCriticalPercentage(row.index)
    let sum = null
    for (let i = row.index; i <= row.fold.last; i++) {
      const p = getCriticalPercentage(i)
      if (p != null) sum = (sum ?? 0) + p
    }
    return sum
  }
  // the instruction where the branch pointed goes
  // (a folded block ends with it)
  const branchPointed = computed(() => {
    const fold = tableRows.value.find(r => r.index === rowPointed.value)?.fold
    return fold?.block ? fold.last : rowPointed.value
  })
  const isTarget = (index) => flow.value?.rows[branchPointed.value]?.to === index
  const foldTitle = (fold) => t(fold.block ? 'Unfold the block' : 'Unfold the loop') + '\n' +
    simState.simulatedProcess.instruction_list.slice(fold.first, fold.last + 1).map((i, k) => `${fold.first + k}: ${i.text}`).join('\n')

  // Text of an instruction in parts, to mark the variables of a data dependence shown in the
  // timeline (simState.dependenceHighlight): in the waiting instruction, the variables it reads
  // (right of "="); in an instruction it waits for, the variable it writes (left of "=")
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // the marks of a cyclic chain (the one of the card shown, or the one selected in the Static Analysis
  // panel): in each instruction of the chain, its input (red) and its output (blue)
  const chainMarksNow = computed(() => {
    const idx = simState.chainCard ?? simState.chainSelected
    return idx ? chainMarks(simState.simulatedProcess?.instruction_list ?? [], idx) : {}
  })
  function textParts(text, index) {
    const dep = tl.dep
    const chain = chainMarksNow.value[index]
    if (chain && !dep && text) {
      const eq = text.indexOf('=')
      const [left, right] = eq >= 0 && text[eq + 1] !== '=' ? [text.slice(0, eq + 1), text.slice(eq + 1)] : ['', text]
      const mark = (s, names, cls) => {
        if (!names.length) return [{ text: s }]
        const re = new RegExp(`\\b(${names.map(escapeRe).join('|')})\\b`, 'g')
        const parts = []
        let last = 0
        for (const m of s.matchAll(re)) {
          if (m.index > last) parts.push({ text: s.slice(last, m.index) })
          parts.push({ text: m[0], cls })
          last = m.index + m[0].length
        }
        if (last < s.length) parts.push({ text: s.slice(last) })
        return parts
      }
      return [...mark(left, chain.out ? [chain.out] : [], 'chain-out'), ...mark(right, chain.in, 'chain-in')]
    }
    const waiting  = dep && index === tl.idx
    const producer = dep?.producers?.includes(index)
    if (!dep || dep.kind === 'port' || (!waiting && !producer && !dep.consumers?.includes(index)) || !text) return [{ text }]   // (a port conflict: no variables)
    const eq = text.indexOf('=')
    const [left, right] = eq >= 0 && text[eq + 1] !== '=' ? [text.slice(0, eq + 1), text.slice(eq + 1)] : ['', text]
    const split = (s, names) => {
      if (!names.length) return [{ text: s }]
      const re = new RegExp(`\\b(${names.map(escapeRe).join('|')})\\b`, 'g')
      const parts = []
      let last = 0
      for (const m of s.matchAll(re)) {
        if (m.index > last) parts.push({ text: s.slice(last, m.index) })
        parts.push({ text: m[0], mark: true })
        last = m.index + m[0].length
      }
      if (last < s.length) parts.push({ text: s.slice(last) })
      return parts
    }
    const own = simState.simulatedProcess?.instruction_list?.[index]?.destin
    // the instruction pointed in the timeline gives its result (its own variable) to the consumers
    const highlighted = simState.simulatedProcess?.instruction_list?.[tl.idx]?.destin
    const consumer = dep.consumers?.includes(index) && highlighted
    return [...split(left, (producer || (waiting && dep.consumers?.length)) && own ? [own] : []),
            ...split(right, [...(waiting ? dep.vars : []), ...(consumer ? [highlighted] : [])])]
  }

  const emit = defineEmits(['requestSwitchFull'])

  function editProgram () { // switch to full-screen program editor, sending current program data for edition
    if (simState.simulatedProcess) {

      const cleanProgram = programDraftFrom(simState.simulatedProcess)
      localStorage.setItem('programTemp', JSON.stringify(cleanProgram));
      emit('requestSwitchFull', 'program')
      console.log('📄 Emit requestSwitchFull for program edition:')
    }
  }

  function removeProgram () {
    removeFromLocalStorage('program', programOptions.currentProgram, programOptions.availablePrograms)
    if ( programOptions.availablePrograms.length > 0)
      programOptions.currentProgram = programOptions.availablePrograms[0]
    else {
      programOptions.currentProgram = ''
      programOptions.availablePrograms = []
      alert(t('Removing all programs forces to load the original programs provided in the distribution'))
      initProgram()
    }
  }


  function portsMaskToString(mask) {
    const ports = []
    let   i     = 0
    while (mask > 0) {
      if (mask & 1)
        ports.push(`P${i}`)
      mask >>= 1
      i++
    }
    return ports.join(',')
  }

  const uploadProgram = async (oldProgram) => {
    try {
      const data = await uploadJSON(null, 'program', {
        logicalElementCount: programOptions.N
      })
      if (data) {

        const exists = programOptions.availablePrograms.includes(data.name)
        if (exists && !confirm(t('A program with the name "{name}" is already loaded. Do you want to overwrite it?', { name: data.name }))) {
          alert(t('Upload cancelled.'))
          programOptions.currentProgram = oldProgram
          return
        }
        saveToLocalStorage('program', data.name, data, programOptions.availablePrograms)
        programOptions.currentProgram = data.name;
        setSimulatedProgram(data)
        applyProgramN(data)
        const incoherent = checkDeclarations(data)
        if (incoherent.length)
          alert(t('The declarations of program "{name}" are not coherent with its instructions:', { name: data.name }) + '\n' +
                incoherent.map(m => `• ${m}`).join('\n'))
        programOptions.stride = programStride(simState.simulatedProcess.instruction_list)
        console.log('📄✅ Program uploaded. STRIDE:', programOptions.stride)
        programOptions.N = programOptions.N - (programOptions.N % programOptions.stride);
        if (!programOptions.N) programOptions.N = programOptions.stride;
        simState.simulatedProcess.iters = programOptions.N / programOptions.stride
        syncRep()
        return
      }
    } catch (error) {
      console.error('📄❌ Failed to upload program:', error)
    }
    programOptions.currentProgram = oldProgram
  }

  let iterControl = {
    lastTime:  0,
    direction: null, // 'up' | 'down'
    stepLevel: 0,    // 0:1, 1:10, 2:100, 3:1000
    streak:    0
  };

  const STEP_VALUES     = [1, 10, 100];
  const FAST_THRESHOLD  = 300;  // ms → considera "rápido"
  const RESET_THRESHOLD = 1200; // ms → reinicia velocidad

  function getStep(direction) {
    const now = Date.now();

    // Si pasa mucho tiempo → reset
    if (now - iterControl.lastTime > RESET_THRESHOLD) {
      iterControl.stepLevel = 0;
      iterControl.streak    = 0;
    }

    // Si cambia la dirección → reset parcial
    if (iterControl.direction !== direction) {
      iterControl.stepLevel = 0;
      iterControl.streak    = 0;
      iterControl.direction = direction;
    }

    // Si es rápido → aumentar racha
    if (now - iterControl.lastTime < FAST_THRESHOLD) {
      iterControl.streak++;
    } else {
      iterControl.streak = 0;
    }

    // Increase step level every 6 rapid repetitions
    if (iterControl.streak >= 6 && iterControl.stepLevel < STEP_VALUES.length - 1) {
      iterControl.stepLevel++;
      iterControl.streak = 0; // reset para siguiente escalado
    }

    iterControl.lastTime = now;

    return STEP_VALUES[iterControl.stepLevel];
  }

  function roundToStep(value, step, direction) {
    if (direction === 'up') {
      return Math.ceil(value / step) * step;
    } else {
      return Math.floor(value / step) * step;
    }
  }

  function increaseN() {
    const step   = getStep('up')
    const MaxN   = MAX_N - (MAX_N % programOptions.stride)
    let newValue = programOptions.N + step*programOptions.stride
    if (step > 1) newValue = roundToStep(newValue, step*programOptions.stride, 'up')
    programOptions.N = Math.min(newValue, MaxN)
  }

  function decreaseN() {
    let step = getStep('down')
    if (programOptions.N < step*programOptions.stride*2) {
      if (iterControl.stepLevel > 0) {
        iterControl.stepLevel--;
        iterControl.streak = -10000; // disable scaling
        step = STEP_VALUES[iterControl.stepLevel];
      }
    }
    let newValue = programOptions.N - step*programOptions.stride
    if (step > 1) newValue = roundToStep(newValue, step*programOptions.stride, 'down')
    programOptions.N = Math.max(newValue, programOptions.stride)
  }

// ============================================================================
// INPUT VALIDATION: iterations field
// ============================================================================

  const inputValue   = ref('');
  const isInvalid    = ref(false);
  // the field shows the current N (not only after N changes: otherwise the grey placeholder is shown)
  watch(() => programOptions.N, (n) => {
    if (document.activeElement?.id !== 'program-iterations') inputValue.value = n ?? ''
  }, { immediate: true })
  let   errorTimeout = null;

  const validateField = () => {
    const min = 1;
    const max = MAX_N;
    let rawValue = inputValue.value;

    if (errorTimeout) clearTimeout(errorTimeout);

    if (rawValue === '' || rawValue === null || rawValue === undefined) {
      const lastValidValue = programOptions.N;
      inputValue.value = lastValidValue ?? min;
      isInvalid.value = false;
      return;
    }

    let numValue = Number(rawValue);

    if (isNaN(numValue)) {
      const lastValidValue = programOptions.N;
      inputValue.value = lastValidValue ?? min;
      isInvalid.value = false;
      return;
    }

    if (numValue < min) {
      numValue = min;
      inputValue.value = numValue;
      showTemporaryError(t('The minimum value is {min}', { min }));
    } else if (numValue > max) {
      numValue = max;
      inputValue.value = numValue;
      showTemporaryError(t('The maximum value is {max}', { max }));
    }

    if (programOptions.N !== numValue) {
      programOptions.N = numValue;
    }
  }

  const showTemporaryError = (message) => {
    isInvalid.value = true;
    errorTimeout = setTimeout(() => {
      isInvalid.value = false;
    }, 2000);
    console.warn(message);
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      event.target.blur();
    }
  };

  const handleInput = (event) => {
    if (isInvalid.value) {
      isInvalid.value = false;
    }
    let value = event.target.value;
    if (value !== '' && !/^\d*$/.test(value)) {
      event.target.value = value.replace(/\D/g, '');
      inputValue.value = event.target.value;
    }
  };

/* ------------------------------------------------------------------
 * Button Support: press & hold
 * ------------------------------------------------------------------ */
  let holdTimeout = null;
  let holdInterval= null;

  function startHold(action) {
    const INITIAL_DELAY = 400;   // tiempo hasta que empieza la repetición
    const REPEAT_INTERVAL = 250; // velocidad de repetición

    action()    // first click

    // wait until repetition
    holdTimeout = setTimeout(() => {
      holdInterval = setInterval(() => {
        action();
      }, REPEAT_INTERVAL);
    }, INITIAL_DELAY);
  }

  function stopHold() {
    clearTimeout(holdTimeout);
    clearInterval(holdInterval);
  }

// ============================================================================
// Help support
// ============================================================================
  const showHelp     = ref(false);
  const helpPosition = ref({ top: '0%', left: '35%' });
  const helpIcon     = ref(null);

  function openHelp()  { nextTick(() => { showHelp.value = true }) }
  function closeHelp() { showHelp.value  = false }

  // The part of the critical path of an instruction: a translucent bar inside the cell of its text (as the
  // usage of the resources in the panel of the processor), and its value at the start of the tooltip
  const critOk = (p) => p != null && Number.isFinite(p)
  const critBarStyle = (p) => ({ width: `${Math.min(100, Math.max(0, p))}%`, '--usage': usageColor(p) })
  function critTitle(p, summary) {
    if (!critOk(p) || p < 1) return summary      // (below 1%, the bar is enough)
    const value = `${fmtNum(p, p < 10 && p > 0 ? 1 : 0)}%`
    const head = props.activeView === 'timelineComponent'
      ? t('{p} of the visible cycles of the critical path: the part attributed to this instruction (the bar).', { p: value })
      : t('{p} of the critical path: the part of the execution time attributed to this instruction, waiting for its data or for a resource (the bar).', { p: value })
    return `${head}\n${summary}`
  }

  // The compact timeline shows only some instructions: a check box for each one (in the first column)
  // (not with the critical path only: its rows are the ones of the path)
  const compactTimeline = computed(() => props.activeView === 'timelineComponent' && simState.timelineView === 'compact' && !simState.timelineCriticalOnly)
  const shownInTimeline = (i) => (simState.timelineShownNow ?? []).includes(i)
  function toggleShown(i, event) {
    const now = new Set(simState.timelineShown ?? simState.timelineShownNow ?? [])
    if (now.has(i)) now.delete(i)
    else now.add(i)
    if (!now.size) { event.target.checked = true; return }      // at least one instruction
    simState.timelineShown = [...now].sort((a, b) => a - b)
  }

  function getCriticalPercentage(index) {
    if (simState.lesson?.hidden?.includes('programCritical'))    // not explained yet by the lesson
      return null
    if (props.activeView === 'timelineComponent') {
      if (!simState.timelineCriticalPathEnabled)
        return null
      return simState.timelineCriticalPathPercentages?.[index]
    }
    if (props.activeView === 'simulationComponent') {
      // not while the lesson hides the simulation (results of a simulation not run in the lesson)
      if (['simulation', 'simulationPanel'].some(p => simState.lesson?.hidden?.includes(p))) return null
      return simState.executionResults?.critical_path?.instructions?.[index]?.percentage
    }
    return null
  }

</script>

<template>
  <div class="side-card" id="program-card">
    <div class="header">
      <div class="section-title-and-info">
        <span ref="helpIcon" class="info-icon" @click="openHelp" :title="t('Show help')"><img src="/img/info.png" class="info-img"></span>
        <span class="header-title">{{ t('Program') }}</span>
      </div>

      <div class="program-header">
        <select v-model="programOptions.currentProgram" class="form-select"
            id="programs-list" :disabled="cardLocked('program')"
            :title="cardLocked('program') ? lockTitle : t('Select Program')">
          <option value="" disabled>{{ t('Select') }}</option>
          <option v-for="program in visiblePrograms" :key="program" :value="program" :title="programNote(program)">
            {{ program }}
          </option>
           <option v-if="!locked('upload')" value="_add_new_">{{ t('Add new') }}</option>
        </select>
        <button v-if="!locked('programEditor')" class="blue-button small-btn" @click="editProgram"
            id="edit-program-button"
            :title="t('Edit current program')">
          ✎
        </button>
        <button v-if="!locked('remove')" class="blue-button small-btn" @click="removeProgram"
            id="remove-program-button"
            :title="t('Remove program from list (and local storage)')">
          🗑
        </button>
        <!-- Columns of the table: type, operation and size | latency and ports -->
        <span class="column-switch" id="show-instr-operands" role="radiogroup"
              :title="t('Columns of the table: type (type, operation, size) or perf (latency, ports). The tooltip of each instruction describes it')">
          <button :class="{ on: shownView === 0 }" role="radio" :aria-checked="shownView === 0"
                  @click="chooseView(0)">type</button>
          <button :class="{ on: shownView === 1 }" role="radio" :aria-checked="shownView === 1"
                  @click="chooseView(1)">perf</button>
        </span>
        <div class="iters-group">
          <span class="iters-label"
                :title="t('N = algorithmic operations (iterations of the original loop), 1 - {max}.', { max: MAX_N }) +
                        (programOptions.stride > 1
                          ? ' ' + t('Loop stride {s}: the loop runs N/{s} iterations.', { s: programOptions.stride })
                          : '')">
            N:
          </span>
          <input
            type=      "text"
            inputmode= "numeric"
            pattern=   "[0-9]*"
            :placeholder="100"
            v-model=  "inputValue"
            :disabled="(nLimits?.min === nLimits?.max && !!nLimits) || cardLocked('N')"
            @blur=    "validateField"
            @keypress="handleKeyPress"
            @input=   "handleInput"
            id=       "program-iterations"
            :class=   "{'invalid': isInvalid}"
            :title=   "`Rang: 1 - ${MAX_N}`"
          />
          <button
            class="blue-button small-btn" :disabled="cardLocked('N')"
            @mousedown="startHold(increaseN)"
            @mouseup="stopHold"
            @mouseleave="stopHold"
            @touchstart.prevent="startHold(increaseN)"
            @touchend="stopHold"
            :title="t('Increase N (press and hold for faster incrementing)')"
          >
            ▲
          </button>

          <button
            class="blue-button small-btn" :disabled="cardLocked('N')"
            @mousedown="startHold(decreaseN )"
            @mouseup="stopHold"
            @mouseleave="stopHold"
            @touchstart.prevent="startHold(decreaseN)"
            @touchend="stopHold"
            :title="t('Decrease N (press and hold for faster decrementing)')"
          >
            ▼
          </button>
          <span v-if="!flow" class="stride-label" id="program-loop-stride"
                :class="{ unrolled: programOptions.stride > 1 }"
                :title="t('S = loop stride = algorithmic operations per loop iteration (set in the program editor).') +
                        ' ' + t('The loop runs N/S = {n} iterations.', { n: fmtNum((programOptions.N / programOptions.stride)) }) +
                        (programOptions.stride > 1 ? ' ' + t('Each iteration does the work of {s} iterations of the original loop (unrolled or vectorized).', { s: programOptions.stride }) : '')">
            S={{ programOptions.stride }}
          </span>
          <span v-if="!flow" class="iters-label rep-part" id="program-rep-label"
                :title="t('Rep = repetitions of the whole loop (calls of the function, or iterations of an outer loop), 1 - {max}: the simulator runs Rep × N/S iterations, at most {limit} instructions in all.', { max: maxRep, limit: fmtNum(MAX_REP_INSTRUCTIONS) }) +
                        (simState.simulatedProcess?.epilogue?.length ? ' ' + t('After each repetition of the loop, the block of instructions below it.') : '')">
            Rep:
          </span>
          <input v-if="!flow" type="number" min="1" :max="maxRep" step="1" v-model.lazy.number="repModel"
                 class="rep-input rep-part" id="program-rep" :disabled="cardLocked('Rep')"
                 :title="cardLocked('Rep') ? lockTitle : t('Repetitions of the loop: calls of the function, or iterations of an outer loop (set in the program editor; here, for this session)')" />
        </div>
      </div>
    </div>

    <ProgramSource :process="simState.simulatedProcess" :marked="markedLines" @hover="hoverSource" />

    <section class="program-container">
      <div class="table-container">
        <table class="instructions-table" ref="instrTable" :class="{ 'with-labels': flow }">
          <thead>
            <tr>
              <th class="num-col" :title="t('Instruction Number')">#<button v-if="compactTimeline && simState.timelineShown" class="tl-auto" id="timeline-shown-auto"
                        @click="simState.timelineShown = null"
                        :title="t('Compact timeline: show again the instructions with at least 5% of the critical path')">auto</button></th>
              <th :colspan="flow ? 3 : 1" style="width: 600px;"> {{ t('Program') }}
                <button v-if="outerBlocks.length || foldedParts.size" class="tl-auto" id="program-fold-inner" @click="toggleInner"
                        :title="onlyInner ? t('Unfold all the blocks and loops')
                                          : t('Fold the basic blocks that are out of the innermost loops, where most of the time goes')">{{ onlyInner ? t('show all') : t('inner loop only') }}</button>
              </th>
              <th class="type-col" v-if="shownView === 0"  style="width: 150px;" :title="t('Type, operation and size of each instruction')">
                {{ t('Type') }}.{{ t('Oper') }}.{{ t('Size') }}
              </th>
              <th class="type-col" v-if="shownView === 1"  style="width: 100px;"> {{ t('Latency') }} </th>
              <th class="type-col ports-col" v-if="shownView === 1"  style="width: 200px;"> {{ t('Ports') }} </th>
          </tr>
          </thead>
          <tbody v-if="simState.simulatedProcess !== null">
            <tr
              v-for="{ inst, index, fold } in tableRows"
              :key="index"
              @mouseenter="hoverRow(inst); rowPointed = index" @mouseleave="leaveRow(); rowPointed = -1"
              :class="{ highlighted: rowHas({ index, fold }, i => i === tl.idx), 'c-linked': rowHas({ index, fold }, i => cLinked(simState.simulatedProcess.instruction_list[i])),
                        ...cacheAccessClass(fold && rowHas({ index, fold }, i => i === simState.cacheTraceInstr?.index) ? simState.cacheTraceInstr.index : index),
                        'flow-target': isTarget(index), 'flow-folded': !!fold,
                        'dep-producer': tl.dep?.kind !== 'port' && rowHas({ index, fold }, i => tl.dep?.producers?.includes(i)),
                        'dep-consumer': rowHas({ index, fold }, i => tl.dep?.consumers?.includes(i)),
                        'port-conflict': tl.dep?.kind === 'port' && rowHas({ index, fold }, i => tl.dep?.producers?.includes(i)) }"
              :data-instr="index" :data-flow="flow ? index : null"
            >
              <td class="num-cell" :title="t('Instruction Number')">
                <input v-if="compactTimeline" type="checkbox" class="tl-show" :checked="shownInTimeline(index)" @click.stop
                       @change="toggleShown(index, $event)" :title="t('Show this instruction in the compact timeline')">{{ fold ? `${index}–${fold.last}` : index }}
              </td>
              <template v-if="flow">
                <td class="flow-cell" :style="{ minWidth: `${stripWidth}px`, width: `${stripWidth}px` }"></td>
                <td class="label-cell">{{ inst.label }}</td>
              </template>
              <td v-if="fold" class="text-cell flow-fold-text" @click="toggleFold(fold)" :title="critTitle(rowPercentage({ index, fold }), foldTitle(fold))"
                  :class="{ 'crit-cell': critOk(rowPercentage({ index, fold })) }"
                  :style="{ paddingLeft: `${0.4 + 0.9 * (fold.block ? flow.rows[index].depth : 0)}em` }">
                <span v-if="critOk(rowPercentage({ index, fold }))" class="crit-bar" :style="critBarStyle(rowPercentage({ index, fold }))"></span>
                … {{ t('{n} instructions', { n: fold.last - index + 1 }) }}
              </td>
              <td v-else-if="flow" class="text-cell" :style="{ paddingLeft: `${0.4 + 0.9 * flow.rows[index].depth}em` }"
                  :class="{ 'crit-cell': critOk(getCriticalPercentage(index)) }"
                  :title="critTitle(getCriticalPercentage(index), instructionSummary(simState.simulatedProcess.instruction_list, index, summaryOptions))">
                <span v-if="critOk(getCriticalPercentage(index))" class="crit-bar" :style="critBarStyle(getCriticalPercentage(index))"></span>
                <span v-for="(part, k) in textParts(inst.text, index)" :key="k"
                      :class="part.cls ?? { 'dep-var': part.mark }">{{ part.text }}</span>
              </td>
              <td v-else :title="critTitle(getCriticalPercentage(index), instructionSummary(simState.simulatedProcess.instruction_list, index, summaryOptions) +
                          (blockDepth[index] ? ' ' + t('Conditional: skipped when the branch above is taken.') : ''))"
                  :class="{ 'conditional-instr': blockDepth[index] > 0, 'crit-cell': critOk(getCriticalPercentage(index)) }"
                  :style="blockDepth[index] ? { paddingLeft: `${1.4 * blockDepth[index]}em` } : null">
                <span v-if="critOk(getCriticalPercentage(index))" class="crit-bar" :style="critBarStyle(getCriticalPercentage(index))"></span>
                <span v-for="(part, k) in textParts(inst.text, index)" :key="k"
                      :class="part.cls ?? { 'dep-var': part.mark }">{{ part.text }}</span>
              </td>
              <td class="type-col oper-col" v-if="shownView === 0" :title="t('Type, operation and size of each instruction')">
                {{ fold ? '' : operationName(inst) }}
              </td>
              <td class="type-col" v-if="shownView === 1" :title="t('Instruction Latency')"
                  :class="{ 'cell-focus': [].concat(tl.prog?.field).includes('latency') && tl.prog.rows.includes(index) }">
                {{ fold ? '' : inst.latency }}
              </td>
              <td class="type-col ports-col" v-if="shownView === 1" :title="t('Available execution ports')"
                  :class="{ 'cell-focus': [].concat(tl.prog?.field).includes('ports') && tl.prog.rows.includes(index) }">
                {{ fold ? '' : portsMaskToString(inst.ports) }}
              </td>
            </tr>
            <!-- the end of a program with labels, when some branch goes to it -->
            <tr v-if="flow?.ends" class="flow-end" :class="{ 'flow-target': isTarget(flow.rows.length) }" :data-flow="flow.rows.length">
              <td></td><td></td><td class="label-cell">end</td><td class="text-cell">{{ t('(end of the program)') }}</td>
              <td v-for="k in (shownView === 0 ? 1 : 2)" :key="k" class="type-col"></td>
            </tr>
            <!-- the block of instructions executed after each call of the loop -->
            <template v-if="epilogue.length">
              <tr class="epilogue-separator">
                <td :colspan="shownView === 0 ? 3 : 4"
                    :title="t('These instructions run once after each repetition of the loop (Rep times): at the end of each call, or in each iteration of the outer loop')">
                  {{ t('After each repetition') }}{{ (programOptions.rep ?? 1) > 1 ? ` (×${programOptions.rep})` : '' }}
                </td>
              </tr>
              <tr v-for="(inst, j) in epilogue" :key="'e' + j" class="epilogue-row"
                  @mouseenter="hoverRow(inst)" @mouseleave="leaveRow"
                  :class="{ highlighted: bodyCount + j === tl.idx, 'c-linked': cLinked(inst), ...cacheAccessClass(bodyCount + j) }"
                  :data-instr="bodyCount + j">
                <td class="num-cell" :title="t('Instruction Number')"><input v-if="compactTimeline" type="checkbox" class="tl-show"
                    :checked="shownInTimeline(bodyCount + j)" @click.stop @change="toggleShown(bodyCount + j, $event)"
                    :title="t('Show this instruction in the compact timeline')">{{ bodyCount + j }}</td>
                <td :title="critTitle(getCriticalPercentage(bodyCount + j), instructionSummary(epilogue, j, { ...summaryOptions, after: true }))"
                    :class="{ 'crit-cell': critOk(getCriticalPercentage(bodyCount + j)) }"><span v-if="critOk(getCriticalPercentage(bodyCount + j))" class="crit-bar"
                    :style="critBarStyle(getCriticalPercentage(bodyCount + j))"></span>{{ inst.text }}</td>
                <td class="type-col oper-col" v-if="shownView === 0">{{ operationName(inst) }}</td>
                <td class="type-col" v-if="shownView === 1">{{ inst.latency }}</td>
                <td class="type-col ports-col" v-if="shownView === 1">{{ portsMaskToString(inst.ports) }}</td>
              </tr>
            </template>
          </tbody>
        </table>
        <FlowOverlay v-if="flow" :flow="flow" :rows="tableRows" :table="instrTable" :pointed="branchPointed" @toggle="toggleFold" />
      </div>
    </section>
  </div>

  <Teleport to="body">
    <HelpComponent v-if="showHelp" :position="helpPosition"
    :text="t('help.program')"
      :title="t('Program Description')"
    @close="closeHelp"  />
  </Teleport>
</template>

<style scoped>
  /* a program with labels: the strip of the arrows, the labels and the texts (aligned at the left) */
  .table-container { position: relative; }
  .instructions-table td.oper-col { text-align: left; white-space: nowrap; padding: 1px 8px; }
  .instructions-table th.num-col { width: 1%; white-space: nowrap; padding: 3px 2px; }
  .instructions-table td.num-cell { width: 1%; white-space: nowrap; padding: 1px 3px; font-size: 0.85rem; color: #555; }
  /* the part of the critical path: the cell filled from the left up to the percentage, as the usage of the
     resources in the panel of the processor (it multiplies what is below: the text is still readable) */
  .instructions-table td.crit-cell { position: relative; }
  .crit-bar {
    position: absolute; left: 0; bottom: 0; top: 0; box-sizing: border-box; pointer-events: none; mix-blend-mode: multiply;
    border-bottom: 3px solid var(--usage); border-right: 1px solid color-mix(in srgb, var(--usage) 55%, white);
    background: linear-gradient(to top, color-mix(in srgb, var(--usage) 36%, white), color-mix(in srgb, var(--usage) 11%, white));
  }
  .instructions-table.with-labels td.flow-cell, .instructions-table.with-labels td.label-cell { border-left: none; border-right: none; }
  .instructions-table.with-labels td.text-cell { text-align: left; border-left: none; white-space: nowrap; padding-right: 20px; width: 45%; }
  .instructions-table.with-labels td.label-cell { text-align: left; font-weight: 700; color: #1a4fb3; padding: 0 6px; white-space: nowrap; }
  .instructions-table.with-labels tbody td { padding-top: 2px; padding-bottom: 2px; }
  .instructions-table.with-labels th.type-col { width: auto !important; }
  .instructions-table tr.flow-target td { background: #ffe7b8; }
  .instructions-table td.flow-fold-text { font-style: italic; color: #555; background: #f4f4f8; cursor: pointer; }
  .instructions-table tr.flow-end td { color: #888; font-size: 0.85em; }
  /* the instructions that implement the line of source code pointed above the table */
  tr.c-linked td { background: #fff3c4; }
  tr.c-linked td:first-child { box-shadow: inset 3px 0 0 #e0a800; }
  /* the instructions a waiting instruction depends on (hovering a '.' cell of the timeline) */
  tr.dep-producer td { background: #e7f0fb; }
  tr.port-conflict td { background: #fff0e0; }
  tr.dep-consumer td { background: #e6f4e7; }
  /* a cyclic chain: the input of each instruction (red) and its output (blue) */
  .chain-in  { background: #fde0dc; color: #8e1b1b; border-radius: 3px; padding: 0 2px; font-weight: 700; }
  .chain-out { background: #dce8fb; color: #0d3c8c; border-radius: 3px; padding: 0 2px; font-weight: 700; }
  .dep-var { background: #cfe0f7; color: #0d47a1; border-radius: 3px; padding: 0 2px; font-weight: 600; }
  .instructions-table td.cell-focus { outline: 3px solid #e65100; outline-offset: -3px; background: #ffe0b2 !important; font-weight: 700; }
  .instructions-table td.conditional-instr { text-align: left; border-left: 3px dashed #9aa7b8; }

  /* type | perf: two options, the selected one filled */
  .tl-show { margin: 0 4px 0 0; vertical-align: middle; cursor: pointer; }
  .tl-auto {
    margin-left: 4px; padding: 0 4px; font-size: 0.75rem; border: 1px solid #7aa2e3;
    border-radius: 4px; background: white; color: #1a4fb3; cursor: pointer;
  }
  .column-switch {
    display:       inline-flex;
    border:        1px solid #7aa2e3;
    border-radius: 6px;
    overflow:      hidden;
    flex-shrink:   0;
  }
  .column-switch button {
    border:      none;
    background:  white;
    color:       #1a4fb3;
    font-weight: 600;
    font-size:   0.875rem;
    padding:     2px 7px;
    cursor:      pointer;
  }
  .column-switch button.on { background: #1a4fb3; color: white; }
  #programs-list { width: auto; min-width: 7rem; flex: 1 1 7rem; margin-bottom: 0; }
  .program-container {
    overflow:      auto;
    scroll-behavior: smooth;
    margin-top:    0px;
    background:    #f0f0f0;
    padding:       0px;
    font-size:     1rem;
    border-radius: 10px;
  }

  ::-webkit-scrollbar {
    width: 5px;
  }

  .program-header {
    display: flex;
    align-items: center;
    gap: 3px 6px;
    flex: 1;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .table-container {
     width:          auto;
     max-width:      100%;
     overflow-x:     auto;
     overflow-y:     auto;
     padding-bottom: 37px; /* move container and see it completely */
     border:         1px solid #ddd;
     border-radius:  5px;
     margin-right:   2px;
  }

  .instructions-table {
    width:           100%;
    border-collapse: collapse;
    font-size:       0.875rem;
    padding-bottom: 30px; /* permite mover el contenedor y verlo completo */
  }
  .instructions-table thead {
    position:   sticky;
    top:        0;
    background: #007acc;
    color:      white;
    z-index:    1;
  }
  .instructions-table th {
    padding:     3px 3px;
    text-align:  center;
    font-weight: bold;
    border:      1px solid #005a9e;
  }
  .instructions-table td {
    padding:        1px;
    border:         1px solid #ddd;
    vertical-align: middle;
    text-align:     center;
    font-size:      1rem;
  }
  .instructions-table tbody tr:nth-child(even) {
    background: #f9f9f9;
  }
  .instructions-table tbody tr:hover {
    background: #e8f4fd;
  }

  .action-btn {
    padding:       1px 4px;
    margin:        0 1px;
    border:        1px solid #ccc;
    background:    white;
    border-radius: 8px;
    cursor:        pointer;
    font-size:     1rem;
  }
  .action-btn:hover:not(:disabled) {
    background:   #e8f4fd;
    border-color: #007acc;
  }
  .action-btn:disabled {
    opacity: 0.5;
    cursor:  not-allowed;
  }
  .action-btn.delete {
    color:   #d32f2f;
  }
  .action-btn.delete:hover:not(:disabled) {
    background:   #ffebee;
    border-color: #d32f2f;
  }
  .form-select {
    width:            100%;
    padding:          1px 1px;
    margin-bottom:    2px;
    border:           2px solid #ddd;
    border-radius:    6px;
    font-size:        1rem;
    background-color: white;
    transition:       border-color 0.3s;
  }
  .form-select:focus {
    outline:      none;
    border-color: #4a6cf7;
  }
  .form-select option[value="_add_new_"] {
    color:            #4a6cf7;
    font-weight:      bold;
    background-color: #f0f5ff;
  }

  /* the instruction of the access shown by the Cache panel (faint: the next one, at access 0) */
  .ct-access td { background-color: #dbe7fb; }
  .ct-access { outline: 2px solid #1a4fb3; outline-offset: -2px; }
  .ct-access-next td { background-color: #eef3fc; }
  .ct-access-next { outline: 1px dashed #7aa2e3; outline-offset: -1px; }
  .highlighted {
    background-color: rgba(255, 0, 0, 0.15);
    transition:       background-color 0.05s linear;
    outline:          2px solid red;
  }
  tr:hover {
    background-color: rgba(0,0,0,0.05);
  }

  .iters-group .iters-label {
    white-space: nowrap;
  }

  .rep-input { width: 3.6em; margin-left: 2px; }
  .iters-label.rep-part { margin-left: 8px; }
  .epilogue-separator td { background: #eef3fb; color: #3b6fb6; font-style: italic; font-size: 0.9em; text-align: left; }
  .epilogue-row td { border-top-style: dashed; }
  .stride-label {
    margin-left: 0.4em;
    white-space: nowrap;
    color:       #555;
    font-size:   0.875rem;
  }
  .stride-label.unrolled {
    color:       #1a4fb3;
    font-weight: 600;
  }

  .iters-group input {
    width:         60px;
    border:        1px solid #ccc;
    border-radius: 4px;
    text-align:    center;
    transition:    all 0.2s ease;
  }

  .iters-group input:focus {
    outline:       none;
    border-color: #4a90e2;
    box-shadow:    0 0 0 2px rgba(74, 144, 226, 0.2);
  }

  .iters-group input.invalid {
    border-color: #ff4444;
    background-color: #fff0f0;
  }

</style>
