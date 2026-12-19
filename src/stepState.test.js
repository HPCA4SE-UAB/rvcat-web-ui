import { describe, expect, it } from 'vitest'
import { effectStep, elementIndices, parseElement, programStep, registerWindow, stateAt } from '@/stepState'

const data = {
  initial: { registers: { N: 4 }, arrays: [{ name: 'V', type: 'single', dims: ['N'], values: [0.5, 0.25, 1, 2] },
                                           { name: 'C', type: 'single', dims: ['N'], values: [0, 0, 0, 0] }] },
  valueTypes: { sum: 'single', tmp: 'single', i: 'word', N: 'word' },
  arrayTypes: { V: 'single', C: 'single' },
}
// sum = 0.0 (W in 3), i = 0 (W in 5), tmp = V[i] (W in 12), C[i] = tmp (written in 15)
const effects = [
  { row: 0, step: { r: [], w: ['sum', 0] }, at: 3 },
  { row: 1, step: { r: [], w: ['i', 0] }, at: 5 },
  { row: 2, step: { r: [['i', 0]], w: ['tmp', 0.5], e: 'V[0]' }, at: 12 },
  { row: 3, step: { r: [['i', 0], ['tmp', 0.5]], e: 'C[0]', v: 0.5 }, at: 15 },
]

describe('the elements of an access', () => {
  it('one element, a row of a matrix, the lanes of a vector', () => {
    expect(parseElement('V[3]')).toEqual({ name: 'V', row: null, from: 3, to: 3 })
    expect(elementIndices(parseElement('A[1][2]'), ['N', 3])).toEqual([5])
    expect(elementIndices(parseElement('V[8:11]'), ['N'])).toEqual([8, 9, 10, 11])
    expect(parseElement('')).toBeNull()
  })
})

describe('the state in a cycle', () => {
  it('before any W: the initial registers, and the names used by the program, without a value', () => {
    const s = stateAt(data, effects, 0)
    expect(s.registers.map(r => [r.name, r.value])).toEqual([['sum', '–'], ['i', '–'], ['tmp', '–'], ['N', '4']])
    expect(s.arrays[0].cells.map(c => c.value)).toEqual(['0.5', '0.25', '1.0', '2.0'])
  })
  it('a value written in this cycle is new (red); in the next one it is not', () => {
    const at = (col) => stateAt(data, effects, col, 2).registers.find(r => r.name === 'tmp')
    expect(at(11)).toMatchObject({ value: '–', changed: false })
    expect(at(12)).toMatchObject({ value: '0.5', changed: true })
    expect(at(13)).toMatchObject({ value: '0.5', changed: false })
  })
  it('the instruction of the cursor: the registers it reads and its element', () => {
    const s = stateAt(data, effects, 8, 2)
    expect(s.registers.find(r => r.name === 'i').read).toBe(true)
    expect(s.arrays[0].cells[0].used).toBe(true)
    expect(s.arrays[0].cells[1].used).toBe(false)
  })
  it('a store changes the memory when it writes', () => {
    expect(stateAt(data, effects, 14).arrays[1].cells[0].value).toBe('0.0')
    expect(stateAt(data, effects, 15).arrays[1].cells[0]).toMatchObject({ value: '0.5', changed: true })
  })
  it('a long array: a window around the element used', () => {
    const big = { ...data, initial: { registers: {}, arrays: [{ name: 'V', type: 'word', dims: ['N'], values: [...Array(100).keys()] }] } }
    const s = stateAt(big, [{ row: 0, step: { r: [], w: ['x', 50], e: 'V[50]' }, at: 3 }], 4)
    expect(s.arrays[0].first).toBe(48)
    expect(s.arrays[0].cells).toHaveLength(8)
  })
})

describe('the registers in 3 lines of 2', () => {
  const regs = (n, flags = {}) => Array.from({ length: n }, (_, k) => ({ name: `r${k}`, ...(flags[k] ?? {}) }))
  it('all of them when they fit', () => {
    expect(registerWindow(regs(5)).shown).toHaveLength(5)
  })
  it('else a window, first with the register written, then with the one that the instruction writes or reads', () => {
    expect(registerWindow(regs(10, { 7: { changed: true }, 1: { read: true } }))).toMatchObject({ first: 4 })
    expect(registerWindow(regs(10, { 9: { writes: true } })).first).toBe(4)
    expect(registerWindow(regs(10, { 0: { changed: true }, 8: { changed: true, writes: true } })).first).toBe(4)
    expect(registerWindow(regs(10, { 3: { read: true } })).first).toBe(0)
    expect(registerWindow(regs(10)).shown.map(r => r.name)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4', 'r5'])
  })
})

describe('the moves in program order', () => {
  // row 0: D E W R in 0-3; row 1: D E E W R in 3-7 (one at a time)
  const lines = { 0: { start: 0, states: 'DEWR' }, 1: { start: 3, states: 'DEEWR' } }
  const line = (r) => lines[r] ?? null
  it('Enter: along the row, and from its R to the D of the next instruction', () => {
    expect(programStep(1, { row: 0, col: 1 }, line, [0, 1])).toEqual({ row: 0, col: 2 })
    expect(programStep(1, { row: 0, col: 3 }, line, [0, 1])).toEqual({ row: 1, col: 3 })
    expect(programStep(1, { row: 1, col: 7 }, line, [0, 1])).toBeNull()
  })
  it('Shift+Enter: the same path backwards', () => {
    expect(programStep(-1, { row: 1, col: 3 }, line, [0, 1])).toEqual({ row: 0, col: 3 })
    expect(programStep(-1, { row: 0, col: 0 }, line, [0, 1])).toBeNull()
  })
  it('Page Down / Page Up: the W of this instruction, or of the next / previous one', () => {
    const effect = (r) => ({ 0: 2, 1: 6 })[r] ?? null
    expect(effectStep(1, { row: 0, col: 0 }, effect, [0, 1])).toEqual({ row: 0, col: 2 })
    expect(effectStep(1, { row: 0, col: 2 }, effect, [0, 1])).toEqual({ row: 1, col: 6 })
    expect(effectStep(-1, { row: 1, col: 4 }, effect, [0, 1])).toEqual({ row: 0, col: 2 })
  })
})
