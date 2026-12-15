import { describe, it, expect } from 'vitest'
import { decodeHistory, nextCounter, outcomeText } from './branchPrediction'

describe('state of the branch predictor', () => {
  it('reads the history: each counter follows from the one before', () => {
    const h = decodeHistory('3567')                  // counter 1 taken, 2 taken, 3 not taken, 3 taken
    expect(h.map(x => [x.counter, x.taken, x.wrong])).toEqual([[1, true, true], [2, true, false], [3, false, true], [3, true, false]])
    expect(decodeHistory(undefined)).toEqual([])
  })
  it('saturates', () => {
    expect([nextCounter(3, true), nextCounter(0, false), nextCounter(2, false), nextCounter(1, true)]).toEqual([3, 0, 1, 2])
  })
  it('says what it predicted and what happened', () => {
    expect(outcomeText(2, false)).toBe('counter 2: predicts taken · not taken: WRONG · the counter goes to 1')
  })
})
