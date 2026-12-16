# Writing RVCAT programs

This file is enough to write a program for RVCAT, the teaching simulator of an out-of-order
processor: give it to an AI with C code, assembly, or a description of a loop, and ask for the JSON
file. A complete program that works is [example-program.json](example-program.json).

## 1. What a program is

A program is **the body of one loop**, as a list of machine-like instructions that ends with the
branch of the loop; or, if it is executable, a list of instructions with labels (§5). RVCAT simulates its time: dependences, latencies, ports, ROB, cache and branches.

There are two kinds. Decide which one first:

| | Pattern program | **Executable program** |
|---|---|---|
| Has `data`? | no | yes |
| Values | none | real values in registers and arrays |
| Addresses | from `stride` and `constant` | from the indexes computed by the program |
| Conditional branches | from a probability (`prob`) | from the data |
| Iterations | N / S | until the condition of the loop is false |
| Labels, nested loops, `if-else` | no | yes (§5) |
| Vector instructions | yes | yes (§6) |
| Rep > 1, epilogue | yes | no: write the loops with labels |
| Use it for | only to change an old one | **every new program** |

In both, the latencies and ports are **not** in the program: they come from the processor.

## 2. The file

```json
{
  "name": "MyLoop",
  "description": "C source of the function, with \n between lines",
  "sourceNote": { "en": "one line about the program", "es": "...", "ca": "..." },
  "compile": "gcc -O2 myloop.c -o MyLoop",
  "N": 200,
  "vlen": null,
  "rep": 1,
  "repIndependent": true,
  "repStrides": {},
  "mapWidth": {},
  "declarations": [ { "name": "x", "role": "data", "type": "FLOAT", "size": "double" } ],
  "data": { ... },
  "instruction_list": [ ... ],
  "epilogue": []
}
```

**Write all the fields, also the empty ones** (the empty value of each one is in the table): then the
file says everything about the program, and nothing depends on what RVCAT had loaded before.

| Field | Content |
|---|---|
| `name` | required; letters, digits, `-` (the file is `NAME.json`) |
| `description` | the C source, shown with the program (`""`: none). Lines of about 40 characters at most: the panel is narrow; put long comments in a line of their own, before the statement |
| `sourceNote` | one line: how the source became this program (unrolled, vectorized, what the data are), a text or one per language (`""`: none) |
| `compile` | the command that compiled it; do not invent it (`""`: unknown, or not compiled) |
| `N` | size of the problem: the original loop does N operations (an integer ≥ 1). The user can change it in RVCAT. `null`: RVCAT keeps the N that it has. |
| `vlen` | bytes of the vector registers: 16, 32 or 64 (`null`: no vector instructions) |
| `rep`, `repIndependent`, `repStrides` | calls of the loop (1), whether they can overlap (true), and the elements that each array advances in each call, e.g. `{ "A": 8 }` (`{}`) |
| `mapWidth` | elements in each row of an array in the memory map of the Cache panel, e.g. `{ "A": 8 }` (`{}`: automatic) |
| `declarations` | the type of every variable and array: `type` INT or FLOAT; `size` byte, word, long (INT: 1, 4, 8 bytes) or single, double (FLOAT: 4, 8 bytes); `role` array, index, counter, condition, data or read-only (information only); `"signed": false` for an unsigned INT |
| `instruction_list` | the instructions (§3) |
| `data` | only in an executable program (§4); `null` in a pattern program |
| `epilogue` | instructions executed after each call of the loop (`[]`: none) |

## 3. Instructions

```json
{ "text": "s = s + x", "type": "FLOAT", "oper": "ADD", "size": "double",
  "destin": "s", "source1": "s", "source2": "x", "source3": "", "constant": "", "cLine": 4 }
```

**One text, one machine operation.** Split C expressions with temporary variables:
`s += A[B[i]]` is `j = B[i]`, `x = A[j]`, `s = s + x`.

| Text | `type` | `oper` | Fields |
|---|---|---|---|
| `z = x + y`, `x - y` | INT / FLOAT | ARITH / ADD | source1 x, source2 y |
| `z = x * y` | INT / FLOAT | ARITH / MUL | " |
| `i = i + 1` | INT | ARITH | source1 i, constant "1" |
| `z = x / y`, `z = sqrt(x)` | FLOAT | DIV, SQRT | |
| `z = a*b + c` | FLOAT | FMA | source1 a, source2 b, source3 c |
| `z = x & y` (`\|`, `^`) | INT | LOGIC | |
| `z = x >> 1` (`<<`) | INT | SHIFT | source1 x, constant "1" |
| `c = x < y` (`== != <= > >=`) | INT / FLOAT | ARITH / CMP | the type of the **operands**; the result is an INT word, 1 or 0 |
| `z = c ? x : y` | INT | ARITH | conditional move: source1 c, source2 x, source3 y |
| `z = double(x)`, `single(x)` | FLOAT | CVT | size of the result |
| `z = word(x)`, `long(x)`, `byte(x)` | INT | CVT | size of the result |
| `x = A[i]`, `A[i+2]` | MEM | LOAD | destin x, source1 **index**, source2 **array**, constant = offset |
| `A[i] = x` | MEM | STORE | destin "", source1 **value**, source2 **array**, source3 **index** |
| `prefetch A[j]` | MEM | PREFETCH | destin "", source1 index, source2 array |
| `if c skip k` | BRANCH | "" | size "", source1 c, constant "k" |
| `if c go back` | BRANCH | "" | size "", source1 c, `stride` = S |

- `size` of MEM is in bytes: `byte`, `word` (4: also for a FLOAT single) or `long` (8: also for a
  double). The size of FLOAT is `single` or `double`. BRANCH has no `oper` and no `size`.
- All the fields `destin`, `source1..3` and `constant` are strings (`""` when empty).
- `cLine` (optional): the line of `description` (from 1) that the instruction implements.
- There is no integer division: use `>>` and `&` with powers of two.

**The fields must agree with the text.** In an executable program the values come from `text`, but the
**dependences and the time always come from `destin` and `source1..3`**. If a variable read by the text
is missing in the sources, the result is right and the cycles are wrong, and RVCAT does not say so.
- Every variable read must be in a source field (at most three), also the ones of an index:
  `t = A[b+h]` has source1 b, source2 A, source3 h.
- If there are more than three, use one more instruction: `e = b + h`, then `A[e] = x`.

**Branches** (of a program without labels; with labels, §5).
- The last instruction, and only it, is `if c go back`: it repeats the loop while c is not 0. The
  condition is tested at the end, so **the body runs at least once** (a `do while`).
- `stride` of this branch is S: original operations per iteration. 1; U if the loop is unrolled U times.
- `if c skip k` jumps over the next k instructions when c is true. An `if` of C skips its block when
  the condition is **false**, so compute the opposite one: `if (a < b) C[i] = a;` is
  `t = a >= b`, `if t skip 1`, `C[i] = a`. It cannot skip the last instruction.
- `if-then-else`: use a conditional move, or two blocks with opposite conditions.

**Stride of MEM.** Elements that the address advances in each iteration.
- Pattern program: it decides the address: `constant` + k × `stride`. `A[i]` is stride 1, `A[2*i]` is 2,
  a fixed element is 0, backward (`A[N-1-i]`) is −1 with constant "1".
- Executable program: the real index decides the address, and the hardware prefetcher learns the stride from
  the addresses. With labels, write 0. Without labels, the static analysis uses the stride: put the real one
  (1 for `A[i]`), and **0 if it depends on the data** (`A[j]` with j loaded from memory, `NEXT[p]`).

**Pattern programs only.** `prob` of `if c skip k`: probability (0 to 1) that it is taken; a 2-bit counter
predicts it. In an executable program the outcomes come from the execution; `prob` is still useful for the
static analysis. For vector
instructions, `rep`, `epilogue` and masks, see `docs/program-editor-rules.md` in the repository.

## 4. Data of an executable program

```json
"data": {
  "seed": 1,
  "arrays": {
    "B": { "length": "N",   "init": { "kind": "indexes", "max": "8*N" } },
    "A": { "length": "8*N", "init": { "kind": "random", "min": 0, "max": 1 } },
    "C": { "length": "N" }
  },
  "registers": { "key": 37, "last": "N-1" }
}
```

- **Every array** that the program accesses must be here. `length` (default N) is a number or an
  expression of N: `"N"`, `"N+1"`, `"2*N"`, `"1 << N"`. An array without `init` is filled with 0.
- **2D arrays**: `"dims": ["N", 4]` (rows, columns) instead of `length`, stored by rows, accessed as
  `A[i][j]`. A store of a 2D array needs four sources, one too many: use a 1D array of length
  `"N*4"` and compute the index (`e = r + j`, with r the start of the row).
- **registers**: initial values (a number, or an expression of N). The other registers start at 0. `N` is
  always a register with the value of N.
- The types of arrays and registers come from `declarations`: declare all of them.
- The same `seed` gives always the same data.
- **results**: the registers and arrays that the program computes, e.g. `"results": ["s"]`: RVCAT compares them with
  those of another version. Without it, it compares the arrays written. All the versions must use the same names,
  the same `seed` and the same arrays.

| `kind` | Fields | Values |
|---|---|---|
| `constant` | `value` | all equal |
| `list` | `values` | the values given; the rest are 0 |
| `range` | `start`, `step` | start, start + step, ... (also sorted data) |
| `random` | `min`, `max` | uniform; both ends included for INT |
| `sorted` | `min`, `max` | the same as `random`, in increasing order |
| `permutation` | | INT: `p = A[p]` visits every element once and comes back to the first one (a linked list) |
| `indexes` | `max` | INT: random, from 0 to max − 1 (default: the length of this array) |

**Rules of the execution**
- INT operations wrap around; `>>` is arithmetic for signed values; FLOAT follows IEEE.
- INT and FLOAT cannot be mixed in one operation: convert first (`f = double(i)`). A number in the text
  takes the type of the other operand (`x * 2`), but a copy or a store of a FLOAT needs the decimal
  point (`A[i] = 0.0`).
- An index out of its array is an error. Check the first and the last iteration: `A[i+1]` needs
  length `"N+1"`.
- Limits: 200,000 instructions executed and 1,048,576 elements in all the arrays. Choose N for them;
  with `"length": "1 << N"`, N must be at most 20.
- **Not available**: `A[B[i]]` in one instruction, `&&`, `||`, `!`, `*p`, `&A[i]`, `min()`, `max()`, the size
  `half`, function calls, `rep` > 1, `epilogue`. (`sum`, `min` and `max` only of the lanes of a vector, §6.)

## 5. Programs with labels

**Write every executable program in this form**: one loop, nested loops, a `while`, `if-else`, `break`, code before or
after the loop. (The form of §3 that ends in `if c go back` is also accepted, and it is the only one for pattern programs.)

The program is then a **list of instructions**, not the body of a loop: it starts at the first one and ends after
the last one. Initialize the variables with instructions (`i = 0`) instead of `data.registers`.

| Text | Meaning | Fields |
|---|---|---|
| `go to L` | always jumps to L | BRANCH, all the sources "" |
| `if c go to L` | jumps when c ≠ 0 | BRANCH, source1 c |
| `go to end`, `if c go to end` | ends the program | the same |
| `i = 0`, `s = 0.0` | constant | INT ARITH / FLOAT ADD, constant "0" / "0.0", no sources |
| `x = y` | copy, done by the register renaming: no port, no latency, but it takes a ROB entry and a place in dispatch and retire | INT MOVE / FLOAT MOVE (VINT, VFLOAT: `x[0:7] = y[0:7]`), source1 y |

- The **label** is a field of the instruction, not part of the text:
  `{ "label": "Lj", "text": "x = A[i][j]", "type": "MEM", ... }`. It cannot be repeated, nor be `end` or the name
  of a variable or an array.
- The condition is always a variable: `c = i < N`, then `if c go to L`. For `&&` and `||`, use two branches.
- `if c go back`, `if c skip k`, `rep` and `epilogue` are errors in this form.
- **`stride` of a branch that jumps back = S**: the algorithmic operations counted each time it is executed.
  Write 1 in the innermost loop (U if it is unrolled U times) and 0 in the outer ones. Forward branches: 0.
- `stride` of MEM: 0 (the address comes from the indexes).
- The static analysis is about one innermost loop, with the frequencies of the execution.

Nested loops (`MATRIX-sum`):

```text
        s = 0.0
        i = 0
Li:     j = 0
Lj:     x = A[i][j]
        s = s + x
        j = j + 1
        c = j < M
        if c go to Lj         S = 1
        i = i + 1
        c = i < N
        if c go to Li         S = 0
```

`while (i < N && A[i] != key) i++;` (`SEARCH-linear`): the condition is tested before the body, with two exits.

```text
        i = 0
Loop:   c = i >= N
        if c go to end
        x = A[i]
        c = x == key
        if c go to end
        i = i + 1
        go to Loop            S = 1
```

`if (A[i] < T) lo += A[i]; else hi += A[i];` in a loop (`IF-else`):

```text
        i = 0
Loop:   x = A[i]
        c = x < T
        if c go to Less
        hi = hi + x
        go to Next
Less:   lo = lo + x
Next:   i = i + 1
        c = i < N
        if c go to Loop       S = 1
```

A loop unrolled 4 times (two are shown) and its remainder loop, right for any N (`SUM-unrolled`):

```text
        s = 0
        i = 0
        n4 = N - 3
        c = i >= n4
        if c go to Rest
L4:     x0 = V[i]
        s = s + x0
        x1 = V[i+1]
        s = s + x1
        ...
        i = i + 4
        c = i < n4
        if c go to L4         S = 4
Rest:   c = i >= N
        if c go to end
L1:     x0 = V[i]
        s = s + x0
        i = i + 1
        c = i < N
        if c go to L1         S = 1
```

## 6. Vector instructions

A vector register is written with its lanes: `x[0:7]` has 8. `lanes` is the number of lanes, `vlen` of the program
the bytes of the registers (lanes × size: 8 lanes of a single are 32), and each one has `"lanes"` in its declaration.

| Text | `type` | `oper` | Fields |
|---|---|---|---|
| `x[0:7] = A[i:i+7]` | VMEM | LOAD | destin x, source1 i, source2 A, `lanes` 8 |
| `A[i:i+7] = x[0:7]` | VMEM | STORE | source1 x, source2 A, source3 i |
| `x[0:7] = y[0:7] + z[0:7]` | VINT / VFLOAT | as the scalar ones | a scalar or a number can be an operand: `y[0:7] * k` |
| `x[0:7] = 0.0` | VFLOAT / VINT | ADD / ARITH | constant "0.0" |
| `x[0:7] = k` | VINT / VFLOAT | SHUFFLE | the same value in all the lanes |
| `s = x[0] + y[0]` | FLOAT | as the scalar ones | the lane 0 of a FLOAT vector register is a scalar. `lanes` 1 |
| `k = x[0]` | VINT | CVT | an INT lane 0 moved to a scalar register, before any other use. `lanes`: those of x |
| `x[0:3] = shuffle(y[0:3], z[0:3], [0,4,1,5])` | VINT / VFLOAT | SHUFFLE | the list: lanes of y (0–3) and then of z (4–7). Inside each 128-bit block |
| `x[0:7] = permute(y[0:7], [0,2,4,6,0,2,4,6])` | VINT / VFLOAT | PERMUTE | the same, across 128-bit blocks (slower) |
| `m[0:7] = x[0:7] < y[0:7]` | VFLOAT / VINT | CMP / ARITH | m is an INT word with 8 lanes: 1 or 0 |
| `a[0:7] = m[0:7] ? x[0:7] : 0` | VINT | LOGIC | source1 m, source2 x, constant "0" |
| `t = none(m[0:7])` (`any`, `all`) | VINT | LOGIC | t is a scalar |
| `C[i:i+7] = x[0:7] if m[0:7]` | VMEM | STORE | field `mask`: "m" |
| `d[0:3] = double(x[0:3])` | VFLOAT | CVT | the lower half of x (`x[4:7]`: the upper one) |

- The counter advances L elements (`i = i + 8`) and the branch of the loop has `stride` L.
- N must be a multiple of L: say it in `sourceNote`, or add a loop for the remaining elements (§5, `SUM-unrolled`).
- **No instruction adds all the lanes.** After the loop, write a shuffle and an addition for each halving. For 4 doubles:
  `h[0:1] = permute(v[0:3], [2, 3])`, `l[0:1] = v[0:1] + h[0:1]`, `h[0:1] = shuffle(l[0:1], [1, 0])`,
  `s = l[0] + h[0]`. For 8 words, see `IF-simd`.
- A vector sum adds in another order: a FLOAT result has another rounding, and RVCAT says so in the comparison.

## 7. Steps

1. Write the C code. Decide the kind of program (§1), and what the student must see.
2. Write the instructions, one operation each, and then their fields.
3. Declare every variable and array. Add `data` if the program is executable, with a small N (100–1000).
4. **Execute the first two iterations and the last one by hand**: indexes inside the arrays, the loop
   ends, the sense of each `skip` or `go to`.
5. Say which final value proves that the program is right (for example, `s` = N(N−1)/2 with V = 0, 1, 2...).
   Data with a known result are the best ones for a first version.
6. Check it:
   - With the repository:
     ```sh
     PROGRAM=my.json npx vitest run --reporter=default src/programFiles.test.js
     python scripts/rvcat-sim.py --program my.json --processor B4 --text
     ```
     The first one finds errors of format and fields that do not agree with the text. The second one
     executes and simulates it: look at the final registers.
   - Without it: tell the user to load the file and simulate, and to compare the value of step 5 with
     **Functional execution → Registers** in the panel Simulation. If there is another version of the program, compare their
     results there, too (*Are the results the same as those of…*). An error of the execution names the
     instruction.
7. **Do not invent cycles**: the time comes only from a simulation.

**To load the file in RVCAT**: open the app with `?author` at the end of its address, and choose *Add new*
in the list of programs. To give it to students, embed it in a lesson (`"programs": [ { ...the program... } ]`),
or, in the repository, copy it to `public/program/` and add its name to `"program"` in `public/index.json`.

## 8. Models

| Program (`public/program`) | Shows |
|---|---|
| [example-program.json](example-program.json) | indirect access `A[B[i]]`, FLOAT double, random indexes |
| `Base`, `V1`, `V2` | labels: the sum of two vectors, with another order of the additions, and unrolled 2 times |
| `LIST` | linked list: each LOAD depends on the previous one |
| `f1-random`, `f1-sorted` | the same loop and values: an unpredictable and a predictable `if` |
| `MATRIX-sum` | labels: two nested loops, 2D array |
| `SORT-insertion` | labels: insertion sort, a `while` with two conditions inside a loop |
| `SEARCH-linear` | labels: a loop with two exits |
| `IF-else` | labels: `if-else` with an unpredictable branch |
| `SUM-unrolled` | labels: unrolling, with a loop for the remaining elements |
| `SUM-scalar`, `SUM-simd` | vectors: a sum with 4 lanes, and the rounding of the result |
| `f2`, `f2-AVX` | vectors: the even elements of an array, with permute and shuffle |
| `IF-simd` | vectors: the `if-else` of `IF-else` with masks, without branches |
| `BSEARCH-data` | binary search in 2^N sorted values, conditional move, `while` |
| `f0`, `f1`, `f0-AVX` | pattern programs: scalar, with a conditional branch, vector |
