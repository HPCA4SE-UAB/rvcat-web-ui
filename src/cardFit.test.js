import { describe, it, expect } from 'vitest'
import { cardWidth, chooseFit, coveredArea, moveFrom, paragraphNeed, widthLimit } from './cardFit'

describe('size and place of the cards', () => {
  it('a card is as wide as its short sentences, and a long one takes several lines', () => {
    expect(cardWidth([700, 300], 440, 1.25, 950)).toBe(700)
    expect(cardWidth([1400, 300], 440, 1.25, 950)).toBe(550)
    expect(cardWidth([700], 440, 1, 600)).toBe(440)            // it does not fit in the panel
    expect(cardWidth([300, 320], 620, 1.25, 950, true)).toBe(620)   // only short sentences: not wider
  })
  it('the largest print that is not too tall and covers no more than the normal one', () => {
    const o = (zoom, height, covered) => ({ zoom, height, covered })
    expect(chooseFit([o(1.25, 400, 0), o(1.125, 350, 0), o(1, 300, 0)], 500).zoom).toBe(1.25)
    expect(chooseFit([o(1.25, 600, 0), o(1.125, 450, 0), o(1, 300, 0)], 500).zoom).toBe(1.125)
    expect(chooseFit([o(1.25, 400, 9000), o(1.125, 350, 5000), o(1, 300, 0)], 500).zoom).toBe(1)
    expect(chooseFit([o(1.25, 900, 0), o(1, 800, 0)], 500).zoom).toBe(1)

    // (a row of buttons in two lines: a smaller print, unless all of them do it)
    expect(chooseFit([{ ...o(1.25, 400, 0), wraps: true }, o(1.125, 350, 0), o(1, 300, 0)], 500).zoom).toBe(1.125)
    expect(chooseFit([{ ...o(1.25, 400, 0), wraps: true }, { ...o(1, 300, 0), wraps: true }], 500).zoom).toBe(1.25)
  })
  it('the limit of the width follows the window (the free width), the print and the size of the text', () => {
    expect(widthLimit(1, 1242)).toBe(900)
    expect(widthLimit(1.25, 1242)).toBe(1125)
    expect(widthLimit(1.25, 985)).toBe(985)
    expect(widthLimit(1.25, 1800, 1.25)).toBe(1406.25)
    expect(cardWidth([1050], 775, 1.25, 1242, false, 1.25)).toBe(1050)
  })
  it('a paragraph takes one line if it fits, or else two', () => {
    expect(paragraphNeed(800, 50, 900)).toBe(850)
    expect(paragraphNeed(1200, 50, 900)).toBe(710)
  })
  it('a print that does not fit in the window with the longest feedback is not chosen', () => {
    const o = (zoom, height, tallest, covered = 0) => ({ zoom, height, tallest, covered })
    expect(chooseFit([o(1.25, 400, 900), o(1.125, 350, 780), o(1, 300, 700)], 500, 800).zoom).toBe(1.125)
    expect(chooseFit([o(1.25, 400, 990), o(1, 300, 850), o(1, 350, 950)], 500, 800).tallest).toBe(850)
    expect(chooseFit([o(1.25, 400, 600, 9000), o(1, 300, 500, 8000), o(1, 350, 550, 10)], 500, 800).tallest).toBe(550)
  })
  it('the very large print: only in a low card near the one before', () => {
    const o = (zoom, height, move) => ({ zoom, height, move, covered: 0 })
    expect(chooseFit([o(1.4, 400, 10), o(1.25, 350, 10), o(1, 300, 0)], 500).zoom).toBe(1.4)
    expect(chooseFit([o(1.4, 400, 300), o(1.25, 350, 10), o(1, 300, 0)], 500).zoom).toBe(1.25)
    expect(chooseFit([o(1.4, 480, 10), o(1.25, 430, 10), o(1, 300, 0)], 500).zoom).toBe(1.25)
  })
  it('the distance to the card before: 0 if a corner stays', () => {
    const prev = { left: 500, top: 200, right: 900, bottom: 500 }
    expect(moveFrom(prev, 500, 200, 700, 400)).toBe(0)
    expect(moveFrom(prev, 200, 200, 700, 400)).toBe(0)         // (its right side stays)
    expect(moveFrom(prev, 530, 240, 700, 400)).toBe(50)
    expect(moveFrom(null, 530, 240, 700, 400)).toBe(0)
  })
  it('the area covered, with the weight of each obstacle', () => {
    const r = { left: 0, top: 0, right: 100, bottom: 100 }
    expect(coveredArea([r, { ...r, k: 0.5 }], 50, 50, 200, 200)).toBe(3750)
  })
})
