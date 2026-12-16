import { goTo, hasLabels } from './controlFlow.js'
import { t as tr } from '@/i18n'
// Consistency between the text of an instruction and its fields (program editor).
// Documented in docs/program-editor-rules.md ("Instruction text").
//
// Canonical grammar of the text (anything else is "not analyzed", and its fields are not checked):
//   x = y op z        op: + - * /  & | ^  << >>  == != < <= > >=     (y, z: variable or number)
//   x = y*z + w       FMA (also w + y*z)
//   x = sqrt(y)
//   x[0:3] = shuffle(y[0:3], z[0:3])   combines the lanes of one or two vector registers
//   x[0:7] = permute(y[0:7], z[0:7])   the same, moving elements across 128-bit blocks
//   x[0:3] = shuffle(y[0:3], z[0:3], [0, 4, 1, 5])   with the lanes of the result: 0-3 are those of y, and
//                     4-7 those of z (an executable program needs them, to compute the values)
//   s = x[0] + y[0]   the lane 0 of a vector register, as a scalar (programs with labels). FLOAT: the scalar
//                     registers are the lane 0 of the vector ones. INT: only k = x[0], a move to a scalar register.
//                     No instruction adds all the lanes (sum(x[0:3])): shuffles and additions do it
//   x[0:3] = y        the same value in all the lanes (programs with labels)
//   t = none(m[0:7])  test of a vector mask: any(), none(), all() -> VINT.LOGIC (e.g. vptest)
//   A[i:i+7] = x[0:7] if m[0:7]       masked store: only the lanes where the mask is true
//   x = double(y)     conversion to the type and size named: single, double (FLOAT), byte, word, long (INT)
//                     x[0:3] = double(y[4:7]) converts the upper half of an 8-lane register
//   x = A[index]      load            A[index] = x      store
//   index:   i+c, a*i+c (forward) · N-c-i, N-c-a*i (backward from the end) · c (fixed element)
//   vectors: x[0:3] is a vector register of 4 lanes; A[i:i+3], A[N-4-i:N-1-i] access 4 elements
//
// Data types are inferred for the whole program: variables that exchange values (operands and
// result of an operation, value and array of a load/store) form one class with one data type.
// The type of a class comes from the operations (/, sqrt, FMA → FLOAT; & | ^ << >>, indexes,
// comparisons → INT), from the Type/Size fields, and from the declarations of the program.

const SIZE_BYTES  = { byte: 1, word: 4, long: 8, single: 4, double: 8 }
const INT_SIZES   = { 1: 'byte', 4: 'word', 8: 'long' }
const FLOAT_SIZES = { 4: 'single', 8: 'double' }
const BINARY      = { '+': 'add', '-': 'add', '*': 'mul', '/': 'div', '&': 'logic', '|': 'logic', '^': 'logic',
                      '<<': 'shift', '>>': 'shift', '==': 'cmp', '!=': 'cmp', '<': 'cmp', '<=': 'cmp',
                      '>': 'cmp', '>=': 'cmp' }
// Operation of each operation class, for INT and FLOAT types (null: not available)
// Conversions: function name -> type and size of the result
export const CONVERSIONS = { single: ['FLOAT', 4], double: ['FLOAT', 8], byte: ['INT', 1], word: ['INT', 4], long: ['INT', 8] }
// Tests of a vector mask (vptest): a scalar condition from the lanes of a mask register
const MASK_TESTS = new Set(['any', 'none', 'all'])
// They are not instructions: the processors combine the lanes with several shuffles and additions
const REDUCTIONS = new Set(['sum', 'min', 'max'])
const OPER = {
  add:   { INT: 'ARITH', FLOAT: 'ADD' },  mul:   { INT: 'ARITH', FLOAT: 'MUL' },
  div:   { INT: null,    FLOAT: 'DIV' },  fma:   { INT: null,    FLOAT: 'FMA' },
  sqrt:  { INT: null,    FLOAT: 'SQRT' }, logic: { INT: 'LOGIC', FLOAT: null },
  shift: { INT: 'SHIFT', FLOAT: null },   cmp:   { INT: 'ARITH', FLOAT: 'CMP' },
  cvt:   { INT: 'CVT',   FLOAT: 'CVT' },
  shuffle: { INT: 'SHUFFLE', FLOAT: 'SHUFFLE' },
  permute: { INT: 'PERMUTE', FLOAT: 'PERMUTE' },
  test:    { INT: 'LOGIC',   FLOAT: null },
  lane:    { INT: 'CVT',     FLOAT: 'MOVE' },    // k = x[0]: from a vector register to a scalar one (FLOAT: the same register)
  move:    { INT: 'MOVE',    FLOAT: 'MOVE' },    // x = y: eliminated by the renaming
  broadcast: { INT: 'SHUFFLE', FLOAT: 'SHUFFLE' },
  set:     { INT: 'ARITH',   FLOAT: 'ADD' },     // x = 1 (programs with labels)
}
// Data type imposed by the operation itself
// (a comparison gives an INT condition, but compares data of any type: FLOAT data -> FLOAT.CMP)
const OP_KIND = { div: 'FLOAT', fma: 'FLOAT', sqrt: 'FLOAT', logic: 'INT', shift: 'INT', test: 'INT' }
const OP_TEXT = { div: '/', fma: 'a*b + c', sqrt: 'sqrt', logic: 'logic operation', shift: 'shift',
                  cmp: 'comparison', cvt: 'conversion', shuffle: 'shuffle', permute: 'permute', test: 'mask test', set: 'constant with decimals', mask: 'mask of a masked store', index: 'memory index', counter: 'loop counter', condition: 'branch condition',
                  size: 'array size in a backward index' }

export const FIELD_LABELS = { type: 'Type', oper: 'Oper', size: 'Size', destin: 'Destin', source1: 'Source1',
                              source2: 'Source2', source3: 'Source3', mask: 'Mask', constant: 'Constant', stride: 'Stride',
                              lanes: 'Lanes' }

export const kindOfType = (type) =>
  (type === 'INT' || type === 'VINT' ? 'INT' : type === 'FLOAT' || type === 'VFLOAT' ? 'FLOAT' : null)
export const sizeName = (kind, bytes) => (kind === 'FLOAT' ? FLOAT_SIZES[bytes] : INT_SIZES[bytes]) ?? null
export const sizeBytes = (name) => SIZE_BYTES[name] ?? null
const isMemoryType = (type) => type === 'MEM' || type === 'VMEM'

// ---------------------------------------------------------------------------------------------
// Tokens and linear index expressions
// ---------------------------------------------------------------------------------------------
function tokenize(text) {
  const re = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(<<|>>|<=|>=|==|!=|[-+*/&|^<>=[\]():,]))/y
  const tokens = []
  const s = String(text ?? '')
  let pos = 0
  while (pos < s.length && !/^\s*$/.test(s.slice(pos))) {
    re.lastIndex = pos
    const m = re.exec(s)
    if (!m) return null
    tokens.push(m[1] !== undefined ? { t: 'num', v: m[1] } : m[2] !== undefined ? { t: 'id', v: m[2] } : { t: 'op', v: m[3] })
    pos = re.lastIndex
  }
  return tokens
}

// Sum of terms [+-] (number | var | number*var | var*number)  ->  { vars: Map(var -> coef), b }
function parseLinear(tokens) {
  if (!tokens.length) return null
  const vars = new Map()
  let b = 0, i = 0
  while (i < tokens.length) {
    let sign = 1
    if (tokens[i].t === 'op' && (tokens[i].v === '+' || tokens[i].v === '-')) { sign = tokens[i].v === '-' ? -1 : 1; i++ }
    else if (i > 0) return null
    const [x, y, z] = [tokens[i], tokens[i + 1], tokens[i + 2]]
    if (!x) return null
    let coef, name, used = 1
    if (y?.t === 'op' && y.v === '*') {
      if (x.t === 'num' && z?.t === 'id')      { coef = Number(x.v); name = z.v }
      else if (x.t === 'id' && z?.t === 'num') { coef = Number(z.v); name = x.v }
      else return null
      used = 3
    } else if (x.t === 'num') {
      if (!Number.isInteger(Number(x.v))) return null
      b += sign * Number(x.v); i++
      continue
    } else if (x.t === 'id') { coef = 1; name = x.v }
    else return null
    if (!Number.isInteger(coef)) return null
    vars.set(name, (vars.get(name) ?? 0) + sign * coef)
    i += used
  }
  for (const [name, coef] of vars) if (coef === 0) vars.delete(name)
  return { vars, b }
}

// Element accessed: forward a·v + b · backward size − a·v + b · fixed b
function classifyIndex(lin) {
  if (!lin) return null
  const terms = [...lin.vars]
  if (!terms.length) return { dir: 'fixed', v: null, a: 0, b: lin.b }
  if (terms.length === 1 && terms[0][1] > 0) return { dir: 'forward', v: terms[0][0], a: terms[0][1], b: lin.b }
  if (terms.length === 2) {
    const pos = terms.filter(t => t[1] > 0), neg = terms.filter(t => t[1] < 0)
    if (pos.length === 1 && neg.length === 1 && pos[0][1] === 1)
      return { dir: 'backward', size: pos[0][0], v: neg[0][0], a: -neg[0][1], b: lin.b }
  }
  return null
}

// Contents of [...]: one index or a range lo:hi  ->  { lo, hi } (classified), or null
function parseBracket(tokens) {
  const colon = tokens.findIndex(t => t.t === 'op' && t.v === ':')
  const parts = colon < 0 ? [tokens] : [tokens.slice(0, colon), tokens.slice(colon + 1)]
  if (parts.some(p => p.some(t => t.t === 'op' && t.v === ':'))) return null
  const [lo, hi] = parts.map(p => classifyIndex(parseLinear(p)))
  if (!lo || (colon >= 0 && !hi)) return null
  return { lo, hi: hi ?? lo, range: colon >= 0 }
}

// ---------------------------------------------------------------------------------------------
// Statement parser
// ---------------------------------------------------------------------------------------------
class NotAnalyzed extends Error {}
const fail = (reason) => { throw new NotAnalyzed(reason) }

// Operand at tokens[i]: number, variable, vector register x[a:b], memory reference A[index]
// (vectors: the names of the vector registers of the program, so that x[0] is a lane and A[0] an element)
function parseOperand(tokens, i, vectors = null) {
  const x = tokens[i]
  if (!x) fail(tr('an operand is missing'))
  if (x.t === 'num') return { op: { k: 'num', v: x.v }, next: i + 1 }
  if (x.t !== 'id') fail(tr('unexpected "{1}"', { 1: x.v }))
  if (tokens[i + 1]?.t !== 'op' || tokens[i + 1].v !== '[') return { op: { k: 'var', name: x.v }, next: i + 1 }
  const close = tokens.findIndex((t, k) => k > i + 1 && t.t === 'op' && t.v === ']')
  if (close < 0) fail(tr('"]" is missing'))
  const inner = tokens.slice(i + 2, close)
  if (inner.some(t => t.t === 'op' && (t.v === '[' || t.v === '(')))
    fail(tr('indirect or complex index (only i+c, a*i+c, N-c-i or a number)'))
  const br = parseBracket(inner)
  if (!br) fail(tr('index "{1}" is not of the form i+c, a*i+c, N-c-i or a number', { 1: inner.map(t => t.v).join('') }))
  const L = br.hi.b - br.lo.b + 1
  if (br.range) {
    if (br.lo.dir !== br.hi.dir || br.lo.v !== br.hi.v || br.lo.a !== br.hi.a || br.lo.size !== br.hi.size)
      fail(tr('both ends of a range must use the same index'))
    if (L < 2) fail(tr('a range goes from the lower to the higher element (e.g. x[0:3], A[i:i+3])'))
  }
  if (br.range && br.lo.dir === 'fixed')     // x[0:3]: vector register (x[4:7]: its upper lanes)
    return { op: { k: 'reg', name: x.v, L, lo: br.lo.b, hi: br.hi.b }, next: close + 1 }
  if (!br.range && br.lo.dir === 'fixed' && vectors?.has(x.v)) {
    if (br.lo.b !== 0) fail(tr('only the lane 0 of a vector register can be used as a scalar: move the lane with a shuffle or a permute'))
    return { op: { k: 'lane', name: x.v }, next: close + 1 }
  }
  return { op: { k: 'mem', array: x.v, ...br.lo, L: br.range ? L : 1 }, next: close + 1 }
}

// Parses the text of an instruction. Returns { ok: true, p } or { ok: false, reason, empty }
// moves: x = 1 and x = y (a copy, MOVE) are instructions (programs with labels, which have code outside the loops)
export function parseInstruction(text, { moves = false, vectors = null } = {}) {
  let tokens = tokenize(text)
  if (tokens && !tokens.length) return { ok: false, empty: true, reason: 'empty text' }
  try {
    if (!tokens) fail(tr('unexpected characters'))
    const g = goTo(text)
    if (g) {                                  // a branch of a program with labels (controlFlow.js)
      if (g.cond !== null && !/^[A-Za-z_]\w*$/.test(g.cond)) fail(tr('the condition of a branch is a variable'))
      return { ok: true, p: { kind: 'goto', cond: g.cond, L: 1, regs: [] } }
    }
    if (tokens[0]?.v === 'if') {
      if (tokens.length === 4 && tokens[1].t === 'id' && tokens[2].v === 'go' && tokens[3].v === 'back')
        return { ok: true, p: { kind: 'branch', cond: tokens[1].v, L: 1, regs: [] } }
      if (tokens.length === 4 && tokens[1].t === 'id' && tokens[2].v === 'skip' && tokens[3].t === 'num' &&
          Number.isInteger(Number(tokens[3].v)) && Number(tokens[3].v) >= 1)
        return { ok: true, p: { kind: 'cbranch', cond: tokens[1].v, skip: Number(tokens[3].v), L: 1, regs: [] } }
      fail(tr('branches are written "if c skip k" (conditional, skips the next k instructions) or "if c go back" (end of the loop)'))
    }
    const eq = tokens.findIndex(t => t.t === 'op' && t.v === '=')
    if (eq < 1) fail(tr('expected "destination = expression"'))
    // masked store: "A[i:i+7] = x[0:7] if m[0:7]"
    let maskOp = null
    const ifAt = tokens.findIndex((t, k) => k > eq && t.t === 'id' && t.v === 'if')
    if (ifAt > 0) {
      const m = parseOperand(tokens, ifAt + 1)
      if (m.next !== tokens.length || m.op.k !== 'reg') fail(tr('a mask is written at the end of a store: A[i:i+7] = x[0:7] if m[0:7]'))
      maskOp = m.op
      tokens = tokens.slice(0, ifAt)
    }
    const lhs = parseOperand(tokens, 0)
    if (lhs.next !== eq) fail(tr('the destination is a variable, x[0:3] or A[index]'))
    if (lhs.op.k === 'num') fail(tr('the destination cannot be a number'))

    // Right-hand side: operand list with operators
    const items = []
    let i = eq + 1
    let sqrt = false, convert = null, shuffle = null, test = null, pattern = null
    const fn = tokens[i]?.v
    if ((fn === 'shuffle' || fn === 'permute') && tokens[i]?.t === 'id' && tokens[i + 1]?.v === '(') {
      let j = i + 2
      for (;;) {
        const o = parseOperand(tokens, j)
        if (o.op.k !== 'reg') fail(tr('{1} combines vector registers: x[0:3] = {2}(y[0:3], z[0:3])', { 1: fn, 2: fn }))
        items.push(o.op)
        j = o.next
        if (tokens[j]?.v !== ',') break
        j++
        if (tokens[j]?.v === '[') {                              // the lanes of the result
          const close = tokens.findIndex((t, k) => k > j && t.v === ']')
          const inner = close < 0 ? [] : tokens.slice(j + 1, close)
          if (!inner.length || inner.some((t, k) => (k % 2 ? t.v !== ',' : t.t !== 'num' || !Number.isInteger(Number(t.v)))) || inner.length % 2 === 0)
            fail(tr('the lanes of the result are a list of numbers: [0, 4, 1, 5]'))
          pattern = inner.filter(t => t.t === 'num').map(t => Number(t.v))
          j = close + 1
          break
        }
      }
      if (tokens[j]?.v !== ')' || j + 1 !== tokens.length) fail(tr('expected x[0:3] = {1}(y[0:3], z[0:3])', { 1: fn }))
      if (items.length > 2) fail(tr('{1} combines one or two vector registers', { 1: fn }))
      if (lhs.op.k !== 'reg' || lhs.op.L < 2) fail(tr('the result of {1} is a vector register, e.g. x[0:3]', { 1: fn }))
      const available = items.reduce((n, o) => n + o.L, 0)
      if (pattern && pattern.length !== lhs.op.L) fail(tr('{n} lanes are given for a result of {L}', { n: pattern.length, L: lhs.op.L }))
      if (pattern?.some(k => k >= available)) fail(tr('the lanes of the sources go from 0 to {n}', { n: available - 1 }))
      shuffle = fn
      i = tokens.length
    }
    if (REDUCTIONS.has(fn) && tokens[i + 1]?.v === '(') fail(tr('no instruction combines all the lanes of a register, as {1}() does: write its shuffles and additions', { 1: fn }))
    if (!shuffle && (fn === 'sqrt' || CONVERSIONS[fn] || MASK_TESTS.has(fn)) && tokens[i]?.t === 'id' && tokens[i + 1]?.v === '(') {
      const o = parseOperand(tokens, i + 2, vectors)
      if (tokens[o.next]?.v !== ')' || o.next + 1 !== tokens.length) fail(tr('expected {1}(x)', { 1: fn }))
      if (o.op.k === 'num') fail(tr('{1}() of a number: write the number in the type you need', { 1: fn }))
      if (MASK_TESTS.has(fn) && o.op.k !== 'reg') fail(tr('{1}() tests the lanes of a vector mask: t = {2}(m[0:7])', { 1: fn, 2: fn }))
      items.push(o.op)
      if (fn === 'sqrt') sqrt = true
      else if (MASK_TESTS.has(fn)) test = fn
      else convert = fn
      i = tokens.length
    }
    while (i < tokens.length) {
      const o = parseOperand(tokens, i, vectors)
      items.push(o.op)
      i = o.next
      if (i >= tokens.length) break
      const t = tokens[i]
      if (t.t !== 'op' || !BINARY[t.v]) fail(t.v === '(' || t.v === ')' ? 'parentheses are not supported' : `unexpected "${t.v}"`)
      items.push({ k: 'op', v: t.v })
      i++
      if (i >= tokens.length) fail(tr('an operand is missing'))
    }
    const operands = items.filter(x => x.k !== 'op'), ops = items.filter(x => x.k === 'op').map(x => x.v)
    const mems = [lhs.op, ...operands].filter(o => o.k === 'mem')
    const regs = [lhs.op, ...operands, ...(maskOp ? [maskOp] : [])].filter(o => o.k === 'reg')
    if (maskOp && lhs.op.k !== 'mem') fail(tr('only a store can have a mask: A[i:i+7] = x[0:7] if m[0:7]'))
    // a shuffle may combine registers of any number of lanes: its lanes are those of the result
    const lanes = new Set((shuffle ? [lhs.op] : [...regs, ...mems]).map(o => o.L).filter(L => L > 1))
    if (lanes.size > 1) fail(tr('different numbers of lanes ({1})', { 1: [...lanes].join(', ') }))
    const L = lanes.size ? [...lanes][0] : 1
    const p = { L, regs, ...(pattern ? { pattern } : {}) }

    if (lhs.op.k === 'mem') {                                  // store A[index] = x
      if (operands.length !== 1 || ops.length || sqrt || convert || test) fail(tr('a store writes a variable: A[index] = x'))
      if (operands[0].k === 'num') fail(tr('a store writes a variable, not a number'))
      if (operands[0].k === 'lane') fail(tr('a store writes a variable: A[index] = x'))
      if (operands[0].k === 'mem') fail(tr('memory-to-memory copy: load into a variable, then store it'))
      return { ok: true, p: { ...p, kind: 'store', value: operands[0].name, mem: lhs.op, mask: maskOp?.name ?? '' } }
    }
    if (mems.length) {                                         // load x = A[index]
      if (operands.length !== 1 || ops.length || sqrt || convert || test) fail(tr('memory operands are only allowed in x = A[index] and A[index] = x'))
      return { ok: true, p: { ...p, kind: 'load', dest: lhs.op.name, mem: operands[0] } }
    }
    // Operation
    let op, terms
    if (sqrt) { op = 'sqrt'; terms = operands }
    else if (convert) { op = 'cvt'; terms = operands }
    else if (shuffle) { op = shuffle; terms = operands }
    else if (test) { op = 'test'; terms = operands }
    else if (!ops.length && operands[0].k === 'lane' && lhs.op.k === 'var') { op = 'lane'; terms = operands }
    else if (!ops.length && moves && (lhs.op.k === 'var' ? operands[0].k === 'var'
                                                        : operands[0].k === 'reg' && !lhs.op.lo && !operands[0].lo)) { op = 'move'; terms = operands }
    else if (!ops.length && moves) { op = lhs.op.k === 'reg' && operands[0].k !== 'num' && operands[0].k !== 'reg' ? 'broadcast' : 'set'; terms = operands }
    else if (!ops.length) fail(operands[0].k === 'num' ? 'RVCAT has no instruction to set a constant'
                                                        : 'copy: only in programs with labels')
    else if (ops.length === 1) { op = BINARY[ops[0]]; terms = operands }
    else if (ops.length === 2 && ops[0] === '*' && ops[1] === '+') { op = 'fma'; terms = operands }
    else if (ops.length === 2 && ops[0] === '+' && ops[1] === '*') { op = 'fma'; terms = [operands[1], operands[2], operands[0]] }
    else fail(tr('more than one operation (one instruction does one operation; a*b + c is an FMA)'))
    const numbers = terms.filter(o => o.k === 'num')
    if (numbers.length > 1) fail(tr('more than one constant'))
    // Writing the upper lanes of a register (x[4:7] = ...) keeps the lower ones: it also reads x
    const merge = lhs.op.k === 'reg' && lhs.op.lo > 0
    const sources = [...new Set([...terms.filter(o => o.k !== 'num').map(o => o.name), ...(merge ? [lhs.op.name] : [])])]
    // lanes of conversions and of the shuffled registers are not compared (they use parts of registers)
    if (op === 'cvt') regs.forEach(r => { r.cvt = true })
    if (op === 'shuffle' || op === 'permute') regs.forEach(r => { if (r !== lhs.op) r.cvt = true })
    return { ok: true, p: { ...p, kind: 'compute', dest: lhs.op.name, op, symbol: ops[0] ?? op, sources, merge,
                            lanes0: operands.filter(o => o.k === 'lane').map(o => o.name),
                            convert, constant: numbers[0]?.v ?? '' } }
  } catch (e) {
    if (e instanceof NotAnalyzed) return { ok: false, reason: e.message }
    throw e
  }
}

// ---------------------------------------------------------------------------------------------
// Program analysis: type inference, derived fields, warnings
// ---------------------------------------------------------------------------------------------
const norm = (v) => String(v ?? '').trim()
const constantNumber = (v) => (norm(v) === '' ? 0 : Number(norm(v)))

// The vector registers of a program with labels: the names whose texts give lanes (x[0:3]), except the
// arrays (declared as such, or with an index that is a variable)
function vectorRegisters(list, declarations) {
  const names = new Set((declarations ?? []).filter(d => Number(d?.lanes) > 1).map(d => d.name))
  const arrays = new Set((declarations ?? []).filter(d => d?.role === 'array').map(d => d.name))
  for (const { text } of list.map(i => ({ text: String(i?.text ?? '') }))) {
    for (const [, name] of text.matchAll(/([A-Za-z_]\w*)\s*\[\s*\d+\s*:\s*\d+\s*\]/g)) names.add(name)
    for (const [, name] of text.matchAll(/([A-Za-z_]\w*)\s*\[[^\]]*[A-Za-z_]/g)) arrays.add(name)
  }
  return new Set([...names].filter(n => !arrays.has(n)))
}

// list: instruction list (the last one is the BRANCH). declarations: [{ name, type?, size? }]
// ignoreFieldsOf: Set of instruction indexes whose Type/Size fields are not used as type seeds
export function analyzeProgramText(list, declarations = [], { ignoreFieldsOf = null } = {}) {
  const instrs = Array.isArray(list) ? list : []
  const last   = instrs.length - 1
  const labels = hasLabels(instrs)
  const vectors = labels ? vectorRegisters(instrs, declarations) : null
  const rows   = instrs.map((inst, index) => {
    if (index === last && inst?.type === 'BRANCH' && !labels) return { ok: true, p: { kind: 'branch', cond: inst.source1, L: 1, regs: [] } }
    return parseInstruction(inst?.text, { moves: labels, vectors })
  })

  // Variables, roles and classes (union-find)
  const vars = new Map(), parent = new Map()
  const variable = (name, index, role) => {
    if (!name) return
    if (!vars.has(name)) { vars.set(name, { name, first: index, uses: new Set(), roles: new Set(), written: false, lanes: new Set(), lanesRead: new Set() }); parent.set(name, name) }
    const v = vars.get(name)
    v.uses.add(index)
    if (role) v.roles.add(role)
    return v
  }
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x) } return x }
  const union = (a, b) => { if (a && b) parent.set(find(a), find(b)) }
  const seeds = []    // { name, kind?, bytes?, origin: 'text'|'field'|'declaration', index, detail }
  const strong = (name, kind, index, detail) => name && seeds.push({ name, kind, origin: 'text', index, detail })

  // Loop counters: v = v + k
  const steps = new Map()
  const cvts  = []
  rows.forEach(r => {
    const p = r.ok && r.p
    if (p?.kind === 'compute' && p.symbol === '+' && p.sources.length === 1 && p.sources[0] === p.dest &&
        Number.isInteger(Number(p.constant)) && p.constant !== '')
      steps.set(p.dest, [...(steps.get(p.dest) ?? []), Number(p.constant)])
  })
  // (with labels, the accesses have no stride: they follow the values of the indexes)
  const stepOf = (v) => (!labels && steps.get(v)?.length === 1 ? steps.get(v)[0] : null)
  const isCounter = (p) => p.symbol === '+' && p.sources[0] === p.dest &&
    (labels ? steps.has(p.dest) && !/[.eE]/.test(p.constant) : stepOf(p.dest) !== null)

  rows.forEach((r, index) => {
    if (!r.ok) return
    const p = r.p, inst = instrs[index]
    for (const reg of p.regs) {
      const v = variable(reg.name, index)
      if (reg.cvt || reg.lo !== 0 || !v) continue           // conversions use halves of registers
      // with labels, x[0:1] reads a part of a larger register (a write says the lanes of the register)
      const read = labels && !(p.dest === reg.name && reg === p.regs[0])
      ;(read ? v.lanesRead : v.lanes).add(reg.L)
    }
    if (p.kind === 'goto' && p.cond === null) return
    if (p.kind === 'branch' || p.kind === 'cbranch' || p.kind === 'goto') { variable(p.cond, index, 'condition'); strong(p.cond, 'INT', index, 'condition'); return }
    if (p.kind === 'load' || p.kind === 'store') {
      const data = p.kind === 'load' ? p.dest : p.value
      const dv = variable(data, index, 'data')
      if (p.kind === 'load') dv.written = true
      variable(p.mem.array, index, 'array')
      union(data, p.mem.array)
      if (p.mem.v) { variable(p.mem.v, index, 'index'); strong(p.mem.v, 'INT', index, 'index') }
      if (p.mem.size) { variable(p.mem.size, index, 'size'); strong(p.mem.size, 'INT', index, 'size') }
      if (p.mask) { variable(p.mask, index, 'mask'); strong(p.mask, 'INT', index, 'mask') }
      p.data = data
      if (!ignoreFieldsOf?.has(index) && isMemoryType(inst.type) && sizeBytes(inst.size) && !['single', 'double'].includes(inst.size))
        seeds.push({ name: data, bytes: sizeBytes(inst.size), origin: 'field', index, detail: 'Size' })
      return
    }
    // compute
    variable(p.dest, index, p.op === 'cmp' ? 'condition' : 'data').written = true
    for (const s of p.sources) variable(s, index, p.op === 'cmp' ? null : 'data')
    if (p.op === 'cmp') {
      strong(p.dest, 'INT', index, 'cmp')
      p.sources.forEach(s => union(s, p.sources[0]))
    } else if (p.op === 'cvt') {
      // the result has the type and size named by the conversion; the source is another class
      const [kind, bytes] = CONVERSIONS[p.convert]
      seeds.push({ name: p.dest, kind, bytes, origin: 'text', index, detail: 'cvt' })
      cvts.push({ index, dest: p.dest, source: p.sources.find(s => s !== p.dest) ?? p.sources[0], kind, bytes })
    } else {
      p.sources.forEach(s => union(s, p.dest))
      if (OP_KIND[p.op]) strong(p.dest, OP_KIND[p.op], index, p.op)
      if (p.op === 'set' && /[.eE]/.test(p.constant)) strong(p.dest, 'FLOAT', index, 'set')
      if (isCounter(p)) {
        vars.get(p.dest).roles.add('counter'); strong(p.dest, 'INT', index, 'counter')
      }
    }
    if (!ignoreFieldsOf?.has(index)) {
      const kind = kindOfType(inst.type)
      // a comparison: its Type and Size are those of the compared data (the sources)
      const target = p.op === 'cmp' ? p.sources[0] : p.dest
      if (kind && target) seeds.push({ name: target, kind, origin: 'field', index, detail: 'Type' })
      if (kind && target && sizeBytes(inst.size) && sizeName(kind, sizeBytes(inst.size)) === inst.size)
        seeds.push({ name: target, bytes: sizeBytes(inst.size), origin: 'field', index, detail: 'Size' })
    }
  })
  for (const d of Array.isArray(declarations) ? declarations : []) {
    if (!d?.name || !vars.has(d.name)) continue
    const kind = d.type === 'INT' || d.type === 'FLOAT' ? d.type : null
    const bytes = sizeBytes(d.size)
    if (kind)  seeds.push({ name: d.name, kind, origin: 'declaration', index: -1, detail: d.name })
    if (bytes) seeds.push({ name: d.name, bytes, origin: 'declaration', index: -1, detail: d.name })
  }

  // Resolve each class
  const classes = new Map()
  for (const name of vars.keys()) {
    const root = find(name)
    if (!classes.has(root)) classes.set(root, { root, names: [], seeds: [] })
    classes.get(root).names.push(name)
  }
  for (const s of seeds) classes.get(find(s.name)).seeds.push(s)
  const describe = (s) => (s.origin === 'declaration' ? tr('declaration of {v}', { v: s.detail })
                          : s.origin === 'field' ? tr('{f} field of #{i}', { f: s.detail, i: s.index }) : `#${s.index} (${tr(OP_TEXT[s.detail] ?? s.detail)})`)
  const warnings = [], infos = []
  for (const cls of classes.values()) {
    const kindSeeds = cls.seeds.filter(s => s.kind)
    const strongKind = kindSeeds.find(s => s.origin === 'text')?.kind
    cls.kind = strongKind ?? kindSeeds[0]?.kind ?? null
    const bytesSeeds = cls.seeds.filter(s => s.bytes)
    cls.bytes = bytesSeeds.find(s => s.origin === 'text')?.bytes ?? bytesSeeds[0]?.bytes ?? (cls.kind === 'INT' ? 4 : null)
    cls.assumed = !bytesSeeds.length && cls.kind === 'INT'
    const problems = []
    const kinds = [...new Set(kindSeeds.map(s => s.kind))]
    if (kinds.length > 1)
      problems.push(kinds.map(k => `${k} (${[...new Set(kindSeeds.filter(s => s.kind === k).map(describe))].join(', ')})`).join(' ' + tr('and') + ' '))
    const sizes = [...new Set(bytesSeeds.map(s => s.bytes))]
    if (sizes.length > 1)
      problems.push(sizes.map(b => `${tr('{n} bytes', { n: b })} (${[...new Set(bytesSeeds.filter(s => s.bytes === b).map(describe))].join(', ')})`).join(' ' + tr('and') + ' '))
    if (cls.kind === 'FLOAT' && cls.bytes && !FLOAT_SIZES[cls.bytes])
      problems.push(tr('a FLOAT has 4 (single) or 8 (double) bytes, not {n}', { n: cls.bytes }))
    cls.conflict = problems.length ? problems.join('; ') : null
    if (cls.conflict) {
      const at = [...cls.seeds.filter(s => s.index >= 0).map(s => s.index), -1][0]
      warnings.push({ code: 'T3', index: at, declaration: cls.seeds.some(s => s.origin === 'declaration'),
        message: tr('Data type of {names}', { names: cls.names.join(', ') }) +
                 (cls.names.length > 1 ? ' (' + tr('they exchange values') + ')' : '') + `: ${cls.conflict}.` })
    }
  }
  const classOf = (name) => classes.get(find(name)) ?? { kind: null, bytes: null }

  // Conversions: between INT and FLOAT, or between single and double
  for (const c of cvts) {
    const src = classOf(c.source)
    const target = `${c.kind} ${sizeName(c.kind, c.bytes)}`
    if (find(c.source) === find(c.dest)) continue                       // reported as T3
    if (src.kind === 'INT' && c.kind === 'INT')
      warnings.push({ code: 'T6', index: c.index, message: tr('Conversion of the integer {s} to {t}: only conversions between INT and FLOAT, or between single and double, are available.', { s: c.source, t: target }) })
    else if (src.kind === c.kind && src.bytes === c.bytes)
      warnings.push({ code: 'T6', index: c.index, message: tr('{s} is already {t}: the conversion does nothing.', { s: c.source, t: target }) })
  }

  for (const v of vars.values()) {
    const most = Math.max(0, ...v.lanes)
    for (const L of v.lanesRead) if (L > most) v.lanes.add(L)
    if (v.lanes.size > 1)
      warnings.push({ code: 'T5', index: v.first, message: tr('Vector register {v} is used with different numbers of lanes ({list}).', { v: v.name, list: [...v.lanes].join(', ') }) })
  }

  rows.forEach((r, index) => {
    if (r.ok && r.p.lanes0?.length && r.p.op !== 'lane' && r.p.L === 1 && classOf(r.p.lanes0[0]).kind === 'INT')
      warnings.push({ code: 'T7', index, message: tr('The INT scalars are not in the vector registers: move first the lane to a scalar, k = {x}[0].', { x: r.p.lanes0[0] }) })
  })

  // Derived fields and comparison with the edited ones
  const written = (v) => !!vars.get(v)?.written
  const derived = rows.map((r, index) => (r.ok && r.p.kind !== 'branch' ? deriveFields(r.p, instrs[index], classOf, stepOf, written, (v) => Math.max(1, ...(vars.get(v)?.lanes ?? []))) : null))
  rows.forEach((r, index) => {
    if (index === last && !labels) return
    if (!r.ok) {
      if (!r.empty) infos.push({ code: 'T1', index, message: tr('Text not analyzed ({reason}): its fields are not checked.', { reason: r.reason }) })
      return
    }
    const diffs = fieldDifferences(instrs[index], derived[index])
    if (diffs.length)
      warnings.push({ code: 'T2', index, message: tr('Fields differ from the text:') + ' ' +
        diffs.map(d => tr('{f} is {a}, the text gives {e}', { f: FIELD_LABELS[d.field], a: show(d.actual), e: show(d.expected) })).join('; ') + '.' })
  })

  // Declarations table
  const ROLE_ORDER = ['array', 'index', 'counter', 'condition', 'mask', 'size', 'data']
  const variables = [...vars.values()].sort((a, b) => a.first - b.first).map(v => {
    const cls = classOf(v.name)
    const role = ROLE_ORDER.find(r => v.roles.has(r)) ?? 'data'
    return {
      name: v.name, role, readOnly: !v.written && role !== 'array',
      kind: cls.kind, bytes: cls.bytes, size: cls.bytes ? sizeName(cls.kind, cls.bytes) : null, assumed: cls.assumed,
      lanes: [...v.lanes], uses: [...v.uses].sort((a, b) => a - b),
      sameData: cls.names.filter(n => n !== v.name), conflict: cls.conflict, root: find(v.name),
    }
  })
  return { rows, derived, variables, warnings, infos, classOf, root: (name) => (vars.has(name) ? find(name) : null) }
}

const show = (v) => (norm(v) === '' ? '(empty)' : `"${norm(v)}"`)

function deriveFields(p, inst, classOf, stepOf, written = () => true, lanesOf = () => 1) {
  const vec = p.L > 1
  if (p.kind === 'goto')
    return { type: 'BRANCH', oper: '', size: '', destin: '', source1: p.cond ?? '', source2: '', source3: '',
             constant: '', stride: null, lanes: 1 }
  if (p.kind === 'cbranch')
    return { type: 'BRANCH', oper: '', size: '', destin: '', source1: p.cond, source2: '', source3: '',
             constant: String(p.skip), stride: null, lanes: 1 }
  if (p.op === 'cmp') {
    // compares data of the class of its sources: FLOAT data -> (V)FLOAT.CMP, else INT.ARITH
    const src = classOf(p.sources[0] ?? p.dest)
    const kind = src.kind === 'FLOAT' ? 'FLOAT' : (src.kind === 'INT' ? 'INT' : null)
    const operKind = kind ?? kindOfType(inst.type)
    const s = p.sources
    return {
      type: kind ? (vec ? `V${kind}` : kind) : null, oper: operKind ? OPER.cmp[operKind] : null,
      size: src.bytes && operKind ? sizeName(operKind, src.bytes) : null,
      destin: p.dest, source1: s[0] ?? '', source2: s[1] ?? '', source3: s[2] ?? '',
      constant: p.constant, stride: null, lanes: p.L,
    }
  }
  if (p.op === 'cvt') {
    const [kind] = CONVERSIONS[p.convert]
    const s = p.sources
    return { type: vec ? `V${kind}` : kind, oper: 'CVT', size: p.convert, destin: p.dest,
             source1: s[0] ?? '', source2: s[1] ?? '', source3: s[2] ?? '', constant: '', stride: null, lanes: p.L }
  }
  if (p.kind === 'load' || p.kind === 'store') {
    const m = p.mem, cls = classOf(p.data)
    const c = m.dir === 'backward' ? -m.b : m.b
    let stride = null
    // fixed element, or an index that the loop does not change (e.g. the stack pointer): stride 0
    if (m.dir === 'fixed' || (m.v && !written(m.v) && stepOf(m.v) === null)) stride = 0
    else {
      const step = stepOf(m.v)
      const elems = step === null ? null : m.a * step
      if (elems !== null && elems % p.L === 0) stride = (m.dir === 'backward' ? -1 : 1) * elems / p.L
    }
    return {
      type: vec ? 'VMEM' : 'MEM', oper: p.kind === 'load' ? 'LOAD' : 'STORE',
      size: cls.bytes ? INT_SIZES[cls.bytes] ?? null : null,
      destin:  p.kind === 'load' ? p.dest : '',
      mask:    p.kind === 'store' ? (p.mask ?? '') : '',
      source1: p.kind === 'load' ? (m.v ?? '') : p.value,
      source2: m.array,
      source3: p.kind === 'load' ? '' : (m.v ?? ''),
      constant: c === 0 ? '' : String(c), stride, lanes: p.L,
    }
  }
  if (p.op === 'lane' && classOf(p.dest).kind === 'INT')       // k = x[0]: a vector instruction (vmovd)
    return { type: 'VINT', oper: OPER.lane.INT, size: sizeName('INT', classOf(p.dest).bytes), destin: p.dest, source1: p.sources[0],
             source2: '', source3: '', constant: '', stride: null, lanes: lanesOf(p.sources[0]) }
  const cls  = classOf(p.dest)
  const kind = OP_KIND[p.op] ?? cls.kind
  const type = kind ? (vec ? `V${kind}` : kind) : null
  const operKind = kindOfType(type ?? inst.type)
  const s = p.sources
  return {
    type, oper: operKind ? OPER[p.op][operKind] : null,
    size: cls.bytes && (kind ?? operKind) ? sizeName(kind ?? operKind, cls.bytes) : null,
    destin: p.dest, source1: s[0] ?? '', source2: s[1] ?? '', source3: s[2] ?? '',
    constant: p.constant, stride: null, lanes: p.L,
  }
}

function fieldDifferences(inst, d) {
  if (!d) return []
  const diffs = []
  const memory = isMemoryType(d.type ?? inst.type)
  for (const field of ['type', 'oper', 'size', 'destin', 'source1', 'source2', 'source3', 'mask']) {
    if (d[field] === null || d[field] === undefined) continue
    if (['type', 'oper', 'size'].includes(field) && norm(inst[field]) === '') continue   // still to be filled
    if (norm(inst[field]) !== norm(d[field])) diffs.push({ field, actual: inst[field], expected: d[field] })
  }
  const sameConstant = memory ? constantNumber(inst.constant) === constantNumber(d.constant)
                              : norm(inst.constant) === norm(d.constant)
  if (!sameConstant) diffs.push({ field: 'constant', actual: inst.constant, expected: d.constant })
  if (memory && d.stride !== null && Number(inst.stride) !== d.stride)
    diffs.push({ field: 'stride', actual: inst.stride, expected: d.stride })
  if ((d.lanes > 1 || Number(inst.lanes) > 1) && Number(inst.lanes) !== d.lanes)
    diffs.push({ field: 'lanes', actual: inst.lanes, expected: d.lanes })
  return diffs
}

// Fields deduced from the text of instruction `index` (its own Type/Size fields are ignored, so
// that a new text is not biased by the old fields). null when the text is not analyzed.
export function deriveRowFields(list, index, declarations = []) {
  const analysis = analyzeProgramText(list, declarations, { ignoreFieldsOf: new Set([index]) })
  return analysis.derived[index]
}

// Applies the fields deduced from the text (autofill): every deduced field is overwritten.
// Returns the names of the fields that changed.
export function fillFromText(inst, derived) {
  if (!derived) return []
  const changed = []
  const set = (field, value) => {
    if (value === null || value === undefined) return
    if (norm(inst[field]) === norm(value) && field !== 'stride' && field !== 'lanes') return
    if ((field === 'stride' || field === 'lanes') && Number(inst[field]) === value) return
    inst[field] = value
    changed.push(field)
  }
  set('type', derived.type)       // null when the data type is still unknown (the field is kept)
  set('oper', derived.oper)
  set('size', derived.size)
  for (const field of ['destin', 'source1', 'source2', 'source3', 'constant']) set(field, derived[field])
  if (derived.mask !== undefined && (derived.mask || inst.mask)) set('mask', derived.mask)
  if (isMemoryType(inst.type)) set('stride', derived.stride)
  set('lanes', derived.lanes)
  return changed
}

// ---------------------------------------------------------------------------------------------
// Declarations (saved in the program JSON)
// ---------------------------------------------------------------------------------------------
export function declarationsFromAnalysis(analysis) {
  return analysis.variables.map(v => {
    const d = { name: v.name, role: v.readOnly && v.role === 'data' ? 'read-only' : v.role }
    if (v.kind) d.type = v.kind
    if (v.size) d.size = v.size
    if (v.lanes.length === 1 && v.lanes[0] > 1) d.lanes = v.lanes[0]
    return d
  })
}

// The user sets the data type of `name` in the declarations table: every variable of its class is
// declared with it, and the Type/Oper/Size fields of the instructions of the class are rewritten.
// Returns { declarations, updates: [{ index, fields }] }.
export function declareVariable(list, declarations, name, { type = '', size = '' }) {
  const before = analyzeProgramText(list, declarations)
  const root = before.root(name)
  if (!root) return { declarations, updates: [] }
  const names = before.variables.filter(v => v.root === root).map(v => v.name)
  const others = (declarations ?? []).filter(d => !names.includes(d.name))
  const next = [...others, ...names.map(n => ({ name: n, ...(type ? { type } : {}), ...(size ? { size } : {}) }))]
  const rowsOfClass = new Set()
  before.rows.forEach((r, index) => {
    if (!r.ok || r.p.kind === 'branch') return
    const data = r.p.kind === 'compute' ? r.p.dest : r.p.data
    if (data && before.root(data) === root) rowsOfClass.add(index)
  })
  const after = analyzeProgramText(list, next, { ignoreFieldsOf: rowsOfClass })
  const updates = [...rowsOfClass].map(index => {
    const d = after.derived[index], fields = {}
    for (const f of ['type', 'oper', 'size']) if (d?.[f]) fields[f] = d[f]
    return { index, fields }
  })
  return { declarations: next, updates }
}

// Coherence of the declarations of a program read from a JSON file (warnings, not errors)
export function checkDeclarations(program) {
  const decls = program?.declarations
  if (!Array.isArray(decls) || !decls.length) return []
  const list = program.instruction_list ?? []
  const analysis = analyzeProgramText(list, decls)
  // (the instructions whose text is not analyzed, e.g. t = A[b+h], use the variables of their fields)
  const used = new Set([...analysis.variables.map(v => v.name),
                        ...list.flatMap(i => [i?.destin, i?.source1, i?.source2, i?.source3])])
  const messages = decls.filter(d => d?.name && !used.has(d.name)).map(d => tr('Declared variable {v} is not used by the program.', { v: d.name }))
  messages.push(...analysis.warnings.filter(w => w.code === 'T3' && w.declaration).map(w => w.message))
  for (const v of analysis.variables) {
    if (!decls.some(d => d?.name === v.name)) messages.push(tr('Variable {v} is not declared.', { v: v.name }))
  }
  return messages
}
