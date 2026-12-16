// Vector instructions of the executable programs: their texts, their values and their tooltips
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { analyzeProgramText, parseInstruction } from './instructionText'
import { formatValue, writesAt } from './values'
import { instructionSummary, shuffledLanes } from './instructionSummary'
import { checkProgramFile } from './programFileCheck'

const program = (name) => JSON.parse(readFileSync(`public/program/${name}.json`, 'utf8'))

describe('texts of vector instructions', () => {
  it('reads the lanes of a shuffle', () => {
    expect(parseInstruction('x[0:3] = shuffle(y[0:3], z[0:3], [0, 4, 1, 5])').p).toMatchObject({ op: 'shuffle', L: 4, sources: ['y', 'z'], pattern: [0, 4, 1, 5] })
    expect(parseInstruction('x[0:3] = shuffle(y[0:3], z[0:3])').p.pattern).toBeUndefined()
    expect(parseInstruction('x[0:3] = shuffle(y[0:3], [0, 1])').ok).toBe(false)            // 2 lanes for a result of 4
    expect(parseInstruction('x[0:1] = shuffle(y[0:3], [0, 4])').ok).toBe(false)            // y has the lanes 0-3
  })

  it('gives the fields of the lane 0 and of a broadcast', () => {
    const list = [{ text: 'x[0:3] = k' }, { text: 's = x[0] + y[0]' }, { text: 'y[0:3] = x[0:3] + x[0:3]' }, { label: 'L', text: 'go to L', type: 'BRANCH' }]
    const { derived } = analyzeProgramText(list, [{ name: 'k', type: 'FLOAT', size: 'double' }])
    expect(derived[0]).toMatchObject({ type: 'VFLOAT', oper: 'SHUFFLE', destin: 'x', source1: 'k', lanes: 4 })
    expect(derived[1]).toMatchObject({ type: 'FLOAT', oper: 'ADD', size: 'double', destin: 's', source1: 'x', source2: 'y', lanes: 1 })
    const move = [{ text: 'x[0:3] = 1' }, { text: 'k = x[0]' }, { text: 'k = x[0] + 1' }, { label: 'L', text: 'go to L', type: 'BRANCH' }]
    const ints = analyzeProgramText(move, [{ name: 'k', type: 'INT', size: 'word' }])
    expect(ints.derived[1]).toMatchObject({ type: 'VINT', oper: 'CVT', destin: 'k', source1: 'x', lanes: 4 })
    expect(ints.warnings.filter(w => w.code === 'T7').map(w => w.index)).toEqual([2])
    expect(parseInstruction('s = sum(x[0:3])').ok).toBe(false)                              // no instruction does it
  })

  it('the fields of the examples agree with their texts', () => {
    for (const name of ['SUM-scalar', 'SUM-simd', 'f2', 'f2-AVX', 'IF-simd']) {
      const p = program(name)
      expect([name, analyzeProgramText(p.instruction_list, p.declarations).warnings.filter(w => w.code === 'T2').map(w => w.message)]).toEqual([name, []])
      expect([name, checkProgramFile(p).errors]).toEqual([name, []])
    }
  })

  it('an executable program needs the lanes of a shuffle, and results that exist', () => {
    const p = program('f2-AVX')
    p.instruction_list[2].text = 'p0[0:7] = permute(a0[0:7])'
    p.data.results = ['D']
    expect(checkProgramFile(p).errors.join()).toMatch(/instruction 2 .*lanes of the result.*register or array D/)
  })
})

describe('values and tooltips of vectors', () => {
  it('shows the lanes', () => {
    expect(formatValue([0.1, null, 2], 'single')).toBe('[0.1, –, 2.0]')
  })
  it('a masked store writes only some elements', () => {
    const writes = writesAt({ registers: {}, steps: [{ oper: 'STORE', array: 'C', elem: 4, value: [null, 7] }] }, 1)
    expect([...writes]).toEqual([['C:5', 7]])
  })
  it('says where each lane comes from', () => {
    expect(shuffledLanes('x[0:3] = shuffle(y[4:5], z[0:1], [0,2,1,3])')).toEqual({ v: 'x', list: 'y[4], z[0], y[5], z[1]' })
    const list = program('IF-simd').instruction_list
    expect(instructionSummary(list, list.length - 1, { executable: true })).toMatch(/l\[0\] in hi/)
  })
})
