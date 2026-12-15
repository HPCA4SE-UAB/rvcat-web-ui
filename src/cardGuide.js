// Geometry and checks of the guide of a card (CardGuide.vue). Rectangles { x, y, w, h } in px of the window.

// The smallest rectangle around all of them (null: none)
export function unionRect(rects) {
  if (!rects?.length) return null
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y))
  return { x, y, w: Math.max(...rects.map(r => r.x + r.w)) - x, h: Math.max(...rects.map(r => r.y + r.h)) - y }
}

// The place of the message: at the right of what it speaks of, or else at the left, below or above,
// inside the window and below "top" (without a target: the middle)
export function placeBox(target, box, win, gap = 64) {
  const clamp = (v, lo, hi) => Math.round(Math.max(lo, Math.min(v, hi)))
  const left = (x) => clamp(x, 12, win.w - box.w - 12), top = (y) => clamp(y, win.top + 8, win.h - box.h - 12)
  if (!target) return { side: 'none', left: left((win.w - box.w) / 2), top: top((win.h - box.h) / 2) }
  const midX = target.x + (target.w - box.w) / 2, midY = target.y + (target.h - box.h) / 2
  if (target.x + target.w + gap + box.w + 12 <= win.w) return { side: 'right', left: left(target.x + target.w + gap), top: top(midY) }
  if (target.x - gap - box.w >= 12) return { side: 'left', left: left(target.x - gap - box.w), top: top(midY) }
  const below = target.y + target.h + 20
  if (below + box.h + 12 <= win.h) return { side: 'below', left: left(midX), top: top(below) }
  return { side: 'above', left: left(midX), top: top(target.y - 20 - box.h) }
}

// The errors of a guide (src/lessonCheck.js)
export function guideErrors(guide) {
  const stops = guide?.stops
  if (!Array.isArray(stops) || !stops.length) return ['"guide" needs a list "stops"']
  const errors = []
  stops.forEach((s, i) => {
    const w = `guide, stop ${i + 1}: `
    if (!s.text) errors.push(w + 'no "text"')
    if (!s.targets?.length) errors.push(w + 'no "targets" (selectors of what it shows)')
    if (s.pick && s.click) errors.push(w + '"pick" or "click", not both')
    if (s.click && i < stops.length - 1) errors.push(w + '"click" ends the guide: only in the last stop')
    if (!s.pick) return
    if (!s.pick.options) errors.push(w + '"pick" needs "options" (a selector)')
    if (!s.pick.question) errors.push(w + '"pick" needs "question"')
    if (!Number.isInteger(s.pick.right)) errors.push(w + '"pick" needs "right" (the position of the right element, from 0)')
    else if (!s.pick.replies?.[s.pick.right]) errors.push(w + '"pick" needs "replies", one for each element')
  })
  return errors
}
