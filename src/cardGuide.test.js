import { describe, it, expect } from 'vitest'
import { unionRect, placeBox, guideErrors } from './cardGuide'

describe('guide of a card', () => {
  it('joins the rectangles of a target', () => {
    expect(unionRect([{ x: 10, y: 10, w: 5, h: 5 }, { x: 0, y: 20, w: 30, h: 5 }])).toEqual({ x: 0, y: 10, w: 30, h: 15 })
    expect(unionRect([])).toBe(null)
  })

  it('places the message where it does not cover the target', () => {
    const win = { w: 1366, h: 768, top: 70 }, box = { w: 480, h: 300 }
    expect(placeBox({ x: 0, y: 100, w: 450, h: 200 }, box, win)).toMatchObject({ side: 'right', left: 514 })
    expect(placeBox({ x: 1200, y: 80, w: 150, h: 40 }, box, win)).toMatchObject({ side: 'left', top: 78 })
    expect(placeBox({ x: 100, y: 100, w: 1100, h: 200 }, box, win).side).toBe('below')
    expect(placeBox({ x: 100, y: 500, w: 1100, h: 200 }, box, win).side).toBe('above')
    expect(placeBox(null, box, win).side).toBe('none')
  })

  it('finds what a guide lacks', () => {
    expect(guideErrors({})).toHaveLength(1)
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], click: true }, { targets: [] }] })).toHaveLength(3)
    const pick = { options: 'tr', question: 'q', right: 1, replies: ['x', 'y'] }
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], pick }] })).toEqual([])
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], pick: { ...pick, right: 5 } }] })).toHaveLength(1)
  })
})
