# Functional execution: the semantics of executable programs 

Status: **phase 1 implemented** (§11); the rest is design, with its pending steps in §12. Decisions agreed with the author on 2026-12-14 and 2026-12-15 (§10).

## 1. Goal and scope

Today RVCAT does not compute values: addresses come from strides and offsets (and the `search` access), and branches from probabilities (`prob`). An **executable program** is also run functionally, with real values in registers and memory:

- memory access patterns and branch outcomes come from the data;
- programs can have `while` loops, `if-then-else` and nested loops (no calls, no recursion);
- students can check that two versions of a program (for example scalar and SIMD) compute the same result.

**Architecture.** A functional interpreter runs the program in program order and produces a dynamic trace: for each instruction, its values, its address and, for a branch, its outcome. The current timing model (dispatch, ROB, ports, cache) consumes that trace instead of the strides and probabilities. The timing model barely changes.

**Opt-in per program.** A program is executable only if it declares data for its arrays (§5). The other programs, and the lessons L0–L3, keep the current model and their numbers.

**Who edits.** Students usually complete or modify programs that are half done; they rarely write one from scratch. The syntax is that of RVCAT's instruction texts (`t1 = t2 + t3`), and it is not strict: errors are reported when the program runs, with clear messages (§9).

## 2. The state

| Part | What it holds | Shown as |
|---|---|---|
| Registers | the scalar variables of the program (`sum`, `i`, `tmp`, `p`), each with a type (§3) | a table titled **Registers**: the names are register names, not C variables |
| Vector registers | variables with lanes (`x[0:7]`), §8 | the same table, one cell per lane |
| Memory | the arrays and scalar variables in memory, each with a single element type (§4) | the memory map of the Cache panel, with values |
| Control | the current instruction, and the counter of each branch predictor | the Program panel and the branch strips |

- A register exists because the program names it. It starts at 0 unless the program gives it an initial value (for example `N = 1000`, `key = 37`).
- The visualization shows two states:
  - the **architectural** state: registers and memory after the retirement of an instruction, in program order;
  - the **in-flight** values: the value written by each instruction at its W, before it retires.

  Register renaming and physical registers stay hidden.

## 3. Types and operations

| Type | Sizes | Values |
|---|---|---|
| INT signed | byte, half, word, long (1, 2, 4, 8 bytes) | two's complement (signedness declared for each variable) |
| INT unsigned | byte, half, word, long | 0 … 2^bits − 1 |
| FLOAT | single, double (4, 8 bytes) | IEEE 754 |
| ADDRESS | 8 bytes | a byte address (§4) |

`half` is a new size: RVCAT has byte, word and long today.

**Integers**
- Overflow **wraps around** (two's complement), as in the hardware; it is not an error.
- Division by zero is an **error**.
- Shifts:
  - `>>` is arithmetic for signed and logical for unsigned;
  - the shift amount is taken modulo the width, as in RISC-V and x86.
- Comparisons (`== != < <= > >=`) give an INT word, 1 or 0. Their result is signed or unsigned according to the operands.

**Floats**
- Real IEEE arithmetic: every operation of a single is rounded to single (round to nearest, ties to even). This lets lessons show that reordering a sum changes the result.
- An FMA rounds once.
- Division by zero gives ±∞ and 0/0 gives NaN, as IEEE says; they are not errors, and they are shown as values.

**One type per operation.** The operands and the result of an operation have the same type and size. Mixing them is an error: conversions are explicit (§6).

## 4. Memory, arrays and addresses

**Byte addresses.** Memory is addressed by bytes.
- Pointer arithmetic is in bytes, as in assembly: `p = p + 4`.
- An array index is in elements, as in C: `A[i]` is the byte address `A + i × size`.

The two forms coexist because both appear in real code and in RVCAT's current texts.

**Arrays**

| Property | Rule |
|---|---|
| Element type | a single one per array (§3); memory is never read with another type (no type punning) |
| Dimensions | 1D or 2D. A 2D array is always stored **by rows**, as in C: `A[i][j]` is element `i × columns + j`. The program decides whether it walks it by rows or by columns. |
| Base address | automatic: aligned to the cache block size, after the previous array, in declaration order |
| Out of range | an access outside its array is an **error** |
| Alignment | an access at an address that is not a multiple of the element size is an error |
| Scalars in memory | a variable in memory is an array of one element (`sum` kept in memory, a global) |
| Endianness | little-endian, implicit: it is never observable, because memory has a single type per array |

**Addresses as values.**
- `p = &A[0]`, or simply `p = A`, gives the base address of A (ADDRESS).
- `p = &A[i]` gives the address of element i.
- `x = *p` and `*p = x` read and write the element at address p. Its type is that of the array that contains p.
- `x = *(p + 8)` reads with a byte offset. An address outside every array is an error.

**Aliasing.** An array can be declared as a **view** of another one, with a byte offset: `W = V + 4`, for example. It has the same element type, and it is how C pointers that overlap are modeled. It matters for vectorization (§8).

## 5. Initial data

Each array (and each register that needs one) declares how it is filled. These are the generators:

| Generator | Example | Used for |
|---|---|---|
| list | `[3, 1, 4, 1, 5]` | small examples |
| constant | `0`, `1.5` | accumulators, outputs |
| range | `start, step` → 0, 1, 2, … | indexes, sorted data |
| random | `min, max`, uniform | data-dependent branches |
| random sorted | `min, max` | binary search, sorted vs unsorted |
| permutation | a random cycle over the elements | pointer chasing (linked lists) |
| random indexes | in `0 … n−1` | indirect accesses `A[B[i]]` |

- Every random generator uses a **seed**, stored in the program or set by the lesson, so results are reproducible.
- 2D arrays are filled by rows.

## 6. Conversions

Conversions are explicit instructions. They have a latency, as in a real processor. The forms are those of RVCAT today (`x = double(y)`, `single`, `word`, `long`, `byte`), plus `half` and the unsigned sizes:

| From → to | Rule |
|---|---|
| INT → wider INT | sign extension (signed) or zero extension (unsigned) |
| INT → narrower INT | truncation: the low bits are kept |
| INT → FLOAT | rounded to nearest |
| FLOAT → INT | truncation toward zero, as in C. Out of range: an error. |
| single ↔ double | rounded to nearest; exact from single to double |
| INT word/long ↔ ADDRESS | allowed (address arithmetic computed with integers) |

## 7. Control flow

A program is either the body of one loop that ends in `if c go back` (the first form, also used by the programs with strides), or a **list of instructions with labels**. The second form is only for executable programs. It starts at the first instruction and ends after the last one, unless this one jumps back.

### Syntax

| Text | Meaning | In a real machine |
|---|---|---|
| `L1: x = A[i]` | an instruction with the label L1 | label |
| `go to L1` | always jumps | `jmp`, `j`, `b` |
| `if c go to L1` | jumps if c ≠ 0; c is a variable | x86 `test` + `jnz`; RISC-V `bnez` |
| `go to end`, `if c go to end` | jumps after the last instruction: the program ends | `ret` |

1. A label is a name (letters, digits, `_`). It cannot be repeated, nor be the name of a variable, of an array, or `end`.
2. A label is not an instruction: it costs nothing.
3. The comparison is another instruction: `c = i < N`, then `if c go to L`. There is no branch that compares (`if i < N go to L`): it adds no new programs, it would be a second way to write the same, and the cycles of a loop would depend on the way it is written.
4. `&&` and `||` are written with two branches, as a compiler does.
5. `if c go back` and `if c skip k` are errors in a program with labels.
6. There is no Rep and no epilogue: they are loops and instructions like the others. When all the programs use this form, they will stop being separate options.

In the JSON, an instruction has the optional field `label`; the target of a branch is only in its text. Calls and recursion are not modeled.

### Cost and prediction

- Every branch uses a BRANCH port and counts as an instruction.
- Each conditional branch has a 2-bit counter. At first, backward branches are predicted taken, and forward ones not taken. `go to L` is never mispredicted.
- After a misprediction the dispatch stops until the branch resolves, plus the penalty.
- `prob` does not apply to executable programs.

### Operations and iterations

- **Operations** = sum, for each backward branch, of (times executed) × S. S is the `stride` of the branch. Its default is 1 in an innermost loop and 0 in an outer one. A loop unrolled 4 times has S = 4, and its remainder loop S = 1, so the total is N. If the total is 0, only the cycles are shown. N is never divided by S.
- **Iterations.** Each executed instruction has the iteration of each loop around it, from the outer one and counted from 0: `2.5`.

### How it is shown

- **Program panel.** Labels have their own column. An arrow on the left joins the end of each loop with its start, with a lane and a colour for each level; its button folds the loop into one line. A light box marks each basic block, and its button folds the block (two instructions or more). When there is something to fold outside the innermost loops, the header has a button **inner loop only**, which folds all of it, and **show all**. Pointing at a branch shows its arrow and its target.
- **Simulation.** Cycles per algorithmic operation, and the operations, instead of cycles per iteration.
- **Timeline and Cache.** The iteration of each loop. In the Timeline the colour changes with the iteration of the innermost loop.
- **Static analysis.** It is about one innermost loop; a list chooses it when there are several (at first, the one that executes more instructions).

### Static analysis of a loop

The program is executed, and the path followed by each whole iteration of the loop is recorded, with its frequency. (An iteration is whole when it goes back to the first instruction or leaves after the last one; the ones that leave from the middle are not counted.)

- **Throughput.** Each instruction counts with the fraction of the iterations that execute it.
- **Latency.** The chains of dependences of each path are computed. A chain from a variable to itself in one iteration adds its latency in the iterations of its path, so the bound of the variable is Σ (frequency of the path × latency of its chain). Two branches of an `if-else` that update different variables count in part; two branches that update the same one add up. A chain of several iterations counts only when it is in all the paths.
- **Mispredictions.** The ones of the execution, with the 2-bit counter of each branch, also when the loop ends. The estimate adds mispredictions × (resolution + penalty) to the minimum time. It is an estimate, not a bound: part of that time overlaps with useful work.
- **Dependence graph.** The one of the loop, with a dashed edge for each possible producer and its probability.
- **No analysis** when the execution fails, or when no loop does a whole iteration.

### Example: insertion sort

```text
        i = 1
Li:     x = A[i]
        j = i - 1
Lj:     y = A[j]
        c = y <= x
        if c go to Put
        A[j+1] = y
        j = j - 1
        c = j >= 0
        if c go to Lj        S = 1
Put:    A[j+1] = x
        i = i + 1
        c = i < N
        if c go to Li        S = 0
```

**The wrong path** (speculation). Instructions after a mispredicted branch need addresses. In the mode `stall` they are not executed. In the mode `wrong-path` they are executed, with real values, on a copy of the state, until the branch resolves or the ROB is full, and then discarded; they can change the cache. The branches of the wrong path follow the prediction of their counters, which they do not update. An error there (a division by zero) gives 0, and so does a LOAD out of its array. There is no wrong path after the last instruction of the program.

## 8. SIMD

It lets students write or complete a SIMD version from the scalar one and **check that both give the same result**.

- **Vector registers.** `x[0:7]` has 8 lanes, all of the same element type. A vector register is a set of lanes; its total width (128, 256, 512 bits) follows from its lanes and element size.
- **Memory.**
  - `x[0:7] = A[i:i+7]` reads consecutive elements.
  - `A[i:i+7] = x[0:7]` writes them.
  - The same out-of-range and alignment rules as §4 apply. Alignment to the vector width is not required, but it can be reported as a warning.
- **Lane-wise operations.** `x[0:7] = y[0:7] + z[0:7]` applies the scalar semantics (§3) to each lane, with the same rounding.
- **Broadcast.** `x[0:7] = y` copies a scalar into every lane. A scalar operand (`x[0:7] * L`, `x[0:7] < 4`) is the same value in every lane.
- **Parts of a register.** `y[0:3]` reads the lower half of a register of 8 lanes, and `y[4:7]` the upper one. `x[0:3] = ...` leaves the other lanes at 0; `x[4:7] = ...` keeps the lower ones, so it also reads x.
- **Lane 0 as a scalar.** `s = x[0] + y[0]` is a scalar FLOAT operation: in x86 and ARM, the scalar FLOAT registers are the lane 0 of the vector ones. The INT scalars are in other registers, so a lane needs a move, `k = x[0]` (VINT.CVT; `vmovd` in x86). Any other lane is moved first to lane 0 with a shuffle.
- **Horizontal sums** (decision of 2026-12-16). No text adds all the lanes (there were `sum`, `min` and `max`, with the cost of one addition). They are written as in x86, with a shuffle and an addition for each halving: `h[0:1] = permute(v[0:3], [2, 3])`, `l[0:1] = v[0:1] + h[0:1]`, `h[0:1] = shuffle(l[0:1], [1, 0])`, `s = l[0] + h[0]`. With 4 doubles in GC they take 3 + 2 + 1 + 2 = 8 cycles, the same as the sum of the latencies measured by uops.info for Alder Lake-P. ARM SVE (`faddv`) and RISC-V (`vfredusum`) do have the instruction, but with several µops or a busy unit: 9 cycles for 4 doubles in Neoverse V1, where a vertical addition takes 2 (scheduling model of LLVM). The order of the additions changes the rounding of floats, which lessons can show.
- **Shuffle and permute.** The current `shuffle` and `permute` texts take an explicit lane pattern (§10), explained by a help on the instruction.
- **Masks.** These are the current forms:
  - a comparison per lane, `m[0:7] = a[0:7] < b[0:7]`;
  - `any`, `all` and `none`;
  - the choice `x[0:7] = m[0:7] ? a[0:7] : b[0:7]` (VINT.LOGIC or VFLOAT.SHUFFLE, as the author decides);
  - the masked store `C[x:x+7] = a[0:7] if m[0:7]`, which writes only the lanes where the mask is true.

**Functional check of two versions.** RVCAT compares the final state of two programs, for example the scalar and the SIMD version on the same data (panel Simulation, Functional execution: *Are the results the same as those of…*; `functional.compare`):
- the registers and arrays named in `data.results`, e.g. `["s"]`; without it, the arrays that the programs write;
- integers must be equal;
- floats are compared with a relative tolerance (1e-5 for single, 1e-10 for double), because a different order of the sums gives a different rounding. The relative difference is shown, so students see that it exists. A warning says if the initial values of the arrays are not the same.

**Aliasing.** With views (§4), a vectorized loop can give a different result from the scalar one. An example is `V[i+1] = V[i] + W[i]` with `W` a view of `V`, or a copy between overlapping arrays: the scalar loop reads values written by the previous iteration, and the vector loop reads the old ones. The functional check shows the difference, and lessons can explain why a compiler does not vectorize such loops without checking the addresses.

## 9. Errors

A program that fails stops with a message that names the instruction, the dynamic iteration and the values involved:

- an access out of the bounds of its array, or at an address outside every array;
- a misaligned access;
- integer division by zero, or a float out of range in a conversion to integer;
- operands of different types without a conversion;
- a branch to a label that does not exist;
- the **step limit**: a maximum of dynamic instructions, as today, which catches infinite `while` loops.

## 10. Decisions of 2026-12-15 (former open points)

1. **Pattern of shuffle and permute.** The lane pattern is written in the text: `x[0:3] = shuffle(y[0:3], z[0:3], [0, 4, 1, 5])`. Lanes 0…L−1 are those of the first source, L…2L−1 those of the second. RVCAT explains it with a help on the instruction: pointing to it shows, lane by lane, where each lane of the result comes from (a small diagram).
2. **Register copies.** `x = y` is a MOVE eliminated at rename, as in current processors. It takes no port and has no latency: the consumers of x read the value of y. It is dispatched and retired like any instruction (it counts towards the dispatch and retire widths and the ROB).
3. **Metrics with nested loops.** Cycles per algorithmic operation, with a declared counter. By default the counter is the iterations of the innermost loop.
4. **Static analysis.** The latency and throughput bounds are computed for the innermost loop only, for now.
5. **Signedness.** Each variable declares whether it is signed or unsigned. The operations (comparisons, `>>`, division, extensions) take it from their operands; operands of different signedness need a conversion.

Related: [docs/program-editor-rules.md](program-editor-rules.md) (current instruction texts, conditional branches and masks).

## 11. Status: phase 1 (2026-12-15)

Done in the simulator (`RVCAT/functional.py`, with `program.py` and `scheduler.py`):

- A program is executable when its JSON has `data` (arrays, registers, N); `declarations` type the registers (otherwise the instruction type decides; a comparison gives an INT word).
- The interpreter runs the scalar instructions of the loop body (`loop`, `skip`, `prefetch`, `load`, `store`, `op`) and records a trace (step, iteration, address, taken).
- The timeline follows the trace: the iterations, the outcome of every branch (also the loop branch) and the addresses come from the execution; the prediction is a 2-bit counter per branch; after a misprediction the dispatch stalls or follows the wrong path (§7), as the option of the simulation says.
- The cache trace uses the addresses of the execution.
- The hardware prefetcher learns the stride of each LOAD from its addresses: it prefetches when the same stride is seen twice in a row (not from the field `stride`).
- The results carry `execution` (final registers and arrays, outcomes per branch, iterations) and the errors (`ExecError`) stop the simulation with a message.
- The web sends `data` and `declarations` (`executionFields` of `src/common.js`) to the simulation, the timeline and the cache trace; the panel Simulation shows the final state (`ExecutionState.vue`: registers, branches taken, first elements of the arrays); an error of the execution is shown as a failed simulation; the program editor keeps `data` (not edited yet) and the unsigned declarations.
- The Timeline shows the values that each instruction reads and writes (status line and Details), and the Cache panel the value of each access and the registers at that step (`src/values.js`); the values of an array are sent when it has at most 1024 elements.
- The state of the branch predictor (`src/branchPrediction.js`): the Simulation panel shows the first 1024 executions of each branch as a strip (outcome, misprediction, and the 2-bit counter of the one pointed at); the Timeline, the prediction in the D of the branch, and the outcome in its first column and Details (also for the branches with a probability).
- Examples (public/program, listed in index.json): `f1-random`, `f1-sorted` (the same values, sorted: the branch is predictable), `BSEARCH-data` (2^N sorted values), `LIST` (a linked list in random order, s = 0+1+...+(N-1)).
- Not yet: Rep > 1 and the epilogue (they raise an error: they are written as loops with labels); the memory trace of the program editor still uses the strides, and so does the static analysis of the programs without labels.
- There is no editor of the data, by decision of the author: programs are written by an AI with the instructions of `.claude/skills/rvcat-lessons/programs.md`, and checked with `src/programFiles.test.js`.

### The view Step by step (2026-12-19)

- RVCAT gives with the values of the timeline `initial`: the registers and the arrays before the execution (an array with at most 1024 elements).
- The Timeline has a third view, **Step by step** (`timeline:view=step` in a lesson): the cursor goes in program order (Enter: one cycle; Page Down: one instruction, to the cycle in which it changes the state), and the panel **Program state** (es "Estado del programa", ca "Estat del programa") gives the registers and the memory in that cycle (`src/stepState.js`). A value appears in the W of its instruction (a store: when it writes the cache); a register that the program does not give (only N and `data.registers` are given) has no value until it is written. Lesson 0A uses it in card 16, with N = 4.
- Pending (agreed): with an out-of-order processor, the state of the R (architectural, in program order) next to the one of the W (lesson 1).

### Programs with labels (2026-12-16)

- Simulator: labels, the two branches, the iterations of nested loops, the count of operations, and the error of an endless loop with the name of its loop (`tests/test_labels.py`).
- Static analysis: `load_loop` in `program.py`, with `innermost_loops` and `loop_branches` of `functional.py`.
- Web: `src/controlFlow.js` (structure, errors, conversion of the first form), `FlowOverlay.vue` (arrows and boxes), and the changes of the Program, Simulation, Timeline and Cache panels and of the program editor (codes E6 and W11, [program-editor-rules.md](program-editor-rules.md)).
- Programs: all the executable programs of `public/program` use labels. The four examples above were converted (same results, and 0 to 2 cycles more for the instructions that initialize the variables). New ones: `MATRIX-sum` (nested loops), `SORT-insertion` (`while` with two conditions inside a loop), `SEARCH-linear` (a loop with two exits), `IF-else` (unpredictable `if-else`), `SUM-unrolled` (unrolling with a loop for the remaining elements). The first form is still valid for an executable program.

### SIMD and the comparison of two versions (2026-12-16)

- Simulator: the lanes of a vector register are a tuple (`lanewise`, `Compiler.lanes_of`, `shuffle`, `Machine._write` in `functional.py`); `functional.compare` and `_program.compare_executions` (`tests/test_simd.py`).
- Web: the texts of `src/instructionText.js` (lanes of a shuffle, the lane 0 as a scalar, broadcast), the values of the lanes (`src/values.js`), the tooltip that names the source of each lane (`shuffledLanes`), and `CompareVersions.vue` (the part `compareVersions` of a lesson hides it).
- Programs: `SUM-scalar` and `SUM-simd` (another rounding), `f2` and `f2-AVX` (permute and shuffle), `IF-else` and `IF-simd` (masks instead of branches).

### Decisions of 2026-12-16: only executable programs

1. SIMD and the comparison of versions: done.
2. `x = y` eliminated at rename, and the wrong path of the executable programs: done (below).
3. The general list of programs is converted: done. `Base`, `V1` and `V2` use labels and random values; the lessons L0 embed their former versions until their review. Their cycles change by 1 or 2 (the two instructions before the loop).
4. Each lesson is converted when it is reviewed, from L0 to L4.
5. The stride model is removed.

The assistants to unroll and vectorize are removed, and so is the misprediction rate (`mispredict`) of a branch: done. The stride programs of `public/program` that are not in `index.json` (`f0`, `f1`, `f3`, `f4`…) wait for steps 4 and 5.

### Copies and the wrong path (2026-12-16)

- `x = y` is the operation MOVE, in programs with labels. The renaming gives x the producer of y: the copy has no port and no E or W in the Timeline (`D--R`). `x = 0` is still an operation.
- The wrong path: `functional.Speculation` (`tests/test_speculation.py`).

## 12. Pending steps

1. **Control flow (§7)**: an assistant that inserts a loop or an `if-else`.
2. **SIMD (§8)**: done (below).
3. **Addresses (§4)**: pointers (`p = &A[i]`, `x = *p`, byte arithmetic), views (aliasing), the size `half`, misaligned accesses.
4. **Values in the interface (§2)**: done (§11).
5. **Timing details**: done (§11).
6. **Finishing**: error messages in Spanish and Catalan, help texts, the memory trace of the editor with the real addresses, and a lesson that uses executable programs.
