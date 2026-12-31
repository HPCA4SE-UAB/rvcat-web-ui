// A lesson starts from a known state of the simulator, and inherits nothing from what the user was
// doing before it. This file is the list of that state (docs/lessons.md has it for the authors):
//  - STORED_KEYS: what the panels keep in localStorage. It is kept in the session of the lesson,
//    removed when the lesson starts (each panel then takes its default values) and put back at the end.
//  - LESSON_STATE: the fields of simState that a lesson starts with.
// Apart from them, the lesson loads its own program and processor (every field is written, see
// resourceFields.js), N, Rep and the columns of the Program panel (LessonPanel.vue).
// Not touched, because they are choices of the reader: the language, the size of the text and the
// author mode; and the drafts of the editors, which the lessons do not show.
// A new option kept in localStorage, or a new field of simState that changes what is shown or
// simulated, must be added here (src/lessonReset.test.js looks for the keys that are in no list).

export const STORED_KEYS = [
  // simulation: its options, and the last results (the stored ones are results.NAME)
  'simulationSettings', 'simulationOptions', 'simResults', 'simProcess',
  // timeline
  'timelineOptions', 'timelineDetailsOpen', 'timelineView', 'timelineCriticalOnly', 'timelinePrefetch',
  // cache
  'cacheTraceOptions', 'cacheTraceSplit',
  // static analysis
  'dependentGraphOptions', 'dependenceGraphOpen', 'dependenceGraphWindow',
  // final state of an executable program
  'executionStateOptions',
  // side panel, processor and source code
  'sidePanelCollapsed', 'sidePanelWidth', 'processorFolded', 'programSourceOpen',
]

// What is stored and a lesson does not reset, and why
export const KEPT_KEYS = {
  language: 'reader', textScale: 'reader', authorMode: 'reader',
  selfCheckSkipDecided: 'reader (refused the warnings to write the own conclusions: how many, in which lesson and version)',
  simulationSpeed: 'measure of this computer (estimated time of a simulation)',
  rvcatOptions: 'version', introLessonOffered: 'version', tutorialDistributionSeen: 'version', tipsSeen: 'version (FirstTimeTip.vue)',
  lessonIndex: 'lessons', distributionLessons: 'lessons', lessonSession: 'lessons', tutorialSnapshot: 'tutorials', tutorialOptions: 'tutorials',
  programOptions: 'the lesson selects the program, N, Rep and the columns',
  processorOptions: 'the lesson selects the processor',
  SimulationState: 'copy of simState, never read',
  programTemp: 'editor', programEditOptions: 'editor', tutorialTemp: 'editor', tutorialPreview: 'editor',
  memoryTraceOptions: 'editor', declarationsOptions: 'editor', programDescriptionOptions: 'editor',
}

const LESSON_STATE = () => ({
  // results
  executionResults: null, performanceAnalysis: null, storedResultPrograms: [],
  // what a card or the user asked the panels
  autorunRequest: null, clearResultsRequest: null, graphOptionsRequest: null, cacheTraceRequest: null,
  helpRequest: null, sideWidthRequest: null, sideGrowRequest: null,
  // timeline
  timelineView: 'detailed', timelineCriticalOnly: false, timelinePrefetch: false,
  timelineShown: null, timelineShownNow: [], timelineLesson: {},
  // static analysis
  analysisView: { graphOpen: false, chain: null }, graphWindowPlace: '', chainCard: null, chainSelected: null,
  // highlights
  instrHighlightedIdx: -1, highlightedPort: -1, highlightedPorts: [], highlightedStage: null,
  programViewOverride: null, programHighlight: null, dependenceHighlight: null,
  // panels, and what a card allows or fixes
  processorFolded: false, lessonAllow: [], lessonLock: [], lessonSimulation: null, simulationBlocked: '', lessonPart: null,
})

const resultKeys = (storage) => Object.keys(storage).filter(k => k.startsWith('results.'))

// The stored state, before the lesson: { key: text or null }
export function storedState(storage) {
  return Object.fromEntries([...STORED_KEYS, ...resultKeys(storage)].map(k => [k, storage.getItem(k)]))
}

// The start of a lesson. The right panel is off (simState.panelsOff, set by the caller): its watchers
// cannot write the old options again, and it reads the storage, now empty, when it is made again
export function resetForLesson(simState, storage) {
  for (const key of [...STORED_KEYS, ...resultKeys(storage)]) storage.removeItem(key)
  Object.assign(simState, LESSON_STATE())
  Object.assign(simState.simulationSettings, { sched: 'optimal', speculation: 'stall' })
  simState.panelNonce = (simState.panelNonce ?? 0) + 1
}

// The end of a lesson: the stored state of before is already back in the storage (the right panel is off)
export function restoreAfterLesson(simState, storage) {
  Object.assign(simState, LESSON_STATE(), {
    timelineView:         ['compact', 'step'].includes(storage.getItem('timelineView')) ? storage.getItem('timelineView') : 'detailed',
    timelineCriticalOnly: storage.getItem('timelineCriticalOnly') === 'true',
    timelinePrefetch:     storage.getItem('timelinePrefetch') === 'true',
    processorFolded:      storage.getItem('processorFolded') === '1',
  })
  simState.panelNonce = (simState.panelNonce ?? 0) + 1
}

// A name of a program, processor or tutorial of RVCAT in a lesson means the version of RVCAT, not
// the copy that the user may have changed: distribution.TYPE.NAME (or the stored one, for the rest)
export function lessonResource(type, name, read) {
  return read(`distribution.${type}.${name}`) ?? read(`${type}.${name}`)
}
