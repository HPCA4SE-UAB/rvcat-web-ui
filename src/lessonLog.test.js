import { describe, expect, it } from 'vitest'
import { logSummary } from './lessonLog'

// a record: two cards; a question answered twice (wrong, then right, with a hint); time away
const log = {
  events: [
    { t: 0, type: 'session' },
    { t: 0, type: 'card', card: 'intro' },
    { t: 60000, type: 'click', card: 'intro', target: 'next' },
    { t: 60000, type: 'card', card: 'q1' },
    { t: 70000, type: 'answer', card: 'q1', correct: false },
    { t: 80000, type: 'help', card: 'q1', kind: 'hint' },
    { t: 90000, type: 'hidden', card: 'q1' },
    { t: 150000, type: 'visible', card: 'q1' },
    { t: 160000, type: 'answer', card: 'q1', correct: true },
    { t: 170000, type: 'predict', card: 'q1', ok: true },
    { t: 175000, type: 'predict', card: 'q1', ok: false },
    { t: 180000, type: 'simulate', card: 'q1' },
    { t: 180000, type: 'end' },
  ],
}

describe('the record of a lesson', () => {
  it('sums the time on each card, without the time away from the page', () => {
    const s = logSummary(log)
    expect(s.cards.find(c => c.card === 'intro').ms).toBe(60000)
    expect(s.cards.find(c => c.card === 'q1').ms).toBe(120000 - 60000)   // 60 s on the card, 60 s away
    expect(s.minutes).toBe(2)
  })

  it('counts the questions, the first attempts and the help', () => {
    const s = logSummary(log)
    const q1 = s.cards.find(c => c.card === 'q1')
    expect(q1).toMatchObject({ attempts: 2, firstRight: false, help: ['hint'] })
    expect(s).toMatchObject({ questions: 1, firstRight: 0, helped: 1, predictions: 2, predictionsRight: 1, simulations: 1, clicks: 1 })
  })
})
