// The conclusions written by the student before reading the ones of the lesson ("selfCheck" of a card):
// "selfCheck": { "prompt": {...}, "ideas": [{...}, ...] }. The student writes a text (or prefers not to), it
// is closed, and then it is compared idea by idea: each idea is in the text (yes), in part, or not (no),
// and for "yes" and "part" the student chooses the sentence of the text that says it.
// With "questions": [{...}, ...] (one for each idea), the student answers each one in its own box, and
// each idea is compared with the answer to its question (no sentence to choose).
// State (SelfConclusions.vue): { draft, drafts, text, answers, marks: [{ level, phrase }], done, skipped }
export const LEVELS = ['yes', 'part', 'no']

// The sentences of a text, to choose from: "It takes 2.05 cycles. Why?" -> 2
export function sentences(text) {
  return String(text ?? '').split(/(?<=[.!?;…])\s+|\n+/).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s))
}

// A mark is complete with its sentence ("no" has none)
export const markComplete = (m) => !!m && (m.level === 'no' || (LEVELS.includes(m.level) && Number.isInteger(m.phrase)))
export const allMarked = (marks, count) => Array.from({ length: count }, (_, k) => marks?.[k]).every(markComplete)
export const countLevel = (marks, level) => (marks ?? []).filter(m => m?.level === level).length

// What the record keeps of the marks: [{ level, phrase: "the sentence" }] (text: the text, or the list of
// the answers to the questions)
export function marksForRecord(marks, text) {
  const list = Array.isArray(text) ? text : sentences(text)
  return marks.map(m => ({ level: m.level, ...(m.level === 'no' ? {} : { phrase: list[m.phrase] ?? '' }) }))
}

export function selfCheckErrors(check) {
  const errors = []
  if (!check?.prompt) errors.push('"selfCheck" needs "prompt"')
  if (!Array.isArray(check?.ideas) || !check.ideas.length) errors.push('"selfCheck" needs a list "ideas"')
  else if (check.questions && (!Array.isArray(check.questions) || check.questions.length !== check.ideas.length))
    errors.push('"selfCheck": "questions" needs one question for each idea')
  return errors
}
