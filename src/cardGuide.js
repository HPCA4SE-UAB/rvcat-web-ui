// Geometry and checks of the guide of a card (CardGuide.vue). Rectangles { x, y, w, h } in px of the window.

// The smallest rectangle around all of them (null: none)
export function unionRect(rects) {
  if (!rects?.length) return null
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y))
  return { x, y, w: Math.max(...rects.map(r => r.x + r.w)) - x, h: Math.max(...rects.map(r => r.y + r.h)) - y }
}

// The part of a rectangle inside another one (null: none)
export function clipRect(r, c) {
  const x = Math.max(r.x, c.x), y = Math.max(r.y, c.y)
  const w = Math.min(r.x + r.w, c.x + c.w) - x, h = Math.min(r.y + r.h, c.y + c.h) - y
  return w > 0 && h > 0 ? { x, y, w, h } : null
}

// The place of the message, inside the window and below "top": at the right of what it speaks of, or else
// at the left, below or above (below first, if it speaks of something wider than the message; without a target: the middle). When there is no room around all of it (e.g.
// cells all over the timeline), the corner that covers the least of its zones ("holes"), first the top right
export function placeBox(target, box, win, gap = 64, holes = [target]) {
  const clamp = (v, lo, hi) => Math.round(Math.max(lo, Math.min(v, hi)))
  const left = (x) => clamp(x, 12, win.w - box.w - 12), top = (y) => clamp(y, win.top + 8, win.h - box.h - 12)
  if (!target) return { side: 'none', left: left((win.w - box.w) / 2), top: top((win.h - box.h) / 2) }
  const midX = target.x + (target.w - box.w) / 2, midY = target.y + (target.h - box.h) / 2
  const below = target.y + target.h + 20, under = { side: 'below', left: left(midX), top: top(below) }
  const fitsBelow = below + box.h + 12 <= win.h
  for (const g of [gap, 20]) {
    if (target.x + target.w + g + box.w + 12 <= win.w) return { side: 'right', left: left(target.x + target.w + g), top: top(midY) }
    if (fitsBelow && target.w > box.w) return under
    if (target.x - g - box.w >= 12) return { side: 'left', left: left(target.x - g - box.w), top: top(midY) }
  }
  if (fitsBelow) return under
  if (target.y - 20 - box.h >= win.top + 8) return { side: 'above', left: left(midX), top: top(target.y - 20 - box.h) }
  const covered = (p) => holes.reduce((s, h) => { const c = clipRect({ x: p.left, y: p.top, w: box.w, h: box.h }, h); return s + (c ? c.w * c.h : 0) }, 0)
  return [[win.w, 0], [win.w, win.h], [0, win.h], [0, 0]]
    .map(([x, y]) => ({ side: 'corner', left: left(x), top: top(y) }))
    .reduce((best, p) => (covered(p) < covered(best) ? p : best))
}

// The fields that a card of style "guide" does not show
const NOT_IN_GUIDE = ['demo', 'contents', 'explore', 'cacheStop', 'todoDescription', 'image', 'help', 'resultDescription', 'selfCheck']
export function guideCardErrors(card) {
  if (card.style !== 'guide') return []
  return [...(card.type === 'step' ? [] : ['style "guide" is only for cards of type "step"']),
          ...NOT_IN_GUIDE.filter(f => card[f]).map(f => `a card of style "guide" does not show "${f}"`)]
}

// The errors of a guide (src/lessonCheck.js)
export function guideErrors(guide, name = 'guide') {
  const stops = guide?.stops
  if (!Array.isArray(stops) || !stops.length) return [`"${name}" needs a list "stops"`]
  const errors = []
  stops.forEach((s, i) => {
    const w = `${name}, stop ${i + 1}: `
    if (!s.text) errors.push(w + 'no "text"')
    if (!s.targets?.length && !s.seq?.some(g => g?.length)) errors.push(w + 'no "targets" (selectors of what it shows)')
    if (s.pick && s.click) errors.push(w + '"pick" or "click", not both')
    if (s.click && i < stops.length - 1) errors.push(w + '"click" ends the guide: only in the last stop')
    if (s.next && i < stops.length - 1) errors.push(w + '"next" goes on to the next card: only in the last stop')
    if (s.press && (s.pick || s.click)) errors.push(w + '"press" goes on by itself: without "pick" or "click"')
    if (s.press && !(Array.isArray(s.press) && s.press.length)) errors.push(w + '"press" needs a list of actions, e.g. ["runSimulation"]')
    if (s.walk && (s.pick || s.click || s.press)) errors.push(w + '"walk" goes on step by step: without "pick", "click" or "press"')
    if (s.walk && !(Array.isArray(s.walk) && s.walk.length && s.walk.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isInteger) && p[2] >= p[1])))
      errors.push(w + '"walk" needs a list of [row, first cycle, last cycle] of the timeline, e.g. [[2, 7, 13]]')
    if (s.wait && (s.pick || s.click || s.press || s.walk)) errors.push(w + '"wait" is a question to think about: without "pick", "click", "press" or "walk"')
    if (s.wait?.press && !(Array.isArray(s.wait.press) && s.wait.press.length)) errors.push(w + '"wait.press" needs a list of actions, e.g. ["runSimulation"]')
    if (s.hide && !(Array.isArray(s.hide) && s.hide.every(h => typeof h === 'string'))) errors.push(w + '"hide" needs a list of selectors')
    if (s.place && !['bottom-right', 'bottom-left-of'].includes(s.place)) errors.push(w + '"place" can only be "bottom-right" or "bottom-left-of"')
    if (s.pin && typeof s.targets?.[0] !== 'object') errors.push(w + '"pin" needs a cell of a canvas as its first target, e.g. { "timeline": { "cell": [2, 6] } }')
    if (!s.pick) return
    if (!s.pick.options) errors.push(w + '"pick" needs "options" (a selector)')
    if (!s.pick.question) errors.push(w + '"pick" needs "question"')
    if (!Number.isInteger(s.pick.right)) errors.push(w + '"pick" needs "right" (the position of the right element, from 0)')
    else if (!s.pick.replies?.[s.pick.right]) errors.push(w + '"pick" needs "replies", one for each element')
  })
  return errors
}
