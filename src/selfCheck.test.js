import { describe, it, expect } from 'vitest'
import { sentences, markComplete, allMarked, marksForRecord, selfCheckErrors } from './selfCheck'

describe('conclusions of the student', () => {
  it('splits the text in sentences, but not its numbers', () => {
    expect(sentences('It takes 2.05 cycles. Why? Because it guesses;\nalways')).toEqual(['It takes 2.05 cycles.', 'Why?', 'Because it guesses;', 'always'])
    expect(sentences('sin puntos')).toEqual(['sin puntos'])
    expect(sentences(' \n ... ')).toEqual([])
  })

  it('asks for the sentence of the ideas that are in the text', () => {
    expect(markComplete({ level: 'yes' })).toBe(false)
    expect(markComplete({ level: 'yes', phrase: 0 })).toBe(true)
    expect(markComplete({ level: 'no' })).toBe(true)
    expect(allMarked([{ level: 'no' }], 2)).toBe(false)
    expect(allMarked([{ level: 'no' }, { level: 'part', phrase: 1 }], 2)).toBe(true)
  })

  it('keeps the sentences in the record', () => {
    expect(marksForRecord([{ level: 'part', phrase: 1 }, { level: 'no' }], 'One. Two.')).toEqual([{ level: 'part', phrase: 'Two.' }, { level: 'no' }])
    // (with questions: the list of the answers)
    expect(marksForRecord([{ level: 'yes', phrase: 0 }, { level: 'part', phrase: 1 }], ['First. Two sentences.', 'Second'])).toEqual([{ level: 'yes', phrase: 'First. Two sentences.' }, { level: 'part', phrase: 'Second' }])
  })

  it('finds what it lacks', () => {
    expect(selfCheckErrors({})).toHaveLength(2)
    expect(selfCheckErrors({ prompt: 'a', ideas: ['b'] })).toEqual([])
    expect(selfCheckErrors({ prompt: 'a', ideas: ['b', 'c'], questions: ['q'] })).toHaveLength(1)
  })
})
