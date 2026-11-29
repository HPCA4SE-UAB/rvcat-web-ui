// Analysis of the records of a lesson sent by the students (author mode): the files of src/lessonLog.js
// are read (JSON, or JSON compressed with gzip) and the statistics of the lesson are computed: per card
// (time, visits, where the students stop), per question (first attempts, attempts, help, frequent wrong
// answers), per prediction task (right answers by kind of access, the accesses most often wrong, skipped
// tasks), and on the interface (the elements used, the clicks on disabled elements, where the pointer
// rests, the clicks on each zone). Everything is computed in the browser of the teacher.
import { logSummary } from './lessonLog'

// ---- reading the files ------------------------------------------------------------------------
export async function readLogFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {                // gzip
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    text = await new Response(stream).text()
  } else text = new TextDecoder().decode(bytes)
  const data = JSON.parse(text)
  if (!data || !Array.isArray(data.events) || !data.lessonId) throw new Error('not a record of a lesson')
  return data
}

// ---- helpers ----------------------------------------------------------------------------------
const median = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const quantile = (xs, q) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]
}
const pct = (a, b) => (b ? Math.round((100 * a) / b) : null)
const valueKey = (v) => (Array.isArray(v) ? v.join(' · ') : String(v ?? ''))

// The controls that a card expects the student to use: the button of its validation, the controls
// of what it allows (the cache: the Memory box and its window), the answer buttons of a prediction
// task, the button Explore of an exploration
const ALLOW_CONTROLS = { 'processor.cache': ['pd-memory', 'pd-open-cache'], 'processor.rob': ['pd-rob'], processor: ['pd-memory'] }
const idsOf = (selector) => String(selector ?? '').split(',').map(x => x.trim()).filter(x => /^#[\w-]+$/.test(x)).map(x => x.slice(1))
export function expectedControls(step) {
  const out = new Set()
  if (step?.validation?.type === 'button_clicked') idsOf(step.validation.selector).forEach(id => out.add(id))
  for (const a of step?.allow ?? []) (ALLOW_CONTROLS[a] ?? []).forEach(id => out.add(id))
  if (step?.type === 'cachePredict') out.add('ct-predict')      // the answers: the buttons or the keys
  if (step?.explore) out.add('tutorial-explore')
  return [...out]
}

// the cards of the lesson in order, with their title and type (from the lesson, if it is known)
export function lessonCards(lesson) {
  const steps = typeof lesson?.tutorial === 'object' ? lesson.tutorial.steps ?? [] : []
  return steps.map((s, i) => ({ id: s.id, index: i, type: s.type ?? 'step', title: s.title, expected: expectedControls(s) }))
}

// ---- the analysis ------------------------------------------------------------------------------
// logs: the records (one per student) of the same lesson; lesson: its definition (optional)
export function analyzeLogs(logs, lesson = null) {
  const order = lessonCards(lesson)
  const known = new Map(order.map(c => [c.id, c]))
  const cards = new Map()
  const card = (id) => {
    if (!cards.has(id)) cards.set(id, { id, index: known.get(id)?.index ?? 1e9, type: known.get(id)?.type ?? null, title: known.get(id)?.title ?? null,
                                       students: 0, times: [], revisits: 0, clicks: [], last: 0,
                                       answered: 0, firstRight: 0, attempts: [], help: { hint: 0, show: 0, solution: 0 }, wrong: new Map(),
                                       predict: null, firstClick: [], controls: new Map(), expected: known.get(id)?.expected ?? [] })
    return cards.get(id)
  }
  const students = []
  const ui = new Map()          // target -> { clicks, students: Set, disabled, hoverMs, hoverN, hoverStudents: Set }
  const uiOf = (id) => {
    if (!ui.has(id)) ui.set(id, { target: id, clicks: 0, students: new Set(), disabled: 0, hoverMs: 0, hoverN: 0, hoverStudents: new Set() })
    return ui.get(id)
  }
  const heat = {}               // zone -> { "x,y": count }
  const rage = new Map()        // target -> { bursts, students: Set }: 3 clicks or more within 1.5 s
  const lastCard = order.length ? order[order.length - 1].id : null

  logs.forEach((log, k) => {
    const who = log.studentId || `#${k + 1}`
    const sum = logSummary(log)
    for (const c of sum.cards) {
      const a = card(c.card)
      a.students++
      a.times.push(c.ms)
      if (c.visits > 1) a.revisits++
      a.clicks.push(c.clicks)
    }
    // per card: the answers (all the attempts), the help, the wrong values
    const byCard = new Map()
    let cardStart = 0, cardNow = null
    const seenCards = new Set(), usedHere = new Set(), recent = new Map()
    for (const e of log.events) {
      if (e.type === 'card') { cardStart = e.t; cardNow = e.card }
      // the first click of the card (its first visit), and the first use of each control in the card (a
      // prediction answered, with a button or a key, is a use of ct-predict)
      const use = (target, delay, a) => {
        if (!target || usedHere.has(a.id + '|' + target)) return
        usedHere.add(a.id + '|' + target)
        const c = a.controls.get(target) ?? { target, students: 0, delays: [] }
        c.students++; c.delays.push(delay)
        a.controls.set(target, c)
      }
      if ((e.type === 'click' || e.type === 'predict') && e.card && e.card === cardNow) {
        const a = card(e.card), delay = (e.t - cardStart) / 1000
        if (e.type === 'click') {
          if (!seenCards.has(e.card)) { seenCards.add(e.card); a.firstClick.push(delay) }
          use(e.target, delay, a)
        } else use('ct-predict', delay, a)
      }
      if (e.type === 'click' && e.target) {
        const times = (recent.get(e.target) ?? []).filter(x => e.t - x <= 1500)
        times.push(e.t)
        recent.set(e.target, times)
        if (times.length === 3) {
          const r = rage.get(e.target) ?? { target: e.target, bursts: 0, students: new Set() }
          r.bursts++; r.students.add(who)
          rage.set(e.target, r)
        }
      }
      if (!e.card) continue
      const b = byCard.get(e.card) ?? { attempts: 0, first: null, help: new Set(), predicts: [], skipped: false }
      byCard.set(e.card, b)
      if (e.type === 'answer') {
        b.attempts++
        if (b.first === null) b.first = !!e.correct
        if (!e.correct) { const w = card(e.card).wrong, key = valueKey(e.value); w.set(key, (w.get(key) ?? 0) + 1) }
      }
      if (e.type === 'help') b.help.add(e.kind)
      if (e.type === 'predict') b.predicts.push(e)
      if (e.type === 'task' && e.skipped) b.skipped = true
      if (e.type === 'click' && e.target) {
        const u = uiOf(e.target)
        u.clicks++; u.students.add(who)
        if (e.disabled) u.disabled++
      }
    }
    for (const [id, b] of byCard) {
      const a = card(id)
      if (b.attempts) {
        a.answered++; a.attempts.push(b.attempts)
        if (b.first) a.firstRight++
      }
      for (const h of b.help) a.help[h] = (a.help[h] ?? 0) + 1
      if (b.predicts.length || b.skipped || a.type === 'cachePredict') {
        const p = (a.predict ??= { students: 0, skipped: 0, byKind: { hit: [0, 0], cold: [0, 0], capacity: [0, 0] }, accesses: new Map() })
        p.students++
        if (b.skipped) p.skipped++
        for (const e of b.predicts) {
          const kind = p.byKind[e.actual] ?? (p.byKind[e.actual] = [0, 0])
          kind[0]++; if (e.ok) kind[1]++
          const acc = p.accesses.get(e.access) ?? { access: e.access, actual: e.actual, n: 0, wrong: 0 }
          acc.n++; if (!e.ok) acc.wrong++
          p.accesses.set(e.access, acc)
        }
      }
    }
    for (const [id, h] of Object.entries(log.hover ?? {})) {
      const u = uiOf(id)
      u.hoverMs += h.ms; u.hoverN += h.n; u.hoverStudents.add(who)
    }
    for (const [zone, grid] of Object.entries(log.clicks ?? {}))
      for (const [cell, n] of Object.entries(grid)) {
        const z = (heat[zone] ??= {})
        z[cell] = (z[cell] ?? 0) + n
      }
    // where the student stopped: the last card shown
    const shown = log.events.filter(e => e.type === 'card').map(e => e.card)
    const stop = shown[shown.length - 1] ?? null
    if (stop && stop !== lastCard) card(stop).last++
    const tasksDone = new Set(log.events.filter(e => e.type === 'task').map(e => e.task)).size
    students.push({ student: who, minutes: sum.minutes, cards: sum.cards.length, questions: sum.questions, firstRight: sum.firstRight,
                    helped: sum.helped, predictions: sum.predictions, predictionsRight: sum.predictionsRight, simulations: sum.simulations,
                    clicks: sum.clicks, tasks: tasksDone, finished: !lastCard || shown.includes(lastCard), stop,
                    consent: log.consent ?? {}, sessions: log.sessions?.length ?? 1, version: log.lessonVersion ?? null })
  })

  const cardRows = [...cards.values()].sort((a, b) => a.index - b.index).map(a => ({
    id: a.id, title: a.title, type: a.type, students: a.students,
    minutes: median(a.times) === null ? null : median(a.times) / 60000, p90: quantile(a.times, 0.9) === null ? null : quantile(a.times, 0.9) / 60000,
    revisits: a.revisits, clicks: median(a.clicks), stopped: a.last, firstClick: median(a.firstClick),
  }))
  // the controls used in each card: how many students, how long until the first use; the controls that
  // the card expects, and how many students never used them
  const controlRows = [...cards.values()].sort((a, b) => a.index - b.index).filter(a => a.controls.size || a.expected.length).map(a => ({
    id: a.id, title: a.title, students: a.students,
    controls: [...a.controls.values()].map(c => ({ target: c.target, students: c.students, pct: pct(c.students, a.students), delay: median(c.delays),
                                                   expected: a.expected.includes(c.target) }))
      .sort((x, y) => (y.expected - x.expected) || (y.students - x.students)),
    missing: a.expected.filter(id => (a.controls.get(id)?.students ?? 0) < a.students)
      .map(id => ({ target: id, without: a.students - (a.controls.get(id)?.students ?? 0) })),
  }))
  const questionRows = [...cards.values()].filter(a => a.answered).sort((a, b) => a.index - b.index).map(a => ({
    id: a.id, title: a.title, answered: a.answered, firstRight: a.firstRight, firstPct: pct(a.firstRight, a.answered),
    attempts: a.attempts.length ? a.attempts.reduce((s, x) => s + x, 0) / a.attempts.length : null,
    hint: a.help.hint ?? 0, show: a.help.show ?? 0, solution: a.help.solution ?? 0,
    wrong: [...a.wrong.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([value, n]) => ({ value, n })),
  }))
  const predictRows = [...cards.values()].filter(a => a.predict).sort((a, b) => a.index - b.index).map(a => {
    const p = a.predict
    return {
      id: a.id, title: a.title, students: p.students, skipped: p.skipped,
      kinds: Object.entries(p.byKind).map(([kind, [n, ok]]) => ({ kind, n, ok, pct: pct(ok, n) })),
      hardest: [...p.accesses.values()].filter(x => x.wrong).sort((x, y) => y.wrong / y.n - x.wrong / x.n || y.n - x.n).slice(0, 8)
        .map(x => ({ ...x, pct: pct(x.wrong, x.n) })),
    }
  })
  const uiRows = [...ui.values()].map(u => ({ target: u.target, clicks: u.clicks, students: u.students.size, disabled: u.disabled,
                                              hoverSeconds: Math.round(u.hoverMs / 100) / 10, hoverStudents: u.hoverStudents.size }))
  const consent = { improve: logs.filter(l => l.consent?.improve).length, research: logs.filter(l => l.consent?.research).length }
  return {
    lessonId: logs[0]?.lessonId ?? null, versions: [...new Set(logs.map(l => l.lessonVersion))], count: logs.length, consent,
    minutes: median(students.map(s => s.minutes)), finished: students.filter(s => s.finished).length,
    students, cards: cardRows, questions: questionRows, predictions: predictRows,
    ui: uiRows.sort((a, b) => b.clicks - a.clicks || b.hoverSeconds - a.hoverSeconds),
    disabled: uiRows.filter(u => u.disabled).sort((a, b) => b.disabled - a.disabled),
    hoveredNotClicked: uiRows.filter(u => !u.clicks && u.hoverSeconds >= 2).sort((a, b) => b.hoverSeconds - a.hoverSeconds),
    controls: controlRows,
    rage: [...rage.values()].map(r => ({ target: r.target, bursts: r.bursts, students: r.students.size })).sort((a, b) => b.bursts - a.bursts),
    heat,
  }
}

// ---- CSV ----------------------------------------------------------------------------------------
const csvCell = (v) => {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function toCSV(rows, columns) {
  return [columns.map(c => csvCell(c.label ?? c.key)).join(';'),
          ...rows.map(r => columns.map(c => csvCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(';'))].join('\n')
}
