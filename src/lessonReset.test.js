import { describe, it, expect } from 'vitest'
import { STORED_KEYS, KEPT_KEYS, storedState, resetForLesson, restoreAfterLesson, lessonResource } from './lessonReset'

function fakeStorage(values) {
  const s = { ...values }
  Object.defineProperties(s, {
    getItem:    { value: (k) => (k in s ? s[k] : null) },
    setItem:    { value: (k, v) => { s[k] = String(v) } },
    removeItem: { value: (k) => { delete s[k] } },
  })
  return s
}

// every option that the simulator keeps in localStorage
const sources = import.meta.glob(['./**/*.vue', './**/*.js', '!./**/*.test.js'], { query: '?raw', import: 'default', eager: true })
function storedKeysOfTheSources() {
  const keys = new Set()
  for (const text of Object.values(sources)) {
    for (const [, k] of text.matchAll(/localStorage\.(?:get|set)Item\('([\w.]+)'/g)) keys.add(k)
    for (const [, k] of text.matchAll(/const \w*_KEY\s*=\s*'([\w.]+)'/g)) keys.add(k)
  }
  return [...keys]
}

describe('state of the simulator at the start of a lesson', () => {
  it('knows every option kept in localStorage: reset by the lessons, or kept for a reason', () => {
    const keys = storedKeysOfTheSources()
    expect(keys.length).toBeGreaterThan(20)
    expect(keys.filter(k => !STORED_KEYS.includes(k) && !(k in KEPT_KEYS))).toEqual([])
  })

  it('resets the stored options and simState, and gives them back', () => {
    const before = { timelineView: 'compact', processorFolded: '1', sidePanelWidth: '55', language: 'es', 'results.a': '{}',
                     simulationSettings: '{"sched":"greedy","speculation":"wrong-path"}' }
    const storage = fakeStorage(before)
    const simState = { timelineView: 'compact', timelineShown: [1], processorFolded: true, executionResults: { ipc: 1 },
                       simulationSettings: { sched: 'greedy', speculation: 'wrong-path' }, panelNonce: 3 }
    const backup = storedState(storage)
    resetForLesson(simState, storage)
    expect({ ...storage }).toEqual({ language: 'es' })
    expect(simState).toMatchObject({ timelineView: 'detailed', timelineShown: null, processorFolded: false, executionResults: null,
                                     simulationSettings: { sched: 'optimal', speculation: 'stall' }, panelNonce: 4 })
    for (const [k, v] of Object.entries(backup)) if (v !== null) storage.setItem(k, v)
    restoreAfterLesson(simState, storage)
    expect({ ...storage }).toEqual(before)
    expect(simState).toMatchObject({ timelineView: 'compact', processorFolded: true, panelNonce: 5 })
  })

  it('takes the programs of RVCAT, not the copy changed by the user', () => {
    const stored = { 'program.Base': 'changed', 'distribution.program.Base': 'original', 'program.MINE': 'mine' }
    const read = (k) => stored[k] ?? null
    expect(lessonResource('program', 'Base', read)).toBe('original')
    expect(lessonResource('program', 'MINE', read)).toBe('mine')
    expect(lessonResource('program', 'NONE', read)).toBe(null)
  })
})
