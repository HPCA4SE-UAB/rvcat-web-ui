// The numbers of the cards of a lesson, in the order in which the student goes through them (not the order of
// the file): the first card, then each part of its contents (from its "first" card, along the first
// successor of each card, until it comes back to the contents), and then the end. A card off that way (an
// optional one, reached with another button) takes the number of the card it comes from and a letter: 3a,
// 3b... Returns { id: "3a" }.
export function cardNumbers(tutorial) {
  const steps = Array.isArray(tutorial?.steps) ? tutorial.steps : []
  const byId = new Map(steps.map(s => [s?.id, s]))
  const main = []
  const add = (id) => { if (byId.has(id) && !main.includes(id)) { main.push(id); return true } return false }
  const follow = (id) => {                 // along the first successor, until a card already counted
    while (id && byId.has(id) && add(id)) id = byId.get(id).next?.[0]
  }
  const first = steps[0]?.id
  add(first)
  const contents = steps.find(s => s?.contents)?.contents
  if (contents?.parts?.length) {
    for (const p of contents.parts) follow(p.first)
    follow(contents.end)
  } else follow(steps[0]?.next?.[0])
  const numbers = {}
  main.forEach((id, i) => { numbers[id] = String(i + 1) })
  // the optional cards: from each card of the way, its other buttons, and the cards after them (a, b, c...)
  for (const id of main) {
    let letter = 0
    const queue = (byId.get(id).next ?? []).slice(1)
    while (queue.length) {
      const o = queue.shift()
      if (!byId.has(o) || o in numbers) continue
      numbers[o] = numbers[id] + String.fromCharCode(97 + letter++)
      queue.push(...(byId.get(o).next ?? []))
    }
  }
  let n = main.length                       // (a card that no way reaches: after all the others)
  for (const s of steps) if (s?.id && !(s.id in numbers)) numbers[s.id] = String(++n)
  return numbers
}
