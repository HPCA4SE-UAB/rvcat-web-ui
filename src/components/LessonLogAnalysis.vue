<script setup>
  // Analysis of the records of a lesson (author mode): the teacher loads the files sent by the students
  // (rvcat-LESSON-ID.json.gz) and sees the statistics of the lesson: per card, per question, per
  // the use of the interface and each student. Everything stays in this browser.
  import { t, localized } from '@/i18n'
  import { ref, computed } from 'vue'
  import { readLogFile, analyzeLogs, toCSV } from '@/logAnalysis'

  const emit = defineEmits(['close', 'replay'])
  const logs = ref([])                   // the records loaded
  const errors = ref([])
  const lessonId = ref('')
  const onlyResearch = ref(false)
  const tab = ref('summary')
  const student = ref(null)              // the student whose events are shown
  const dragging = ref(false)
  const fileInput = ref(null)

  async function addFiles(files) {
    errors.value = []
    for (const f of files) {
      try {
        const data = await readLogFile(f)
        // the same student and lesson again: the newer file replaces the older one
        logs.value = [...logs.value.filter(l => !(l.lessonId === data.lessonId && l.studentId === data.studentId && l.start === data.start)), data]
      } catch (e) { errors.value.push(`${f.name}: ${e.message}`) }
    }
    if (!lessonId.value || !lessons.value.includes(lessonId.value)) lessonId.value = lessons.value[0] ?? ''
  }
  function onDrop(e) { dragging.value = false; addFiles([...e.dataTransfer.files]) }
  function clearAll() { logs.value = []; errors.value = []; lessonId.value = ''; student.value = null }

  const lessons = computed(() => [...new Set(logs.value.map(l => l.lessonId))])
  const selected = computed(() => logs.value.filter(l => l.lessonId === lessonId.value && (!onlyResearch.value || l.consent?.research)))
  // the definition of the lesson (titles and order of its cards), if it is in this RVCAT
  const lessonDef = computed(() => { try { return JSON.parse(localStorage.getItem(`lesson.${lessonId.value}`) ?? 'null') } catch { return null } })
  const r = computed(() => (selected.value.length ? analyzeLogs(selected.value, lessonDef.value) : null))
  const title = (row) => (row?.title ? localized(row.title) : row?.id ?? '')
  const fmt = (x, d = 1) => (x === null || x === undefined ? '—' : Number(x).toFixed(d))
  const pctText = (x) => (x === null || x === undefined ? '—' : `${x} %`)

  // heat maps: the clicks of every student, per zone
  const zones = computed(() => Object.entries(r.value?.heat ?? {}).map(([zone, grid]) => {
    const max = Math.max(1, ...Object.values(grid))
    const cells = []
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) cells.push({ x, y, n: grid[`${x},${y}`] ?? 0, a: (grid[`${x},${y}`] ?? 0) / max })
    return { zone, total: Object.values(grid).reduce((s, n) => s + n, 0), cells }
  }).sort((a, b) => b.total - a.total))

  // the events of a student
  const studentLog = computed(() => selected.value.find((l, k) => (l.studentId || `#${k + 1}`) === student.value) ?? null)
  const mmss = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
  const cardTitle = (id) => title(r.value?.cards.find(c => c.id === id) ?? { id })
  function eventText(e) {
    return Object.entries(e).filter(([k]) => !['t', 'type', 'card'].includes(k))
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ')
  }

  // CSV
  function download(name, text) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' }))
    a.download = `${lessonId.value}-${name}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  function csvStudents() {
    download('students', toCSV(r.value.students, ['student', 'minutes', 'cards', 'tasks', 'questions', 'firstRight', 'helped',
      'simulations', 'clicks', 'finished', 'stop', 'sessions', 'version'].map(key => ({ key })).concat([{ key: 'research', value: s => !!s.consent?.research }])))
  }
  function csvCards() {
    download('cards', toCSV(r.value.cards, [{ key: 'id' }, { key: 'title', value: c => title(c) }, { key: 'type' }, { key: 'students' },
      { key: 'minutes' }, { key: 'p90' }, { key: 'revisits' }, { key: 'clicks' }, { key: 'stopped' }]))
  }
  function csvQuestions() {
    download('questions', toCSV(r.value.questions, [{ key: 'id' }, { key: 'title', value: q => title(q) }, { key: 'answered' }, { key: 'firstRight' },
      { key: 'firstPct' }, { key: 'attempts' }, { key: 'hint' }, { key: 'show' }, { key: 'solution' },
      { key: 'wrong', value: q => q.wrong.map(w => `${w.value} (${w.n})`).join(' | ') }]))
  }
  function csvComments() {
    download('comments', toCSV(r.value.comments, [{ key: 'student' }, { key: 'card' }, { key: 'title', value: c => cardTitle(c.card) }, { key: 'kind' },
      { key: 'time', value: c => mmss(c.t) }, { key: 'text' }]))
  }
  // the conclusions of the students: the ideas, from the definition of the lesson
  const plain = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.trim()
  const lessonSteps = computed(() => {
    const tutorial = lessonDef.value?.tutorial
    if (Array.isArray(tutorial?.steps)) return tutorial.steps
    try { return JSON.parse(localStorage.getItem(`tutorial.${tutorial?.id ?? tutorial}`) ?? 'null')?.steps ?? [] } catch { return [] }
  })
  const ideaText = (card, k) => {
    const idea = lessonSteps.value.find(s => s.id === card)?.selfCheck?.ideas?.[k]
    return `${k + 1}. ${idea ? plain(localized(idea)) : ''}`
  }
  const LEVEL_MARK = { yes: '✓', part: '≈', no: '✗' }
  const marksText = (c) => (c.marks ?? []).map((m, k) => `${k + 1} ${LEVEL_MARK[m.level] ?? '?'}${m.phrase ? ` «${m.phrase}»` : ''}`).join('\n')
  function csvConclusions() {
    download('conclusions', toCSV(r.value.conclusions, [{ key: 'student' }, { key: 'card' }, { key: 'skipped' }, { key: 'text' }, { key: 'marks', value: marksText }]))
  }
  const TABS = computed(() => [['summary', t('Summary')], ['cards', t('Cards')], ['questions', t('Questions')],
                               ['controls', t('Controls')], ['ui', t('Interface')], ['conclusions', t('Conclusions')], ['comments', t('Comments')], ['students', t('Students')]])
</script>

<template>
  <div class="la-overlay" id="lesson-analysis">
    <div class="la-window" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop" :class="{ 'la-drag': dragging }">
      <div class="la-head">
        <h3>📊 {{ t('Analysis of the records of a lesson') }}</h3>
        <button class="la-close" id="lesson-analysis-close" @click="emit('close')" :title="t('Close')">✕</button>
      </div>
      <div class="la-load">
        <button class="blue-button" id="lesson-analysis-load" @click="fileInput.click()">{{ t('Load the files of the students…') }}</button>
        <input ref="fileInput" id="lesson-analysis-files" type="file" multiple accept=".gz,.json,application/json,application/gzip" hidden @change="addFiles([...$event.target.files]); $event.target.value = ''" />
        <span class="la-note">{{ t('or drop them here. They are analysed in this browser: nothing is sent.') }}</span>
        <template v-if="logs.length">
          <label v-if="lessons.length > 1">{{ t('Lesson:') }} <select v-model="lessonId"><option v-for="l in lessons" :key="l" :value="l">{{ l }}</option></select></label>
          <label><input type="checkbox" v-model="onlyResearch"> {{ t('only the records with consent for research') }}</label>
          <button class="la-small" @click="clearAll">{{ t('Remove all') }}</button>
        </template>
      </div>
      <div v-if="errors.length" class="la-errors">{{ errors.join(' · ') }}</div>

      <div v-if="!r" class="la-empty">{{ t('Load the records (rvcat-LESSON-ID.json.gz) that the students sent you.') }}</div>
      <template v-else>
        <div class="la-tabs">
          <button v-for="[k, name] in TABS" :key="k" :id="'lesson-analysis-tab-' + k" :class="{ on: tab === k }" @click="tab = k">{{ name }}</button>
        </div>
        <div class="la-body">
          <!-- summary -->
          <div v-if="tab === 'summary'" id="lesson-analysis-summary">
            <p><b>{{ r.lessonId }}</b> · {{ t('version(s)') }} {{ r.versions.join(', ') }} · <b>{{ r.count }}</b> {{ t('records') }}
              ({{ t('{n} with consent for research', { n: r.consent.research }) }})</p>
            <p>{{ t('Median time: {m} minutes · finished the lesson: {f} of {n}', { m: fmt(r.minutes, 0), f: r.finished, n: r.count }) }}</p>
            <p v-if="r.versions.length > 1" class="la-warn">{{ t('The records come from different versions of the lesson: the cards may differ.') }}</p>
            <div class="la-csv">
              <button class="la-small" @click="csvStudents">⬇ CSV {{ t('students') }}</button>
              <button class="la-small" @click="csvCards">⬇ CSV {{ t('cards') }}</button>
              <button class="la-small" @click="csvQuestions">⬇ CSV {{ t('questions') }}</button>
            </div>
          </div>

          <!-- cards -->
          <table v-if="tab === 'cards'" class="la-table" id="lesson-analysis-cards">
            <thead><tr><th>{{ t('Card') }}</th><th>{{ t('type') }}</th><th>{{ t('students') }}</th><th :title="t('median')">{{ t('minutes') }}</th><th>p90</th>
              <th :title="t('students who came back to the card')">{{ t('revisits') }}</th><th :title="t('median of the clicks')">{{ t('clicks') }}</th>
              <th :title="t('students whose last card was this one (they did not reach the end)')">{{ t('stopped here') }}</th>
              <th :title="t('median of the seconds from the card shown to the first click of the student in it')">{{ t('first click (s)') }}</th></tr></thead>
            <tbody><tr v-for="c in r.cards" :key="c.id"><td :title="c.id">{{ title(c) }}</td><td>{{ c.type ?? '' }}</td><td>{{ c.students }}</td>
              <td>{{ fmt(c.minutes) }}</td><td>{{ fmt(c.p90) }}</td><td>{{ c.revisits || '' }}</td><td>{{ c.clicks ?? '' }}</td>
              <td :class="{ 'la-hot': c.stopped }">{{ c.stopped || '' }}</td><td>{{ fmt(c.firstClick, 0) }}</td></tr></tbody>
          </table>

          <!-- controls of each card -->
          <div v-if="tab === 'controls'" id="lesson-analysis-controls">
            <p class="la-note">{{ t('For each card: the controls that the students used, how many, and the seconds until their first use (median). ★ a control that the card expects (its validation, what it allows, Explore).') }}</p>
            <div v-for="c in r.controls" :key="c.id" class="la-block">
              <h4>{{ title(c) }} <span class="la-note">· {{ t('{n} students', { n: c.students }) }}</span></h4>
              <p v-if="c.missing.length" class="la-hot">{{ t('Expected, but not used by:') }}
                <span v-for="m in c.missing" :key="m.target" class="la-chip">{{ m.target }}: {{ t('{n} students', { n: m.without }) }}</span></p>
              <table v-if="c.controls.length" class="la-table">
                <thead><tr><th>{{ t('element') }}</th><th>{{ t('students') }}</th><th>{{ t('first use (s)') }}</th></tr></thead>
                <tbody><tr v-for="u in c.controls.slice(0, 12)" :key="u.target"><td>{{ u.expected ? '★ ' : '' }}{{ u.target }}</td>
                  <td>{{ u.students }} ({{ pctText(u.pct) }})</td><td :class="{ 'la-hot': u.expected && u.delay > 60 }">{{ fmt(u.delay, 0) }}</td></tr></tbody>
              </table>
            </div>
          </div>

          <!-- questions -->
          <table v-if="tab === 'questions'" class="la-table" id="lesson-analysis-questions">
            <thead><tr><th>{{ t('Question') }}</th><th>{{ t('answered') }}</th><th>{{ t('right at the first attempt') }}</th><th>{{ t('attempts') }}</th>
              <th>{{ t('hint') }}</th><th>{{ t('show me how') }}</th><th>{{ t('solution') }}</th><th>{{ t('frequent wrong answers') }}</th></tr></thead>
            <tbody><tr v-for="q in r.questions" :key="q.id"><td :title="q.id">{{ title(q) }}</td><td>{{ q.answered }}</td>
              <td :class="{ 'la-hot': q.firstPct !== null && q.firstPct < 50 }">{{ pctText(q.firstPct) }}</td><td>{{ fmt(q.attempts) }}</td>
              <td>{{ q.hint || '' }}</td><td>{{ q.show || '' }}</td><td>{{ q.solution || '' }}</td>
              <td class="la-wrong">{{ q.wrong.map(w => `${w.value} (${w.n})`).join(' · ') }}</td></tr></tbody>
          </table>

          <!-- interface -->
          <div v-if="tab === 'ui'" id="lesson-analysis-ui" class="la-ui">
            <div class="la-col">
              <h4>{{ t('Elements used (clicks)') }}</h4>
              <table class="la-table"><thead><tr><th>{{ t('element') }}</th><th>{{ t('clicks') }}</th><th>{{ t('students') }}</th><th :title="t('seconds that the pointer rested on it')">{{ t('pointer (s)') }}</th></tr></thead>
                <tbody><tr v-for="u in r.ui.filter(u => u.clicks).slice(0, 40)" :key="u.target"><td>{{ u.target }}</td><td>{{ u.clicks }}</td><td>{{ u.students }}</td><td>{{ u.hoverSeconds || '' }}</td></tr></tbody></table>
            </div>
            <div class="la-col">
              <h4>{{ t('Clicks on disabled elements') }}</h4>
              <p v-if="!r.disabled.length" class="la-note">—</p>
              <table v-else class="la-table"><tbody><tr v-for="u in r.disabled" :key="u.target"><td>{{ u.target }}</td><td>{{ u.disabled }}</td></tr></tbody></table>
              <h4>{{ t('Repeated clicks') }}</h4>
              <p class="la-note">{{ t('Bursts of 3 clicks or more on the same element within 1.5 s: the student expected something that did not happen?') }}</p>
              <p v-if="!r.rage.length" class="la-note">—</p>
              <table v-else class="la-table"><tbody><tr v-for="u in r.rage" :key="u.target"><td>{{ u.target }}</td><td>{{ u.bursts }}</td><td>{{ t('{n} students', { n: u.students }) }}</td></tr></tbody></table>
              <h4>{{ t('Looked at, never clicked') }}</h4>
              <p class="la-note">{{ t('Elements where the pointer rested 2 s or more, without a click: hard to understand, or not seen as controls?') }}</p>
              <table class="la-table"><tbody><tr v-for="u in r.hoveredNotClicked.slice(0, 20)" :key="u.target"><td>{{ u.target }}</td><td>{{ u.hoverSeconds }} s</td><td>{{ t('{n} students', { n: u.hoverStudents }) }}</td></tr></tbody></table>
            </div>
            <div class="la-col">
              <h4>{{ t('Where they click') }}</h4>
              <div v-for="z in zones" :key="z.zone" class="la-heat">
                <div class="la-note">{{ z.zone }} · {{ z.total }} {{ t('clicks') }}</div>
                <div class="la-grid"><i v-for="c in z.cells" :key="c.x + ',' + c.y" :style="{ background: c.n ? `rgba(198, 40, 40, ${0.15 + 0.85 * c.a})` : '#f3f5f8' }" :title="c.n ? String(c.n) : ''"></i></div>
              </div>
            </div>
          </div>

          <!-- conclusions written by the students, and their own comparison with the ones of the lesson -->
          <div v-if="tab === 'conclusions'" id="lesson-analysis-conclusions">
            <p v-if="!r.conclusions.length" class="la-note">{{ t('No conclusions in these records.') }}</p>
            <template v-else>
              <table v-if="r.ideas.length" class="la-table">
                <thead><tr><th>{{ t('Card') }}</th><th>{{ t('Idea') }}</th><th>✓ {{ t('It is there') }}</th><th>≈ {{ t('In part') }}</th><th>✗ {{ t('It is not') }}</th></tr></thead>
                <tbody><tr v-for="i in r.ideas" :key="i.card + i.idea"><td>{{ cardTitle(i.card) }}</td><td class="la-comment">{{ ideaText(i.card, i.idea) }}</td>
                  <td>{{ i.yes }}</td><td>{{ i.part }}</td><td>{{ i.no }}</td></tr></tbody>
              </table>
              <p class="la-note">{{ t('The marks are the ones that each student gave to their own text, with the sentence chosen for each idea.') }}</p>
              <div class="la-csv"><button class="la-small" @click="csvConclusions">⬇ CSV {{ t('conclusions') }}</button></div>
              <table class="la-table">
                <thead><tr><th>{{ t('student') }}</th><th>{{ t('Card') }}</th><th>{{ t('Text') }}</th><th>{{ t('Marks of the student') }}</th></tr></thead>
                <tbody><tr v-for="(c, k) in r.conclusions" :key="k"><td>{{ c.student }}</td><td>{{ cardTitle(c.card) }}</td>
                  <td class="la-comment"><i v-if="c.skipped">{{ t('not written') }}</i>{{ c.text }}</td><td class="la-comment">{{ marksText(c) }}</td></tr></tbody>
              </table>
            </template>
          </div>

          <!-- comments -->
          <div v-if="tab === 'comments'" id="lesson-analysis-comments">
            <p v-if="!r.comments.length" class="la-note">{{ t('No comments in these records.') }}</p>
            <template v-else>
              <div class="la-csv"><button class="la-small" @click="csvComments">⬇ CSV {{ t('comments') }}</button></div>
              <table class="la-table">
                <thead><tr><th>{{ t('student') }}</th><th>{{ t('Card') }}</th><th>{{ t('about') }}</th><th>{{ t('time') }}</th><th>{{ t('Comment') }}</th></tr></thead>
                <tbody><tr v-for="(c, k) in r.comments" :key="k"><td>{{ c.student }}</td><td>{{ cardTitle(c.card) }}</td>
                  <td>{{ c.kind === 'simulator' ? t('simulator') : t('lesson') }}</td><td>{{ mmss(c.t) }}</td><td class="la-comment">{{ c.text }}</td></tr></tbody>
              </table>
            </template>
          </div>

          <!-- students -->
          <div v-if="tab === 'students'" id="lesson-analysis-students" class="la-ui">
            <div class="la-col">
              <table class="la-table">
                <thead><tr><th>{{ t('student') }}</th><th>{{ t('minutes') }}</th><th>{{ t('tasks') }}</th><th>{{ t('right at the first attempt') }}</th>
                  <th>{{ t('help') }}</th><th>{{ t('end') }}</th></tr></thead>
                <tbody><tr v-for="s in r.students" :key="s.student" :class="{ 'la-sel': student === s.student }" @click="student = s.student" class="la-click">
                  <td>{{ s.student }}</td><td>{{ s.minutes }}</td><td>{{ s.tasks }}</td><td>{{ s.firstRight }}/{{ s.questions }}</td><td>{{ s.helped || '' }}</td>
                  <td>{{ s.finished ? '✓' : cardTitle(s.stop) }}</td></tr></tbody>
              </table>
            </div>
            <div class="la-col la-events">
              <p v-if="!studentLog" class="la-note">{{ t('Click a student to see the events of the record.') }}</p>
              <p v-else class="la-replay">
                <button class="blue-button" id="lesson-analysis-replay" :disabled="!lessonDef" @click="emit('replay', studentLog)"
                        :title="lessonDef ? t('Start the lesson and replay in the simulator what this student did: the cards, the clicks, the changes of the controls and the answers') : t('The lesson is not in this RVCAT: load it to replay the record')">⟲ {{ t('Replay in the simulator') }}</button>
                <span class="la-note">{{ t('The lesson in progress ends, and the lesson starts for a replay student (its progress is not kept).') }}</span>
              </p>
              <table v-if="studentLog" class="la-table">
                <tbody><tr v-for="(e, i) in studentLog.events" :key="i" :class="'la-ev-' + e.type">
                  <td>{{ mmss(e.t) }}</td><td>{{ e.type }}</td><td>{{ e.card ? cardTitle(e.card) : '' }}</td><td class="la-detail">{{ eventText(e) }}</td></tr></tbody>
              </table>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
  .la-overlay { position: fixed; inset: 0; z-index: 3000; background: rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; }
  .la-window { width: min(1400px, 96vw); height: 92vh; background: #fff; border-radius: 8px; display: flex; flex-direction: column; padding: 10px 14px; box-shadow: 0 8px 30px rgba(0,0,0,0.3); font-size: 0.9rem; }
  .la-window.la-drag { outline: 3px dashed #1565c0; }
  .la-head { display: flex; justify-content: space-between; align-items: center; }
  .la-head h3 { margin: 0; color: #1a4fb3; }
  .la-close { border: none; background: none; font-size: 1.3em; cursor: pointer; }
  .la-load { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 8px 0; }
  .la-note { color: #666; font-size: 0.88em; }
  .la-small { background: #fff; border: 1px solid #c9d6ea; border-radius: 4px; cursor: pointer; padding: 2px 8px; }
  .la-errors { color: #c62828; font-size: 0.85em; }
  .la-empty { margin: 40px auto; color: #666; }
  .la-tabs { display: flex; gap: 4px; border-bottom: 1px solid #c9d6ea; }
  .la-tabs button { border: 1px solid #c9d6ea; border-bottom: none; background: #f3f6fb; padding: 4px 12px; border-radius: 6px 6px 0 0; cursor: pointer; }
  .la-tabs button.on { background: #1565c0; color: #fff; }
  .la-body { flex: 1 1 0; min-height: 0; overflow: auto; padding: 8px 2px; }
  .la-table { border-collapse: collapse; font-size: 0.9em; }
  .la-table th, .la-table td { border-bottom: 1px solid #eee; padding: 2px 8px; text-align: left; vertical-align: top; }
  .la-table th { background: #eceff1; position: sticky; top: 0; }
  .la-hot { color: #c62828; font-weight: 700; }
  .la-warn { color: #8a5a00; }
  .la-wrong { color: #8a5a00; max-width: 30em; }
  .la-csv { display: flex; gap: 8px; }
  .la-block { margin-bottom: 14px; }
  .la-block h4, .la-col h4 { margin: 8px 0 4px; }
  .la-chip { display: inline-block; margin: 2px 4px; padding: 0 6px; border-radius: 10px; background: #fdecea; color: #8e1b1b; }
  .la-ui { display: flex; gap: 20px; align-items: flex-start; }
  .la-col { flex: 1 1 0; min-width: 0; }
  .la-heat { margin-bottom: 10px; }
  .la-grid { display: grid; grid-template-columns: repeat(20, 1fr); gap: 1px; width: 220px; }
  .la-grid i { display: block; aspect-ratio: 1; }
  .la-click { cursor: pointer; }
  .la-sel td { background: #e3f2fd; }
  .la-events { max-height: 70vh; overflow: auto; }
  .la-replay { display: flex; gap: 10px; align-items: center; margin: 0 0 6px; }
  .la-comment { white-space: pre-wrap; max-width: 50em; }
  .la-detail { font-size: 0.85em; color: #555; word-break: break-all; }
  .la-ev-card td { background: #f3f6fb; font-weight: 600; }
  .la-ev-answer td { color: #1a4fb3; }
</style>
