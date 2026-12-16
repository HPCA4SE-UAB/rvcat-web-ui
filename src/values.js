// The values of an executable program (a program with data), as RVCAT gives them, for the Timeline, the
// Cache panel and the final state. A step (what an executed instruction reads and gives):
//   { r: [[register, value]...], w: [register, value], e: 'A[3]', v: value stored, t: taken }

const isFloat = (type) => type === 'single' || type === 'double'

// A value as the program sees it: integers as they are, floats with 6 significant digits. A vector
// register: the list of its lanes ("–": a lane that a masked store does not write)
export function formatValue(value, type) {
  if (Array.isArray(value)) return `[${value.map(v => (v === null ? '–' : formatValue(v, type))).join(', ')}]`
  if (typeof value !== 'number') return String(value)              // 'NaN', 'inf', '-inf'
  if (!isFloat(type)) return String(value)
  const text = Number(value.toPrecision(6)).toString()
  return /[.e]/.test(text) ? text : text + '.0'
}

// What the instruction reads: "a = 0.5, x = 3" ('' when it reads no register)
export function readsText(step, types = {}) {
  return (step?.r ?? []).map(([name, v]) => `${name} = ${formatValue(v, types[name])}`).join(', ')
}

// What it gives: "x = A[3] = 0.5" (a load), "C[3] = 0.5" (a store), "x = 4", or for a branch one of the
// texts given ('' for a prefetch: it gives no value)
export function resultText(step, types = {}, arrayTypes = {}, { taken = 'taken', notTaken = 'not taken' } = {}) {
  if (!step) return ''
  if (step.w) return `${step.w[0]} = ${step.e ? `${step.e} = ` : ''}${formatValue(step.w[1], types[step.w[0]])}`
  if ('v' in step) return `${step.e} = ${formatValue(step.v, arrayTypes[String(step.e).split('[')[0]])}`
  if ('t' in step) return step.t ? taken : notTaken
  return ''
}

// Both: "a = 0.5, b = 0.7 → t = 1"
export function stepText(step, types, arrayTypes, branchTexts) {
  return [readsText(step, types), resultText(step, types, arrayTypes, branchTexts) || (step?.e ?? '')].filter(Boolean).join(' → ')
}

// Cache panel: the registers after the first n accesses, in program order (null without values):
// [{ name, value, changed }]; changed: written since the previous access
export function registersAt(trace, n) {
  if (!trace?.registers) return null
  const regs = { ...trace.registers }
  const steps = (trace.steps ?? []).slice(0, n)
  for (const s of steps) Object.assign(regs, s.regs ?? {})
  const last = steps.at(-1)?.regs ?? {}
  return Object.entries(regs).map(([name, v]) => ({ name, value: formatValue(v, trace.value_types?.[name]), changed: name in last }))
}

// The elements written by the first n accesses: Map "array:elem" -> value
export function writesAt(trace, n) {
  const writes = new Map()
  if (!trace?.registers) return writes
  for (const s of (trace.steps ?? []).slice(0, n))
    if (s.oper === 'STORE' && 'value' in s)
      [s.value].flat().forEach((v, lane) => { if (v !== null) writes.set(`${s.array}:${s.elem + lane}`, v) })
  return writes
}

// The value of an element, given those writes (null: not known)
export function elementValue(trace, writes, name, elem) {
  const array = (trace?.arrays ?? []).find(a => a.name === name)
  const v = writes.get(`${name}:${elem}`) ?? array?.values?.[elem]
  return v === undefined ? null : formatValue(v, array?.type)
}

// The value read or written by an access (null: a prefetch, or a program without values)
export function accessValue(trace, step) {
  if (!step || !('value' in step)) return null
  return formatValue(step.value, (trace?.arrays ?? []).find(a => a.name === step.array)?.type)
}
