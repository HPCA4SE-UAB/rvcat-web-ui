import { describe, expect, it } from 'vitest'
import { replayEvents, waitBefore, seekPlan, cardMarks, describeEvent, mmss } from './lessonReplay'

const ev = (t, type, extra = {}) => ({ t, type, ...extra })
const log = { events: [ev(0, 'session'), ev(0, 'card', { card: 'a' }), ev(4000, 'click', { target: 'x' }), ev(64000, 'change', { target: 'n', value: '8' }),
                       ev(65000, 'card', { card: 'b' }), ev(66000, 'answer', { value: ['1'], correct: false }), ev(70000, 'end')] }

describe('replay of the record of a student', () => {
  const events = replayEvents(log)

  it('waits the real time, divided by the speed and with a cap', () => {
    expect(waitBefore(events, 2)).toBe(4000)
    expect(waitBefore(events, 3, { speed: 2 })).toBe(30000)
    expect(waitBefore(events, 3, { speed: 2, cap: 3000 })).toBe(1500)
    expect(waitBefore(events, 0)).toBe(0)
  })

  it('goes to an event from the card where it is', () => {
    expect(seekPlan(events, 3)).toEqual({ card: 1, apply: [2, 3] })
    expect(seekPlan(events, 4)).toEqual({ card: 4, apply: [] })
    expect(seekPlan(events, 0)).toEqual({ card: -1, apply: [0] })
    expect(cardMarks(events)).toEqual([{ index: 1, card: 'a' }, { index: 4, card: 'b' }])
  })

  it('describes the events', () => {
    const t = (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => p[k])
    expect(describeEvent(events[3], t)).toBe('change: n = 8')
    expect(describeEvent(events[5], t)).toBe('✗ answer: 1')
    expect(mmss(65000)).toBe('1:05')
  })
})
