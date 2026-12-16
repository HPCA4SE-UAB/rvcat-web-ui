// Short description (10 to 30 words) of an instruction of the simulated program, as the simulator
// executes it: the element of memory and how it advances, operands, latency and ports, branches.
import { END, flowOf, goTo, hasLabels } from './controlFlow.js'
import { isConditionalBranch, skipCount } from './branches.js'
import { t } from '@/i18n'

const portsText = (mask) => {
  const ports = []
  for (let p = 0; p < 32; p++) if ((Number(mask) >> p) & 1) ports.push(`P${p}`)
  return ports.join(', ')
}
// singular / plural texts: "{n} cycles"
const pl = (n, one, many) => t(n === 1 ? one : many, { n })

// The access as the text writes it: "NEXT[p]", "A[i][j]" (null: not found)
function reference(inst) {
  const name = String(inst.source2 ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return name ? String(inst.text ?? '').match(new RegExp(`(?<!\\w)${name}\\s*(\\[[^\\]]*\\])+`))?.[0] ?? null : null
}

// "x[0:3] = shuffle(y[0:3], z[0:3], [0, 4, 1, 5])" -> { v: 'x', list: 'y[0], z[0], y[1], z[1]' } (null: it does
// not say its lanes)
export function shuffledLanes(text) {
  const [, v, sources, pattern] = String(text ?? '').match(/^\s*(\w+)\s*\[[^\]]*\]\s*=\s*(?:shuffle|permute)\s*\((.+),\s*\[([\d,\s]+)\]\s*\)\s*$/) ?? []
  if (!v) return null
  const lanes = [...sources.matchAll(/(\w+)\s*\[\s*(\d+)\s*:\s*(\d+)\s*\]/g)]
    .flatMap(([, name, lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, k) => `${name}[${Number(lo) + k}]`))
  return { v, list: pattern.split(',').map(k => lanes[Number(k)] ?? '?').join(', ') }
}

// The operation, from the text: "c = p != 0", "s = s + a*x", "b = lt ? b+h : b"... (null: not understood)
function operationText(inst) {
  // (the lanes are said apart: "a[0:3]" is a)
  const lanes = shuffledLanes(inst.text)
  if (lanes) return t('Puts in the lanes of {v}, from lane 0: {list}', lanes)
  const text = String(inst.text ?? '').replace(/\[[^\]]*\]/g, '').trim()
  const [, v, e] = text.match(/^(\w+)\s*=\s*(?!=)(.+)$/) ?? []
  if (!v) return null
  const X = '([\\w.]+)'
  const is = (re) => e.match(new RegExp(`^${re.replaceAll(' ', '\\s*')}$`))
  let m
  if ((m = is(`(.+?) \\? (.+?) : (.+)`))) return t('If {c} is true, it leaves {x} in {v}, and if not, {y}: a choice without a branch', { c: m[1].trim(), x: m[2].trim(), y: m[3].trim(), v })
  if ((m = is(`${X} (==|!=|<=|>=|<|>) ${X}`)))
    return t('Compares {a} with {b}: {v} is true if {cond}', { a: m[1], b: m[3], v, cond: `${m[1]} ${m[2]} ${m[3]}` })
  if ((m = is(`${X} \\* ${X} \\+ ${X}`))) return t('Multiplies {a} by {b} and adds {c}, all in one operation, and leaves the result in {v}', { a: m[1], b: m[2], c: m[3], v })
  if ((m = is(`${X} \\+ ${X} \\* ${X}`))) return t('Multiplies {a} by {b} and adds {c}, all in one operation, and leaves the result in {v}', { a: m[2], b: m[3], c: m[1], v })
  if ((m = is(`${X} \\+ ${X}`)))
    return m[1] === v ? t('Adds {b} to {v}', { b: m[2], v }) : m[2] === v ? t('Adds {b} to {v}', { b: m[1], v })
                      : t('Adds {a} and {b}, and leaves the result in {v}', { a: m[1], b: m[2], v })
  if ((m = is(`${X} - ${X}`)))
    return m[1] === v ? t('Subtracts {b} from {v}', { b: m[2], v }) : t('Subtracts {b} from {a}, and leaves the result in {v}', { a: m[1], b: m[2], v })
  if ((m = is(`${X} \\* ${X}`))) return t('Multiplies {a} by {b}, and leaves the result in {v}', { a: m[1], b: m[2], v })
  if ((m = is(`${X} (<<|>>) (\\d+)`))) {
    const k = { a: m[1], v, bits: pl(Number(m[3]), '1 bit', '{n} bits'), p: 2 ** Number(m[3]) }
    return m[2] === '>>' ? t('Shifts {a} {bits} to the right (it divides by {p}), and leaves the result in {v}', k)
                         : t('Shifts {a} {bits} to the left (it multiplies by {p}), and leaves the result in {v}', k)
  }
  if ((m = is(`(double|single|byte|word|long) \\( ${X} \\)`))) return t('Converts {a} to {size}, and leaves the result in {v}', { a: m[2], size: m[1], v })
  if ((m = is(`(sum|min|max) \\( ${X} \\)`)))
    return m[1] === 'sum' ? t('Adds all the lanes of {a}, two by two, and leaves the result in {v}', { a: m[2], v })
      : m[1] === 'min' ? t('Leaves in {v} the smallest lane of {a}', { a: m[2], v }) : t('Leaves in {v} the greatest lane of {a}', { a: m[2], v })
  if ((m = is(`any \\( ${X} \\)`))) return t('{v} is true if {a} is true in some lane', { a: m[1], v })
  if ((m = is(`all \\( ${X} \\)`))) return t('{v} is true if {a} is true in all the lanes', { a: m[1], v })
  if ((m = is(`none \\( ${X} \\)`))) return t('{v} is true if {a} is false in all the lanes', { a: m[1], v })
  if ((m = is(`(?:permute|shuffle) \\( ${X} , ${X} \\)`))) return t('Takes elements of {a} and {b}, in another order, and leaves them in {v}', { a: m[1], b: m[2], v })
  if ((m = is(`(?:permute|shuffle) \\( ${X} \\)`))) return t('Puts elements of {a} in another order, and leaves them in {v}', { a: m[1], v })
  if ((m = is(X))) return /^\s*\w+\s*\[[^\]]*:[^\]]*\]\s*=\s*[\w.]+\s*$/.test(String(inst.text))
    ? t('Leaves {a} in all the lanes of {v}', { a: m[1], v }) : t('Leaves {a} in {v}', { a: m[1], v })
  return t('Computes {expr}, and leaves the result in {v}', { expr: e.trim(), v })
}

// options: executable: the program has data, so that its addresses and the outcome of its branches are
// the real ones; after: the list is the block after each repetition; repStrides: elements that the
// accesses to each array advance in each repetition; predictor: with the predictor of the branches
export function instructionSummary(list, index, { executable = false, after = false, repStrides = {}, predictor = true } = {}) {
  const inst = list?.[index]
  if (!inst) return ''
  const lat   = Number.isFinite(inst.latency) ? inst.latency : null
  const ports = portsText(inst.ports)
  const exec  = lat === null ? '' : ' ' + t('Latency {cycles}', { cycles: pl(lat, '1 cycle', '{n} cycles') }) + `${ports ? `, ${ports}` : ''}.`
  const L     = Number(inst.lanes) || 1

  const labels = hasLabels(list)
  if (inst.type === 'BRANCH' && labels) {
    const flow = flowOf(list), { to, label, always } = { ...flow.rows[index], label: goTo(inst.text)?.label ?? '?' }
    const place = label === END ? t('the end of the program') : t('instruction {i} ({label})', { i: to ?? '?', label })
    const what = always ? t('Goes always to {place}.', { place })
                        : t('Conditional branch: goes to {place} if {c} is true, and if not, goes on to the next instruction.', { place, c: inst.source1 || '?' }) +
                          (predictor ? ' ' + t('Predicted by a 2-bit counter.') : '')
    if (to === null || to > index) return what + exec
    const S = Number(inst.stride) || 0
    return `${what} ${t('It closes a loop.')} ` + (S ? t('It counts {ops} each time it is executed.', { ops: pl(S, '1 algorithmic operation', '{n} algorithmic operations') })
                                                  : t('It counts no algorithmic operations.')) + exec
  }
  if (inst.type === 'BRANCH') {
    if (index === list.length - 1 && after)
      return t('Branch of the outer loop: the next repetition of the loop starts while {c} is true.', { c: inst.source1 || 'c' }) + exec
    if (index === list.length - 1) {
      const S = Number(inst.stride) || 1
      return t('Loop branch: repeats the body while {c} is true; {ops} per iteration.',
               { c: inst.source1 || 'c', ops: pl(S, '1 algorithmic operation', '{n} algorithmic operations') }) + exec
    }
    if (isConditionalBranch(list, index)) {
      const m = inst.mispredict ?? ''
      const k = skipCount(inst) || 1
      if (executable)
        return t('Conditional branch: skips the next {k} if {c} is true.',
                 { c: inst.source1 || '?', k: pl(k, '1 instruction', '{n} instructions') }) + (predictor ? ' ' + t('Predicted by a 2-bit counter.') : '') + exec
      return t('Conditional branch on {c}: skips the next {k} with probability {p};',
               { c: inst.source1 || '?', k: pl(k, '1 instruction', '{n} instructions'), p: inst.prob ?? 0.5 }) + ' ' +
             (m === '' ? t('mispredicted as a 2-bit predictor says.') : t('mispredicted at rate {m}.', { m })) + exec
    }
  }

  if (inst.type === 'MEM' || inst.type === 'VMEM') {
    const s = Number(inst.stride) || 0
    const c = Number(String(inst.constant ?? '').trim() || 0)
    const what  = L > 1 ? t('{n} {size}s', { n: L, size: inst.size }) : t('one {size}', { size: inst.size })
    const array = inst.source2 || '?'
    const ref   = reference(inst) ?? array
    if (inst.access === 'search') {     // binary search: the element depends on the key
      const probe = inst.oper === 'PREFETCH'
        ? t('the element probed {later} if the key goes {path}', {
            later: pl(inst.ahead ?? 1, '1 iteration later', '{n} iterations later'),
            path: String(inst.path ?? '').split('').map(c => (c === 'R' ? t('right') : t('left'))).join(', ') })
        : t('the element probed by a binary search (it depends on the key)')
      return (inst.oper === 'PREFETCH'
        ? t('Requests into the cache the block of {probe}, of {array} (software prefetch: it does not wait for the block).', { probe, array })
        : t('Loads {what} of {array} into {v}: {probe}.', { what, array, v: inst.destin || '?', probe })) + exec
    }
    const elements = (n) => pl(Math.abs(n), '1 element', '{n} elements')
    // with stride 0, an index that the loop computes depends on the data (e.g. p = NEXT[p])
    const indexes = (inst.oper === 'STORE' ? [inst.source3] : [inst.source1, inst.source3]).filter(Boolean)
    const byData  = executable && (labels ? indexes.length > 0 : s === 0 && indexes.some(v => list.some(i => i.destin === v)))
    const perRep  = Number(repStrides?.[inst.source2]) || 0
    const where = labels  ? (byData ? t('The element is given by the value of {v}.', { v: indexes.join(', ') }) : '')
                : byData  ? t('The element depends on the data, through {v}: it has no fixed stride.', { v: indexes.join(', ') })
                : after   ? (perRep ? t('It starts at element {c} and advances {elements} per repetition.', { c, elements: elements(perRep) })
                                    : t('It is the same element in every repetition.'))
                : s === 0 ? t(L > 1 ? 'They are the same elements in every iteration.' : 'It is the same element in every iteration.')
                : s < 0   ? t('It starts at element {c} and goes back {elements} per iteration.', { c: c ? `N−${c}` : 'N', elements: elements(L * s) })
                :           t('It starts at element {c} and advances {elements} per iteration.', { c, elements: elements(L * s) })
    const mask  = inst.mask ? ', ' + t('only lanes where {m} is true', { m: inst.mask }) : ''
    const what1 = inst.oper === 'PREFETCH' ? t('Requests into the cache the block of {ref} (software prefetch: it does not wait for the block)', { ref })
                : inst.oper === 'STORE'    ? t('Stores {v} into {ref} ({what})', { v: inst.source1 || '?', ref, what })
                :                            t('Loads {ref} into {v} ({what})', { ref, what, v: inst.destin || '?' })
    const rep = !after && !byData && perRep
      ? ' ' + t('In each repetition of the loop it starts {elements} further on.', { elements: elements(perRep) }) : ''
    return `${what1}${mask}. ${where}${rep}${exec}`
  }

  const said = operationText(inst)
  if (said) return `${said} (${inst.type}.${inst.oper}${inst.size ? ` ${inst.size}` : ''}${L > 1 ? ' ' + t('on {n} lanes', { n: L }) : ''}).${exec}`
  const sources = [inst.source1, inst.source2, inst.source3].filter(Boolean)
  const operands = [...sources, ...(String(inst.constant ?? '').trim() ? [String(inst.constant).trim()] : [])]
  return `${inst.type}.${inst.oper}${inst.size ? ` ${inst.size}` : ''}${L > 1 ? ' ' + t('on {n} lanes', { n: L }) : ''}: ` +
         `${inst.destin || '?'} ← ${operands.join(', ') || '—'}.${exec}`
}
