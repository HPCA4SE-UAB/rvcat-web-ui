# L0-intro: teaching strategy

The method and the meaning of the four questions: `.claude/skills/rvcat-lessons/strategy.md`.
Described version 22 of `public/lesson/L0-intro.json`, removed on 2026-12-28: it became Lessons 1 and 2 (`L0A-ooo`, `L0B-bounds`). Kept as history; the lesson is in the git history.

**Prerequisites**: to read a short loop in C; what a memory, a register and a clock cycle are. Nothing
about out-of-order execution. L0-tour (3 minutes) is optional: whoever did it has seen that V1 takes
half the time of Base, without knowing why.

**Question of the whole lesson**: why does this loop take 4 cycles per iteration, and not more or less?

**Thread**: part 1 makes the question interesting (the obvious explanation fails), parts 2 and 3 give
the model of the processor, part 4 answers the question, part 5 turns the answer into a tool.

## Part 1. Measure a loop: do fewer instructions take less time? (10–15 min; `loop` – `paradox`)

Objectives: the student can (a) measure a loop in cycles per algorithmic operation, and (b) give a
counterexample to "fewer instructions, less time".

### 1.1 The time of a loop is a number (`loop`, `simulate`; optional: `ilp-more`, `compiler-more`)
- **Before**: reads the C code; thinks of time in seconds and of complexity as O(N).
- **To learn**: the constant of O(N) can be measured: cycles per algorithmic operation.
- **How**: opens the C code, simulates N = 1,000, and sees 4,008 cycles and 4.01 cycles/operation.
- **Awareness**: none: the student presses two buttons and reads a number.
- **Gap**: a question with a new case: about how many cycles for N = 2,000? It applies T = T0 + T1·N.

### 1.2 The processor executes instructions, not C (`compiler`; optional: `isa-more`, `isa-what`, `asm-x86`, `asm-arm`, `asm-riscv`)
- **Before**: the C loop and its time (1.1).
- **To learn**: an iteration is 7 machine instructions; 3 of them only control the loop.
- **How**: reads the table of the program, and points at the lines of C to mark their instructions.
- **Awareness**: none: nothing is asked.
- **Gap**: ask which instructions would still be there if the loop added nothing (the 3 of the control).
  It prepares version V2, whose advantage is precisely to repeat them less.

### 1.3 The same instructions, another time (`sim-auto`, `predict-v1`)
- **Before**: 7 instructions, 4 cycles (1.1, 1.2). Wrong idea: the same work takes the same time.
- **To learn**: the order of the additions changes the time, with the same number of instructions.
- **How**: predicts with one click (less, the same, more) and simulates: half the time.
- **Awareness**: of not knowing: most predictions fail, and the card says that part 4 explains it.

### 1.4 Fewer instructions, the same time (`v2-unrolled`, `predict-v2`)
- **Before**: 1.3, and the algorithmic operation (1.1), needed to compare loops with another stride.
- **To learn**: unrolling saves instructions (5.5 instead of 7 for each operation), and here no time.
- **How**: reads how V2 is built, predicts with one click and simulates.
- **Awareness**: of not knowing, again.

### 1.5 The paradox (`paradox`)
- **Before**: the three pairs (instructions, time) of 1.1, 1.3 and 1.4.
- **To learn**: the number of instructions, alone, does not determine the time: a model is needed.
- **How**: chooses the true statements, using the three measures as evidence.
- **Awareness**: the student rejects "fewer instructions always run faster" with their own data, and
  knows which question is open.

## Part 2. The life of an instruction: latency, stages and pipelining (10–15 min; `latency` – `q-port`)

Objective: the student can read in the timeline what an instruction does in each cycle, and explain why
overlapping takes an iteration from 29 cycles to 7.

### 2.1 Each instruction has its latency (`latency`)
- **Before**: the 7 instructions and their types (1.2).
- **To learn**: dispatch, execute, write, retire; the latency is the number of cycles in execute.
- **How**: reads the diagram, and shows the column Latency of the program.
- **Awareness**: comes in 2.2, which needs these numbers.

### 2.2 One instruction at a time: 29 cycles (`sequential`, `seq-sim`)
- **Before**: the latencies (2.1) and the 4 cycles measured (1.1).
- **To learn**: executed one after another, an iteration would take 29 cycles: the processor must be
  doing something else.
- **How**: computes the sum by hand, and then recognizes it in the timeline, cycles 7 to 35.
- **Awareness**: strong: the number computed by hand is the one of the timeline, and it is 7 times more
  than the 4 measured.

### 2.3 Stages that work at the same time (`pipelining`, `engine`)
- **Before**: the stages (2.1); that 29 is too much (2.2).
- **To learn**: pipelining and bypass; where the instructions wait (waiting buffer, ROB).
- **How**: reads two cards with diagrams.
- **Awareness**: none, and it is the densest content of the part.
- **Gap**: a small case before the timeline: 4 independent instructions of 1 cycle, one dispatched per
  cycle; in which cycle does the last one write? And split `engine`: the ROB is not needed until 2.5.

### 2.4 From 29 to 7 cycles (`pipeline`, `explore-timeline`, `q-cycles`)
- **Before**: pipelining (2.3); how to read the timeline (2.2).
- **To learn**: the time per iteration is the distance between two repetitions of the pattern, not the
  length of an iteration.
- **How**: explores the timeline with one instruction dispatched per cycle, and measures the pattern.
- **Awareness**: the answer, 7, is compared with the 29 that the student computed.

### 2.5 The waits have a meaning (`q-dot`, `q-dash`)
- **Before**: the letters D, E, W, R (2.2); the waiting buffer and the ROB (2.3).
- **To learn**: `·` waits for data; `-` has finished and waits to retire in order.
- **How**: points at the cells and reads their explanation. The cards that teach the simulator (rule 3).
- **Awareness**: partial: the answer can be copied from the explanation of the cell.

### 2.6 One port, several instructions (`q-port`)
- **Before**: pipelining (2.3); the two loads overlap in the timeline (2.4).
- **To learn**: a pipelined port starts one instruction per cycle, although each one takes 4.
- **How**: looks at a fact that seems impossible, and chooses its cause.
- **Awareness**: the student explains a case with the idea of 2.3.
- **Gap**: the part ends with this detail. Close it with its objective: "7 instructions, 29 cycles of
  work, 7 cycles of time: what makes the difference?", with the student's own 29.

## Part 3. Out-of-order execution: when does each instruction start? (5–10 min; `q-ooo` – `q-rename`)

Objective: the student can say, for any instruction of the timeline, what it was waiting for before its
first E: its data, or a port.

### 3.1 An instruction overtakes an older one (`q-ooo`)
- **Before**: to read the timeline and the waits (part 2). Wrong idea: the program runs in its order.
- **To learn**: an instruction executes as soon as its data are ready.
- **How**: finds in the timeline an E that comes before the E of an older instruction, and defines it.
- **Awareness**: the timeline shows the case; the wrong options are what is in order: D and R.

### 3.2 Who waits for whom (`q-dep`)
- **Before**: 3.1 and the bypass (2.3).
- **To learn**: the data dependences of the program Base, also the one between iterations: the chain of
  `sum`.
- **How**: checks six statements by following the arrows.
- **Awareness**: each statement is checked in the timeline. This step supports all of part 4.

### 3.3 Why dispatch and retire are in order (`in-order`, `engine-detail`)
- **Before**: the execution is out of order (3.1), and D and R are not.
- **To learn**: the order is needed to connect the dependences and to undo instructions.
- **How**: reads two cards.
- **Awareness**: none. `engine-detail` asks how long the loop will take now, but the answer is not saved.
- **Gap**: make it a saved prediction (`predictOnly`): after 3.2 the student can reason it (7
  instructions at 4 per cycle, and a chain of two additions of 2 cycles), and 3.4 gives the answer.

### 3.4 The complete processor: 4 cycles (`ooo`, `q-ooo-time`)
- **Before**: to measure the pattern (2.4); the dependences (3.2).
- **To learn**: with 4 instructions per cycle, the loop takes 4 cycles, not 7/4.
- **How**: measures the new pattern in the timeline.
- **Awareness**: the number is the one measured in 1.1: the model reproduces the real processor.

### 3.5 Waiting for a port (`q-star`)
- **Before**: the port is pipelined (2.6); `·` (2.5).
- **To learn**: `*`: the data are ready and the port is busy: the second cause of a wait.
- **How**: deduces it from the row of the ports.
- **Awareness**: partial, as in 2.5.

### 3.6 The two values of i (`q-rename`)
- **Before**: an instruction can overtake an older one (3.1).
- **To learn**: register renaming: each instruction is connected to the producer of its data.
- **How**: sees a fact that seems an error (the new i, computed before the old one is used) and explains it.
- **Awareness**: the student solves an apparent contradiction.
- **Gap**: the objective of the part is never checked as a whole. Close with three cells of a timeline
  not seen before (program V1): what does each instruction wait for, data or port?

## Part 4. The critical path: why each version takes its time (5–10 min; `critical` – `q-v2-time`)

Objective: the student can identify the chain of instructions that sets the time of a loop, and explain
with it the paradox of part 1.

### 4.1 From the end, backwards (`critical`)
- **Before**: each wait has a cause: data or port (part 3).
- **To learn**: the critical path links those causes, from the last instruction backwards.
- **How**: explores the timeline with the path in red.
- **Awareness**: comes in 4.2.

### 4.2 Which instructions are worth improving (`crit-share`)
- **Before**: the critical path (4.1). Wrong idea: the slowest instruction (the load) is the problem.
- **To learn**: only the instructions on the path matter; the others are free.
- **How**: reads the percentages, and decides what to make faster.
- **Awareness**: strong: the loads, with the longest latency, have 0 %.

### 4.3 Why V1 takes half (`why-v1`, `v1-timeline`)
- **Before**: the chain of `sum` (3.2, 4.2); the surprise of 1.3.
- **To learn**: V1 has one addition per iteration in the chain, instead of two.
- **How**: reasons it with the code, and then looks for the repeated pattern in the timeline.
- **Awareness**: partial: the student explains the surprise, but the lesson does not remind them of what
  they predicted.
- **Gap**: show again the choice of `predict-v1` ("in part 1 you said: more"). The live values exist only
  for numeric questions: it needs `{{choice.ID}}`, a small change of the simulator. And `v1-timeline`
  asks a question in its text that nobody answers: make it a question.

### 4.4 Why V2 gains nothing (`v2-timeline`, `q-v2-time`)
- **Before**: 4.3, and the algorithmic operation (1.1, 1.4).
- **To learn**: unrolling does not shorten the chain: 4 additions in 2 operations.
- **How**: computes the cycles per iteration and per operation from the timeline.
- **Awareness**: partial: a new case solved (8 and 4), but the paradox is not declared solved.
- **Gap**: close the part with the table of the paradox (instructions, time, **additions in the chain**),
  whose last column is filled in by the student: 2, 1 and 2 for each operation.

## Part 5. The two bounds: predict without simulating (10 min; `bounds` – `fast-check`)

Objective: the student can compute the two bounds of a loop, and say which changes of the processor will
make it faster.

### 5.1 Two limits for any loop (`bounds`; optional: `bounds-more`)
- **Before**: the chain of `sum` (part 4) and the ports (2.6, 3.5).
- **To learn**: latency bound, throughput bound, and minimum time = the largest of both.
- **How**: explores the Static Analysis panel, where each row can be recognized in the timeline.
- **Awareness**: none here; it comes in 5.2.

### 5.2 Will a faster addition help the three versions? (`q-fast`)
- **Before**: the two bounds (5.1); the chain of each version (part 4).
- **To learn**: an improvement helps only until the other bound takes over.
- **How**: computes the three times with FLOAT.ADD = 1 and saves them, without a mark.
- **Awareness**: for later: the numbers are kept for 5.4.

### 5.3 The experiment (`processor`, `fast-explore`)
- **Before**: a saved prediction (5.2).
- **To learn**: how to change the processor: the student can now do their own experiments.
- **How**: changes the latency, and simulates the three programs.
- **Awareness**: sees on the screen whether the prediction holds, before any explanation, and can
  change it.

### 5.4 The answers (`fast-check`)
- **Before**: the prediction (5.2) and the experiment (5.3).
- **To learn**: why the three versions end up equal: the ports do the same work for each operation.
- **How**: compares the reason of each case with their own.
- **Awareness**: strong: their three numbers, in green or red, next to the explanation.
- **Gap**: there is no new case. Add one as the final proof of the lesson: V3, unrolled like V2 and with
  the parentheses of V1, `sum = sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`. Latency bound: 1 cycle per
  operation; throughput bound: 2; simulated on L0-CPU, N = 1,000: 2.01. A shorter chain, and no faster
  than V1: the student has to use both bounds.

### 5.5 Summary (`summary`)
- **Before**: the whole lesson.
- **To learn**: nothing new.
- **How**: reads three conclusions.
- **Awareness**: none: a list to reread.
- **Gap**: after V3, replace it with the five objectives as things already done, each with its evidence.

## Summary of the gaps, in order of value

1. **A new case at the end** (5.4, V3): today nothing proves that the student can use the bounds alone.
2. **Close each part with its objective** (2.6, 3.6, 4.4, 5.5): now the parts end in their last detail.
3. **Solve the paradox explicitly**, with the first answers of the student (4.3, 4.4).
4. **Replace reading with a small case** (2.3, 3.3): the two pairs of cards that are only read.
5. **Ask something in the first two steps** (1.1, 1.2).
