import { describe, it, expect } from 'vitest'
import { parseInstruction } from './instructionText'
import { checkProgram } from './programChecks'
import { instructionTiming, typeOperations } from './common'
import B2 from '../public/processor/B2.json'

const I = (text, type, oper, size, destin, s1 = '', s2 = '', s3 = '', constant = '', stride = 1, lanes = 1) =>
  ({ text, type, oper, size, destin, source1: s1, source2: s2, source3: s3, constant, stride, lanes })
describe('permute instruction', () => {
  it('parses like shuffle and runs in 3 cycles in the same ports', () => {
    expect(parseInstruction('t[0:7] = permute(a[0:7], b[0:7])').p).toMatchObject({ op: 'permute', L: 8, sources: ['a', 'b'] })
    expect(typeOperations.VFLOAT).toContain('PERMUTE')
    expect(B2.latencies['VFLOAT.PERMUTE']).toBe(3)
    expect(B2.ports['1']).toEqual(expect.arrayContaining(['VINT.SHUFFLE', 'VINT.PERMUTE', 'VFLOAT.PERMUTE']))
    expect(instructionTiming({ type: 'VINT', oper: 'PERMUTE', size: 'word' }, {}, { 'VINT.LOGIC': 2 })).toEqual({ latency: 3, ports: 2 })
  })

  it('is warned with registers of a single 128-bit block (W10)', () => {
    const list = [I('x[0:3] = X[i:i+3]', 'VMEM', 'LOAD', 'word', 'x', 'i', 'X', '', '', 1, 4),
                  I('x[0:3] = permute(x[0:3])', 'VFLOAT', 'PERMUTE', 'single', 'x', 'x', '', '', '', 1, 4),
                  I('if c go back', 'BRANCH', '', '', '', 'c', '', '', '', 4)]
    expect(checkProgram(list).warnings.map(w => w.code)).toContain('W10')
    expect(checkProgram(list, { vlen: 32 }).warnings.map(w => w.code)).not.toContain('W10')
  })
})
