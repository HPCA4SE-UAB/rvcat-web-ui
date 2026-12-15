// The program files: the ones of public/program, or the file of the variable PROGRAM (a program being
// written):  PROGRAM=path/to/program.json npx vitest run --reporter=default src/programFiles.test.js
// The warnings are printed; the errors make the test fail.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { checkProgramFile } from './programFileCheck'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = join(ROOT, 'public', 'program')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const files = process.env.PROGRAM ? [resolve(process.env.PROGRAM)]
  : [...readdirSync(PUBLIC).filter(f => f.endsWith('.json')).map(f => join(PUBLIC, f)),
     join(ROOT, '.claude', 'skills', 'rvcat-lessons', 'example-program.json')]

describe('program files', () => {
  it.each(files.map(file => [basename(file), file]))('%s', (_, file) => {
    const { errors, warnings } = checkProgramFile(read(file))
    if (warnings.length) console.warn(`${file}: ${warnings.length} warnings\n  ${warnings.join('\n  ')}`)
    expect(errors).toEqual([])
  })
})

describe('checkProgramFile', () => {
  const list = () => read(join(PUBLIC, 'LIST.json'))
  it('finds a dependence lost in the fields', () => {
    const p = list()
    p.instruction_list[2].source2 = ''                     // s = s + v, without v
    expect(checkProgramFile(p).errors.join()).toMatch(/instruction 2 .*reads v/)
  })
  it('finds a wrong destination', () => {
    const p = list()
    p.instruction_list[2].destin = 'v'
    expect(checkProgramFile(p).errors.join()).toMatch(/destin is "v"/)
  })
  it('rejects what an executable program cannot have yet', () => {
    expect(checkProgramFile({ ...list(), rep: 2 }).errors.join()).toMatch(/rep > 1/)
  })
})
