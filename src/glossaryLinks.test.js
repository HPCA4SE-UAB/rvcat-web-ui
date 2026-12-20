import { describe, it, expect } from 'vitest'
import { linkTerms } from './glossaryLinks'

const g = {
  minstr: { forms: { es: ['instrucción máquina', 'instrucciones máquina'] } },
  ipc: { forms: { es: ['IPC'] } },
  isa: { forms: { es: ['ISA'] } },
}
describe('linkTerms', () => {
  it('underlines the first form that appears, singular or plural, whatever the case', () => {
    expect(linkTerms('<p>Una <b>Instrucción máquina</b> y otras instrucciones máquina.</p>', g, 'es'))
      .toBe('<p>Una <b><u data-term="minstr" data-auto>Instrucción máquina</u></b> y otras instrucciones máquina.</p>')
    expect(linkTerms('<p>Las instrucciones máquina</p>', g, 'es')).toBe('<p>Las <u data-term="minstr" data-auto>instrucciones máquina</u></p>')
  })
  it('leaves a text that already marks the term, and the words inside other words', () => {
    const marked = '<p><u data-term="minstr">instrucciones máquina</u>, instrucción máquina</p>'
    expect(linkTerms(marked, g, 'es')).toBe(marked)
    expect(linkTerms('<p>una crisálida, Isabel</p>', g, 'es')).toBe('<p>una crisálida, Isabel</p>')
  })
  it('matches capitals exactly, and skips names of programs and code', () => {
    expect(linkTerms('<p>el ipc y el IPC</p>', g, 'es')).toBe('<p>el ipc y el <u data-term="ipc" data-auto>IPC</u></p>')
    expect(linkTerms('<p><span class="prog">ISA</span> y la ISA</p>', g, 'es')).toBe('<p><span class="prog">ISA</span> y la <u data-term="isa" data-auto>ISA</u></p>')
    expect(linkTerms('<code>ISA</code>', g, 'es')).toBe('<code>ISA</code>')
    expect(linkTerms('<svg><text>ISA</text></svg> ISA', g, 'es')).toBe('<svg><text>ISA</text></svg> <u data-term="isa" data-auto>ISA</u>')
  })
  it('does nothing without forms in that language', () => {
    expect(linkTerms('<p>machine instruction</p>', g, 'en')).toBe('<p>machine instruction</p>')
  })
})
