// The terms of the glossary of a lesson, marked by themselves in its texts (GlossaryPopover.vue opens them).
// An entry of tutorial.glossary may have "forms": { en: ["machine instruction", "machine instructions"], ... }:
// the first of them that appears in a text (a card, a stop of its animation, a question...) is underlined,
// unless the text already marks that term (<u data-term="key">). A form in capitals (IPC, ISA) must match
// exactly; the rest, without regard to case. Never inside a tag, a link, a name of a program or processor,
// or code. In a card, only the first one of each term, also of the ones marked by hand (firstTermsOnly: a card
// shows several texts together; every card, and every box of an animation, has its own).

const LETTER = '\\p{L}\\p{N}'
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// tags whose text is not searched: <u data-term>, <a>, <code>, a drawing (<svg>), and the names (<span class="prog|cpu">)
const SKIP_OPEN = /^<(u\b[^>]*data-term|a\b|code\b|svg\b|span\b[^>]*class="(?:prog|cpu)")/i

function patternsOf(glossary, lang) {
  const list = []
  for (const [key, entry] of Object.entries(glossary ?? {})) {
    const forms = entry?.forms?.[lang] ?? (Array.isArray(entry?.forms) ? entry.forms : [])
    if (!forms.length) continue
    const sorted = [...forms].sort((a, b) => b.length - a.length)       // the longest first
    const exact = sorted.filter(f => f === f.toUpperCase()), loose = sorted.filter(f => f !== f.toUpperCase())
    const res = []
    if (exact.length) res.push(new RegExp(`(?<![${LETTER}])(?:${exact.map(escape).join('|')})(?![${LETTER}])`, 'u'))
    if (loose.length) res.push(new RegExp(`(?<![${LETTER}])(?:${loose.map(escape).join('|')})(?![${LETTER}])`, 'iu'))
    list.push({ key, res })
  }
  return list
}

export function linkTerms(html, glossary, lang) {
  if (typeof html !== 'string' || !html || !glossary) return html
  const patterns = patternsOf(glossary, lang)
  if (!patterns.length) return html
  let parts = html.split(/(<[^>]*>)/)
  for (const { key, res } of patterns) {
    if (html.includes(`data-term="${key}"`)) continue
    // the first match of any form, in the text outside the skipped tags
    let best = null, depth = 0, stack = []
    parts.forEach((part, i) => {
      if (part.startsWith('<')) {
        const close = /^<\/(\w+)/.exec(part), open = /^<(\w+)/.exec(part)
        if (close && stack.length && stack[stack.length - 1] === close[1].toLowerCase()) { stack.pop(); depth-- }
        else if (open && !part.endsWith('/>') && SKIP_OPEN.test(part)) { stack.push(open[1].toLowerCase()); depth++ }
        else if (open && stack.length && stack[stack.length - 1] === open[1].toLowerCase() && !part.endsWith('/>')) { stack.push(open[1].toLowerCase()) ; depth++ }
        return
      }
      if (depth || best) return
      for (const re of res) {
        const m = re.exec(part)
        if (m && (!best || best.i !== i || m.index < best.index)) best = { i, index: m.index, text: m[0] }
      }
    })
    if (!best) continue
    const p = parts[best.i]
    parts = [...parts.slice(0, best.i), p.slice(0, best.index), `<u data-term="${key}" data-auto>`, best.text, '</u>',
             p.slice(best.index + best.text.length), ...parts.slice(best.i + 1)]
    html = parts.join('')
  }
  return parts.join('')
}

// In a card (or a box of its animation), only the first underlined occurrence of each term: the next ones go
// back to plain text, also the ones marked by hand (a colour of theirs stays, in a <span>)
export function firstTermsOnly(root) {
  if (!root) return
  const seen = new Set()
  for (const u of root.querySelectorAll('u[data-term]')) {
    const key = u.getAttribute('data-term')
    if (!seen.has(key)) { seen.add(key); continue }
    const style = u.getAttribute('style')
    if (style) {
      const span = document.createElement('span')
      span.setAttribute('style', style)
      span.append(...u.childNodes)
      u.replaceWith(span)
    } else u.replaceWith(...u.childNodes)
  }
}
