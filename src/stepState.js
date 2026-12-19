// The view "Step by step" of the Timeline: the state of the registers and of the memory in a cycle, and the
// moves of the cursor in program order. Pure functions (the component gives them the timeline).
//
// The state: each executed instruction changes it when its value is written (an operation or a load: in
// its W; a store: when it writes the cache). RVCAT gives, with the timeline of an executable program,
// "initial" (the registers and the arrays before the execution) and a step for each row
// ({ r: [[register, value]...], w: [register, value], e: 'V[3]', v: value stored }, src/values.js).
import { formatValue } from '@/values'

// The element of a memory access: "V[3]", "A[1][2]", "V[8:15]" (the lanes of a vector), "A[1][2:5]"
export function parseElement(e) {
  const m = /^([^[\]]+)(?:\[(\d+)\])?\[(\d+)(?::(\d+))?\]$/.exec(String(e ?? ''))
  if (!m) return null
  const [, name, row, from, to] = m
  return { name, row: row === undefined ? null : Number(row), from: Number(from), to: Number(to ?? from) }
}
// its elements, as indices of the array (an array of 2 dimensions: row by row)
export function elementIndices(p, dims) {
  if (!p) return []
  const base = p.row === null ? 0 : p.row * (Number(dims?.[1]) || 0)
  return Array.from({ length: p.to - p.from + 1 }, (_, k) => base + p.from + k)
}

const SHOWN = 16          // an array with at most so many elements is shown whole
const WINDOW = 8          // else, a window of so many elements around the last one used

// The state in cycle col (the effects with at <= col are done):
//   data:    { initial, valueTypes, arrayTypes }
//   effects: [{ row, step, at }] in program order (at: the cycle of its effect; Infinity: not in the timeline)
//   current: the row of the cursor (its registers read and its elements are marked), or null
// Gives { registers: [{ name, value, changed, read }], arrays: [{ name, length, first, cells: [{ index, value,
// changed, used }]}] }; changed: written in this same cycle
export function stateAt(data, effects, col, current = null) {
  const types = data?.valueTypes ?? {}, arrayTypes = data?.arrayTypes ?? {}
  const regs = new Map(Object.entries(data?.initial?.registers ?? {}))
  const order = []
  const see = (name) => { if (!order.includes(name)) order.push(name) }
  const memory = new Map((data?.initial?.arrays ?? []).map(a => [a.name, { ...a, values: a.values ? [...a.values] : null }]))
  const changed = new Set(), written = new Map(), lastUsed = new Map()
  let mine = null
  for (const { row, step, at } of effects) {
    if (!step || typeof step !== 'object') continue
    for (const [name] of step.r ?? []) see(name)
    if (step.w) see(step.w[0])
    const done = at <= col
    if (row === current) mine = step
    const p = parseElement(step.e), array = p && memory.get(p.name)
    if (array && (done || row === current)) lastUsed.set(p.name, elementIndices(p, array.dims)[0])
    if (!done) continue
    if (step.w) {
      regs.set(step.w[0], step.w[1])
      if (at === col) changed.add(step.w[0])
    }
    else if ('v' in step && array?.values) {
      elementIndices(p, array.dims).forEach((index, lane) => {
        const v = Array.isArray(step.v) ? step.v[lane] : step.v
        if (v === null || v === undefined) return
        array.values[index] = v
        if (at === col) written.set(`${p.name}:${index}`, true)
      })
    }
  }
  for (const name of regs.keys()) see(name)
  const reads = new Set((mine?.r ?? []).map(([name]) => name))
  const registers = order.map(name => ({
    name, value: regs.has(name) ? formatValue(regs.get(name), types[name]) : '–',
    changed: changed.has(name), read: reads.has(name), writes: mine?.w?.[0] === name }))
  const used = mine ? parseElement(mine.e) : null
  const arrays = [...memory.values()].filter(a => a.values).map(a => {
    const length = a.values.length, mark = new Set(used?.name === a.name ? elementIndices(used, a.dims) : [])
    const focus = lastUsed.get(a.name) ?? 0
    const first = length <= SHOWN ? 0 : Math.max(0, Math.min(length - WINDOW, focus - 2))
    const count = length <= SHOWN ? length : WINDOW
    const cells = Array.from({ length: count }, (_, k) => first + k).map(index => ({
      index, value: formatValue(a.values[index], arrayTypes[a.name] ?? a.type),
      changed: written.has(`${a.name}:${index}`), used: mark.has(index) }))
    return { name: a.name, length, first, cells }
  })
  return { registers, arrays }
}

// The registers shown, in 2 columns and at most 3 lines (size 6): if there are more, a window that follows the
// execution, by lines of 2, with the most important one: the register written in this cycle (first the one of
// the instruction of the cursor: out of order, others can be written in the same cycle), else the one that the
// instruction of the cursor writes, else one that it reads. { first, shown }
export function registerWindow(registers, size = 6) {
  if (registers.length <= size) return { first: 0, shown: registers }
  const at = (...keys) => registers.findIndex(r => keys.every(k => r[k]))
  const focus = [at('changed', 'writes'), at('changed'), at('writes'), at('read')].find(k => k >= 0) ?? 0
  const first = Math.max(0, Math.min(Math.floor((focus - 2) / 2) * 2, registers.length - size))
  return { first, shown: registers.slice(first, first + size) }
}

// The cursor in program order (Enter / Shift+Enter): the next cell of its row; after its last cell, the first
// cell of the next instruction (dir -1: before its first cell, the last cell of the previous one).
//   line(row) -> { start, states } (null: the row is not shown), rows: the rows in program order
export function programStep(dir, { row, col }, line, rows) {
  const l = line(row)
  if (!l?.states.length) return null
  if (col < 0) return dir > 0 ? { row, col: l.start } : null
  const i = col - l.start
  if (l.states[i + dir] !== undefined && i + dir >= 0) return { row, col: col + dir }
  const k = rows.indexOf(row)
  for (let j = k + dir; j >= 0 && j < rows.length; j += dir) {
    const o = line(rows[j])
    if (o?.states.length) return { row: rows[j], col: dir > 0 ? o.start : o.start + o.states.length - 1 }
  }
  return null
}

// Page Down / Page Up: the cell where an instruction changes the state (effect(row) gives its cycle): the one
// of this instruction if the cursor is before it (after it, for Page Up), or else the one of the next
// (previous) instruction
export function effectStep(dir, { row, col }, effect, rows) {
  const here = effect(row)
  if (here !== null && (dir > 0 ? col < here : col > here)) return { row, col: here }
  const k = rows.indexOf(row)
  for (let j = k + dir; j >= 0 && j < rows.length; j += dir) {
    const at = effect(rows[j])
    if (at !== null) return { row: rows[j], col: at }
  }
  return null
}
