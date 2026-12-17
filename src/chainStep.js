// Enter / Shift+Enter on the pinned cell of the Timeline (detailed view): each key moves one cycle along the
// instruction, and goes from one instruction to another one where the first one gives its result:
//   dir  1 (Enter): the next cell; from its W, the first E of the instruction that was waiting for its result
//        (the one that starts first), usually in the same cycle; if nobody uses it, its next cells, up to R
//   dir -1 (Shift+Enter): the same path backwards: from the first E, the W of the instruction whose result it
//        was waiting for (the W is in that cycle, or the student came from it); if not, the cell before
// The result: { row, col }, or null (there is nothing more). "t" gives the timeline:
//   line(row) -> { start, states } (null: not shown), producers(row), consumers(row),
//   critical(row, col): the cell is on the critical path (it is chosen among the ones that start at once),
//   chosen(dir, row): the instruction chosen before in that direction, to go back by the same path
export function chainStep(dir, { row, col }, t) {
  const line = t.line(row)
  if (!line?.states.length) return null
  const { start, states } = line, i = col - start
  if (col < 0) return dir > 0 ? { row, col: start } : null       // the instruction (first column)
  if (states[i] === undefined) return null

  // the cell of other instructions with this letter (its first one), in program order
  const cells = (rows, letter) => rows.filter(r => r !== row).flatMap(r => {
    const l = t.line(r), k = l ? l.states.indexOf(letter) : -1
    return k < 0 ? [] : [{ row: r, col: l.start + k }]
  }).sort((a, b) => a.row - b.row)
  const visited = (list) => list.find(c => c.row === t.chosen?.(dir, row))
  const pick = (list) => list.find(c => t.critical?.(c.row, c.col)) ?? list[0]

  if (dir > 0 && states[i] === 'W') {
    const next = cells(t.consumers(row), 'E'), first = Math.min(...next.map(c => c.col))
    if (next.length) return visited(next) ?? pick(next.filter(c => c.col === first))
  }
  if (dir < 0 && states.indexOf('E') === i) {
    const before = cells(t.producers(row), 'W')
    const from = visited(before) ?? pick(before.filter(c => c.col === col))
    if (from) return from
  }
  return states[i + dir] === undefined ? null : { row, col: col + dir }
}
