// Programs with labels: "go to L", "if c go to L" (controlFlow.js)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { flowOf, goTo, hasLabels, splitLabel, defaultOperations, flowErrors, unreachable, toLabels, programStride, pathText, foldedRows } from './controlFlow'
import { parseInstruction, analyzeProgramText, deriveRowFields } from './instructionText'
import { validateProgram, normalizeProgramDefaults, getLogicalElementCount } from './common'
import { checkProgram } from './programChecks'
import { instructionSummary } from './instructionSummary'
import { resultCyclesPerAlgOp, resultInstrPerAlgOp, loopStride } from './algOps'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const file = (name) => JSON.parse(readFileSync(join(ROOT, 'public', 'program', `${name}.json`), 'utf8'))
// the same programs written as the body of one loop (the first form, still valid)
const loopFile = (name) => JSON.parse(readFileSync(join(ROOT, 'src', 'fixtures', `${name}-loop.json`), 'utf8'))
const lines = (...texts) => texts.map(s => {
  const { label, text } = splitLabel(s)
  const g = goTo(text)
  return { ...(label ? { label } : {}), text, type: g ? 'BRANCH' : 'INT', source1: g?.cond ?? '' }
})
const sort = file('SORT-insertion').instruction_list

describe('syntax', () => {
  it('reads the branches and the labels', () => {
    expect(goTo('go to L1')).toEqual({ cond: null, label: 'L1' })
    expect(goTo('if c go to end')).toEqual({ cond: 'c', label: 'end' })
    expect(goTo('if c go back')).toBe(null)
    expect(splitLabel('Lj: x = A[i][j]')).toEqual({ label: 'Lj', text: 'x = A[i][j]' })
    expect(splitLabel('x[0:3] = y[0:3]').label).toBe(null)
    expect(parseInstruction('if c go to L').p).toMatchObject({ kind: 'goto', cond: 'c' })
    expect(parseInstruction('if i < N go to L').ok).toBe(false)
  })
  it('knows which programs have labels', () => {
    expect(hasLabels(sort)).toBe(true)
    expect(hasLabels(loopFile('LIST').instruction_list)).toBe(false)
  })
})

describe('structure', () => {
  const flow = flowOf(sort)
  it('finds the loops, nested', () => {
    expect(flow.loops).toEqual([{ first: 1, last: 13, depth: 0, inner: false }, { first: 3, last: 9, depth: 1, inner: true }])
    expect(flow.rows.map(r => r.depth)).toEqual([0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1])
  })
  it('finds the basic blocks', () => {
    expect(flow.rows.filter(r => r.lead).map(r => r.index)).toEqual([0, 1, 3, 6, 10])
    expect(flow.ends).toBe(false)
  })
  it('counts 1 operation in the innermost loops', () => {
    const ops = defaultOperations(sort)
    expect([ops[5], ops[9], ops[13]]).toEqual([0, 1, 0])
  })
  it('finds the instructions never reached', () => {
    expect(unreachable(lines('go to L', 'a = 1', 'L: b = 2'))).toEqual([1])
    expect(unreachable(sort)).toEqual([])
  })
})

describe('checks', () => {
  const messages = (...texts) => flowErrors(lines(...texts)).map(e => e.message).join()
  it('finds the errors of the labels', () => {
    expect(messages('go to L2')).toMatch(/no label L2/)
    expect(messages('L: a = 1', 'L: b = 2')).toMatch(/repeated: instruction 0/)
    expect(messages('end: a = 1')).toMatch(/reserved/)
    expect(messages('L: i = i + 1', 'if i < N go to L')).toMatch(/"c = i < N"/)
    expect(flowErrors([{ label: 'a', text: 'a = 1', type: 'INT', destin: 'a' }])[0].message).toMatch(/name of a variable/)
    expect(messages('L: i = i + 1', 'go to end')).toBe('')
  })
  it('accepts the example programs, and needs data', () => {
    for (const name of ['SORT-insertion', 'MATRIX-sum']) {
      const p = file(name)
      expect(validateProgram(p, { logicalElementCount: p.N })).toEqual([])
      expect(checkProgram(p.instruction_list)).toEqual({ errors: [], warnings: [] })
    }
    expect(validateProgram({ ...file('SORT-insertion'), data: null }).join()).toMatch(/initial data/)
    expect(validateProgram({ ...file('SORT-insertion'), rep: 2 }).join()).toMatch(/outer loop/)
  })
  it('gives S to the branches that do not write it', () => {
    const p = file('SORT-insertion')
    for (const i of p.instruction_list) delete i.stride
    const list = normalizeProgramDefaults(p).instruction_list
    expect([list[9].stride, list[13].stride]).toEqual([1, 0])
  })
})

describe('operations', () => {
  it('N is not divided by the S of a loop', () => {
    const list = lines('L: i = i + 4', 'if c go to L')
    list[1].stride = 4
    expect([programStride(list), loopStride(list), getLogicalElementCount(list, 100)]).toEqual([1, 1, 100])
  })
  it('the results use the operations counted', () => {
    const r = { operations: 400, total_cycles: 800, total_instructions: 2000, total_iterations: 450, context: { program: { stride: 1, labels: true } } }
    expect([resultCyclesPerAlgOp(r), resultInstrPerAlgOp(r)]).toEqual([2, 5])
    expect(resultCyclesPerAlgOp({ ...r, operations: 0 })).toBe(null)
  })
})

describe('texts', () => {
  it('analyzes x = 1 and x = y only in programs with labels', () => {
    const list = [{ text: 'x = 0.5' }, { text: 'i = 0' }, { label: 'L', text: 'y = x' }, { text: 'i = i + 1' },
                  { text: 'c = i < N' }, { text: 'if c go to L', type: 'BRANCH', source1: 'c' }]
    expect(analyzeProgramText(list).infos).toEqual([])
    expect(deriveRowFields(list, 0)).toMatchObject({ type: 'FLOAT', oper: 'ADD', destin: 'x', source1: '', constant: '0.5' })
    expect(deriveRowFields(list, 1)).toMatchObject({ type: 'INT', oper: 'ARITH', size: 'word', constant: '0' })
    expect(deriveRowFields(list, 2)).toMatchObject({ type: 'FLOAT', oper: 'MOVE', destin: 'y', source1: 'x', constant: '' })
    expect(parseInstruction('i = 0').ok).toBe(false)
  })
  it('describes the branches and the accesses', () => {
    expect(instructionSummary(sort, 5, { executable: true })).toMatch(/goes to instruction 10 \(Put\) if c is true/)
    expect(instructionSummary(sort, 9, { executable: true })).toMatch(/closes a loop. It counts 1 algorithmic operation each/)
    expect(instructionSummary(sort, 6, { executable: true })).toMatch(/value of j/)
  })
  it('writes the iteration of each loop', () => {
    expect([pathText([2, 5]), pathText([]), pathText(undefined)]).toEqual(['2.5', '', ''])
  })
})

describe('toLabels', () => {
  it('writes a program of one loop with labels', () => {
    const p = loopFile('f1-random'), list = toLabels(p.instruction_list)
    expect(list.at(-1)).toMatchObject({ text: 'if c go to Loop', stride: 1 })
    expect(list[0].label).toBe('Loop')
    expect(list.find(i => i.text === 'if t go to Next')).toBeTruthy()
    expect(validateProgram({ ...p, instruction_list: list })).toEqual([])
    // the program of the distribution also initializes the index
    const texts = (l) => l.map(i => [i.label ?? '', i.text])
    expect(texts(list)).toEqual(texts(file('f1-random').instruction_list).slice(1))
  })
})

describe('folding', () => {
  // two nested loops: the blocks out of the inner one can be folded
  const list = ['s = 0', 'i = 0', 'j = 0', 'x = A[i][j]', 's = s + x', 'j = j + 1', 'c = j < M', 'if c go to Lj', 'i = i + 1', 'c = i < N', 'if c go to Li']
    .map((text, i) => ({ text, label: { 2: 'Li', 3: 'Lj' }[i] }))
  const flow = flowOf(list)
  it('finds the blocks that can be folded', () => {
    // (not j = 0, of one instruction, and not 3-7, the whole inner loop)
    expect(flow.blocks).toEqual([{ first: 0, last: 1, block: true, inner: false }, { first: 8, last: 10, block: true, inner: false }])
    expect(flowOf([...list.slice(0, 4), { text: 'if x go to Sk' }, ...list.slice(4, 6), { ...list[6], label: 'Sk' }, ...list.slice(7)]).blocks.map(b => b.inner))
      .toEqual([false, true, true, true, false])
  })
  it('gives the rows of the table', () => {
    const rows = (...keys) => foldedRows(flow, list.length, new Set(keys)).map(r => (r.fold ? `${r.index}-${r.fold.last}` : r.index))
    expect(rows('b0', 'b8')).toEqual(['0-1', 2, 3, 4, 5, 6, 7, '8-10'])
    expect(rows('l2', 'b8')).toEqual([0, 1, '2-10'])              // (the outer loop hides its blocks)
    expect(foldedRows(null, 2, new Set())).toHaveLength(2)
  })
})
