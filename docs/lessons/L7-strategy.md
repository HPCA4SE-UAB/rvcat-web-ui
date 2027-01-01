# L7 "The cache and a sum of a vector": teaching strategy

The method and the meaning of the four questions: `.claude/skills/rvcat-lessons/strategy.md`.
**Status**: strategy of the rewrite of `public/lesson/L7-cache.json` (version 28, 51 cards, the old
L2-cache), written on 2027-01-01, pending the agreement of the author. Before the agreement, no card changes.

**Prerequisites**:

- Lessons 1-5: the chain between iterations, several accumulators (V3), the limits of the resources and the
  method (the largest limit per iteration ÷ operations per iteration), the ports, SIMD (4 lanes, partial sums).
- Lesson 6: blocks and lines, LRU, cold and capacity misses, reuse (Base-twice: an outer loop), the Cache panel (without time).

**Question of the whole lesson**: how much time does a miss cost, and when does the processor hide it?

**Final objective**: given a loop, the cache and the processor, the student says whether the misses add their time
(in order), are hidden (out of order, a chain that is slower than the arrival of the blocks), or limit the time
by the rate at which blocks arrive (fill buffers and lines in flight); and chooses a prefetch distance.

**What is left out, and the student is told so**: STOREs and write-backs (no program of the lesson writes: one
sentence); several levels of cache (a card-note in the summary); the real latency of a main memory (about 100 ns,
hundreds of cycles; here 12 cycles, so that the effects fit on the screen: one sentence in `cache-intro`).

**Programs** (the same C function my_sum, four compilations): SUM-scalar, SUM-simd, SUM-scalar4, SUM-simd4.
**Processor**: `GC-base` (as a Golden Cove core): ROB 64, FLOAT.ADD and VFLOAT.ADD in P1 and P5 with latency 2, loads
in P2 and P3, branch penalty 10. In parts 2-4 the cards set a cache of 4 lines of 32 bytes (`nBlocks=4`,
`blkSize=32`), 2 fill buffers, MM latency 12.

## Numbers (rvcat-sim.py, 2027-01-01, executable programs with labels)

The four programs are executable (random V, seed 1), with the instructions before the loop (`sum = 0.0`, `i = 0`) and
the reduction after it (SUM-scalar4: 3 additions; SUM-simd and SUM-simd4: a PERMUTE, a SHUFFLE and 2 additions).
`SUM-twice` is SUM-scalar inside an outer loop of 2 iterations (`sum = 0` in each one): two calls of my_sum, without Rep.
With ROB 1 the total time per sum includes those instructions, so the questions in order ask what the misses add,
and the lesson simulates without a cache (`nBlocks=0`) and with it, and saves both results.

| Case | Cycles per sum |
|---|---|
| No cache: SUM-scalar / SUM-simd / SUM-scalar4 / SUM-simd4, N = 4,096 | 2.00 / 0.50 / 0.50 / 0.13 (speedup 15.22) |
| ROB 1, SUM-scalar, N = 16: without a cache / with 4 lines | 20.50 / 23.50 (the misses add 3) |
| ROB 1, SUM-twice, N = 16: without / with | 21.69 / 23.19 (+1.5: 0 misses in the 2nd call) |
| ROB 1, SUM-twice, N = 32: without / with | 20.84 / 23.84 (+3: capacity, 8 misses in each call) |
| ROB 1, SUM-simd, N = 16: without / with | 7.31 / 10.31 (+3) |
| ROB 64, SUM-scalar, N = 1000 | 2.02 (250 primary, 750 secondary misses) |
| ROB 32 / ROB 16, SUM-scalar | 2.89 / 5.51 |
| ROB 64, SUM-simd, 2 / 3 / 4 fill buffers | 1.52 / 1.03 / 0.84 |
| SUM-simd, 5 / 6 / 7 lines and fill buffers | 0.68 / 0.57 / 0.53 |
| ROB 16, SUM-scalar, prefetch D = 0 / 1 / 2 / 3 | 5.51 / 2.77 / 2.53 / 5.51 |
| ROB 64, SUM-simd, D = 2 | 1.52 (248 prefetches dropped) |
| Optional: SUM-twice, N = 20; penalty 10 / 0 | 86 / 76 cycles; N = 1000: 2.00 |

## What is told, when, and why

| Information | Where | Why there |
|---|---|---|
| Four compilations of my_sum (flags, SIMD, accumulators) | `compile`: a table; the assembly of each program in an animation of 4 stops | The student needs S and the accumulators of each program for `q-bounds`; the flags are a card-note |
| The processor GC-base (ports P1 P5 for the additions, latency 2) | `q-bounds`, the stop after the answer | Lessons 3-4 taught to read a processor; here only what checks the answer |
| N = 992 for SUM-simd4 | removed (card-note in `compile` at most) | No question uses it |
| Metrics per sum (Cycles/Alg Oper) | removed | Known since Lesson 5 |
| Automatic simulation (`sim-auto`) | removed | The lesson simulates; no other lesson asks it |
| Little's law (4 sums in flight = 2 ports × 2 cycles) | the explanation of the answer of `q-bounds` | It is the reason of the answer, not a fact before it |
| A real core takes 1.86 cycles per sum | optional branch, after part 1 | Only the curious students; it needs Rep and the ROB of 512 |
| MM latency 12, fill buffers | `cache-intro`, a diagram | The student uses both in 2.1 and in part 3 |
| Blocks, lines, LRU, cold and capacity | not repeated: one sentence "as in Lesson 6" | Known from Lesson 6 |
| ROB = 1: execution in order, latency + 2 per instruction | `cache-setup` | The student computes 20 + 12/4 in `q-cold` |
| Timeline letter **m**; rows MM, C0-C3, F0-F1 | `cache-timeline`, an animation after `q-cold` | First time the student sees a miss in time |
| Secondary misses | `q-ooo-secondary`, as a question | The student can deduce them (3 loads per block) |
| A line is busy (**r**) while its block arrives | `lines-intro`, after the surprise of 0.83 | Not before: the student would not need it |
| The prefetcher, distance D; its block takes a line | `pf-intro` | Used at once in `q-pf-distance` and `q-pf-why3`; that it needs a fill buffer is found in `q-pf-simd` |
| Prefetch pollution | the explanation of `q-pf-why3` | It is the answer of the question |
| Several levels of cache, real MM latency | the card-note of the summary | Nothing in the lesson uses them |

## Part 1. Four compilations, without misses (6–8 min; `welcome` – `summary`)
Objective: the student applies the method of Lessons 1-5 to four new programs (a check of what they know).

### 1.1 Four loops from the same C code (`welcome`, `compile`)
- **Before**: SIMD and several accumulators (Lessons 2 and 5).
- **To learn**: the compiler makes both transformations from one C function; the four programs and their S.
- **How**: a table of the 4 programs (SIMD, accumulators, S); an animation shows the C code and points at each
  program, with its assembly in a stop (the cards `p-scalar` … `p-simd4` become stops).
- **Awareness**: in 1.2.

### 1.2 The bounds, by reasoning (`q-bounds`, `q-speedup`)
- **Before**: the method. Wrong ideas: SIMD alone is 16 times faster; 4 accumulators are always 4 times faster.
- **To learn**: nothing new: latency bound for one chain (2, 0.5), throughput of P1+P5 for four chains (0.5, 0.125).
- **How**: `q-bounds` (4 fields, without the Static Analysis panel open, as a question that applies the method);
  after the answer an animation shows the processor GC-base (P1, P5, latency 2) and the Static Analysis panel.
  Then a qualitative prediction of the speedup of the fastest program (4 / 16 / 64 times); the animation simulates
  the four programs, saves the results, and marks the column Speedup (14.87).
- **Awareness**: their four numbers next to the panel; the 14.87 next to their prediction.
- `summary` (takeaway): a card-key "one chain: latency; four chains: the ports; × 4 × 4". Branches: Continue /
  In depth: the time of a real core.

### Optional: the time of a real core (`real-time`, `calls-detailed`, `calls-end`)
- **To learn**: two calls overlap in the ROB; the real core (ROB 512) overlaps more: 1.86 < 2.
- **How**: 3 cards instead of 5: the measure with perf; an animation of the timeline of two calls (the
  mispredicted exit, x, the penalty; then with penalty 0, 73 instead of 83 cycles); the end (ROB 64 against 512).
  The compact view (`calls-compact`) is removed.
- **Awareness**: a single question in `calls-end`: why RVCAT gives 2.00 with N = 1000 (the ROB is small).

## Part 2. How much does a miss cost, in order? (8–10 min; `cache-intro` – `cache-summary`)
Objective: the student computes the time of a loop in order from its misses.

### 2.1 The cost of a miss (`cache-intro`, `cache-setup`, `q-cold`, `cache-timeline`)
- **Before**: blocks and misses (Lesson 6), latency of each instruction. Wrong idea: a miss costs the same in any processor.
- **To learn**: a miss waits for its block from the MM (12 cycles, through a fill buffer); with ROB = 1 each
  miss adds its time.
- **How**: `cache-intro` short (diagram, only the new things); `cache-setup` sets ROB 1 and says "latency + 2
  per instruction"; `q-cold` asks only the time per sum (23); after the answer the lesson simulates, and the
  animation `cache-timeline` points at the **m** of the first load, the rows MM, C0 and F0, and the hit of iteration 1.
- **Awareness**: their 23 next to 23.06; the 12 cells **m** on the screen.

### 2.2 Reuse and capacity cost time too (`q-reuse`)
- **Before**: reuse and capacity (Lesson 6).
- **To learn**: the time follows the misses: Rep 2 with N = 16 spreads the 4 misses over 32 sums; with N = 32 each call misses.
- **How**: one question with 2 fields (time per sum with N = 16 and with N = 32, Rep 2: 21.5 / 23); the lesson simulates both.
  (`q-capacity` is merged here.)
- **Awareness**: the two numbers; the explanation adds the 0.31 of the mispredicted exit.

### 2.3 Vectorizing makes the misses weigh more (`q-cache-simd`, `cache-summary`)
- **To learn**: the same 3 cycles per sum of misses, on a faster loop: +56 % against +15 %.
- **How**: `q-cache-simd`, only the time per sum (8.25); then the lesson simulates.
- **Awareness**: the comparison in the takeaway `cache-summary` (a card-key and two card-points).

## Part 3. Out of order: hide the misses, and bring blocks at a time (12–15 min; `ooo-intro` – `ooo-summary`)
Objective: the student says whether the misses are hidden, and computes the rate of the blocks in flight.

### 3.1 The misses are hidden (`ooo-intro`, `q-ooo-predict`, `q-ooo-secondary`, `ooo-timeline`, `q-ooo-why`)
- **Before**: in order, 23 cycles per sum; out of order with no misses, 2.
- **To learn**: the loads go several iterations ahead of the chain; a miss ends before its sum needs the data.
- **How**: a qualitative prediction (≈ 2 like without misses / ≈ 5 = 2 + 12/4 / ≈ 23 like in order); a question
  that can be deduced: how many of the 1,000 loads are secondary misses (750); the lesson simulates (2.02, 250
  and 750 on the screen); an animation of the timeline points at the **W** of a load that misses and at the **·** of
  its sum, which waits for the sum before; `q-ooo-why` with a short right answer ("The chain of sums").
- **Awareness**: the prediction next to 2.02; in the timeline, the data arrives before the sum can start.
- A card-note: with ROB 32, 2.89; with 16, 5.51 (used in part 4).

### 3.2 When the blocks do not arrive in time (`simd-intro`, `q-simd-predict`, `simd-timeline`, `q-simd-rate`)
- **Before**: 3.1. Wrong idea: out of order hides every miss.
- **To learn**: SUM-simd needs a block every 2 cycles; 2 fill buffers of 12 cycles give one every 6: 1.5 per sum.
- **How**: a qualitative prediction (≈ 0.5 hidden / more); the lesson simulates (1.51); an animation of the rows F0 and
  F1 and of the waits **f**; `q-simd-rate` (6 cycles per iteration, 1.5 per sum).
- **Awareness**: their 1.5 next to 1.51.

### 3.3 More fill buffers, and the lines (`q-simd-fill`, `lines-intro`, `q-lines-rate`, `q-lines-more`, `ooo-summary`)
- **To learn**: blocks in flight = min(fill buffers, lines); a line is busy for 13 cycles per block; with 7 the chain is the limit again.
- **How**: `q-simd-fill` asks the time with 3 fill buffers before simulating (12/3/4 = 1); the lesson simulates 3 (1.02)
  and 4 (0.83 instead of 0.75: the surprise); `lines-intro`, an animation of the line busy (**r**); `q-lines-rate`
  (13/4 = 3.25 per iteration); `q-lines-more` asks how many lines and fill buffers are needed for the chain
  to be the limit again (7: 13/7 < 2); the lesson simulates 7 (0.52).
- **Awareness**: the 0.83 explained by their own computation; the 0.52 of 7 lines, as without misses.
- `ooo-summary` (takeaway): card-key "out of order hides the latency of a miss, not a lack of blocks in flight".

## Part 4. Prefetching (8–10 min; `pf-intro` – `pf-summary`)
Objective: the student chooses a prefetch distance and says when prefetching does not help.

### 4.1 A prefetch in time (`pf-intro`, `q-pf-distance`, `pf-sim`, `pf-timeline`)
- **Before**: with ROB 16, SUM-scalar takes 5.51 (card-note of 3.1).
- **To learn**: the prefetcher asks for block B + D; D × 8 cycles ≥ 12 → D = 2.
- **How**: `pf-intro` short; the lesson simulates D = 0 (5.51) in its animation; `q-pf-distance` (D = 2); the lesson
  simulates D = 1 and D = 2 (2.77, 2.53) and shows the Prefetches; an animation of the timeline points at **P** in MM
  and in a line.
- **Awareness**: their D next to the best simulated one.

### 4.2 Too far, or without resources (`q-pf-why3`, `q-pf-simd`, `pf-summary`)
- **To learn**: D = 3 needs 5 lines (pollution: 5.51 again); a prefetch needs a fill buffer and a line, like a miss.
- **How**: the lesson simulates D = 3 (5.51), then `q-pf-why3` (single choice: the cache has 4 lines); `q-pf-simd`
  (single choice, short right answer "No: the fill buffers are always busy"); `pf-summary`: "Lo que ya sabes hacer",
  three card-points (in order, hidden, rate of the blocks), the prefetch distance, and a card-note on real caches
  (64-byte blocks, several levels, MM of hundreds of cycles).
- **Awareness**: the new case SUM-simd, where the student's answer is checked by simulating.

## Changes to the cards (summary)

- Removed: `p-scalar` … `p-simd4` (stops of `compile`), `metrics`, `q-predict` (merged in `q-bounds`), `diagnosis`
  (explanations of `q-bounds`), `check-ports`, `sim-auto`, `simulate-all` (an animation), `calls-no-penalty` and
  `calls-compact` (in the animation of `calls-detailed`), `q-capacity` (in `q-reuse`), `q-ooo-result`,
  `q-simd-result`, `q-pf-base`, `q-pf-sim` (the lesson simulates; `pf-sim`, `q-pf-why3` new).
- New: `q-ooo-secondary`, `pf-sim`, `q-pf-why3`.
- Written on 2027-01-01 (version 29): 32 cards. While writing, more cards became animations of the questions:
  `ooo-intro` and `simd-intro` (their text is in the question), `ooo-timeline` (the guide of `q-ooo-why`),
  `simd-timeline` (the guide of `q-simd-rate`), `pf-sim` (the doneGuide of `q-pf-distance`, D = 1 and 2; D = 3 in the
  guide of `q-pf-why3`). The compact view of the optional branch is removed; with speculation *stall* (locked)
  there are no instructions x after the mispredicted exit, as the old text said.
- Welcome with a contents card of the 4 parts; names marked; every number checked again with
  rvcat-sim.py; version 29.
- Converted on 2027-01-01 (version 30): the four programs are executable, with labels; `SUM-twice` replaces Rep = 2
  in `q-reuse` and in the optional branch; part 1 uses N = 4,096 (a multiple of 16; with N = 1,024 the start and the
  reduction would weigh more: speedup 13.3); `q-cold`, `q-reuse` and `q-cache-simd` ask the cycles per sum that the
  misses add; the functional execution (`execution`) and Rep (`programRep`) are hidden.
