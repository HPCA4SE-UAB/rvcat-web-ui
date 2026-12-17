import { describe, it, expect } from 'vitest'
import { unionRect, clipRect, placeBox, guideErrors, guideCardErrors } from './cardGuide'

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
    expect(placeBox({ x: 650, y: 120, w: 700, h: 110 }, box, win).side).toBe('below')      // wider than the message
    expect(placeBox(null, box, win).side).toBe('none')
  })

  it('uses the corner that covers the least when there is no room around the target', () => {
    const win = { w: 1366, h: 768, top: 70 }, box = { w: 480, h: 300 }
    const stairs = [{ x: 200, y: 100, w: 30, h: 20 }, { x: 600, y: 400, w: 30, h: 20 }, { x: 1100, y: 720, w: 30, h: 20 }]
    expect(placeBox(unionRect(stairs), box, win, 64, stairs)).toEqual({ side: 'corner', left: 874, top: 78 })
    expect(placeBox({ x: 0, y: 80, w: 830, h: 600 }, box, win)).toMatchObject({ side: 'right', left: 850 })     // a smaller gap
  })

  it('clips a rectangle', () => {
    expect(clipRect({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toEqual({ x: 5, y: 5, w: 5, h: 5 })
    expect(clipRect({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 5, w: 10, h: 10 })).toBe(null)
  })

  it('finds what a card of style "guide" does not show', () => {
    expect(guideCardErrors({ type: 'step', style: 'guide', choices: [] })).toEqual([])
    expect(guideCardErrors({ type: 'predict', style: 'guide', demo: {} })).toHaveLength(2)
    expect(guideCardErrors({ type: 'step', style: 'big', demo: {} })).toEqual([])
  })

  it('finds what a guide lacks', () => {
    expect(guideErrors({})).toHaveLength(1)
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], click: true }, { targets: [] }] })).toHaveLength(3)
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], next: true }, { text: 'b', targets: ['#b'] }] }, 'doneGuide')[0]).toMatch(/^doneGuide, stop 1: "next"/)
    const pick = { options: 'tr', question: 'q', right: 1, replies: ['x', 'y'] }
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], pick }] })).toEqual([])
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], pick: { ...pick, right: 5 } }] })).toHaveLength(1)
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], press: ['runSimulation'] }] })).toEqual([])
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], press: [], pick }] })).toHaveLength(2)
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], play: { from: 7, to: 13 }, hold: 800 }] })).toEqual([])
    expect(guideErrors({ stops: [{ text: 'a', targets: ['#a'], play: { from: 7 }, pick }] })).toHaveLength(2)
  })
})
