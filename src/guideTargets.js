// Targets of the guide of a card that are not elements of the page: what a canvas draws. The panel of
// the canvas registers here a function: query -> list of rectangles of the window (one light zone each).
//   { "timeline": { "cell": [2, 0] } } one cell: row, cycle (the guide can point at it, and pin it)
//   { "timeline": { "cells": [2, 2, 5] } } some cells of a row: row, from cycle, to cycle (e.g. its E)
//   { "timeline": { "row": 1 } }       an instruction: its row, up to its retirement
//   { "timeline": { "rows": [2, 8] } } several instructions, together (with the brace under them)
//   { "timeline": { "cycle": 8 } }      a cycle: its column, down to the last instruction in flight
//   { "timeline": { "ports": true } }   the rows of the ports, at the top
//   { "timeline": { "critical": "E" } } the cells with this letter on the critical path
const panels = {}
export const setGuideTargets = (panel, rects) => { if (rects) panels[panel] = rects; else delete panels[panel] }

export function canvasRects(target) {
  const [panel, query] = Object.entries(target ?? {})[0] ?? []
  try { return panels[panel]?.(query) ?? [] } catch { return [] }
}
