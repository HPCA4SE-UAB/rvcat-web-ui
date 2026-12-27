import { textScale } from '@/textScale'
// Size and place of the cards of a tutorial: the largest print that fits in the free space, wide enough
// for the short sentences to take one line, and near the card before. All that the card may show later counts too
// ("cases": the right answer, each wrong one, the help). Rectangles { left, top, right, bottom } in px.

export const CARD_ZOOMS = [1.4, 1.25, 1.125, 1]     // very large print (only in a card with little text), large, medium, normal
// The text of the page smaller than normal (A−) does not make the cards smaller: they keep, at least, the print of
// the normal size (a larger size, A+, makes them larger: a minimum for who needs it). The factor that undoes A−,
// applied to the zoom of a card where it is drawn (the zooms of the options, CARD_ZOOMS, stay the same), and
// the fit measures the card as with the normal size (scale at least 1):
export const undoSmaller = (scale = 1) => (scale < 1 ? 1 / scale : 1)
export const MAX_CARD_WIDTH = 900              // a longer line is hard to read (with the normal print, and the text at 100 %)

// The distance from a card to the one before: 0 if one of its sides (in each axis) does not move
export function moveFrom(prev, left, top, width, height) {
  if (!prev) return 0
  const dx = Math.min(Math.abs(left - prev.left), Math.abs(left + width - prev.right))
  const dy = Math.min(Math.abs(top - prev.top), Math.abs(top + height - prev.bottom))
  return Math.hypot(dx, dy)
}

// Covered area (an obstacle of weight k < 1 matters less, e.g. the legend of the Timeline)
export function coveredArea(obstacles, left, top, width, height) {
  let covered = 0
  for (const o of obstacles) {
    const w = Math.min(left + width, o.right) - Math.max(left, o.left)
    if (w <= 0) continue
    const h = Math.min(top + height, o.bottom) - Math.max(top, o.top)
    if (h > 0) covered += w * h * (o.k ?? 1)
  }
  return covered
}

// The widest card: the free width (it depends on the window), and lines not too long for their print
// ("scale": the size of the text of the page, A-/A+)
export const widthLimit = (zoom, maxWidth, scale = 1) => Math.min(maxWidth, MAX_CARD_WIDTH * zoom * scale)

// The width of the card for a paragraph: in one line if it is possible, or else in two
export function paragraphNeed(text, around, limit, zoom = 1) {
  return text + around <= limit ? text + around : text / 2 + 60 * zoom + around      // (the first line ends before: a whole word)
}

// The width of a card: "needs" = the width that each of its paragraphs needs. Those that are not wider than
// the limit have it; a card with only short sentences is not wider than them ("shrink")
export function cardWidth(needs, width, zoom, maxWidth, shrink = false, scale = 1) {
  const limit = widthLimit(zoom, maxWidth, scale)
  const scaled = Math.min(width * zoom, maxWidth)
  const enough = Math.ceil(Math.max(0, ...needs.filter(n => n <= limit)))
  if (shrink && needs.length && needs.every(n => n <= scaled)) return Math.max(Math.min(width, scaled), enough)
  return Math.round(Math.max(scaled, enough))
}

// The first option (from the largest print) that is not too tall, that fits in the window in all its cases
// ("tallest" <= "room"), and that covers no more than the normal size
export function chooseFit(options, maxHeight, room = Infinity) {
  // (a row of buttons in two lines, e.g. with a large print: only if every option does it)
  if (options.some(o => !o.wraps)) options = options.filter(o => !o.wraps)
  const tallest = (o) => o.tallest ?? o.height
  const normal = options.filter(o => o.zoom === 1), inWindow = normal.filter(o => tallest(o) <= room)
  // the normal print: the width that covers the least; if none fits in the window, the lowest one
  const base = inWindow.length ? inWindow.reduce((a, b) => (b.covered < a.covered ? b : a))
    : normal.reduce((a, b) => (tallest(b) < tallest(a) ? b : a))
  const fits = (o) => tallest(o) <= room && o.covered <= base.covered * 1.05 + Math.max(200, 0.02 * (o.width ?? 0) * o.height)
  // the very large print: only in a low card that is as near the one before as with the large one
  const near = 120 + (options.find(o => o.zoom === 1.25)?.move ?? 0)
  const calm = (o) => o.zoom <= 1.25 || (o.height <= maxHeight * 0.85 && (o.move ?? 0) <= near)
  return options.find(o => o.height <= maxHeight && calm(o) && fits(o)) ?? normal.find(fits) ?? base
}

// The cells of a canvas with something drawn in dark (letters): rectangles, joined along each row
export function canvasObstacles(canvas, cell = 24) {
  const r = canvas.getBoundingClientRect()
  if (r.width < 2 || r.height < 2 || !canvas.width) return []
  let data
  try { data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data } catch { return [] }
  const sx = canvas.width / r.width, sy = canvas.height / r.height, rects = []
  const dark = (x, y) => {
    const i = (y * canvas.width + x) * 4
    return data[i + 3] > 128 && data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1 < 120
  }
  for (let top = 0; top < r.height; top += cell) {
    let run = null
    for (let left = 0; left < r.width; left += cell) {
      let n = 0
      const x1 = Math.min(canvas.width, Math.floor((left + cell) * sx)), y1 = Math.min(canvas.height, Math.floor((top + cell) * sy))
      for (let y = Math.floor(top * sy); y < y1 && n < 4; y += 2)
        for (let x = Math.floor(left * sx); x < x1 && n < 4; x++) if (dark(x, y)) n++
      if (n < 4) { run = null; continue }
      if (run) run.right = r.left + left + cell
      else rects.push(run = { left: r.left + left, right: r.left + left + cell, top: r.top + top, bottom: r.top + top + cell })
    }
  }
  // all the zone drawn matters a little too (e.g. the rows that come when the Timeline moves)
  if (rects.length) rects.push({ left: Math.min(...rects.map(o => o.left)), top: Math.min(...rects.map(o => o.top)),
    right: Math.max(...rects.map(o => o.right)), bottom: Math.max(...rects.map(o => o.bottom)), k: 0.5 })
  return rects
}

// ---- On the element of a card ----
const BLOCKS = 'p, li, .answer-text, .question-text, .step-description, .answer-feedback, .help-text, .task-comment'
const ROWS = '.card-choices, .tutorial-actions, .question-actions'     // buttons, better in one line
const WIDE_CONTENT = 'svg, table, pre, img, ol, input'

// A row of buttons that does not fit in one line: one of them is below another one
export function rowsWrap(el) {
  return [...el.querySelectorAll(ROWS)].some(row => {
    const r = [...row.children].filter(c => c.getClientRects().length).map(c => c.getBoundingClientRect())
    return r.some(a => r.some(b => b.top >= a.bottom - 1))
  })
}

export function setCardSize(el, width, zoom) {
  el.style.width = width ? `${width}px` : ''
  el.style.setProperty('--card-zoom', zoom * undoSmaller(textScale.value))
}

// A case of the card: what it will show later, written in it only while "measure" runs. A case is a list of
// { in: element, before: element, html } (something added) or { hide: element }
export function withCase(change, measure) {
  const added = [], hidden = []
  for (const c of change) {
    if (c.hide) { hidden.push([c.hide, c.hide.style.display]); c.hide.style.display = 'none'; continue }
    const template = document.createElement('template')
    template.innerHTML = c.html
    added.push(...template.content.childNodes)
    c.in.insertBefore(template.content, c.before ?? null)
  }
  try { return measure() } finally {
    for (const n of added) n.remove()
    for (const [el, display] of hidden) el.style.display = display
  }
}

// The width of the card that each paragraph (or line, between <br>) and each row of buttons needs
function widthNeeds(el, zoom, limit) {
  const blocks = [...el.querySelectorAll(BLOCKS)].filter(b => b.textContent.trim() && b.getClientRects().length && !b.querySelector('p, li'))
  const card = el.getBoundingClientRect().width
  const around = blocks.map(b => card - b.getBoundingClientRect().width + 2)
  el.classList.add('card-one-line')
  const range = document.createRange()
  const needs = blocks.map((b, i) => { range.selectNodeContents(b); return paragraphNeed(range.getBoundingClientRect().width, around[i], limit, zoom) })
  for (const row of el.querySelectorAll(ROWS)) {
    const items = [...row.children].filter(c => !c.matches('.step-choice-reply')).map(c => c.getBoundingClientRect().width), free = card - row.getBoundingClientRect().width
    if (items.length && row.getClientRects().length) needs.push(items.reduce((a, b) => a + b, 0) + (items.length - 1) * 14 * zoom + free + 30 * zoom)
  }
  el.classList.remove('card-one-line')
  return needs
}

// The options for a card: { zoom, width, height, tallest, covered, left, top }, from the largest to the one of the file.
// "height": as it opens; "tallest": in the tallest of its cases. It is placed with the height of the first case (the
// usual one, e.g. the right answer): it does not move when it grows. "widen": false: only the print changes (e.g. a
// question at a fixed side). place(width, height, tallest) gives { left, top, covered, move }
export function cardOptions(el, { width, maxWidth, widen = true, scale = 1, cases = [], place }) {
  const options = []
  const shrink = !el.querySelector(WIDE_CONTENT)
  const height = () => el.getBoundingClientRect().height
  const maxHeight = el.style.maxHeight
  el.style.maxHeight = 'none'                  // (its whole height, also if it does not fit)
  for (const zoom of CARD_ZOOMS) {
    const scaled = Math.round(Math.min(width * zoom, maxWidth))
    let widths = !width ? [null] : [scaled]
    if (width && widen) {
      const limit = widthLimit(zoom, maxWidth, scale)
      setCardSize(el, width * zoom, zoom)
      const needs = [[], ...cases].flatMap(c => withCase(c, () => widthNeeds(el, zoom, limit)))
      const wide = cardWidth(needs, width, zoom, maxWidth, shrink, scale)
      widths = zoom > 1.25 ? [wide]                // (the very large print, only with the sentences in one line)
        : wide - scaled > 120 ? [wide, Math.round((wide + scaled) / 2), scaled] : [...new Set([wide, scaled])]
    }
    for (const w of widths) {
      setCardSize(el, w, zoom)
      const r = el.getBoundingClientRect(), grown = cases.map(c => withCase(c, height))
      const tallest = Math.max(r.height, ...grown)
      options.push({ zoom, width: w, height: r.height, tallest, wraps: rowsWrap(el), ...place(r.width, Math.max(r.height, grown[0] ?? 0), tallest) })
    }
  }
  el.style.maxHeight = maxHeight
  return options
}

// The lines of each paragraph of the texts of a card (the different heights of its pieces of text; also
// with the zoom of the card)
export function linesOf(p) {
  const range = document.createRange()
  range.selectNodeContents(p)
  const tops = []
  for (const r of [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0).sort((a, b) => a.top - b.top))
    if (!tops.length || r.top - tops.at(-1).top > 0.6 * Math.min(r.height, tops.at(-1).height)) tops.push(r)
  return tops.length
}
export function paragraphLines(el) {
  return [...el.querySelectorAll('.step-description > p, .step-description > div, .step-description > li')].map(linesOf)
}
// Fewer lines: a card a little wider (at most WIDER) when that saves a line to some paragraph and adds
// none to the others, e.g. a paragraph of 3 lines whose last one has two words. In every language and
// size of the print: it is measured. Returns the width, or the same one.
export const WIDER = 1.15
export function fewerLines(el, width, maxWidth, set = (w) => { el.style.width = `${w}px` }) {
  if (!width) return width
  set(width)
  const before = paragraphLines(el)
  if (!before.some(n => n > 1)) return width
  const top = Math.min(maxWidth, Math.round(width * WIDER))
  for (let w = width + 10; w <= top; w += 10) {
    set(w)
    const now = paragraphLines(el)
    if (now.length === before.length && now.every((n, i) => n <= before[i]) && now.some((n, i) => n < before[i])) return w
  }
  set(width)
  return width
}

// The part of the width that the last line of a paragraph fills (0 to 1), and its number of lines
export function lastLine(p) {
  const range = document.createRange()
  range.selectNodeContents(p)
  const rows = []
  for (const r of [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0).sort((a, b) => a.top - b.top)) {
    const row = rows.find(w => Math.abs(w.top - r.top) < 0.6 * r.height)
    if (row) { row.left = Math.min(row.left, r.left); row.right = Math.max(row.right, r.right) }
    else rows.push({ top: r.top, left: r.left, right: r.right })
  }
  const width = p.getBoundingClientRect().width
  return { lines: rows.length, fill: rows.length && width ? (rows.at(-1).right - rows.at(-1).left) / width : 1 }
}
// A short paragraph (2 or 3 lines) whose last line has a few words, when the card cannot be wider (it
// would cover the simulator): its lines are balanced (they all get about the same length). Only a
// last line of 2 or 3 words (under a fifth of the width): with more, the natural cut reads better
export const SHORT_LAST_LINE = 0.2
export function balanceShortLines(el) {
  const paragraphs = [...el.querySelectorAll('.step-description > p, .step-description > div')]
  for (const p of paragraphs) p.style.textWrap = ''
  for (const p of paragraphs) {
    const { lines, fill } = lastLine(p)
    if (lines >= 2 && lines <= 3 && fill < SHORT_LAST_LINE) p.style.textWrap = 'balance'
  }
}
