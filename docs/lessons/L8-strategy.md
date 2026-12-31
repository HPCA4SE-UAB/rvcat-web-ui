# L0D "What if the path depends on the data?": teaching strategy

> Since 2026-12-30 this is Lesson 6 (L6-branches, before L0D-branches), with the processor L6-CPU (before L4-CPU); since 2026-12-31, Lesson 8 (L8-branches, processor L8-CPU), after the two lessons of the cache. See split-strategy.md. Below, Lessons 1-3 are the present Lessons 1-5.

The method and the meaning of the four questions: `.claude/skills/rvcat-lessons/strategy.md`.
**Status**: agreed on 2026-12-28; version 1 of the cards in `public/lesson/L0D-branches.json` (24 cards), pending
the review of the author.
It continues L0A (dependences), L0B (resources and the method) and L0C (SIMD), and takes the ideas of the old
`L4-branches` (traces, the 2-bit counter by hand, the cost of a misprediction, removing the branch), now with
the program f1 and the processor of the series.

**Prerequisites**: the method of L0B (the largest limit per iteration ÷ the operations of one iteration); the
SIMD instructions and the functional execution of L0C.

**Question of the whole lesson**: what does a loop pay when the processor must guess which way an `if` goes,
and how can that cost be avoided?

**Final objective**: the student predicts the time of a loop with an unpredictable branch
(minimum + mispredictions per operation × cost of one), and removes the branch with a SIMD mask.

**What is left out**: wrong-path execution (`speculation` stays `stall`), the conditional move of scalars
(`IF-cmov`, one card-note), the binary search where the branch wins because the data are far (`SEARCH-*`: a special
lesson at the end of the series, which uses all the ideas), other predictors.

**Processor**: `L4-CPU`, the same as `L3-CPU`: P0 INT and BRANCH, P1 MEM and VMEM, P2 INT and VINT, P3 FLOAT,
INT and VFLOAT; branch penalty 5 cycles, a 2-bit counter for each branch.

**Programs** (from `f1`, with `i` and `N` as the other lessons): `CondMove-sorted`, `CondMove-random`, `CondMove-90`
(B = 0.9), `CondMove-SIMD`; then `IF-else` and `IF-simd` in part 4.
`for (i...) if (A[i] < B[i]) C[i] = A[i];` A has 1,000 floats in [0, 1), B is 0.5: the `if` is taken half of
the times. The branch `if t go to Next` skips the store.

| Program (N = 1,000, L3-CPU) | Cycles per operation | Mispredicted | Static minimum |
|---|---|---|---|
| CondMove-sorted (A in order) | 2.54 | 3 of 2,000 | 2.51 (P1: 2 loads + ½ store) |
| CondMove-random (A in random order) | 8.08 | 489 | 2.51 |
| CondMove with B = 0.9 / 0.75 / 0.25 / 0.1 | 4.05 / 6.30 / 5.55 / 3.46 | 96 / 306 / 294 / 122 | 2.91 / 2.75 / 2.25 / 2.11 |
| CondMove-SIMD (new: 4 lanes, mask, masked store, no branch of the if) | 0.76 | 1 | 3 ÷ 4 = 0.75 |
| IF-else (ints, lo/hi, T = 50, random) | 7.23 | 473 | 2.50 |
| IF-simd (8 lanes, masks) | 0.65 | 1 | 5 ÷ 8 = 0.625 |
| N = 16: CondMove-sorted / CondMove-random | — | 3 / 9 of 32 | — |

Cost of one misprediction in f1: (8.08 − 2.54) ÷ 0.487 ≈ 11 cycles = resolution (the load, 4, and the
comparison, 2, before the branch can execute) + the penalty, 5. The formula
minimum + mispredictions per operation × 11 gives 4.0 for B = 0.9 (simulated 4.05) and 3.5 for B = 0.1 (3.46).

## Part 1. The path depends on the data (12–15 min)
Objective: the student reads the trace of a branch from the data, and plays the 2-bit predictor.
- **Before**: a loop and its final branch (L0A). Wrong idea: a branch is a cheap instruction, 1 cycle in P0.
- **New**: the conditional branch of the `if` skips the store; its trace (T/N) comes from the data; the
  processor guesses it with a 2-bit counter before knowing it.
- **How**: an animation presents the program, the skipped block and the section of the branches of the
  functional execution (part `executionBranches`, hidden in L0C). With N = 16, the student writes the trace of
  the sorted data, then predicts the mispredictions of the counter by hand (sorted and random). The
  simulator shows its marks (part `branchPrediction`): 3 and 9 of 32.
- **Awareness**: their counts next to the marks of the strip; self-check of 3 questions.

## Part 2. What a misprediction costs (12–15 min)
Objective: the student estimates the time with the formula minimum + mispredictions × cost.
- **Before**: the trace and the counter; the method (minimum 2.51, P1).
- **New**: the same 7,508 instructions take 2.54 or 8.08 cycles per operation; a misprediction costs the
  resolution (the branch waits for its load and comparison) plus the penalty: about 11 cycles.
- **How**: qualitative prediction for N = 1,000 (the same / a bit more / several times more); simulation of both;
  a short timeline (bare, a few iterations) shows the stop of the dispatch after a misprediction and its two
  parts; the student computes the cost per misprediction from the two results, then predicts CondMove with B = 0.9
  given its mispredictions (96), and the simulator checks it (4.05).
- **Awareness**: the prediction for B = 0.9 in green or red; self-check.

## Part 3. Remove the branch: a mask (10–12 min)
Objective: the student vectorizes an `if` with a mask and predicts its time with the method of L0C.
- **Before**: SIMD (L0C), the cost of a misprediction.
- **New**: a SIMD comparison gives a mask (one lane true or false); the masked store writes only the lanes that
  are true: no branch to guess, and the time no longer depends on the order of the data.
- **How**: an animation presents CondMove-SIMD (the comparison, the mask, the masked store); the student predicts it
  (P1: 3 ÷ 4 = 0.75); the simulator gives 0.76 with sorted and with random data, and the functional execution
  compares it with CondMove-random (the same results). Card-note: a real compiler adds a branch that skips the store when the
  mask is empty (`f1-AVX`), and the scalars can use a conditional move (`IF-cmov`).
- **Awareness**: 0.76 against 8.08 and 2.54: 10 times and 3 times faster; self-check.

## Part 4. Your turn (8–10 min)
- **How**: IF-else (`lo += A[i]` or `hi += A[i]`, random): the student predicts its time with the formula (its
  minimum and its mispredictions are given), and IF-simd (8 lanes, masks) with the method of L0C (`predictOnly`);
  the simulator checks both (7.23 and 0.65).
- **Awareness**: their two numbers in green or red.

## Close
What the student can do now (read a trace, estimate the cost of the mispredictions, remove a branch with a mask),
their predictions of part 4, and one sentence on real processors (predictors with history: CondMove-random is still
unpredictable, because its data are random). Self-check of the 3 ideas of the lesson.

## Decisions of the author (2026-12-28)
1. A new lesson `L0D-branches`, "Lesson 4" of the series; the old `L4-branches` stays in the index for now.
2. The programs are called `CondMove-*`, with `i` and `N`.
3. The conditional move of scalars (`IF-cmov`) is only a card-note. The binary search goes to a special lesson at
   the end of the series, which illustrates all the ideas (dependences, bounds, SIMD, branches, cache).
