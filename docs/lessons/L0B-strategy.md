# L0B "What if there is no room for all of them?": teaching strategy

The method and the meaning of the four questions: `.claude/skills/rvcat-lessons/strategy.md`.
**Status: proposal.** No card exists yet. It continues L0A (`L0A-strategy.md`).

**Prerequisites**: L0A: dependences, the chain between iterations, the rule "latency of the chain /
operations per iteration", and the programs Base, V1, V2 and V3.

**Question of the whole lesson**: what limits this loop on this processor, and what is worth improving?

**Final objective**: the student analyses a loop on a processor without simulating: its minimum time,
what limits it, and which change would make it faster.

**What is left out**: the size of the ROB (one sentence: "here it is large enough"), caches and branch
mispredictions.

**Processor**: `L0-CPU`, the present one. Dispatch and retire 4, ROB 100; P0 INT+BRANCH, P1 MEM, P2 INT,
P3 FLOAT+INT. The same latencies as in L0A.

| Cycles per iteration | Chain | Loads + stores / P1 | FLOAT / P3 | Instructions / 4 | Minimum | Per operation | Simulated |
|---|---|---|---|---|---|---|---|
| Base | **4** | 2 | 2 | 1.75 | 4 | 4 | 4.01 |
| V1 | **2** | **2** | **2** | 1.75 | 2 | 2 | 2.01 |
| V2 | **8** | 4 | 4 | 2.75 | 8 | 4 | 4.01 |
| V3 | 2 | **4** | **4** | 2.75 | 4 | 2 | 2.01 |
| SCALE | 1 | **2** | 1 | 1.5 | 2 | 2 | 2.01 |

SCALE is the new loop: `Y[i] = a * X[i]`, 6 instructions (load, multiplication, store, 3 of control).

## Part 1. A prediction that fails (5 min)

Objective: the student can tell, in the timeline, an instruction that waits for data from one that waits
for a free port.

### 1.1 The same programs on a real processor (new)
- **Before**: the times of L0A: 4, 2, 4 and 1. Wrong idea: the chain always decides.
- **To learn**: with limited resources some loops do not change, and others do.
- **How**: predicts which of the four will be slower, and simulates them.
- **Awareness**: three stay the same; V3, the fastest, doubles its time (1.01 to 2.01). The rule of L0A
  is not wrong: something is missing.

### 1.2 Ready, but waiting (reuses `q-star`)
- **Before**: `·` waits for data (L0A, 3.2).
- **To learn**: `*`: the data are ready and the port is busy.
- **How**: in the first iteration of V3, the four loads do not need anything from each other, but start
  in cycles 2, 3, 4 and 5. Looks for the reason in the row of the port P1.
- **Awareness**: closes the part: for two rows not seen yet, says whether it waits for data or a port.

## Part 2. What each resource can do (5–8 min)

Objective: the student can say how many instructions of each type the processor can start per cycle.

### 2.1 One port, four loads at the same time (reuses `q-port`)
- **Before**: a load takes 4 cycles; there is only one port for loads (1.2). Wrong idea: then 4 loads
  take 16 cycles.
- **To learn**: a pipelined port starts one instruction per cycle, although each one takes 4. Its
  capacity does not depend on the latency.
- **How**: computes when the fourth load of V3 ends, and looks for it in the timeline.
- **Awareness**: cycle 8, not 17: the last E of the fourth load.

### 2.2 The width is also a resource (new)
- **Before**: the capacity of a port (2.1).
- **To learn**: the processor dispatches, and retires, at most 4 instructions per cycle.
- **How**: counts the D of each column in the timeline.
- **Awareness**: closes the part by filling in the capacities of L0-CPU: loads and stores, 1; FLOAT, 1;
  any instruction, 4. Then the processor diagram is shown to check them.

## Part 3. Count instead of simulating (8–10 min)

Objective: given the program and the capacities, the student can compute by hand the minimum time that
each resource imposes.

### 3.1 Uses divided by capacity (new)
- **Before**: the capacities (2.2).
- **To learn**: a resource that must serve 4 instructions and serves 1 per cycle needs 4 cycles per
  iteration, however well they are ordered.
- **How**: counts the instructions of V3 of each type and divides: loads 4/1, FLOAT 4/1, all 11/4.
- **Awareness**: the largest, 4 per iteration, is 2 per operation: the time that L0A could not explain.

### 3.2 Two limits, and the largest decides (reuses the idea of `bounds`)
- **Before**: the limit of the chain (L0A, 4.5) and that of the resources (3.1).
- **To learn**: minimum time = the largest of both. They are not added: they happen at the same time.
- **How**: fills in both limits for Base, the program that did not change in 1.1.
- **Awareness**: 4 against 2: it explains why Base does not notice that the resources are limited.

### 3.3 Close: V1 and V2 alone (new)
- **Before**: 3.1, 3.2.
- **To learn**: nothing new.
- **How**: computes both limits and the cycles per operation of V2 (8 and 4 per iteration: 4 per
  operation), and says what is special in V1 (both limits are 2: it is balanced).
- **Awareness**: a new case; the results are those measured in 1.1.

## Part 4. A method: static analysis (8–10 min)

Objective: the student can apply the five steps of the method, and say whether a given improvement will
make a loop faster.

### 4.1 The five steps (new)
- **Before**: everything has been done already, in pieces.
- **To learn**: the order: (1) find the chains between iterations and add their latencies; (2) count the
  uses of each resource and divide by its capacity; (3) take the largest; (4) see who it belongs to:
  only improving that helps; (5) simulate to check.
- **How**: puts the five steps in order, each one with the example of V3 that the student computed.
- **Awareness**: recognizes in the method what they have just done.

### 4.2 The panel that does the sums (reuses `bounds`, `bounds-more`)
- **Before**: the two limits computed by hand (3.1–3.3).
- **To learn**: the names, latency bound and throughput bound, and where the panel shows them.
- **How**: opens Static Analysis for the first time, and finds their own numbers for V3 in it.
- **Awareness**: the panel agrees with the student, and not the other way round.

### 4.3 Is a faster addition worth it? (reuses `q-fast`, `processor`, `fast-explore`, `fast-check`)
- **Before**: step 4 of the method. Wrong idea: a faster instruction always helps.
- **To learn**: an improvement helps only until the other limit takes over.
- **How**: predicts the cycles per operation of the four versions with FLOAT.ADD = 1 (without a mark),
  changes the processor and simulates.
- **Awareness**: closes the part: their four numbers, in green or red, next to the reasons. Base and V2
  go from 4 to 2; V1 and V3 stay at 2: all four end up limited by the ports.

## Part 5. Your turn: which processor would you buy? (10 min)

Objective: the student finds the bottleneck of a loop, chooses the change that removes it, and predicts
what the next one will be.

### 5.1 Two bottlenecks at the same time (new)
- **Before**: only improving the limiting resource helps (4.1, 4.3).
- **To learn**: if two resources limit equally, improving only one gives nothing; and after removing
  one limit another one appears.
- **How**: for V3 (original latencies), chooses among three purchases: a port for loads, a port for
  FLOAT, or both; predicts the time and simulates.
- **Awareness**: one port, either of them: 2.01, nothing. Both: 1.39, and not 1: the student finds who
  limits now (dispatch, 11/4 = 2.75 per iteration). With dispatch and retire 6: 1.01, the time of L0A.

### 5.2 The proof: a new loop, without help (new)
- **Before**: the whole method.
- **To learn**: nothing new.
- **How**: for SCALE, with the simulation and the Static Analysis panel blocked, answers: (a) its time;
  (b) what limits it; (c) which single change helps, and (d) its new time.
- **Awareness**: strong: (a) 2, (b) the port of loads and stores, (c) another MEM port, (d) 1.5, because
  the dispatch limits then (6/4). Simulated: 2.01 and 1.51. An extra FLOAT port gives nothing: 2.01.
  Typical error in (a): 1, forgetting the store, or taking only the chain of `i`.

### 5.3 Close (new; replaces `summary`)
- **Before**: 5.2.
- **To learn**: where the method ends: the limit is a minimum. If the simulation gives more, something
  else is happening (caches, mispredicted branches, a full ROB): the subject of lessons 1 to 4.
- **How**: compares the first prediction of the lesson (1.1) with the last one (5.2).
- **Awareness**: both answers of the student, side by side: without and with the method.

## Notes

- **A simplification to declare**: INT instructions can use P0, P2 and P3, and P3 is shared with FLOAT.
  By hand, only the resources with one type of instruction are counted; the panel also checks the
  groups of ports (V3: 7 instructions in 3 ports, 2.33). It never decides in this lesson.
- **New programs**: V3 and SCALE. Both are written and simulated, not yet in the lesson.
- **Simulator**: the Static Analysis panel is hidden until 4.2 and in 5.2 (hidden part `analysis`, which
  already exists). `{{choice.ID}}` is useful in 5.3, as in L0A.
- The changes of the processor (ports and width) are made by the student in 5.1 and 5.2. If that takes
  too long, the cards can load four processors prepared in advance.
