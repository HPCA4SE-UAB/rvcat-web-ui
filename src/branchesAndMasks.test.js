import { describe, it, expect } from 'vitest'
import { parseInstruction, deriveRowFields, analyzeProgramText } from './instructionText'
import { checkProgram } from './programChecks'
import { conditionalBranches, conditionalDepth } from './branches'
import { instructionSummary } from './instructionSummary'
import { validateProgram, instructionTiming } from './common'
import f1 from '../public/program/f1.json'
import f1AVX from '../public/program/f1-AVX.json'

describe('conditional branches', () => {
  it('parse "if c skip k" and give the BRANCH fields', () => {
    expect(parseInstruction('if t skip 2').p).toMatchObject({ kind: 'cbranch', cond: 't', skip: 2 })
    expect(parseInstruction('if t skip 0').ok).toBe(false)
    expect(deriveRowFields(f1.instruction_list, 3)).toMatchObject({ type: 'BRANCH', source1: 't', constant: '1' })
  })

  it('compare floats with FLOAT.CMP', () => {
    expect(deriveRowFields(f1.instruction_list, 2, f1.declarations)).toMatchObject({ type: 'FLOAT', oper: 'CMP', size: 'single' })
    // without its own entry, FLOAT.CMP uses the ports and latency of FLOAT.ADD
    expect(instructionTiming({ type: 'FLOAT', oper: 'CMP', size: 'single' }, { 'FLOAT.ADD': 4 }, { 'FLOAT.ADD': 2 }))
      .toEqual({ latency: 4, ports: 2 })
  })

  it('find the conditional blocks', () => {
    expect(conditionalBranches(f1.instruction_list)).toEqual([{ index: 3, skip: 1 }])
    expect(conditionalDepth(f1.instruction_list)).toEqual([0, 0, 0, 0, 1, 0, 0, 0])
  })

  it('check the skip count, the probability and the misprediction rate', () => {
    const list = f1.instruction_list.map(i => ({ ...i }))
    list[3] = { ...list[3], constant: '5', prob: 1.5 }
    expect(checkProgram(list).errors.map(e => e.code)).toEqual(['E5', 'E5'])
    expect(validateProgram({ name: 'x', instruction_list: list }).join(' ')).toMatch(/conditional branch skips/)
  })
})

describe('vector masks and masked stores (f1-AVX)', () => {
  it('parse the mask test and the masked store', () => {
    expect(parseInstruction('t = none(m[0:7])').p).toMatchObject({ op: 'test', L: 8, sources: ['m'] })
    expect(parseInstruction('C[x:x+7] = a[0:7] if m[0:7]').p).toMatchObject({ kind: 'store', value: 'a', mask: 'm', L: 8 })
    expect(parseInstruction('a[0:7] = b[0:7] if m[0:7]').ok).toBe(false)   // only stores have a mask
  })

  it('give the fields of the vector compare, the test and the masked store', () => {
    const list = f1AVX.instruction_list
    expect(deriveRowFields(list, 2, f1AVX.declarations)).toMatchObject({ type: 'VFLOAT', oper: 'CMP', lanes: 8 })
    expect(deriveRowFields(list, 3)).toMatchObject({ type: 'VINT', oper: 'LOGIC', destin: 't', source1: 'm' })
    expect(deriveRowFields(list, 5)).toMatchObject({ type: 'VMEM', oper: 'STORE', mask: 'm', source1: 'a' })
    const a = analyzeProgramText(list), c = checkProgram(list, { vlen: 32 })
    expect([...a.warnings, ...a.infos, ...c.errors, ...c.warnings]).toEqual([])
  })

  it('only a vector store can have a mask', () => {
    const list = f1AVX.instruction_list.map(i => ({ ...i }))
    list[0] = { ...list[0], mask: 'm' }
    expect(validateProgram({ name: 'x', instruction_list: list }).join(' ')).toMatch(/only a vector store/)
  })
})

describe('instruction summaries (Program panel tooltips)', () => {
  const list = f1AVX.instruction_list.map(i => ({ ...i, latency: 3, ports: 0b110 }))
  it('describe memory accesses, operations and branches in a few words', () => {
    expect(instructionSummary(list, 0)).toBe('Loads A[x:x+7] into a (8 words). It starts at element 0 and advances 8 elements per iteration. Latency 3 cycles, P1, P2.')
    expect(instructionSummary(list, 5)).toMatch(/^Stores a into C\[x:x\+7\] \(8 words\), only lanes where m is true\./)
    expect(instructionSummary(list, 2)).toMatch(/^Compares a with b: m is true if a < b \(VFLOAT\.CMP single on 8 lanes\)\./)
    expect(instructionSummary(list, 4)).toMatch(/^Conditional branch on t: skips the next 1 instruction with probability 0\.0039/)
    expect(instructionSummary(list, 8)).toMatch(/^Loop branch: .* 8 algorithmic operations per iteration\./)
    for (let i = 0; i < list.length; i++) {
      const words = instructionSummary(list, i).split(/\s+/).length
      expect({ i, words: words >= 8 && words <= 30 }).toEqual({ i, words: true })
    }
  })
  it('say what an executable program does: addresses and branches that depend on its data', () => {
    const mem = (text, source1, source2, destin, stride) =>
      ({ text, type: 'MEM', oper: 'LOAD', size: 'word', destin, source1, source2, source3: '', constant: '', stride, lanes: 1 })
    const list = [mem('p = NEXT[p]', 'p', 'NEXT', 'p', 0), mem('v = V[p]', 'p', 'V', 'v', 0), mem('k = K[z]', 'z', 'K', 'k', 0),
                  { text: 'if v skip 1', type: 'BRANCH', source1: 'v', constant: '1', prob: 0.5 }, mem('x = X[i]', 'i', 'X', 'x', 1),
                  { text: 'if c go back', type: 'BRANCH', source1: 'c', stride: 1 }]
    const say = (i, options) => instructionSummary(list, i, options)
    const executable = { executable: true }
    expect(say(0, executable)).toBe('Loads NEXT[p] into p (one word). The element depends on the data, through p: it has no fixed stride.')
    expect(say(1, executable)).toContain('depends on the data, through p')
    expect(say(2, executable)).toContain('the same element in every iteration')
    expect(say(3, executable)).toMatch(/^Conditional branch: skips the next 1 instruction if v is true/)
    expect(say(3)).toContain('with probability 0.5')
    expect(say(4, executable)).toContain('starts at element 0 and advances 1 element per iteration')
    expect(say(0)).toContain('the same element in every iteration')      // without data, the simulator does not move it
  })
  it('say the operation in words', () => {
    const say = (text) => instructionSummary([{ text, type: 'INT', oper: 'ARITH', size: 'word' }, {}], 0).replace(' (INT.ARITH word).', '')
    expect(say('c = p != 0')).toBe('Compares p with 0: c is true if p != 0')
    expect(say('i = i + 1')).toBe('Adds 1 to i')
    expect(say('j = j+1')).toBe('Adds 1 to j')
    expect(say('n = n - h')).toBe('Subtracts h from n')
    expect(say('s = s + a*x')).toBe('Multiplies a by x and adds s, all in one operation, and leaves the result in s')
    expect(say('b = lt ? b+h : b')).toBe('If lt is true, it leaves b+h in b, and if not, b: a choice without a branch')
    expect(say('h = n >> 1')).toBe('Shifts n 1 bit to the right (it divides by 2), and leaves the result in h')
    expect(say('z = x & y')).toBe('Computes x & y, and leaves the result in z')
    expect(say('j = 0')).toBe('Leaves 0 in j')
    expect(instructionSummary([{ text: '?', type: 'INT', oper: 'ARITH', destin: 'a', source1: 'b' }, {}], 0)).toBe('INT.ARITH: a ← b.')
  })
  it('say what the block after each repetition does', () => {
    const store = { text: 'Y[i] = s', type: 'MEM', oper: 'STORE', size: 'word', destin: '', source1: 's', source2: 'Y', source3: 'i', constant: '', stride: 0, lanes: 1 }
    const list = [store, { text: 'if c go back', type: 'BRANCH', source1: 'c', stride: 1 }]
    expect(instructionSummary(list, 0, { after: true, repStrides: { Y: 1 } })).toBe('Stores s into Y[i] (one word). It starts at element 0 and advances 1 element per repetition.')
    expect(instructionSummary(list, 1, { after: true })).toMatch(/^Branch of the outer loop/)
  })
})
