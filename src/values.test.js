import { describe, expect, it } from 'vitest'
import { formatValue, stepText, resultText, registersAt, writesAt, elementValue, accessValue } from './values'

describe('values of an executable program', () => {
  it('formats integers and floats', () => {
    expect(formatValue(4950, 'word')).toBe('4950')
    expect(formatValue(0, 'single')).toBe('0.0')
    expect(formatValue(0.1 + 0.2, 'double')).toBe('0.3')
    expect(formatValue(1e30, 'double')).toBe('1e+30')
    expect(formatValue('NaN', 'double')).toBe('NaN')
  })

  it('writes what each kind of instruction reads and gives', () => {
    const types = { a: 'single', x: 'word', t: 'word' }, arrays = { A: 'single', C: 'single' }
    expect(stepText({ r: [['x', 3]], e: 'A[3]', w: ['a', 1] }, types, arrays)).toBe('x = 3 → a = A[3] = 1.0')
    expect(stepText({ r: [['a', 1], ['x', 3]], e: 'C[3]', v: 1 }, types, arrays)).toBe('a = 1.0, x = 3 → C[3] = 1.0')
    expect(stepText({ r: [['t', 1]], t: true }, types, arrays)).toBe('t = 1 → taken')
    expect(stepText({ r: [['x', 3]], e: 'A[3]' }, types, arrays)).toBe('x = 3 → A[3]')          // a prefetch
    expect(resultText(null)).toBe('')                                        // a program without data
  })

  const trace = {
    registers: { a: 0, i: 0 }, value_types: { a: 'single', i: 'word' },
    arrays: [{ name: 'A', type: 'single', values: [5, 6] }],
    steps: [{ oper: 'LOAD', array: 'A', elem: 0, value: 5, regs: { a: 5 } },
            { oper: 'STORE', array: 'A', elem: 1, value: 7, regs: { i: 1 } },
            { oper: 'PREFETCH', array: 'A', elem: 1, regs: {} }],
  }
  it('gives the registers and the memory after each access', () => {
    expect(registersAt(trace, 0).map(r => r.value)).toEqual(['0.0', '0'])
    expect(registersAt(trace, 2)).toEqual([{ name: 'a', value: '5.0', changed: false }, { name: 'i', value: '1', changed: true }])
    expect(elementValue(trace, writesAt(trace, 1), 'A', 1)).toBe('6.0')
    expect(elementValue(trace, writesAt(trace, 2), 'A', 1)).toBe('7.0')
    expect(elementValue(trace, writesAt(trace, 2), 'A', 9)).toBe(null)
    expect(accessValue(trace, trace.steps[1])).toBe('7.0')
    expect(accessValue(trace, trace.steps[2])).toBe(null)
  })
  it('gives nothing for a program without data', () => {
    const plain = { arrays: [{ name: 'A' }], steps: [{ oper: 'LOAD', array: 'A', elem: 0 }] }
    expect(registersAt(plain, 1)).toBe(null)
    expect(elementValue(plain, writesAt(plain, 1), 'A', 0)).toBe(null)
    expect(accessValue(plain, plain.steps[0])).toBe(null)
  })
})
