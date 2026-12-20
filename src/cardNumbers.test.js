import { describe, it, expect } from 'vitest'
import { cardNumbers } from './cardNumbers'

describe('cardNumbers', () => {
  it('numbers the cards in the order of the parts, and the optional ones with a letter', () => {
    const tutorial = { steps: [
      { id: 'w', contents: { parts: [{ first: 'a', last: 'c' }, { first: 'd', last: 'd' }], end: 'e' } },
      { id: 'a', next: ['b', 'o1'] }, { id: 'o1', next: ['b', 'o2'] }, { id: 'o2', next: ['b'] },
      { id: 'b', next: ['c'] }, { id: 'c', next: ['w'] }, { id: 'd', next: ['w'] }, { id: 'e', next: [] },
      { id: 'lost' },
    ] }
    expect(cardNumbers(tutorial)).toEqual({ w: '1', a: '2', b: '3', c: '4', d: '5', e: '6', o1: '2a', o2: '2b', lost: '7' })
  })
  it('without contents, follows the first successor from the first card', () => {
    expect(cardNumbers({ steps: [{ id: 'x', next: ['z'] }, { id: 'y', next: [] }, { id: 'z', next: ['y'] }] }))
      .toEqual({ x: '1', z: '2', y: '3' })
  })
})
