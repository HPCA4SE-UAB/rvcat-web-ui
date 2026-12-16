// Control flow of the programs with labels: "go to L" and "if c go to L" (functional.py of RVCAT).
// The program is a list of instructions that starts in the first one and ends after the last one, or
// with a branch to "end". A loop is a backward branch. Each instruction can have a label (field
// "label"; its text does not include it), and the stride of a backward branch is S: the algorithmic
// operations counted each time it is executed. Only for executable programs (with data).
import { t } from '@/i18n'

export const END = 'end'                // reserved label: after the last instruction
const GO_TO = /^\s*(?:if\s+(.+?)\s+)?go\s+to\s+(\S+)\s*$/
const NAME  = /^[A-Za-z_]\w*$/

// { cond: 'c' | null, label } of a branch to a label, null for another text
export function goTo(text) {
  const m = String(text ?? '').match(GO_TO)
  return m ? { cond: m[1] ?? null, label: m[2] } : null
}

export const hasLabels = (list) => (Array.isArray(list) ? list : []).some(i => !!i?.label || !!goTo(i?.text))

// "Lj: x = A[i]" -> { label: 'Lj', text: 'x = A[i]' } (label null: the text has none)
export function splitLabel(text) {
  const m = String(text ?? '').match(/^\s*([A-Za-z_]\w*)\s*:\s*(.*)$/)
  return m ? { label: m[1], text: m[2] } : { label: null, text: String(text ?? '') }
}

// Algorithmic operations of one iteration, for the programs of one loop without labels; a program with
// labels counts them in each loop, and its N is not divided
export const programStride = (list) => (hasLabels(list) ? 1 : Number(list?.at?.(-1)?.stride) || 1)

// The strip of the arrows in the Program panel: one lane (px) for each level of nesting
export const FLOW_LANE = 11
export const flowStripWidth = (loops) => 22 + FLOW_LANE * Math.max(0, ...loops.map(l => l.depth))

// The structure of a program with labels (null without labels):
//   rows:   [{ index, label, to (index of the target, n: the end), depth (loops around it), block, lead }]
//           block: number of its basic block; lead: it is the first instruction of it
//   loops:  [{ first, last, depth, inner }], the outer ones first; one for each target of backward branches
//   blocks: [{ first, last, block: true, inner }], the basic blocks that can be folded: of 2 or more
//           instructions, and not a whole loop (the loop is folded). inner: inside an innermost loop
//   ends:   some branch goes to the end
export function flowOf(list) {
  if (!hasLabels(list)) return null
  const n = list.length, at = new Map()
  list.forEach((i, k) => { if (i?.label && !at.has(i.label)) at.set(i.label, k) })
  const rows = list.map((inst, index) => {
    const g = goTo(inst?.text)
    const to = !g ? null : g.label === END ? n : at.get(g.label) ?? null
    return { index, label: inst?.label ?? '', to, always: !!g && g.cond === null }
  })
  const last = new Map()
  for (const r of rows) if (r.to !== null && r.to <= r.index) last.set(r.to, Math.max(r.index, last.get(r.to) ?? 0))
  const loops = [...last].map(([first, end]) => ({ first, last: end })).sort((a, b) => a.first - b.first || b.last - a.last)
  const inside = (a, b) => a !== b && b.first <= a.first && a.last <= b.last
  for (const l of loops) {
    l.depth = loops.filter(o => inside(l, o)).length
    l.inner = !loops.some(o => inside(o, l))
  }
  const leads = new Set([0])
  for (const r of rows) if (r.to !== null) { leads.add(r.to); leads.add(r.index + 1) }
  let block = -1
  for (const r of rows) {
    r.lead = leads.has(r.index)
    if (r.lead) block++
    r.block = block
    r.depth = loops.filter(l => l.first <= r.index && r.index <= l.last).length
  }
  const blocks = rows.filter(r => r.lead).map(r => ({ first: r.index, last: rows.findLast(x => x.block === r.block).index, block: true }))
    .filter(b => b.last > b.first && !loops.some(l => l.first === b.first && l.last === b.last))
  for (const b of blocks) b.inner = loops.some(l => l.inner && l.first <= b.first && b.last <= l.last)
  return { rows, loops, blocks, ends: rows.some(r => r.to === n) }
}

// The rows of the table of a program with labels, with some loops and basic blocks folded (a Set of
// foldKey): [{ index, fold (the loop or the block folded in this row, or null) }]
export const foldKey = (part) => (part.block ? 'b' : 'l') + part.first
export function foldedRows(flow, count, folded) {
  const rows = []
  for (let i = 0; i < count; i++) {
    const fold = [...(flow?.loops ?? []), ...(flow?.blocks ?? [])].find(p => p.first === i && folded.has(foldKey(p))) ?? null
    rows.push({ index: i, fold })
    if (fold) i = fold.last
  }
  return rows
}

// The S of each branch when it is not written: 1 in an innermost loop, 0 in the other branches
export function defaultOperations(list) {
  const flow = flowOf(list)
  return (list ?? []).map((_, i) => {
    const to = flow?.rows[i].to
    return to !== null && to !== undefined && to <= i && flow.loops.some(l => l.first === to && l.inner) ? 1 : 0
  })
}

// The errors of the labels and branches: [{ index, message }]
export function flowErrors(list) {
  if (!hasLabels(list)) return []
  const errors = []
  const add = (index, message) => errors.push({ index, message })
  const names = new Set(list.flatMap(i => [i?.destin, i?.source1, i?.source2, i?.source3]).filter(Boolean))
  const seen = new Map()
  list.forEach((inst, index) => {
    const label = inst?.label
    if (label) {
      if (!NAME.test(label)) add(index, t('"{label}" is not a valid label: use letters, digits and _.', { label }))
      else if (label === END) add(index, t('The label "end" is reserved: it is the end of the program.'))
      else if (seen.has(label)) add(index, t('The label {label} is repeated: instruction {i} has it too.', { label, i: seen.get(label) }))
      else if (names.has(label)) add(index, t('The label {label} has the name of a variable or of an array.', { label }))
      if (!seen.has(label)) seen.set(label, index)
    }
  })
  list.forEach((inst, index) => {
    const g = goTo(inst?.text)
    if (g) {
      if (g.label !== END && !seen.has(g.label)) add(index, t('There is no label {label}.', { label: g.label }))
      if (g.cond !== null && !NAME.test(g.cond))
        add(index, t('The condition of a branch is a variable: write "c = {cond}", and then "if c go to {label}".', { cond: g.cond, label: g.label }))
    } else if (inst?.type === 'BRANCH')
      add(index, t('In a program with labels, the branches are written "go to L" or "if c go to L".'))
  })
  return errors
}

// The instructions that are never reached
export function unreachable(list) {
  const flow = flowOf(list)
  if (!flow) return []
  const seen = new Set(), todo = [0]
  while (todo.length) {
    const i = todo.pop()
    if (i >= list.length || seen.has(i)) continue
    seen.add(i)
    const r = flow.rows[i]
    if (r.to !== null) todo.push(r.to)
    if (!r.always) todo.push(i + 1)
  }
  return flow.rows.map(r => r.index).filter(i => !seen.has(i))
}

// A program of one loop ("if c go back", "if c skip k") written with labels
export function toLabels(list) {
  if (hasLabels(list)) return list
  const n = list.length, out = list.map(i => ({ ...i }))
  const used = new Set(list.flatMap(i => [i.destin, i.source1, i.source2, i.source3]).filter(Boolean))
  const free = (base) => { let name = base; for (let k = 2; used.has(name); k++) name = base + k; used.add(name); return name }
  const labelAt = (k, base) => (out[k].label ||= free(base))
  list.forEach((inst, i) => {
    if (inst.type !== 'BRANCH') return
    const loop = i === n - 1
    const k = loop ? 0 : Math.min(i + 1 + (Number(inst.constant) || 1), n - 1)
    const { prob, ...rest } = inst              // (the outcome depends on the data)
    void prob
    out[i] = { ...rest, ...(out[i].label ? { label: out[i].label } : {}), constant: '', stride: loop ? Number(inst.stride) || 1 : 0 }
    out[i].text = `if ${inst.source1 || 'c'} go to ${labelAt(k, loop ? 'Loop' : 'Next')}`
  })
  return out
}

// The iteration of each loop around an instruction, from the outermost: [2, 5] -> "2.5" ("": no loop)
export const pathText = (path) => (Array.isArray(path) ? path.join('.') : '')
