// Replay of the record of a student (author mode): the events of the record, one after the other,
// with their times (the waits can be shortened, and the speed changed). This module has the parts
// without the interface: which events are replayed, how long to wait before each one, where to start
// when the teacher goes to an event (the card of the event, then the events of the card up to it),
// and the text of each event.
import { reactive } from 'vue'

// the record being replayed (LessonPanel starts it, LessonReplayBar plays it)
export const replay = reactive({ log: null, nonce: 0 })

const SHOWN = new Set(['card', 'click', 'change', 'answer', 'help', 'choice', 'task', 'simulate', 'comment', 'conclusions',
                       'timeline-pin', 'hidden', 'visible', 'session', 'end'])
// the events of the record that the replay shows, in their order
export function replayEvents(log) {
  return (log?.events ?? []).filter(e => SHOWN.has(e.type)).slice().sort((a, b) => a.t - b.t)
}

// the milliseconds to wait before the event k (after the event k - 1): the real time divided by the
// speed; with a cap (ms), no wait is longer than it (the student thinking, or away from the page)
export function waitBefore(events, k, { speed = 1, cap = 0 } = {}) {
  if (k <= 0 || k >= events.length) return 0
  let gap = Math.max(0, events[k].t - events[k - 1].t)
  if (cap > 0) gap = Math.min(gap, cap)
  return gap / Math.max(0.1, speed)
}

// to go to the event k: the card event where to start (or -1, none before), and the events that are
// applied after it, quickly, up to k (included)
export function seekPlan(events, k) {
  let c = -1
  for (let i = Math.min(k, events.length - 1); i >= 0; i--) if (events[i].type === 'card') { c = i; break }
  return { card: c, apply: events.slice(c + 1, k + 1).map((_, j) => c + 1 + j) }
}

// the cards of the record, for the marks of the scrubber: [{ index, card }]
export function cardMarks(events) {
  return events.map((e, index) => ({ e, index })).filter(x => x.e.type === 'card').map(x => ({ index: x.index, card: x.e.card }))
}

// the elements where clicks are not repeated: the card and the bar of the lesson (the card events
// and the answers replay them), and the bar of the replay
export const NOT_REPEATED = ['.tutorial-overlay', '.tutorial-guide', '.question-overlay', '#lesson-bar', '#lesson-replay', '.la-overlay', '.lesson-overlay']
export const NOT_REPEATED_IDS = new Set(['lesson-exit-button', 'lesson-log-button'])

export const mmss = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// the text of an event (t: the translation function, title: the title of a card from its id)
export function describeEvent(e, t, title = (id) => id) {
  if (!e) return ''
  const v = (x) => (Array.isArray(x) ? x.join(', ') : String(x ?? ''))
  switch (e.type) {
    case 'card':     return t('card: {c}', { c: title(e.card) })
    case 'click':    return t('click: {x}', { x: e.target ?? '?' }) + (e.label ? ` «${e.label}»` : '') + (e.disabled ? ' ' + t('(disabled)') : '')
    case 'change':   return t('change: {x}', { x: e.target ?? '?' }) + (e.value !== undefined ? ` = ${v(e.value)}` : '')
    case 'answer':   return `${e.correct ? '✓' : '✗'} ` + t('answer: {v}', { v: v(e.value) })
    case 'help':     return t('help: {k}', { k: e.kind })
    case 'choice':   return t('choice {k}', { k: e.k })
    case 'task':     return e.skipped ? t('task skipped') : t('task done') + (e.total ? ` (${e.right}/${e.total})` : '')
    case 'comment':  return `💬 ${t('comment')}: ${e.text ?? ''}`
    case 'conclusions': return `✍ ${t('conclusions')}: ` + (e.step === 'skip' ? t('not written')
      : e.step === 'text' ? e.text ?? '' : (e.marks ?? []).map((m, k) => `${k + 1} ${{ yes: '✓', part: '≈', no: '✗' }[m.level] ?? '?'}`).join(' · '))
    case 'simulate': return t('simulation') + (e.program ? `: ${e.program}` : '') + (e.N ? ` N=${e.N}` : '')
    case 'timeline-pin': return t('cell of the timeline pinned') + (e.char ? ` (${e.char})` : '')
    case 'hidden':   return t('the student left the page')
    case 'visible':  return t('the student came back')
    case 'session':  return t('the lesson starts (session)')
    case 'end':      return t('the lesson ends (session)')
    default:         return e.type
  }
}
