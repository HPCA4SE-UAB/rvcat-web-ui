import { describe, expect, it } from 'vitest'
import { executionFields, isExecutable, validateProgram } from './common'
import { programDraftFrom } from './editDrafts'
import fs from 'node:fs'

const program = name => JSON.parse(fs.readFileSync(`public/program/${name}.json`, 'utf-8'))

describe('executable programs (functional execution)', () => {
  it('sends the data and the declarations only when the program has data', () => {
    const list = program('LIST')
    expect(isExecutable(list)).toBe(true)
    expect(Object.keys(executionFields(list))).toEqual(['data', 'declarations'])
    expect(executionFields(list).data).not.toBe(list.data)        // a copy
    expect(executionFields(program('f0'))).toEqual({})
  })

  it('validates the field data', () => {
    const p = program('f1-random')
    expect(validateProgram(p)).toEqual([])
    expect(validateProgram({ ...p, data: [1, 2] }).join(' ')).toMatch(/data/)
  })

  it('the examples are valid and listed', () => {
    const index = JSON.parse(fs.readFileSync('public/index.json', 'utf-8'))
    for (const name of ['Base', 'V1', 'V2', 'f1-random', 'f1-sorted', 'BSEARCH-data', 'LIST', 'MATRIX-sum', 'SORT-insertion',
                        'SEARCH-linear', 'IF-else', 'SUM-unrolled']) {
      expect(index.program).toContain(name)
      expect(validateProgram(program(name))).toEqual([])
      expect(isExecutable(program(name))).toBe(true)
    }
  })

  it('the editor keeps the data', () => {
    const list = program('LIST')
    expect(programDraftFrom(list).data).toEqual(list.data)
  })
})
