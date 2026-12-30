# L0C "What if an instruction does several operations?": teaching strategy

> Since 2026-12-30 this is Lesson 5 (L5-simd, before L0C-simd), with the processor L5-CPU (before L3-CPU). See split-strategy.md. Below, "Lesson 2" means the present Lessons 3 and 4.

The method and the meaning of the four questions: `.claude/skills/rvcat-lessons/strategy.md`.
**Status**: version 1 of `L0C-simd.json` (25 cards, 11 tasks), written on 2026-12-28, pending the review of the author.
On 2026-12-28 the author asked for EVEN (from f2, part 3) and AXPY-AVX (from f0-AVX, end of part 4).
It continues L0A (dependences) and L0B (resources and the method of static analysis).

**Prerequisites**: L0A and L0B: the chain between iterations, the limits of the resources, the method (the
largest limit per iteration, divided by the operations of one iteration), and the programs Base, V1, SCALE and PREFIX.

**Question of the whole lesson**: how much does a loop gain when one instruction does the same operation on
several pieces of data, and which loops can do it?

**Final objective**: the student says whether a loop can be vectorized, predicts the time of its SIMD version
with the method of L0B, and checks with the functional execution that it computes the same.

**What is left out**: gathers (only a stride of 2, EVEN), conversions between sizes (f3), masks (f1, IF-simd: they
belong to the lesson of branches), the remaining elements when N is not a multiple of 4, the SIMD prefix sum (a card-note).

**Processor**: `L3-CPU`, the same as `L2-CPU`: P1 MEM and VMEM, P2 INT and VINT, P3 FLOAT, INT and VFLOAT;
vector registers of 16 bytes (4 floats). The same latencies for the vector instructions as for the scalar ones.

| Cycles per operation | Scalar | SIMD (4 lanes) | Limit of the SIMD version, per iteration |
|---|---|---|---|
| SCALE / SCALE-SIMD | 2.01 | 0.51 | P1: 2 (vector load and store) |
| Base / Base-SIMD | 4.01 | 1.01 | chain of vs: 2 + 2 |
| V1 / V1-SIMD | 2.01 | 0.52 | chain of vs 2; P1 2; P3 2 |
| DOT / DOT-SIMD | 2.01 | 0.52 | chain of vs 2; P1 2; P3 2 |
| PREFIX | 3.01 | — | not vectorizable like Base |
| EVEN / EVEN-SIMD | 3.01 | 1.01 | P1: 4 (3 vector loads and a store); a shuffle in P3 |
| AXPY-AVX (8 lanes) | — | 0.38 | P1: 3; the FMA in P3 |

The SIMD reductions add the 4 lanes after the loop (2 shuffles and 2 additions): sum differs from the 4th
decimal on (relative 5e-7), and the comparison says "the same results, except for the rounding".

## Part 1. One instruction, four operations (10–12 min; `simd-scale` – `recap-1`)
Objective: the student can predict the time of a SIMD loop with the method of L0B, and check its result.

### 1.1 What a SIMD instruction is (`simd-scale`)
- **Before**: SCALE, 2 cycles per operation, limited by P1 (L0B, part 5).
- **To learn**: a SIMD instruction does the same operation on 4 pieces of data, one per lane of a SIMD register;
  an iteration does 4 algorithmic operations.
- **How**: an animation chooses SCALE and SCALE-SIMD, and points at the vector load, the multiplication and the
  store, `i = i + 4`, and the ports of VMEM and VFLOAT.
- **Awareness**: in 1.2.

### 1.2 The same method, divided by 4 (`q-scale-simd`, `scale-check`, `q-why4`)
- **Before**: the method of L0B. Wrong idea: SIMD instructions are slower, or the count per iteration changes.
- **To learn**: the limit per iteration does not change (P1, 2), and each iteration does 4 operations: 0.5.
- **How**: computes the busiest resource and the time per operation; an animation simulates (0.51), introduces the
  functional execution (new in this lesson: its button, the registers, with x and y of 4 lanes, and the arrays, with
  Y[0] = 3 × X[0]; its branches stay hidden, part `executionBranches`) and compares the results with SCALE (the same 1,000 elements); a why-question with typical errors (lower latency, more ports, 16 times).
- **Awareness**: the student's number next to 0.51; the comparison "the same results".

## Part 2. A sum of many elements: four at a time? (12–15 min; `q-base-can` – `recap-2`)
Objective: the student can vectorize a reduction with partial sums, predict its time, and explain the rounding.

### 2.1 A reduction (`q-base-can`, `base-simd`)
- **Before**: the chain of sum of Base (L0A). Wrong idea: a chain between iterations forbids SIMD.
- **To learn**: 4 partial sums, one per lane, joined after the loop; possible because only the final value matters.
- **How**: qualitative prediction; an animation shows vs[0:3], the two additions per lane and the 4 instructions
  after the loop.
### 2.2 Time and rounding (`q-base-simd`, `base-check`)
- **To learn**: the chain of vs, 4 cycles per iteration, ÷ 4 = 1; the other order of the additions changes the
  last decimals (-ffast-math).
- **How**: computes the chain and the time; the animation simulates (1.01) and compares with Base.
- **Awareness**: their number next to 1.01; the comparison "except for the rounding", explained in the last stop.
### 2.3 Close: V1-SIMD (`q-v1-simd`, `v1-check`)
- **To learn**: nothing new: the parentheses of V1 and SIMD add up; now P1 and P3 limit too (0.5).
- **Awareness**: a new case: 0.52, almost 8 times less than Base.

## Part 3. Can any loop be vectorized, and at what cost? (12–15 min; `q-prefix-simd` – `recap-3`)
Objective: the student can say whether a loop can be vectorized, and predict the cost of data that are not consecutive.
- `q-prefix-simd`: PREFIX keeps every partial sum (Y[i]), unlike Base: it cannot be vectorized like Base.
- `q-which`: four loops (independent, recurrence on C, reduction, two reads of A).
- **Awareness**: a new case for each kind.

### 3.2 Elements that are not consecutive (`even-simd`, `q-even`, `even-check`, `q-even-why`)
- **Before**: the method; SCALE-SIMD (independent iterations, 4 times faster). Wrong idea: SIMD always divides by 4.
- **To learn**: EVEN, `C[i] = A[2*i] + B[i]`, can be vectorized, but its even elements of A are not consecutive:
  2 loads bring 8 elements to use 4, and a shuffle joins them. P1 has 4 instructions per iteration, not 3: 1.0
  cycles per operation against 3.0, 3 times faster.
- **How**: an animation shows the two loads and the shuffle (its list of lanes); the student predicts both
  programs (`numbers`, the program can be changed); the animation simulates them (3.01, 1.01) and compares the
  results (the same); a why-question with typical errors (the shuffle in the chain, P3, loads of 8 elements).
- **Awareness**: their numbers next to 3.01 and 1.01; the third question of `recap-3`.
- The text of the shuffle is long: the cards widen the side panel with `sidePanel:fit` (new), so that the
  column of the ports is seen at 1536×864.

## Part 4. Your turn (8–10 min; `dot-predict` – `avx-check`)
- **How**: predicts DOT and DOT-SIMD without help (`predictOnly`); the animation simulates both and compares them.
- **Awareness**: strong: their two numbers in green or red, next to 2.01 and 0.52.
- `q-avx`, `avx-check`: AXPY-AVX, `C[i] = A[i] + a * B[i]` with 8 lanes (32 bytes) and an FMA. The same method,
  ÷ 8: P1 has 3 instructions per iteration, 0.375 (0.38 simulated); the FMA saves an instruction of P3, which did
  not limit. Generalizes the method to other widths.

## Close (`summary`)
Three things the student can do now, their predictions for DOT and AXPY-AVX, and one sentence on real processors
(16, 32 or 64 bytes). Self-check of the 3 ideas of the lesson.

## Notes
- New action `compareWith:NAME` (src/tutorialActions.js): the animations choose the version to compare.
- New action `sidePanel:fit`: the side panel grows until the table of the program fits (EVEN-SIMD).
- The Static Analysis panel and the timeline stay hidden: the student applies the method by hand.
- **Gaps**: none of the parts uses the timeline; the reduction after the loop is shown but not simulated apart
  (with N = 1,000 it costs a few cycles).
