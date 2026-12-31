// A deeper check of a lesson file than validateLesson (which the Lessons menu applies): the cards of
// its tutorial, their links, actions, live values and texts. For the authors of lessons (people or
// AIs): src/lessonFiles.test.js applies it to the lessons of public/lesson, or to the file LESSON:
//   LESSON=path/to/lesson.json npx vitest run --reporter=default src/lessonFiles.test.js
// Returns { errors: [...], warnings: [...] } (texts in English).
import { validateLesson, LESSON_PARTS } from './lessons'
import { missingProgramFields, missingProcessorFields } from './resourceFields'
import { guideErrors, guideCardErrors } from './cardGuide'
import { selfCheckErrors } from './selfCheck'
import { parseAction, actionList, isKnownAction } from './tutorialActions'
import { TUTORIAL_VALUE_NAMES } from './tutorialValues'
import { migrateTutorialFlow } from './common'

const CARD_TYPES = ['step', 'question', 'predict', 'goal']
const ANSWER_MODES = ['single', 'multiple', 'number', 'numbers']
const PANELS = ['simulationComponent', 'staticAnalysisComponent', 'timelineComponent', 'cacheTraceComponent', 'aboutComponent']
const CARD_LOCKS = ['program', 'N', 'Rep', 'processorPanel', 'cacheTotals']
const LANGS = ['en', 'es', 'ca']
// the first part of the names of the live values ({{name}}), and those of the answers
const VALUE_HEADS = new Set([...TUTORIAL_VALUE_NAMES.map(n => n.split('.')[0]), 'answer', 'answerCheck', 'answerMark', 'choice'])
const ACTION_FIELDS = ['actions', 'action', 'showMe', 'exploreActions', 'exploreEndActions']

const nameOf = (r) => (typeof r === 'string' ? r : r?.name ?? '')
const isText = (v) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 &&
                      Object.keys(v).every(k => LANGS.includes(k))

// known: { programs: [names in RVCAT], processors: [...], glossary: { key: entry } (the common glossary,
// public/glossary.json) } (to check the names and the terms that the lesson uses)
export function checkLessonFile(lesson, known = {}) {
  const errors = [...validateLesson(lesson)]
  const warnings = []
  const tutorial = lesson?.tutorial
  if (!tutorial || typeof tutorial !== 'object') {
    if (tutorial) warnings.push('the tutorial is a name: its cards are not checked (embed it to check them)')
    return { errors, warnings }
  }
  const programs = (lesson.programs ?? []).map(nameOf)
  const processors = (lesson.processors ?? []).map(nameOf)
  for (const [kind, list, all] of [['program', lesson.programs, known.programs], ['processor', lesson.processors, known.processors]])
    for (const r of list ?? [])
      if (typeof r === 'string' && all && !all.includes(r)) errors.push(`${kind} "${r}" is not in RVCAT (embed it in the lesson)`)

  // the embedded files write all their fields, also the empty ones (src/resourceFields.js)
  for (const [kind, list, missingFields] of [['program', lesson.programs, missingProgramFields], ['processor', lesson.processors, missingProcessorFields]])
    for (const r of list ?? []) {
      const missing = typeof r === 'object' ? missingFields(r) : []
      if (missing.length) warnings.push(`${kind} "${nameOf(r)}": fields not written (write them all, also the empty ones): ${missing.join(', ')}`)
    }
  if (!lesson.start?.N && !(lesson.programs ?? []).find(p => nameOf(p) === (lesson.start?.program ?? programs[0]))?.N)
    warnings.push('no N at the start (start.N, or N of the program): the lesson starts with N = 100')

  // the rules of the flow that the simulator applies when it loads the tutorial (e.g. at most two successors)
  try { migrateTutorialFlow(tutorial) } catch (e) { errors.push(`the tutorial cannot be loaded: ${e.message}`) }
  const steps = Array.isArray(tutorial.steps) ? tutorial.steps : []
  if (!tutorial.id) errors.push('the embedded tutorial needs an "id"')
  const ids = new Map()
  steps.forEach((s, i) => {
    if (!s?.id) errors.push(`card ${i}: no "id"`)
    else if (ids.has(s.id)) errors.push(`card ${i}: the id "${s.id}" is repeated`)
    else ids.set(s.id, s)
  })
  const at = (s, i) => `card ${i} "${s?.id ?? '?'}"`
  const exists = (id) => ids.has(id)

  // the texts: in the three languages (a lesson that uses them), and the live values {{name}}
  const trilingual = JSON.stringify(lesson).includes('"es":')
  const names = [...programs, ...processors].filter(Boolean)
  const nameRe = new RegExp(`(?<![\\w./-])(?:${names.map(n => n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|')})(?![\\w-])`, 'g')
  const texts = (value, where, shown = false) => {
    if (typeof value === 'string') {
      for (const [, name] of value.matchAll(/\{\{\s*([\w.+-]+)\s*(?:\|\s*\d+\s*)?\}\}/g)) {
        const head = name.split('.')[0]
        if (!VALUE_HEADS.has(head)) errors.push(`${where}: unknown live value {{${name}}}`)
        if ((head === 'answer' || head === 'answerCheck' || head === 'answerMark') && !exists(name.split('.')[1]))
          errors.push(`${where}: {{${name}}} names a question that does not exist`)
        if (head === 'choice' && !ids.get(name.split('.')[1])?.choices?.length)
          errors.push(`${where}: {{${name}}} names a card without choices`)
      }
      // (the terms of the glossary: GlossaryPopover.vue)
      for (const [, key] of value.matchAll(/data-term="([^"]*)"/g)) {
        const entry = tutorial.glossary?.[key] ?? known.glossary?.[key]
        if ((known.glossary || tutorial.glossary?.[key]) && (!entry?.term || !entry?.def))
          errors.push(`${where}: the term "${key}" is not in the glossary (public/glossary.json, or "glossary" of the tutorial, with "term" and "def")`)
      }
      // the names of programs and processors go marked, with their own fonts (App.vue): <span class="prog">Base</span>, <span class="cpu">B1</span>
      const bare = shown && names.length && !/\.sourceNote$/.test(where)
        ? [...new Set(value.replace(/<span class="(?:prog|cpu)">[^<]*<\/span>/g, ' ').replace(/<[^>]*>/g, ' ').match(nameRe) ?? [])] : []
      if (bare.length) warnings.push(`${where}: names not marked: ${bare.join(', ')} (<span class="prog">program</span>, <span class="cpu">processor</span>)`)
    } else if (isText(value)) {
      if (trilingual) for (const l of LANGS) if (!(l in value)) warnings.push(`${where}: no text in "${l}"`)
      for (const l of LANGS) if (l in value) texts(value[l], where, true)
    } else if (Array.isArray(value)) value.forEach(v => texts(v, where))
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) texts(v, `${where}.${k}`)
  }
  texts({ title: lesson.title, description: lesson.description }, 'lesson')

  const checkActions = (list, where) => {
    for (const text of actionList(list)) {
      const a = parseAction(text)
      if (!isKnownAction(text)) { errors.push(`${where}: unknown action "${text}"`); continue }
      if (a.type === 'selectProgram' && !programs.includes(a.arg)) errors.push(`${where}: "${text}": the program is not in "programs"`)
      if (a.type === 'selectProcessor' && !processors.includes(a.arg)) errors.push(`${where}: "${text}": the processor is not in "processors"`)
      if (a.type === 'switchTo' && !PANELS.includes(a.arg)) errors.push(`${where}: "${text}": panels are ${PANELS.join(', ')}`)
      if (a.type === 'reveal' || a.type === 'hide')
        for (const p of a.arg.split(',').map(x => x.trim()).filter(Boolean))
          if (!(p in LESSON_PARTS)) errors.push(`${where}: "${text}": unknown part "${p}"`)
    }
  }

  // links: next (and nextLabels), the contents, prefillFrom; the cards reachable from the first one
  const edges = new Map()
  steps.forEach((s, i) => {
    if (!s?.id) return
    const w = at(s, i)
    if (!CARD_TYPES.includes(s.type)) errors.push(`${w}: "type" must be ${CARD_TYPES.join(', ')}`)
    if (!s.title) warnings.push(`${w}: no "title"`)
    texts(s, w)
    const next = s.next ?? []
    if (!Array.isArray(next)) errors.push(`${w}: "next" must be a list of ids`)
    for (const n of [].concat(next)) if (!exists(n)) errors.push(`${w}: next "${n}" does not exist`)
    if (s.nextLabels && (!Array.isArray(s.nextLabels) || s.nextLabels.length !== [].concat(next).length))
      errors.push(`${w}: "nextLabels" needs one label per element of "next"`)
    const out = [...[].concat(next)]
    if (s.contents) {
      for (const p of s.contents.parts ?? []) {
        for (const k of ['first', 'last']) if (!exists(p[k])) errors.push(`${w}: contents part "${k}" "${p[k]}" does not exist`)
        out.push(p.first)
      }
      if (s.contents.end) { if (!exists(s.contents.end)) errors.push(`${w}: contents "end" does not exist`); else out.push(s.contents.end) }
    }
    edges.set(s.id, out)
    for (const f of ACTION_FIELDS) if (s[f]) checkActions(s[f], `${w}.${f}`)
    for (const c of s.choices ?? []) checkActions(c.actions, `${w}.choices`)
    if (s.help?.show?.actions) checkActions(s.help.show.actions, `${w}.help.show`)
    errors.push(...guideCardErrors(s).map(e => `${w}: ${e}`))
    for (const g of ['guide', 'doneGuide']) if (s[g]) {
      errors.push(...guideErrors(s[g], g).map(e => `${w}: ${e}`))
      for (const st of [].concat(s[g].stops ?? [])) for (const f of ['actions', 'press']) checkActions(st[f], `${w}.${g}`)
      checkActions(s[g].end, `${w}.${g}.end`)
    }
    if (s.selfCheck) errors.push(...selfCheckErrors(s.selfCheck).map(e => `${w}: ${e}`))
    if (s.demo) {
      checkActions(s.demo.after, `${w}.demo.after`)
      for (const st of s.demo.steps ?? []) if (st.do === 'actions') checkActions(st.actions, `${w}.demo`)
    }
    for (const l of s.lock ?? []) if (!CARD_LOCKS.includes(l)) errors.push(`${w}: lock "${l}" (locks of a card: ${CARD_LOCKS.join(', ')})`)
    if (s.prefillFrom && !exists(s.prefillFrom)) errors.push(`${w}: prefillFrom "${s.prefillFrom}" does not exist`)
    if (s.program && !programs.includes(s.program)) errors.push(`${w}: program "${s.program}" is not in "programs"`)

    if (s.type === 'question') {
      if (!s.questionText) errors.push(`${w}: a question needs "questionText"`)
      if (!ANSWER_MODES.includes(s.answerMode)) errors.push(`${w}: "answerMode" must be ${ANSWER_MODES.join(', ')}`)
      if (!Array.isArray(s.answers)) errors.push(`${w}: "answers" must be a list (empty for number and numbers)`)
      if (['single', 'multiple'].includes(s.answerMode)) {
        const right = (s.answers ?? []).filter(a => a.isCorrect).length
        if (!right) errors.push(`${w}: no answer has "isCorrect": true`)
        if (s.answerMode === 'single' && right > 1) errors.push(`${w}: "single" with ${right} right answers`)
      }
      if (s.answerMode === 'number' && (s.numericValue === undefined || s.numericValue === '')) errors.push(`${w}: "number" needs "numericValue"`)
      if (s.answerMode === 'numbers') {
        if (!Array.isArray(s.numericFields) || !s.numericFields.length) errors.push(`${w}: "numbers" needs "numericFields"`)
        for (const [k, f] of (s.numericFields ?? []).entries())
          if (f.value === undefined && !s.predictOnly) errors.push(`${w}: numericFields[${k}] has no "value"`)
      }
    }
    if (s.type === 'predict' && !s.predictValue) errors.push(`${w}: a prediction needs "predictValue" (a live value)`)
    if (s.type === 'predict' && s.predictValue && !VALUE_HEADS.has(String(s.predictValue).split('.')[0]))
      errors.push(`${w}: unknown predictValue "${s.predictValue}"`)
    if (s.type === 'goal' && !s.goal) errors.push(`${w}: a goal needs "goal" (a condition)`)
  })

  if (steps.length) {
    const seen = new Set([steps[0].id])
    const todo = [steps[0].id]
    while (todo.length) for (const n of edges.get(todo.pop()) ?? []) if (exists(n) && !seen.has(n)) { seen.add(n); todo.push(n) }
    for (const s of steps) if (s?.id && !seen.has(s.id)) warnings.push(`card "${s.id}" cannot be reached from the first card`)
    const ends = steps.filter(s => s?.id && !(edges.get(s.id) ?? []).length)
    if (!ends.length) warnings.push('no card ends the tutorial (a card with "next": [])')
  }
  return { errors, warnings }
}
