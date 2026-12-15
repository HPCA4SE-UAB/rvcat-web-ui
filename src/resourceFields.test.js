import { describe, it, expect } from 'vitest'
import { PROGRAM_DEFAULTS, replaceProgram, completeProgram, missingProgramFields } from './resourceFields'
import { validateProgram, isExecutable } from './common'

const branch = { text: 'if c go back', type: 'BRANCH', oper: '', size: '', destin: '', source1: 'c', source2: '', source3: '', constant: '', stride: 1 }

describe('fields of a program', () => {
  it('a program leaves nothing of the previous one', () => {
    const process = { ROBsize: 64, latencies: { INT: 1 }, iters: 10 }
    replaceProgram(process, { name: 'LIST', sourceNote: 'a list', compile: 'gcc', data: { V: 0 }, N: 8, vlen: 32, rep: 3,
                              mapWidth: { V: 8 }, other: 1, instruction_list: [branch] })
    replaceProgram(process, { name: 'Base', instruction_list: [branch] })
    expect(process).toEqual({ ...PROGRAM_DEFAULTS, name: 'Base', instruction_list: [branch], ROBsize: 64, latencies: { INT: 1 }, iters: 10 })
  })
  it('the empty values are valid, and do not share their lists', () => {
    const p = completeProgram({ name: 'P', instruction_list: [branch] })
    expect(missingProgramFields(p)).toEqual([])
    expect(validateProgram(p, { logicalElementCount: 10 })).toEqual([])
    expect(isExecutable(p)).toBe(false)
    p.declarations.push(1)
    expect(PROGRAM_DEFAULTS.declarations).toEqual([])
  })
})
