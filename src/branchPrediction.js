// The state of the branch predictor: a 2-bit saturating counter for each branch. 0 and 1 predict not
// taken, 2 and 3 predict taken; each execution moves it one step to its outcome. RVCAT gives, for each
// prediction, the counter before it and the outcome: in a row of the timeline (flags.prediction:
// [counter, taken]) and in the history of each branch of an executable program (a digit for each
// execution: 2 x counter + taken). The counter is updated in program order, at once; a real processor
// has tables of counters selected also with the outcomes of the last branches.
import { t } from '@/i18n'

export const predictsTaken = (counter) => counter >= 2
export const nextCounter   = (counter, taken) => (taken ? Math.min(3, counter + 1) : Math.max(0, counter - 1))

// "2301" -> [{ counter, taken, wrong }]
export function decodeHistory(history) {
  return [...String(history ?? '')].map(ch => {
    const d = Number(ch), counter = d >> 1, taken = d % 2 === 1
    return { counter, taken, wrong: predictsTaken(counter) !== taken }
  })
}

// What the counter predicts: "counter 2 → predicts taken"
export function predictionText(counter) {
  return predictsTaken(counter) ? t('counter {c}: predicts taken', { c: counter }) : t('counter {c}: predicts not taken', { c: counter })
}

// And what happened: "counter 2: predicts taken · not taken: WRONG · counter 1"
export function outcomeText(counter, taken) {
  const wrong = predictsTaken(counter) !== taken
  return [predictionText(counter),
          (taken ? t('taken') : t('not taken')) + ': ' + (wrong ? t('WRONG') : t('correct')),
          t('the counter goes to {c}', { c: nextCounter(counter, taken) })].join(' · ')
}
