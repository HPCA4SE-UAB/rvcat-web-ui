// A check of a program file, for the authors of programs (people or AIs): the rules that RVCAT applies
// when it loads a program, the coherence rules of the editor, and the agreement between the text of
// each instruction and its fields. src/programFiles.test.js applies it to public/program, or to the
// file PROGRAM:
//   PROGRAM=path/to/program.json npx vitest run --reporter=default src/programFiles.test.js
// The values of an executable program are computed from the texts, but its dependences (the timing)
// come from the fields destin and source1..3: a wrong field gives right values and wrong cycles.
// Returns { errors: [...], warnings: [...] } (texts in English).
import { goTo } from './controlFlow'
import { validateProgram, isExecutable } from './common'
import { missingProgramFields } from './resourceFields'
import { checkProgram } from './programChecks'
import { analyzeProgramText, checkDeclarations } from './instructionText'

const str = (v) => String(v ?? '').trim()

// Variables named in an expression (not the functions: single(x), shuffle(y, z)...)
const namesIn = (text) => [...new Set([...text.matchAll(/[A-Za-z_]\w*(?!\w*\s*\()/g)].map(m => m[0]))]

// The variables that a text reads and writes: { reads: [...], dest }, null when it is not understood
function textVariables(inst) {
  const text = str(inst.text)
  let m = text.match(/^if\s+(.+?)\s+(?:go\s+back|skip\s+\d+)$/)
  if (m) return { reads: namesIn(m[1]), dest: '' }
  const g = goTo(text)
  if (g) return { reads: g.cond ? namesIn(g.cond) : [], dest: '' }
  m = text.match(/^prefetch\s+(.+)$/)
  if (m) return { reads: namesIn(m[1]), dest: '' }
  m = text.match(/^([^=<>!]+?)\s*=(?!=)\s*(.+)$/)
  if (!m) return null
  const [, left, right] = m
  const reads = namesIn(right.replace(/\s+if\s+/, ' , '))            // (a masked store: "... if m[0:7]")
  if (inst.oper === 'STORE') return { reads: [...new Set([...reads, ...namesIn(left)])], dest: '' }
  return { reads, dest: left.match(/^[A-Za-z_]\w*/)?.[0] ?? '' }
}

function fieldErrors(list, executable) {
  const errors = [], warnings = []
  const written = new Set(list.map(i => str(i.destin)).filter(Boolean))
  list.forEach((inst, k) => {
    const where = `instruction ${k} (${str(inst.text)}): `
    const v = textVariables(inst)
    if (!v) { (executable ? errors : warnings).push(where + 'the text is not understood'); return }
    const fields = ['source1', 'source2', 'source3', 'mask'].map(f => str(inst[f])).filter(Boolean)
    for (const name of v.reads)
      if (!fields.includes(name)) {
        if (written.has(name)) errors.push(`${where}it reads ${name}, but no source field names it: its dependence is lost`)
        else if (name !== 'N') warnings.push(`${where}it reads ${name}, but no source field names it`)
      }
    for (const name of fields)
      if (!v.reads.includes(name) && name !== v.dest) warnings.push(`${where}a source field names ${name}, but the text does not read it`)
    if (v.dest !== str(inst.destin)) errors.push(`${where}destin is "${str(inst.destin)}", and the text writes "${v.dest}"`)
  })
  return { errors, warnings }
}

export function checkProgramFile(program) {
  const errors = [...validateProgram(program, { logicalElementCount: program?.N ?? 1000 })]
  const warnings = []
  if (errors.length) return { errors, warnings }
  const missing = missingProgramFields(program)
  if (missing.length) warnings.push(`fields not written (write them all, also the empty ones): ${missing.join(', ')}`)
  const list = program.instruction_list
  const executable = isExecutable(program)
  const show = (w) => `${w.code}${w.index >= 0 ? ` instruction ${w.index}` : ''}: ${w.message}`

  const rules = checkProgram(list, { vlen: program.vlen ?? null })
  errors.push(...rules.errors.map(show))
  warnings.push(...rules.warnings.map(show))
  warnings.push(...analyzeProgramText(list, program.declarations ?? []).warnings.map(show))
  warnings.push(...checkDeclarations(program))
  const fields = fieldErrors(list, executable)
  errors.push(...fields.errors)
  warnings.push(...fields.warnings)

  if (executable) {
    list.forEach((inst, k) => {
      if (/=\s*(shuffle|permute)\s*\(/.test(str(inst.text)) && !/\[[\d,\s]+\]\s*\)$/.test(str(inst.text)))
        errors.push(`instruction ${k} (${str(inst.text)}): write the lanes of the result, e.g. shuffle(y[0:3], z[0:3], [0, 4, 1, 5])`)
    })
    const known = new Set([...list.map(i => str(i.destin)), ...Object.keys(program.data.arrays ?? {})])
    for (const name of program.data.results ?? [])
      if (!known.has(name)) errors.push(`data.results: the program has no register or array ${name} to give as a result`)
    if ((program.rep ?? 1) > 1) errors.push('an executable program has no repetitions (rep > 1): write the outer loop, with labels')
    if (program.epilogue?.length) errors.push('an executable program has no epilogue: write those instructions after the loop, with labels')
  }
  return { errors, warnings: [...new Set(warnings)] }
}
