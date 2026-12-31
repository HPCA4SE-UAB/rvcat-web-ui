<script setup>
  import { t, localized } from '@/i18n'
  import { cardNumbers } from '@/cardNumbers'
  // Lessons: menu (load a lesson file, start, export a self-contained copy, remove), the bar of
  // the lesson in progress (student, tasks, completion code, exit) and their dialogs.
  import { ref, computed, inject, watch, nextTick, onMounted } from 'vue'
  import { onClickOutside, onKeyStroke } from '@vueuse/core'
  import { validateLesson, normalizeLocks, lessonResources, exportLesson, lessonTasks,
           completionCode, validStudentId, normalizeId } from '@/lessons'
  import { createActionRunner }                         from '@/tutorialActions'
  import { clearSnapshot }                              from '@/tutorialActions'
  import { storedState, resetForLesson, restoreAfterLesson, lessonResource } from '@/lessonReset'
  import { processorDraftFrom, processorSignature }     from '@/editDrafts'
  import { downloadJSON, RVCAT_VERSION }                from '@/common'
  import { authorMode }                                 from '@/authorMode'
  import { lessonLog, startLog, stopLog, downloadLog, logSummary, currentLog, record as logRecord } from '@/lessonLog'
  import { textScale }                                  from '@/textScale'
  import { STUDENTS }                                   from '@/distribution'
  import LessonLogAnalysis                              from '@/components/LessonLogAnalysis.vue'
  import LessonReplayBar                                from '@/components/LessonReplayBar.vue'
  import { replay }                                     from '@/lessonReplay'
  import { locale }                                     from '@/i18n'

  const simState = inject('simulationState')
  const props = defineProps({ activeView: { type: String, default: 'simulationComponent' } })
  const emit  = defineEmits(['requestSwitchPanel'])

  const INDEX_KEY   = 'lessonIndex'
  const SESSION_KEY = 'lessonSession'
  const lessonKey   = (id) => `lesson.${id}`
  const progressKey = (id, student) => `lessonProgress.${id}.${normalizeId(student)}`

  const read  = (key) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch (e) { console.error('📘❌', e) } }

  // resources stored by RVCAT: program.NAME, processor.NAME, tutorial.NAME
  // (the version of RVCAT, also when the user has changed its copy)
  const storage = { get: (type, name) => lessonResource(type, name, read) }

  const lessons   = ref(read(INDEX_KEY) ?? [])        // [{ id, title, description }]
  const showMenu  = ref(false)
  // the list of lessons closes, like the other lists, with a click outside it or with Esc
  const menuAnchor = ref(null)
  onClickOutside(menuAnchor, () => { showMenu.value = false })
  onKeyStroke('Escape', () => { showMenu.value = false })
  const message   = ref('')
  const fileInput = ref(null)
  const DEFAULT_N = 100                        // N of a lesson that gives none (nor its program)
  const sleep = (ms) => new Promise(r => setTimeout(r, ms))

  const runActions = createActionRunner({ simState, switchPanel: (name) => emit('requestSwitchPanel', name) })

// ---- Loading, exporting and removing lessons ----
  function pickFile() { message.value = ''; fileInput.value?.click() }

  async function loadFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    let lesson
    try { lesson = JSON.parse(await file.text()) } catch { message.value = t('{f} is not a JSON file', { f: file.name }); return }
    const errors = validateLesson(lesson)
    const missing = errors.length ? [] : lessonResources(lesson, storage).missing
    if (errors.length || missing.length) {
      message.value = [...errors, ...missing.map(m => t('{m} is not in this RVCAT (embed it in the lesson)', { m }))].join('; ')
      return
    }
    write(lessonKey(lesson.lesson), lesson)
    lessons.value = [...lessons.value.filter(l => l.id !== lesson.lesson),
                     { id: lesson.lesson, title: lesson.title, description: lesson.description ?? '' }]
    write(INDEX_KEY, lessons.value)
    message.value = t('Lesson "{title}" loaded', { title: localized(lesson.title) })
  }

  async function exportSelfContained(id) {
    try {
      await downloadJSON(exportLesson(read(lessonKey(id)), storage), `${id}`, 'lesson')
    } catch (e) { message.value = e.message }
  }

  function removeLesson(id) {
    localStorage.removeItem(lessonKey(id))
    lessons.value = lessons.value.filter(l => l.id !== id)
    write(INDEX_KEY, lessons.value)
  }

// ---- Starting a lesson: the student writes the identifier assigned by the teacher ----
  const startingId = ref(null)                 // lesson waiting for the student identifier
  const studentId  = ref('')
  const startingLesson = computed(() => startingId.value ? read(lessonKey(startingId.value)) : null)
  const idLabel    = computed(() => localized(startingLesson.value?.completion?.idLabel) ?? t('Student ID'))
  const idError    = computed(() => {
    const c = startingLesson.value?.completion
    if (!c) return ''
    if (!studentId.value.trim()) return t('Write your {label}', { label: idLabel.value })
    return validStudentId(studentId.value, c.idPattern) ? '' : t('This is not a valid {label}', { label: idLabel.value })
  })

  function askStart(id) {
    showMenu.value = false
    startingId.value = id
    studentId.value = ''
    logImprove.value = false
    logResearch.value = false
  }
  // the record of the use of the lesson: voluntary (two consents: to improve the lesson, and also for
  // research in teaching, anonymously)
  // (in the students' distribution, only the lessons of "studentRecords" of index.json)
  const recordable = ref([])
  const canRecord = (id) => !STUDENTS || recordable.value.includes(id)
  const logImprove  = ref(false)
  const logResearch = ref(false)
  watch(logImprove, (on) => { if (!on) logResearch.value = false })
  function beginLog(lessonData, consent) {
    if (!consent?.improve || !canRecord(lessonData.id ?? lessonData.lesson)) return
    startLog({ id: lessonData.id ?? lessonData.lesson, version: lessonData.version }, consent,
             { rvcat: RVCAT_VERSION, language: locale.value, textScale: textScale.value })
  }

  async function confirmStart() {
    if (idError.value) return
    const id = startingId.value
    const label = idLabel.value                   // before closing the dialog (it depends on it)
    startingId.value = null
    const lesson = read(lessonKey(id))
    if (!lesson) return
    await startLesson(id, lesson.completion ? studentId.value.trim() : '', label,
                      logImprove.value && canRecord(id) ? { improve: true, research: !!logResearch.value } : null)
  }
  // start a lesson: for a student (with a record if consent is given), or for the replay of a record
  async function startLesson(id, student, label, consent, replayOf = null) {
    const lesson = read(lessonKey(id))
    if (!lesson) return
    const res = lessonResources(lesson, storage)
    if (res.missing.length) { message.value = t('Not found: {list}', { list: res.missing.join(', ') }); showMenu.value = true; return }

    // the programs and processors of the lesson replace the stored ones with the same name until it ends
    const backup = storedState(localStorage)
    const install = (type, name, data) => {
      const key = `${type}.${name}`
      if (!(key in backup)) backup[key] = localStorage.getItem(key)
      localStorage.setItem(key, JSON.stringify({ ...data, name: type === 'tutorial' ? data.name : name }))
    }
    for (const r of res.programs)   install('program', r.name, r.data)
    for (const r of res.processors) install('processor', r.name, r.data)
    const tutorialId = res.tutorial.name
    install('tutorial', tutorialId, res.tutorial.data)

    const snapshot = {
      program:   simState.simulatedProcess?.name ?? '',
      processor: simState.processorName ?? '',
      N:         document.querySelector('#program-iterations')?.value ?? '',
      rep:       simState.simulatedProcess?.rep ?? 1,
      settings:  { ...simState.simulationSettings },
      view:      props.activeView,
      columns:   document.querySelector('#show-instr-operands .on')?.textContent.trim() ?? 'type',
      processorConfig: processorDraftFrom(simState.simulatedProcess),
    }
    // everything starts with its default value (the list: src/lessonReset.js); the cards change it
    simState.panelsOff = true
    await nextTick()
    resetForLesson(simState, localStorage)
    simState.lesson = {
      id, title: lesson.title, studentId: student, idLabel: label,
      programs:   res.programs.map(r => r.name),
      processors: res.processors.map(r => r.name),
      tutorial:   tutorialId,
      locks:      normalizeLocks(lesson.locks),
      tasks:      lessonTasks(res.tutorial.data),
      hidden:     [...(lesson.hidden ?? [])],
      initialHidden: [...(lesson.hidden ?? [])],
      done:       read(progressKey(id, student)) ?? {},
      extraPrograms: [],
      hasCompletion: !!lesson.completion && !replayOf,
      logConsent: consent,
      ...(replayOf ? { replay: replayOf } : {}),
    }
    Object.assign(simState.simulationSettings, simState.lesson.locks?.simulation ?? {})
    beginLog(lesson, simState.lesson.logConsent)
    if (consent?.improve && !replayOf) showCommentHint.value = true
    write(SESSION_KEY, { backup, snapshot })
    await nextTick()

    const start = lesson.start ?? {}
    const first = start.program ?? res.programs[0].name
    const startN = start.N ?? res.programs.find(r => r.name === first)?.data?.N ?? DEFAULT_N
    simState.reloadNonce = Date.now()             // stored versions may have been replaced
    await sleep(300)
    await runActions([
      `selectProcessor:${start.processor ?? res.processors[0].name}`,
      `selectProgram:${first}`,
      `setN:${startN}`,
      'programView:type',
    ])
    emit('requestSwitchPanel', 'simulationComponent')
    simState.panelsOff = false
    await nextTick()
    simState.lessonTutorial = { id: tutorialId, action: 'start', nonce: Date.now() }
  }

// ---- The lesson in progress ----
  const lesson    = computed(() => simState.lesson)
  const doneCount = computed(() => (lesson.value?.tasks ?? []).filter(t => lesson.value.done?.[t]?.done).length)
  // the help used in the questions (hint, show me how, solution), for the title of the progress
  const helpSummary = computed(() => {
    const entries = Object.values(lesson.value?.done ?? {}).map(d => d?.help).filter(Boolean)
    const n = (k) => entries.filter(h => h[k]).length
    return entries.length ? t('Help used: {h} hint(s), {s} "show me how", {x} solution(s)', { h: n('hint'), s: n('show'), x: n('solution') }) : ''
  })
  const completed = computed(() => !!lesson.value && doneCount.value === lesson.value.tasks.length)
  const code = computed(() => {
    if (!completed.value || !lesson.value.hasCompletion) return ''
    const secret = read(lessonKey(lesson.value.id))?.completion?.secret
    return secret ? completionCode(lesson.value.id, lesson.value.studentId, secret) : ''
  })
  const copied = ref(false)
  async function copyCode() {
    try { await navigator.clipboard.writeText(code.value); copied.value = true; setTimeout(() => { copied.value = false }, 1500) }
    catch { /* the code is shown anyway */ }
  }

  // the lesson and its progress survive a reload of the page
  watch(lesson, (l) => {
    if (!l) return
    const session = read(SESSION_KEY) ?? {}
    write(SESSION_KEY, { ...session, state: l })
    write(progressKey(l.id, l.studentId), l.done ?? {})
  }, { deep: true })

  // Lessons renamed (old id -> new id): the progress of each student and the lesson in progress move
  // to the new id, and the old lesson leaves the list
  const RENAMED = { 'L1-cache': 'L7-cache', 'L2-prefetch': 'L3-prefetch', 'L1-locality': 'L6-locality', 'L2-cache': 'L7-cache',
                    'L6-branches': 'L8-branches' }
  function migrateRenamedLessons() {
    try {
      const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      for (const key of keys) {
        const m = /^lessonProgress\.([^.]+)\.(.*)$/.exec(key ?? '')
        if (!m || !RENAMED[m[1]]) continue
        const moved = `lessonProgress.${RENAMED[m[1]]}.${m[2]}`
        if (localStorage.getItem(moved) === null) localStorage.setItem(moved, localStorage.getItem(key))
        localStorage.removeItem(key)
      }
      for (const old of Object.keys(RENAMED)) localStorage.removeItem(lessonKey(old))
      if (lessons.value.some(l => RENAMED[l.id])) {
        lessons.value = lessons.value.filter(l => !RENAMED[l.id])
        write(INDEX_KEY, lessons.value)
      }
      const session = read(SESSION_KEY)
      if (session?.state?.id && RENAMED[session.state.id]) {
        session.state.id = RENAMED[session.state.id]
        write(SESSION_KEY, session)
      }
    } catch (e) { console.warn('📘⚠️ Cannot migrate the renamed lessons', e) }
  }

  onMounted(() => {
    migrateRenamedLessons()
    const session = read(SESSION_KEY)
    if (session?.state && !simState.lesson) simState.lesson = session.state
    if (simState.lesson?.logConsent && !lessonLog.active)
      beginLog({ id: simState.lesson.id, version: read(lessonKey(simState.lesson.id))?.version }, simState.lesson.logConsent)
    loadDistributionLessons()
  })

// ---- Parts of the simulator hidden by the lesson: classes of the body (CSS below) ----
  watch(() => simState.lesson?.hidden ?? [], (hidden) => {
    const body = document.body.classList
    for (const c of [...body]) if (c.startsWith('lesson-hide-')) body.remove(c)
    for (const part of hidden) body.add(`lesson-hide-${part}`)
  }, { immediate: true, deep: true })

// ---- Lessons of the distribution (public/lesson, listed in index.json "lesson") ----
// They are always in the menu; the introductory one ("intro": true) starts by itself the first time
// the simulator is used, and after every new version (the local storage is cleared then)
  const INTRO_KEY = 'introLessonOffered'      // the version in which it was offered: offered again in a new one
  const introOffer = ref(null)          // { id, title, description }
  // A new version of the lesson in progress: its tutorial is updated (the student goes on at the
  // same card if it still exists; the state of the simulator is computed from the new file)
  function refreshLessonTutorial(lesson) {
    try {
      const res = lessonResources(lesson, storage)
      if (!res.tutorial?.embedded) return
      const data = JSON.stringify({ ...res.tutorial.data, name: res.tutorial.data.name })
      const key = `tutorial.${res.tutorial.name}`
      if (localStorage.getItem(key) !== data) localStorage.setItem(key, data)
      simState.lesson.initialHidden = [...(lesson.hidden ?? [])]
    } catch (e) { console.warn('📘⚠️ Cannot update the tutorial of the lesson', e) }
  }

  // A lesson that the distribution no longer lists leaves the menu (the browser keeps the lessons it
  // has seen): those of the last visit that are gone, and the lessons replaced before this was kept
  // (L0A-ooo and L0B-bounds, split into L1-ooo to L4-ports). The lesson in progress stays; the
  // progress of the students is kept. A lesson loaded from a file is not touched.
  const DIST_KEY = 'distributionLessons'
  const RETIRED  = ['L0A-ooo', 'L0B-bounds']
  function removeRetiredLessons(names) {
    const gone = new Set([...(read(DIST_KEY) ?? []), ...RETIRED].filter(id => !names.includes(id) && id !== simState.lesson?.id))
    if (lessons.value.some(l => gone.has(l.id))) {
      for (const id of gone) localStorage.removeItem(lessonKey(id))
      lessons.value = lessons.value.filter(l => !gone.has(l.id))
      write(INDEX_KEY, lessons.value)
    }
    write(DIST_KEY, names)
  }

  async function loadDistributionLessons() {
    let names = []
    try {
      const index = await (await fetch('./index.json')).json()
      names = index.lesson ?? []
      recordable.value = index.studentRecords ?? []
    } catch { return }
    removeRetiredLessons(names)
    for (const name of names) {
      try {
        const lesson = await (await fetch(`./lesson/${name}.json`)).json()
        if (validateLesson(lesson).length) { console.warn('📘⚠️ Invalid lesson', name, validateLesson(lesson)); continue }
        write(lessonKey(lesson.lesson), lesson)
        if (simState.lesson?.id === lesson.lesson) refreshLessonTutorial(lesson)
        const entry = { id: lesson.lesson, title: lesson.title, description: lesson.description ?? '' }
        lessons.value = [...lessons.value.filter(l => l.id !== lesson.lesson), entry]
        if (lesson.intro && localStorage.getItem(INTRO_KEY) !== RVCAT_VERSION && !simState.lesson) introOffer.value = entry
      } catch (e) { console.warn('📘⚠️ Cannot load lesson', name, e) }
    }
    write(INDEX_KEY, lessons.value)
  }
  // it starts when the simulator is ready (program and processor loaded), with no dialog: it has no
  // identifier of the student and no record
  watch(() => !!introOffer.value && simState.state >= 3 && !simState.lesson, (ready) => {
    if (!ready) return
    localStorage.setItem(INTRO_KEY, RVCAT_VERSION)
    const offer = introOffer.value
    introOffer.value = null
    startLesson(offer.id, '', '', null)
  }, { immediate: true })

// ---- Exit: confirmation, then everything returns to its state before the lesson ----
  const askExit = ref(false)
  // the last card of the lesson's tutorial was finished: exit the lesson, with no question (it asks only
  // if there is a record of the use of the lesson not downloaded: the student decides there)
  watch(() => simState.lessonExitAsk, (nonce) => {
    if (!nonce || !simState.lesson) return
    if (lessonLog.active && !logDownloaded.value) askExit.value = true
    else exitLesson()
  })
  const showAnalysis = ref(false)        // (author mode) the analysis of the records of the students
  const showLog = ref(false)
  // Comments of the student for the teacher (only with the record of the lesson): about the use of the
  // simulator or about the contents of the lesson, kept in the record with the card shown
  const showCommentHint = ref(false)
  const showComment = ref(false)
  const commentKind = ref('lesson')
  const commentText = ref('')
  const commentSaved = ref(0)
  const comments = ref([])
  function openComment() { commentText.value = ''; commentSaved.value = 0; showComment.value = true }
  function saveComment() {
    const text = commentText.value.trim()
    if (!text) return
    logRecord('comment', { kind: commentKind.value, text })
    commentText.value = ''
    commentSaved.value = (logSummary()?.comments ?? []).length
  }
  const currentCard = computed(() => (simState.lessonTutorial && lessonLog.active ? cardTitle(currentLog()?.events?.filter(e => e.type === 'card').pop()?.card ?? '') : ''))
  const logId = ref('')
  const logSum = ref(null)
  const logPreview = ref('')
  // the title of a card of the lesson in progress (the summary shows titles, not identifiers)
  function cardTitle(id) {
    const tut = read(lessonKey(lesson.value?.id ?? ''))?.tutorial
    const step = (typeof tut === 'object' ? tut?.steps : read(`tutorial.${lesson.value?.tutorial}`)?.steps)?.find(st => st.id === id)
    return step?.title ? plainText(localized(step.title)) : id
  }
  function openLog() {
    logSum.value = logSummary()
    comments.value = logSum.value?.comments ?? []
    logId.value ||= lesson.value?.studentId ?? ''
    logPreview.value = ''
    showLog.value = true
  }
  function previewLog() {
    const l = currentLog()
    logPreview.value = l ? JSON.stringify({ ...l, events: l.events.slice(-40) }, null, 1) : ''
  }
  const logDownloaded = ref(false)
  async function saveLog() { logDownloaded.value = await downloadLog(logId.value) }
  const minutesOf = (ms) => (ms / 60000).toFixed(1)
  // a description (HTML) as a tooltip
  const plainText = (html) => String(html ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

  async function exitLesson() {
    askExit.value = false
    stopLog()
    if (simState.lesson?.replay) {                    // the progress of the replay is not kept
      try { localStorage.removeItem(progressKey(simState.lesson.id, simState.lesson.studentId)) } catch { /* none */ }
      replay.log = null
    }
    const session = read(SESSION_KEY) ?? {}
    clearSnapshot()                                   // the lesson restores, not its tutorial
    simState.lessonTutorial = { action: 'stop', nonce: Date.now() }
    await sleep(500)
    simState.panelsOff = true
    await nextTick()
    // the results stored during the lesson are removed (those of before it come back with the backup)
    for (const key of Object.keys(localStorage).filter(k => k.startsWith('results.'))) localStorage.removeItem(key)
    for (const [key, value] of Object.entries(session.backup ?? {})) {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    }
    simState.lesson = null
    if (session.snapshot?.settings) Object.assign(simState.simulationSettings, session.snapshot.settings)
    restoreAfterLesson(simState, localStorage)
    localStorage.removeItem(SESSION_KEY)
    await nextTick()
    simState.reloadNonce = Date.now()
    await sleep(300)
    const snap = session.snapshot
    if (!snap) { simState.panelsOff = false; return }
    await runActions([`selectProcessor:${snap.processor}`])
    if (snap.processorConfig && processorSignature(simState.simulatedProcess) !== processorSignature(snap.processorConfig)) {
      const config = JSON.parse(JSON.stringify(snap.processorConfig))
      delete config.name
      Object.assign(simState.simulatedProcess, config)
    }
    await runActions([`selectProgram:${snap.program}`, ...(snap.N ? [`setN:${snap.N}`] : []), `setRep:${snap.rep ?? 1}`, `programView:${snap.columns ?? 'type'}`])
    if (snap.view) emit('requestSwitchPanel', snap.view)
    simState.panelsOff = false                        // (with everything in its place: nothing to simulate again)
  }

  // the part of the lesson of the card shown (tutorialComponent), and the card with its contents
  const part = computed(() => simState.lessonPart ?? null)
  function showContents() {
    simState.lessonTutorial = { id: lesson.value.tutorial, action: 'contents', nonce: Date.now() }
  }

  // the card of the lesson where the student left it (or the first card)
  function resumeTutorial() {
    simState.lessonTutorial = { id: lesson.value.tutorial, action: 'resume', nonce: Date.now() }
  }

  // Author mode: "Jump to" a card of the lesson, as if the cards before it had been done
  const jumpCards = computed(() => {
    if (!authorMode.value || !lesson.value?.tutorial) return []
    try {
      const tutorial = JSON.parse(localStorage.getItem(`tutorial.${lesson.value.tutorial}`)) ?? {}
      // (in the order of the lesson, with its numbers: an optional card, 3a, after the 3)
      const numbers = cardNumbers(tutorial), key = (n) => [parseInt(n, 10), n.replace(/^\d+/, '')]
      return (tutorial.steps ?? []).map(s => ({ id: s.id, n: numbers[s.id], label: `${numbers[s.id]}. ${plainText(localized(s.title)).slice(0, 60)}` }))
        .sort((a, b) => key(a.n)[0] - key(b.n)[0] || key(a.n)[1].localeCompare(key(b.n)[1]))
    } catch { return [] }
  })
  function jumpTo(event) {
    const stepId = event.target.value
    event.target.value = ''
    if (stepId) simState.lessonTutorial = { id: lesson.value.tutorial, action: 'jump', stepId, nonce: Date.now() }
  }

  // Author mode: the replay of the record of a student. The lesson starts for a student "replay-…"
  // (its own progress, removed at the end; no record), and the bar of the replay plays the events
  async function startReplay(log) {
    showAnalysis.value = false
    if (!read(lessonKey(log.lessonId))) { message.value = t('Not found: {list}', { list: log.lessonId }); showMenu.value = true; return }
    if (lesson.value) await exitLesson()
    const who = `replay-${String(log.studentId || 'anonymous').replace(/[^A-Za-z0-9_-]/g, '_')}`
    try { localStorage.removeItem(progressKey(log.lessonId, who)) } catch { /* none */ }
    replay.log = null
    await startLesson(log.lessonId, who, t('Replay'), null, String(log.studentId || 'anonymous'))
    replay.log = log
    replay.nonce = Date.now()
  }
  const replaying = computed(() => !!lesson.value?.replay && !!replay.log)
  function endReplay() { replay.log = null; askExit.value = false; exitLesson() }
</script>

<template>
  <!-- Header button and menu -->
  <div class="lesson-menu-anchor" ref="menuAnchor">
    <button v-if="!lesson" class="blue-button" id="lessons-button" :class="{ active: showMenu }"
            :title="t('Lessons: a set of programs, processors and a tutorial with tasks')" @click="showMenu = !showMenu">
      📘 {{ t('Lessons') }}
    </button>
    <div v-if="showMenu && !lesson" class="lesson-menu" id="lesson-menu">
      <h4>{{ t('Lessons') }}</h4>
      <div v-if="!lessons.length" class="lesson-empty">{{ t('No lessons loaded: load a lesson file given by your teacher.') }}</div>
      <div v-for="l in lessons" :key="l.id" class="lesson-item">
        <button class="lesson-start" :title="plainText(localized(l.description)) || 'Start this lesson'" @click="askStart(l.id)">
          <strong>{{ localized(l.title) }}</strong><span>{{ l.id }}</span>
        </button>
        <template v-if="authorMode">
          <button class="lesson-small" :title="t('Download a self-contained copy (programs, processors and tutorial included)')"
                  @click="exportSelfContained(l.id)">⬇</button>
          <button class="lesson-small" :title="t('Remove this lesson from the list')" @click="removeLesson(l.id)">🗑</button>
        </template>
      </div>
      <button class="blue-button lesson-load" id="lesson-load-button" @click="pickFile">{{ t('Load lesson file…') }}</button>
      <button v-if="authorMode" class="blue-button lesson-load" id="lesson-analysis-button" @click="showMenu = false; showAnalysis = true"
              :title="t('Load the records sent by the students and see the statistics of a lesson')">📊 {{ t('Analyse records…') }}</button>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="loadFile" />
      <div v-if="message" class="lesson-message">{{ message }}</div>
    </div>
  </div>

  <!-- Bar of the lesson in progress -->
  <Teleport defer to="#lesson-bar-slot">
    <div v-if="lesson" class="lesson-bar" id="lesson-bar">
      <span class="lesson-title">📘 {{ localized(lesson.title) }}</span>
      <span v-if="lesson.studentId" class="lesson-student">{{ lesson.idLabel }}: <b>{{ lesson.studentId }}</b></span>
      <span class="lesson-progress" :title="t('Tasks of the lesson completed (questions, predictions and goals of its tutorial)') + (helpSummary ? '. ' + helpSummary : '')">
        {{ t('Tasks {d} / {n}', { d: doneCount, n: lesson.tasks.length }) }}
      </span>
      <span v-if="completed && code" class="lesson-code" id="lesson-code"
            :title="t('Give this code to your teacher: it shows that you completed the lesson with your identifier')">
        ✔ {{ t('Completed · code') }} <b>{{ code }}</b>
        <button class="lesson-small" @click="copyCode">{{ copied ? t('copied') : t('copy') }}</button>
      </span>
      <span v-else-if="completed" class="lesson-code">{{ t('✔ Completed') }}</span>
      <span v-if="part && part.k !== null" class="lesson-part" id="lesson-part" :title="t('The part of the lesson of the card shown')">{{ t('Part {k} of {n}', { k: part.k + 1, n: part.n }) }}</span>
      <button class="lesson-small" id="lesson-tutorial-button" :title="t('Show the tutorial of the lesson where you left it')" @click="resumeTutorial">▶ tutorial</button>
      <button v-if="part && !part.onContents" class="lesson-small" id="lesson-contents-button" @click="showContents"
              :title="t('Show the contents of the lesson (its parts); from there you can go back to this card')">☰ {{ t('Contents') }}</button>
      <label v-if="jumpCards.length" class="lesson-jump"
             :title="t('Author mode: go to a card of the lesson, as if the cards before it had been done (questions answered, explorations and tasks done)')">
        {{ t('Jump to:') }}
        <select id="lesson-jump-select" @change="jumpTo">
          <option value="">—</option>
          <option v-for="c in jumpCards" :key="c.id" :value="c.id">{{ c.label }}</option>
        </select>
      </label>
      <button v-if="lessonLog.active" class="lesson-small" id="lesson-comment-button" @click="openComment"
              :title="t('Add a comment for your teacher, on the use of the simulator or on the contents of the lesson (kept in the record)')">💬 {{ t('Comment') }}</button>
      <button v-if="lessonLog.active" class="lesson-small lesson-rec" id="lesson-log-button" @click="openLog"
              :title="t('Your use of the lesson is being recorded (you agreed). Click to see your summary and to download the record for your teacher.')">● REC</button>
      <button class="lesson-exit" id="lesson-exit-button" @click="askExit = true">{{ t('Exit lesson') }}</button>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="startingId" class="lesson-overlay" @click.self="startingId = null">
      <div class="lesson-dialog" id="lesson-start-dialog" :style="{ '--lesson-print': textScale < 1 ? 1 / textScale : 1 }">
        <h4>{{ localized(startingLesson?.title) }}</h4>
        <div v-if="startingLesson?.description" class="lesson-description" v-html="localized(startingLesson.description)"></div>
        <template v-if="startingLesson?.completion">
          <label for="lesson-student-id">{{ idLabel }}:</label>
          <input id="lesson-student-id" v-model="studentId" type="text" @keyup.enter="confirmStart" />
          <div v-if="idError" class="lesson-error">{{ idError }}</div>
          <p class="lesson-note">{{ t('Write the identifier assigned by your teacher: when you complete the lesson you will get a code for it.') }}</p>
        </template>
        <div v-if="canRecord(startingId)" class="lesson-consent" id="lesson-consent">
          <label class="lesson-check"><input type="checkbox" id="lesson-log-improve" v-model="logImprove">
            {{ t('Record my use of the lesson, to help to improve it (voluntary).') }}</label>
          <label class="lesson-check" :class="{ off: !logImprove }"><input type="checkbox" id="lesson-log-research" v-model="logResearch" :disabled="!logImprove">
            {{ t('I also agree that the record is used, anonymously, for research in teaching.') }}</label>
          <p v-if="logImprove" class="lesson-note" id="lesson-comment-note">💬 {{ t('During the lesson you can add comments for your teacher, on the use of the simulator or on the contents of the lesson, with the button 💬 Comment of the bar of the lesson: the comments are kept in the record, and you send them with the record at the end.') }}</p>
          <details class="lesson-note">
            <summary>{{ t('What is recorded?') }}</summary>
            <p>{{ t('The cards you see and how long, your answers and the help you use, the simulations, the buttons and controls you use, the conclusions you write and how you compare them with the ones of the lesson, the comments you add, and, in summary, where the pointer rests and where you click. Not recorded: the position of the pointer, your name, or any other text you write.') }}</p>
            <p>{{ t('During the lesson you can add comments for your teacher, on the use of the simulator or on the contents of the lesson, with the button 💬 Comment of the bar of the lesson: the comments are kept in the record, and you send them with the record at the end.') }}</p>
            <p>{{ t('Nothing leaves your computer by itself: at the end you download a file, with an identifier of your choice, and you decide whether to send it to your teacher. You can see your summary and the contents of the file before.') }}</p>
          </details>
        </div>
        <div class="lesson-actions">
          <button class="blue-button" id="lesson-start-confirm" :disabled="!!idError" @click="confirmStart">{{ t('Start') }}</button>
          <button class="blue-button" @click="startingId = null">{{ t('Cancel') }}</button>
        </div>
      </div>
    </div>

    <LessonLogAnalysis v-if="showAnalysis" @close="showAnalysis = false" @replay="startReplay" />
    <LessonReplayBar v-if="replaying" :key="replay.nonce" @close="endReplay" />

    <div v-if="showCommentHint" class="lesson-overlay" id="lesson-comment-hint" @click.self="showCommentHint = false">
      <div class="lesson-dialog">
        <h4>💬 {{ t('Comments for your teacher') }}</h4>
        <p>{{ t('During the lesson you can add comments for your teacher, on the use of the simulator or on the contents of the lesson, with the button 💬 Comment of the bar of the lesson: the comments are kept in the record, and you send them with the record at the end.') }}</p>
        <div class="lesson-actions"><button class="blue-button" id="lesson-comment-hint-ok" @click="showCommentHint = false">{{ t('Understood') }}</button></div>
      </div>
    </div>

    <div v-if="showComment" class="lesson-overlay" id="lesson-comment-dialog" @click.self="showComment = false">
      <div class="lesson-dialog">
        <h4>💬 {{ t('A comment for your teacher') }}</h4>
        <p v-if="currentCard" class="lesson-note">{{ t('Card: {c}', { c: currentCard }) }}</p>
        <div class="lesson-comment-kinds">
          <label><input type="radio" id="lesson-comment-lesson" value="lesson" v-model="commentKind"> {{ t('On the contents of the lesson') }}</label>
          <label><input type="radio" id="lesson-comment-simulator" value="simulator" v-model="commentKind"> {{ t('On the use of the simulator') }}</label>
        </div>
        <textarea id="lesson-comment-text" v-model="commentText" rows="5" maxlength="2000"
                  :placeholder="t('What was not clear, what did not work as you expected, a suggestion…')"></textarea>
        <p v-if="commentSaved" class="lesson-note">✓ {{ t('Saved in the record ({n} comments). You can write another one.', { n: commentSaved }) }}</p>
        <div class="lesson-actions">
          <button class="blue-button" id="lesson-comment-save" :disabled="!commentText.trim()" @click="saveComment">{{ t('Save the comment') }}</button>
          <button class="blue-button" @click="showComment = false">{{ t('Close') }}</button>
        </div>
      </div>
    </div>

    <div v-if="showLog" class="lesson-overlay" @click.self="showLog = false">
      <div class="lesson-dialog lesson-log" id="lesson-log-dialog">
        <h4>● {{ t('Record of your use of the lesson') }}</h4>
        <div v-if="logSum" class="lesson-log-summary" id="lesson-log-summary">
          <p>{{ t('{m} minutes · {q} questions answered, {f} right at the first attempt, {h} with help · {s} simulations · {c} clicks',
                  { m: logSum.minutes, q: logSum.questions, f: logSum.firstRight, h: logSum.helped, s: logSum.simulations, c: logSum.clicks }) }}</p>
          <table>
            <thead><tr><th>{{ t('Card') }}</th><th>{{ t('minutes') }}</th><th>{{ t('attempts') }}</th><th>{{ t('help') }}</th></tr></thead>
            <tbody><tr v-for="c in logSum.cards" :key="c.card"><td :title="c.card">{{ cardTitle(c.card) }}</td><td>{{ minutesOf(c.ms) }}</td>
              <td>{{ c.attempts ? c.attempts + (c.firstRight ? ' ✓' : '') : '' }}</td><td>{{ c.help.join(', ') }}</td></tr></tbody>
          </table>
        </div>
        <div v-if="comments.length" class="lesson-log-comments" id="lesson-log-comments">
          <b>💬 {{ t('Your comments ({n})', { n: comments.length }) }}</b>
          <ul><li v-for="(c, k) in comments" :key="k"><i>{{ cardTitle(c.card ?? '') }} · {{ c.kind === 'simulator' ? t('simulator') : t('lesson') }}:</i> {{ c.text }}</li></ul>
        </div>
        <label for="lesson-log-id">{{ t('Identifier for the file (your choice, e.g. the one your teacher asks for):') }}</label>
        <input id="lesson-log-id" v-model="logId" type="text" />
        <div class="lesson-actions">
          <button class="blue-button" id="lesson-log-download" @click="saveLog">⬇ {{ t('Download the record') }}</button>
          <button class="lesson-small" id="lesson-log-preview" @click="previewLog">{{ t('See its contents') }}</button>
          <button class="blue-button" @click="showLog = false">{{ t('Close') }}</button>
        </div>
        <p v-if="logDownloaded" class="lesson-note">{{ t('Downloaded. Send the file to your teacher if you want to: nothing is sent by itself.') }}</p>
        <pre v-if="logPreview" class="lesson-log-preview">{{ logPreview }}</pre>
      </div>
    </div>

    <div v-if="askExit" class="lesson-overlay" @click.self="askExit = false">
      <div class="lesson-dialog">
        <h4>{{ t('Exit the lesson?') }}</h4>
        <p>{{ t('The simulator returns to its state before the lesson. Your completed tasks are kept: if you start the lesson again with the same identifier, you continue where you left it.') }}</p>
        <p v-if="code">{{ t('Completion code:') }} <b>{{ code }}</b></p>
        <p v-if="lessonLog.active" class="lesson-note">{{ t('Your use of the lesson was recorded: download the record before you exit if you want to send it to your teacher.') }}
          <button class="lesson-small" id="lesson-exit-log" @click="askExit = false; openLog()">● {{ t('Record…') }}</button></p>
        <div class="lesson-actions">
          <button class="blue-button" id="lesson-exit-confirm" @click="exitLesson">{{ t('Exit') }}</button>
          <button class="blue-button" @click="askExit = false">{{ t('Stay') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
  .lesson-menu-anchor { position: relative; }
  .lesson-menu {
    position: absolute; top: 120%; right: 0; z-index: 2000; width: 340px;
    background: white; color: #222; border-radius: 8px; padding: 10px 12px;
    box-shadow: 0 6px 18px rgba(0,0,0,0.25); font-size: 0.875rem;
  }
  .lesson-menu h4 { margin: 0 0 8px; color: #1a4fb3; }
  .lesson-empty, .lesson-message { color: #555; font-size: 0.9em; margin: 6px 0; }
  .lesson-message { color: #8a5a00; }
  .lesson-item { display: flex; gap: 4px; margin: 4px 0; }
  .lesson-start {
    flex: 1; text-align: left; background: #f3f6fb; border: 1px solid #c9d6ea; border-radius: 6px;
    padding: 5px 8px; cursor: pointer; display: flex; flex-direction: column;
  }
  .lesson-start span { color: #666; font-size: 0.85em; }
  .lesson-start:hover { background: #e3ebf8; }
  .lesson-small { background: none; border: 1px solid #c9d6ea; border-radius: 4px; cursor: pointer; padding: 0 6px; font-size: 0.875rem; }
  .lesson-load { margin-top: 8px; width: 100%; }

  .lesson-bar {
    display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
    padding: 4px 12px; background: #fff7e0; border-bottom: 1px solid #e0c56e; font-size: 0.875rem; color: #333;
  }
  .lesson-title { font-weight: 600; }
  .lesson-progress { color: #555; }
  .lesson-code { color: #1b5e20; }
  .lesson-jump { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; font-size: 0.8rem; color: #555; }
  .lesson-jump select { max-width: 16rem; font-size: 0.8rem; padding: 1px 4px; }
  .lesson-jump + .lesson-exit { margin-left: 8px; }
  .lesson-exit {
    margin-left: auto; background: #fbe9e7; border: 1px solid #e57373; color: #b71c1c;
    border-radius: 4px; padding: 2px 10px; cursor: pointer; font-size: 0.875rem;
  }

  .lesson-overlay {
    position: fixed; inset: 0; z-index: 10001; background: rgba(0,0,0,0.45);
    display: flex; align-items: center; justify-content: center;
  }
  .lesson-dialog {
    background: white; border-radius: 8px; padding: 20px 24px; width: min(460px, 92vw);
    box-shadow: 0 6px 20px rgba(0,0,0,0.3); font-size: 0.875rem;
  }
  .lesson-dialog h4 { margin: 0 0 10px; color: #1a4fb3; }
  .lesson-dialog label { display: block; font-weight: 600; margin: 8px 0 4px; }
  .lesson-dialog input { width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 0.9375rem; }
  .lesson-error { color: #c62828; font-size: 0.9em; margin-top: 4px; }
  .lesson-note { color: #666; font-size: 0.85em; }
  .lesson-description { margin: 0.8em 0; }
  .lesson-description :deep(p) { margin: 0 0 0.5em; }
  /* the start of a lesson, as large as the cards of the lessons: larger with A+, never smaller with A− */
  #lesson-start-dialog { font-size: calc(1.25rem * var(--lesson-print, 1)); width: min(calc(47.5rem * var(--lesson-print, 1)), 94vw);
                         max-height: 92vh; overflow: auto; padding: 26px 32px; line-height: 1.4; }
  #lesson-start-dialog h4 { font-size: 1.3em; }
  #lesson-start-dialog input { font-size: 1em; }
  #lesson-start-dialog .lesson-note { font-size: 0.9em; }
  #lesson-start-dialog .lesson-check input { width: 1.1em !important; height: 1.1em; margin-top: 0.25em; }
  #lesson-start-dialog .lesson-actions { justify-content: center; gap: 24px; margin-top: 20px; }
  #lesson-start-dialog .blue-button { font-size: 1em; padding: 8px 22px; }
  .lesson-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
  .lesson-comment-kinds { display: flex; gap: 16px; margin: 6px 0; }
  #lesson-comment-text { width: 100%; box-sizing: border-box; font: inherit; }
  .lesson-log-comments { margin: 8px 0; font-size: 0.9em; }
  .lesson-log-comments ul { margin: 4px 0 0 1.2em; padding: 0; max-height: 9em; overflow: auto; }
  .lesson-consent { margin-top: 10px; padding-top: 8px; border-top: 1px solid #e0e0e0; }
  .lesson-check { display: flex !important; gap: 6px; align-items: flex-start; font-weight: normal !important; margin: 4px 0 !important; cursor: pointer; }
  .lesson-check input { width: auto !important; margin-top: 3px; }
  .lesson-check.off { color: #999; }
  .lesson-rec { color: #c62828; border-color: #e57373; font-weight: 700; }
  .lesson-log { width: min(720px, 94vw); max-height: 90vh; overflow-y: auto; }
  .lesson-log-summary table { border-collapse: collapse; font-size: 0.85em; margin: 6px 0; }
  .lesson-log-summary th, .lesson-log-summary td { border-bottom: 1px solid #eee; padding: 1px 8px; text-align: left; }
  .lesson-log-preview { max-height: 240px; overflow: auto; font-size: 0.75em; background: #f6f8fa; padding: 6px; border-radius: 4px; }
</style>

<style>
  /* Parts of the simulator hidden by the lesson in progress (lesson "hidden", actions reveal/hide) */
  .lesson-part { font-size: 0.9em; color: #1a4fb3; font-weight: 600; }
  .lesson-hide-timeline #timeline-button,
  .lesson-hide-timelineCritical #timeline-critical-only,
  .lesson-hide-simulation #simulation-button,
  .lesson-hide-analysis #analysis-button,
  .lesson-hide-analysisThroughput .throughput-part,
  .lesson-hide-cacheTrace #cache-trace-button,
  .lesson-hide-processor .processor-part,
  .lesson-hide-programColumns .type-col,
  .lesson-hide-programColumns #show-instr-operands,
  .lesson-hide-usage .sim-usage-part,
  .lesson-hide-cacheStats .stat-cache,
  .lesson-hide-simOptions .sim-setting:not(#autorun-label),
  .lesson-hide-criticalPattern #critical-path-pattern,
  .lesson-hide-programPorts .ports-col,
  .lesson-hide-programRep .rep-part,
  .lesson-hide-storedResults .stored-results-part,
  .lesson-hide-simulationPanel .simulation-root,
  .lesson-hide-simResults #simulation-results-info,
  .lesson-hide-execution #execution-state,
  .lesson-hide-compareVersions #compare-versions,
  .lesson-hide-executionBranches #execution-branches,
  .lesson-hide-branchPrediction .prediction-part,
  .lesson-hide-branchPrediction .stat-branch,
  .lesson-hide-branchPrediction #branch-analysis,
  .lesson-hide-processorRevert #revert-processor-button { display: none !important; }
  .lesson-hide-branchPrediction .branch-strip > .wrong { border-bottom-color: white !important; }
  /* the trace of a branch in the text of a card: <span class="branch-trace"><b>T</b><i>N</i>…</span>, as the strips of the Simulation panel */
  .branch-trace { display: inline-flex; gap: 2px; font: 600 0.95em/1.5 Consolas, monospace; vertical-align: middle; }
  .branch-trace > * { width: 1.4em; text-align: center; font-style: normal; border-radius: 2px; }
  .branch-trace > b { background: #2f5fa8; color: white; }
  .branch-trace > i { background: #cfdcf0; color: #222; }
</style>
