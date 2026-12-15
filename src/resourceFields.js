// The fields of a program file and of a processor file, with their empty (or default) values. They are
// the single list used to:
//  - load a program or a processor: every field is written, so nothing of the previous one is left
//    (simState.simulatedProcess holds the two together);
//  - check the files (programFileCheck.js, lessonCheck.js): each file writes all its fields, also the
//    empty ones.
// A new field of a program or of a processor must be added here.

export const PROGRAM_DEFAULTS = {
  name:             '',
  description:      '',      // source code (C) of the loop
  sourceNote:       '',      // how it became this program: a text, or { en, es, ca }
  compile:          '',      // the command that compiled it
  N:                null,    // algorithmic operations (null: the N of the panel is kept)
  vlen:             null,    // bytes of the vector registers (null: no vector instructions, or not stated)
  rep:              1,       // calls of the loop
  repIndependent:   true,    // the calls can overlap
  repStrides:       {},      // elements that each array advances in each call
  mapWidth:         {},      // elements per row of each array in the map of the memory (Cache panel)
  declarations:     [],      // types of the variables
  data:             null,    // initial values (null: not an executable program)
  instruction_list: [],
  epilogue:         [],      // instructions after each call of the loop
}

export const PROCESSOR_DEFAULTS = {
  dispatch: 1, retire: 1, ROBsize: 20, bPenalty: 5,
  nBlocks: 0, blkSize: 4, mPenalty: 1, mIssueTime: 1,
  nFillBuffers: 2, nStoreBuffers: 16, nWriteBuffers: 2, rThru: 1, prefetchDistance: 0,
  latencies: {}, ports: {},
}

const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))

// A program with all its fields, in the order of the list (the unknown ones, at the end)
export function completeProgram(program) {
  return { ...copy(PROGRAM_DEFAULTS), ...copy(program) }
}

// A program (not its instructions) replaces the one of the simulated process: the fields of the
// processor stay, and every other field is the one of the new program, or empty
export function replaceProgram(process, program) {
  for (const key of Object.keys(process))
    if (!(key in PROCESSOR_DEFAULTS) && !(key in PROGRAM_DEFAULTS) && key !== 'iters') delete process[key]
  return Object.assign(process, completeProgram(program))
}

// The fields that a file does not write
export const missingProgramFields   = (program)   => Object.keys(PROGRAM_DEFAULTS).filter(k => program?.[k] === undefined)
export const missingProcessorFields = (processor) => ['name', ...Object.keys(PROCESSOR_DEFAULTS)].filter(k => processor?.[k] === undefined)
