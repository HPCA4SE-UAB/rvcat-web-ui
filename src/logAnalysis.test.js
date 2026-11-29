import { describe, expect, it } from 'vitest'
import { analyzeLogs, toCSV } from './logAnalysis'

const lesson = { tutorial: { steps: [{ id: 'intro' }, { id: 'q1', type: 'question' }, { id: 'p1', type: 'cachePredict' }, { id: 'end' }] } }
const ev = (t, type, card, extra = {}) => ({ t, type, card, ...extra })
// student A: everything, a wrong answer (5) then right, a hint, two predictions (one wrong), a click on a
// disabled button; student B: right at once, skips the prediction task, stops at p1
const A = { lessonId: 'L1', lessonVersion: 3, studentId: 'a', consent: { improve: true, research: true },
  events: [ev(0, 'session'), ev(0, 'card', 'intro'), ev(60000, 'card', 'q1'), ev(70000, 'answer', 'q1', { correct: false, value: '5' }),
           ev(75000, 'help', 'q1', { kind: 'hint' }), ev(80000, 'answer', 'q1', { correct: true, value: '8' }), ev(90000, 'card', 'p1'),
           ev(95000, 'predict', 'p1', { access: 1, actual: 'cold', ok: false }), ev(96000, 'predict', 'p1', { access: 2, actual: 'hit', ok: true }),
           ev(97000, 'click', 'p1', { target: 'ct-prev', disabled: true }), ev(98000, 'task', 'p1', { task: 'p1', right: 1, total: 2 }),
           ev(100000, 'card', 'end'), ev(110000, 'end')],
  hover: { 'ct-map': { n: 3, ms: 4000 } }, clicks: { 'right-panel': { '3,4': 2 } } }
const B = { lessonId: 'L1', lessonVersion: 3, studentId: 'b', consent: { improve: true },
  events: [ev(0, 'session'), ev(0, 'card', 'intro'), ev(30000, 'card', 'q1'), ev(40000, 'answer', 'q1', { correct: true, value: '8' }),
           ev(50000, 'card', 'p1'), ev(55000, 'task', 'p1', { task: 'p1', skipped: true }), ev(60000, 'end')],
  hover: { 'ct-map': { n: 1, ms: 1000 } }, clicks: { 'right-panel': { '3,4': 1 } } }

describe('analysis of the records of a lesson', () => {
  const r = analyzeLogs([A, B], lesson)

  it('counts the students, the consents and who finished', () => {
    expect(r).toMatchObject({ count: 2, consent: { improve: 2, research: 1 }, finished: 1 })
    expect(r.students.find(s => s.student === 'b')).toMatchObject({ finished: false, stop: 'p1' })
  })

  it('gives the time on each card, in the order of the lesson, and where the students stop', () => {
    expect(r.cards.map(c => c.id)).toEqual(['intro', 'q1', 'p1', 'end'])
    expect(r.cards[0].minutes).toBe(0.75)                    // median of 1 and 0.5 minutes
    expect(r.cards.find(c => c.id === 'p1').stopped).toBe(1)
  })

  it('gives the first attempts, the help and the frequent wrong answers of a question', () => {
    expect(r.questions[0]).toMatchObject({ id: 'q1', answered: 2, firstRight: 1, firstPct: 50, attempts: 1.5, hint: 1 })
    expect(r.questions[0].wrong).toEqual([{ value: '5', n: 1 }])
  })

  it('gives the prediction tasks: right answers by kind, the accesses wrong, the skipped tasks', () => {
    const p = r.predictions[0]
    expect(p).toMatchObject({ id: 'p1', students: 2, skipped: 1 })
    expect(p.kinds.find(k => k.kind === 'cold')).toMatchObject({ n: 1, ok: 0, pct: 0 })
    expect(p.hardest[0]).toMatchObject({ access: 1, wrong: 1, pct: 100 })
  })

  it('gives the use of the interface: clicks on disabled elements, the pointer, the clicks per zone', () => {
    expect(r.disabled[0]).toMatchObject({ target: 'ct-prev', disabled: 1 })
    expect(r.hoveredNotClicked[0]).toMatchObject({ target: 'ct-map', hoverSeconds: 5, hoverStudents: 2 })
    expect(r.heat['right-panel']['3,4']).toBe(3)
  })

  it('gives the first click of each card, the controls used and the expected controls never used', () => {
    const lesson2 = { tutorial: { steps: [{ id: 'c1', allow: ['processor.cache'] }] } }
    const L = (who, clicks) => ({ lessonId: 'L', studentId: who, events: [ev(0, 'session'), ev(1000, 'card', 'c1'),
      ...clicks.map(([t, target]) => ev(t, 'click', 'c1', { target })), ev(60000, 'end')] })
    const x = analyzeLogs([L('a', [[5000, 'pd-memory'], [9000, 'pd-open-cache']]), L('b', [[21000, 'ct-next'], [21500, 'ct-next'], [22000, 'ct-next']])], lesson2)
    expect(x.cards[0].firstClick).toBe(12)                            // median of 4 s and 20 s
    const c = x.controls[0]
    expect(c.controls[0]).toMatchObject({ target: 'pd-memory', students: 1, pct: 50, delay: 4, expected: true })
    expect(c.missing).toEqual([{ target: 'pd-memory', without: 1 }, { target: 'pd-open-cache', without: 1 }])
    expect(x.rage).toEqual([{ target: 'ct-next', bursts: 1, students: 1 }])
  })

  it('writes CSV', () => {
    expect(toCSV([{ a: 1, b: 'x;y' }], [{ key: 'a' }, { key: 'b', label: 'B' }])).toBe('a;B\n1;"x;y"')
  })
})
