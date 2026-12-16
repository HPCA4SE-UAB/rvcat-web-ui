// Record of the use of a lesson (voluntary, with the consent of the student): the events of the lesson
// (cards, answers, help, tasks, simulations) and the actions on the interface (clicks and
// changes on its controls), and, aggregated, where the pointer rests (elements with an id, 300 ms or
// more), where the student clicks (a grid of 20 × 20 cells per zone of the screen) and the keys used.
// No position of the pointer is kept, and no text written except the answers, the conclusions (event
// conclusions: step text | marks | skip, see selfCheck.js) and the comments that the student adds for
// the teacher (event comment: kind simulator | lesson, text).
// The record is kept in localStorage (a reload does not lose it) and the student downloads it as a
// file (JSON compressed with gzip) to send it to the teacher, with an identifier of their choice.
import { reactive } from 'vue'

export const LOG_VERSION = 1
const KEY = (lessonId) => `lessonLog.${lessonId}`
const DWELL_MS = 300
const GRID = 20
const ZONES = [['#lesson-bar', 'lesson-bar'], ['.tutorial-overlay', 'card'], ['.question-overlay', 'card'],
               ['#process-panel', 'side-panel'], ['#right-panel', 'right-panel'], ['header', 'header']]

export const lessonLog = reactive({ active: false, lessonId: null, events: 0 })
let log = null
let card = null
let saveTimer = null

const now = () => (log ? Date.now() - log.start : 0)
function save() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try { if (log) localStorage.setItem(KEY(log.lessonId), JSON.stringify(log)) } catch { /* full: kept in memory */ }
  }, 400)
}

// the identifier of an element: its id, or its data-track, or the id of an ancestor
function targetOf(el) {
  const e = el?.closest?.('[data-track], [id]')
  if (!e) return null
  return e.getAttribute('data-track') || e.id
}
function zoneOf(el) {
  for (const [sel, name] of ZONES) { const z = el?.closest?.(sel); if (z) return [name, z] }
  return ['other', document.documentElement]
}

// ---- listeners on the document (capture: they see everything, and change nothing) -------------
let hoverId = null, hoverAt = 0
function endHover() {
  if (hoverId && log) {
    const ms = performance.now() - hoverAt
    if (ms >= DWELL_MS) {
      const h = (log.hover[hoverId] ??= { n: 0, ms: 0 })
      h.n++; h.ms += Math.round(ms)
      save()
    }
  }
  hoverId = null
}
function onOver(e) {
  const id = targetOf(e.target)
  if (id === hoverId) return
  endHover()
  if (id) { hoverId = id; hoverAt = performance.now() }
}
// (only the actions of the student: the events made by the cards of the lesson are not trusted)
function onClick(e) {
  if (!e.isTrusted) return
  const id = targetOf(e.target)
  const label = (e.target?.closest?.('button, a, label, th, td, option')?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const disabled = !!e.target?.closest?.('[disabled], .disabled, .tutorial-btn-disabled')
  record('click', { target: id, label, ...(disabled ? { disabled: true } : {}) })
  const [name, z] = zoneOf(e.target)
  const r = z.getBoundingClientRect()
  if (r.width > 0 && r.height > 0) {
    const gx = Math.min(GRID - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * GRID)))
    const gy = Math.min(GRID - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * GRID)))
    const grid = (log.clicks[name] ??= {})
    grid[`${gx},${gy}`] = (grid[`${gx},${gy}`] ?? 0) + 1
  }
}
function onChange(e) {
  if (!e.isTrusted) return
  const el = e.target
  if (!el || el.type === 'password') return
  // (the free text of the student is not recorded: only numbers, choices and check boxes)
  const value = el.type === 'checkbox' || el.type === 'radio' ? el.checked
              : el.tagName === 'SELECT' || el.type === 'number' || el.type === 'range' ? el.value : undefined
  record('change', { target: targetOf(el), ...(value !== undefined ? { value } : {}) })
}
function onKey(e) {
  if (!log || e.repeat || !e.isTrusted) return
  if (e.target?.closest?.('input[type=text], textarea, [contenteditable]')) return
  const k = e.key.length === 1 ? e.key.toUpperCase() : e.key
  const keys = (log.keys[card ?? '-'] ??= {})
  keys[k] = (keys[k] ?? 0) + 1
  save()
}
function onVisibility() { record(document.hidden ? 'hidden' : 'visible') }
function listen(on) {
  const f = on ? 'addEventListener' : 'removeEventListener'
  document[f]('mouseover', onOver, true)
  document[f]('click', onClick, true)
  document[f]('change', onChange, true)
  document[f]('keydown', onKey, true)
  document[f]('visibilitychange', onVisibility)
}

// ---- API --------------------------------------------------------------------------------------
// start (or continue, after a reload or a new start of the same lesson) the record of a lesson
export function startLog(lesson, consent, info = {}) {
  stopLog()
  let previous = null
  try { previous = JSON.parse(localStorage.getItem(KEY(lesson.id)) ?? 'null') } catch { /* none */ }
  log = previous?.version === LOG_VERSION ? previous : {
    version: LOG_VERSION, lessonId: lesson.id, lessonVersion: lesson.version ?? null, start: Date.now(),
    consent, info, sessions: [], events: [], hover: {}, clicks: {}, keys: {},
  }
  log.consent = consent
  log.sessions.push({ at: now(), lessonVersion: lesson.version ?? null, screen: `${window.innerWidth}×${window.innerHeight}`, ...info })
  lessonLog.active = true
  lessonLog.lessonId = lesson.id
  lessonLog.events = log.events.length
  listen(true)
  record('session')
}
export function stopLog() {
  if (!log) return
  endHover()
  record('end')
  try { localStorage.setItem(KEY(log.lessonId), JSON.stringify(log)) } catch { /* ignore */ }
  listen(false)
  log = null
  lessonLog.active = false
}
export function discardLog(lessonId) { try { localStorage.removeItem(KEY(lessonId)) } catch { /* ignore */ } }

export function record(type, data = {}) {
  if (!log) return
  log.events.push({ t: now(), type, ...(card ? { card } : {}), ...data })
  lessonLog.events = log.events.length
  save()
}
// the card shown (the events that follow belong to it)
export function setLogCard(id, stepType) {
  if (!log || id === card) return
  card = id
  record('card', { stepType })
}

// ---- the file --------------------------------------------------------------------------------
export function logData(studentId) {
  if (!log) return null
  endHover()
  return { ...JSON.parse(JSON.stringify(log)), studentId: String(studentId ?? '').trim(), exported: new Date().toISOString(),
           summary: logSummary(log) }
}
export async function downloadLog(studentId) {
  const data = logData(studentId)
  if (!data) return false
  const text = JSON.stringify(data)
  const name = `rvcat-${data.lessonId}-${(data.studentId || 'anonymous').replace(/[^A-Za-z0-9_-]/g, '_')}.json`
  let blob = new Blob([text], { type: 'application/json' }), file = name
  if (typeof CompressionStream !== 'undefined') {
    blob = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
    file = name + '.gz'
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return true
}

// ---- the summary for the student (also in the file) --------------------------------------------
// time on each card (without the time away from the page), the questions (attempts, right at the first
// one, help) and the number of actions
export function logSummary(data = log) {
  if (!data) return null
  const ev = data.events
  const cards = new Map()
  let cur = null, since = 0, away = false
  const close = (t) => { if (cur && !away) cards.get(cur).ms += t - since }
  for (const e of ev) {
    if (e.type === 'hidden') { close(e.t); away = true; continue }
    if (e.type === 'visible') { away = false; since = e.t; continue }
    if (e.type === 'card' || e.type === 'session' || e.type === 'end') {
      close(e.t)
      cur = e.type === 'card' ? e.card : null
      since = e.t
      if (cur && !cards.has(cur)) cards.set(cur, { card: cur, ms: 0, visits: 0, attempts: 0, firstRight: null, help: [], clicks: 0 })
      if (cur && e.type === 'card') cards.get(cur).visits++
      continue
    }
    const c = e.card && cards.get(e.card)
    if (!c) continue
    if (e.type === 'answer') { c.attempts++; if (c.firstRight === null) c.firstRight = !!e.correct }
    if (e.type === 'help' && !c.help.includes(e.kind)) c.help.push(e.kind)
    if (e.type === 'click') c.clicks++
  }
  if (cur && ev.length) close(ev[ev.length - 1].t)
  const list = [...cards.values()]
  const questions = list.filter(c => c.attempts > 0)
  return {
    minutes: Math.round(list.reduce((s, c) => s + c.ms, 0) / 60000),
    cards: list.map(c => ({ ...c, ms: Math.round(c.ms) })),
    questions: questions.length,
    firstRight: questions.filter(c => c.firstRight).length,
    helped: questions.filter(c => c.help.length).length,
    simulations: ev.filter(e => e.type === 'simulate').length,
    comments: ev.filter(e => e.type === 'comment').map(e => ({ card: e.card ?? null, kind: e.kind, text: e.text, t: e.t })),
    clicks: ev.filter(e => e.type === 'click').length,
  }
}
export const currentLog = () => log
