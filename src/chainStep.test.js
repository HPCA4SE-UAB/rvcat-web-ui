import { describe, it, expect } from 'vitest'
import { chainStep } from './chainStep'

// 0: tmp = V[i]      D.EEEEWR
// 1: sum = sum+tmp   D.....EEWR        (waits for 0)
// 2: i = i+1         D.EW------R
// 3: tmp2 = tmp+tmp  D.....*EEWR       (waits for 0, then for a port)
// 4: c = tmp != 0    D.....EWR         (waits for 0)
const lines = ['D.EEEEWR', 'D.....EEWR', 'D.EW-----R', 'D.....*EEWR', 'D.....EWR']
const prod = [[], [0], [], [0], [0]]
const go = (dir, row, col, over) => chainStep(dir, { row, col }, {
  line: r => (lines[r] ? { start: 0, states: lines[r] } : null),
  producers: r => prod[r], consumers: r => prod.flatMap((p, k) => (p.includes(r) ? [k] : [])), ...over,
})

describe('Enter', () => {
  it('one cycle in each step', () => {
    expect(go(1, 0, -1)).toEqual({ row: 0, col: 0 })
    expect(go(1, 0, 0)).toEqual({ row: 0, col: 1 })
    expect(go(1, 0, 2)).toEqual({ row: 0, col: 3 })
  })
  it('from W, the instruction that was waiting: the one that starts first; then the critical path', () => {
    expect(go(1, 0, 6)).toEqual({ row: 1, col: 6 })
    expect(go(1, 0, 6, { critical: r => r === 4 })).toEqual({ row: 4, col: 6 })
    expect(go(1, 0, 6, { critical: r => r === 3 })).toEqual({ row: 1, col: 6 })
    expect(go(1, 0, 6, { chosen: () => 3 })).toEqual({ row: 3, col: 7 })
  })
  it('without anybody that uses it (or not shown), up to R', () => {
    expect(go(1, 2, 3)).toEqual({ row: 2, col: 4 })
    expect(go(1, 2, 9)).toBe(null)
    expect(go(1, 0, 6, { consumers: () => [9] })).toEqual({ row: 0, col: 7 })
  })
})

describe('Shift+Enter', () => {
  it('from the first E, the W of the same cycle; if not, the cell before', () => {
    expect(go(-1, 1, 6)).toEqual({ row: 0, col: 6 })
    expect(go(-1, 1, 7)).toEqual({ row: 1, col: 6 })
    expect(go(-1, 3, 7)).toEqual({ row: 3, col: 6 })
    expect(go(-1, 3, 7, { chosen: () => 0 })).toEqual({ row: 0, col: 6 })
    expect(go(-1, 2, 2)).toEqual({ row: 2, col: 1 })
    expect(go(-1, 2, 0)).toBe(null)
  })
})
