# English: Lesson 5. What if an instruction does several operations?

What if one instruction does the same operation on several pieces of data? The **SIMD** instructions: how much they gain, which loops can use them, and how to check that the result is the same.

Four short parts, about 50 minutes in all. Do Lessons 1 to 4 first.

*Text of the lesson `L5-simd` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 5. What if an instruction does several operations?

*id: `welcome` · step*

In Lessons 1 to 4 each instruction computed a single result. **SIMD** instructions (*Single Instruction, Multiple Data*) do the same operation on several pieces of data at once; using them in a loop is **vectorizing** it. In this lesson you predict, with the method of Lesson 3, how much they gain, when a loop cannot be vectorized, and what it costs.

Do the **four parts** in order: at the end of each one you come back here.

**Parts:**

1. One instruction, four operations
2. A sum of many elements: four at a time?
3. Can any loop be vectorized, and at what cost?
4. Your turn: a loop that you have not seen

End: What you can do now

---

## Card 2 — The same loop, four elements at a time

*id: `simd-scale` · step*

SCALE-SIMD: the same 6 instructions per iteration as SCALE, and each iteration does 4 operations.

SCALE follows the **map pattern**: each element of Y is computed only from its element of X, independently of the others.

**C2.1** (Box 1/5)

SCALE, from Lesson 4: `Y[i] = a * X[i]`. On L5-CPU, the same as L3-CPU, it takes 2 cycles per operation, limited by P1: a load and a store per iteration.

**C2.2** (Box 2/5)

SCALE-SIMD is the same loop with **SIMD instructions**: each one does the same operation on 4 pieces of data. It is possible because SCALE follows the **Map pattern**: each Y[i] depends only on its X[i].

**C2.3** (Box 3/5)

`x[0:3] = X[i:i+3]` loads 4 consecutive elements of X into the **SIMD register** x, of 16 bytes. Each element goes in a **lane**: x[0], x[1], x[2] and x[3].

**C2.4** (Box 4/5)

The multiplication and the store also work on the 4 lanes at once. The instruction `i = i + 4` advances 4 at a time, because each iteration does **4 algorithmic operations**.

**C2.5** (Box 5/5)

The SIMD instructions use the same ports as the scalar ones (not SIMD): VMEM goes to P1, like MEM; VFP goes to P3, like FP.

---

## Question 3 — SCALE-SIMD: predict its time

*id: `q-scale-simd` · question · numbers*

Apply the method of Lesson 3 to SCALE-SIMD.

**How long will it take?**

**1. The busiest resource** — Right answer: 2 cycles/iter (tolerance 0.01)
- *If right:* Yes: P1, with a vector load and a vector store, 2 ÷ 1.
- *If wrong:* How many VMEM instructions are there per iteration? P1 starts one per cycle.
- *If too high:* A SIMD instruction takes P1 for one cycle, although it carries 4 pieces of data.

**2. Minimum time per operation** — Right answer: 0.5 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: 2 cycles per iteration ÷ 4 operations = **0.5 cycles per operation**.
- *If wrong:* The largest limit per iteration, divided by the operations of one iteration.
- *If too high:* Each iteration does 4 operations: have you divided by 4?

**Hint:** The same steps: the busiest resource per iteration, and divide by the operations of one iteration.

**Show me:** In the Ports column: 2 rows on P1, 1 on P3 and 3 of control.

---

## Card 4 — Four times faster, and the same result?

*id: `scale-check` · step*

**The same result**: each lane computes a different element of Y.

**C4.1** (Box 1/7)

We simulate SCALE-SIMD.

**C4.2** (Box 2/7)

**SCALE-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation; SCALE, 2.01. You said `{{answer.q-scale-simd.1}}`.

**C4.3** (Box 3/7)

New: the **functional execution**. RVCAT runs the instructions with real values, the data of the program.

**C4.4** (Box 4/7)

The registers at the end of the loop. **x** and **y** are SIMD registers: 4 values, one in each lane.

**C4.5** (Box 5/7)

The first elements of the arrays in memory. **Y** holds the results: Y[0] = 3 × 0.853063 = 2.55919.

**C4.6** (Box 6/7)

Does it compute the same? We compare its results with those of SCALE.

**C4.7** (Box 7/7)

**The same results**: the 1,000 elements of Y. It is another version of the same program.

---

## Question 5 — Why four times?

*id: `q-why4` · question · single*

**Why is SCALE-SIMD 4 times faster than SCALE?**

- **Each iteration takes the same, and does 4 operations** — *✅ Right*
  - Yes: P1 limits in the same way, 2 cycles per iteration, but each iteration does 4 operations. So there are 4 times fewer iterations: 1,501 instructions instead of 6,001.
- **The SIMD instructions have a lower latency than the scalar ones** — *❌ Wrong*
  - Look at the column of latencies: do they change? And no chain limited SCALE.
- **It uses 4 times more ports: one port for each lane of the register** — *❌ Wrong*
  - Which port do the VMEM instructions use? And the MEM instructions of SCALE?
- **It runs 4 times fewer iterations, and each one is 4 times faster** — *❌ Wrong*
  - 4 × 4 would make it 16 times faster. How many cycles does each iteration take?

**Hint:** Compare the two programs: instructions per iteration, cycles per iteration and operations per iteration.

**Show me:** In the table: the latency and the port of each instruction, the same in both programs.

---

## Card 6 — What you have learned

*id: `recap-1` · step*

> Now you can predict the time of a loop with SIMD instructions, and check that it computes the same.

**SIMD**: the same operation on 4 pieces of data, one in each lane.

**The time**: the limit per iteration ÷ the operations of one iteration.

**The result**: the same, checked by the functional execution.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. A SIMD instruction.** What does a SIMD instruction do, and what is a lane?

**2. The time.** How is the time of SCALE-SIMD predicted with the method of Lesson 3?

**3. The result.** How do you know that SCALE-SIMD computes the same as SCALE?

**Conclusions:**

1. **A SIMD instruction does the same operation on several pieces of data at once**, one in each lane of a SIMD register. Registers of 16 bytes hold 4 floats: `x[0:3] = X[i:i+3]` loads 4 consecutive elements.

2. **The same method, dividing by the operations of one iteration**: P1 limits with 2 cycles per iteration, and each iteration does 4 operations: 0.5 cycles per operation, 4 times less than SCALE.

3. **The functional execution compares the results of the two versions**: the 1,000 elements of Y are equal. Each lane computes a different element of Y, independent of the others: a Map pattern, so SCALE can be vectorized.

---

## Question 7 — Base with SIMD?

*id: `q-base-can` · question · single*

Base adds all the elements of V and W in sum: each addition needs the value of sum left by the one before.

**Can it be done with SIMD instructions, 4 elements at a time?**

- **Yes, with 4 partial sums joined at the end** — *✅ Right*
  - Yes: each lane adds one element of every 4. Only the final sum matters, and the additions can be done in another order: it is a reduction, not a map pattern like SCALE.
- **No: each addition needs the result of the one before, and the lanes go at the same time** — *❌ Wrong*
  - True for a single sum. And if each lane carries its own sum, of one element of every 4?
- **Only with 4 processors, each one adding a quarter of the vectors** — *❌ Wrong*
  - One processor has 4 lanes: can each lane carry a different sum?

**Hint:** Must the additions be done in the order of the C code, or does only the final sum matter?

---

## Card 8 — Four partial sums

*id: `base-simd` · step*

Base-SIMD: the 4 lanes of vs carry 4 partial sums, joined in sum after the loop.

**C8.1** (Box 1/4)

Base-SIMD is Base with SIMD instructions.

**C8.2** (Box 2/4)

`vs[0:3] = 0.0`: 4 partial sums, one in each lane of vs.

**C8.3** (Box 3/4)

In each iteration, each lane adds its element of V and its element of W: the lane 0 adds V[0], W[0], V[4], W[4]…

**C8.4** (Box 4/4)

After the loop, 2 shuffles and 2 additions join the 4 lanes in sum: first the lane 2 with the 0 and the 3 with the 1, and then the two that are left. Only once.

---

## Question 9 — Base-SIMD: predict its time

*id: `q-base-simd` · question · numbers*

**How long will Base-SIMD take?** The 4 instructions after the loop run only once: do not count them.

**1. Chain of dependences (vs)** — Right answer: 4 cycles/iter (tolerance 0.01)
- *If right:* Yes: 2 additions of 2 cycles, as in Base; the 4 lanes go at the same time.
- *If wrong:* How many instructions read vs and write vs? Add up their latencies.
- *If too high:* The 4 lanes go at the same time: the chain of one lane is that of all of them.

**2. Minimum time per operation** — Right answer: 1 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: 4 cycles per iteration ÷ 4 operations = 1, 4 times less than Base.
- *If wrong:* The largest limit per iteration, divided by the operations of one iteration.
- *If too high:* Each iteration does 4 operations: have you divided by 4?

**Hint:** The same steps: the longest chain of dependences, the resources, the largest, and divide by the operations of one iteration.

**Show me:** The chain of vs goes through the rows 3 and 5: their latencies are in the table.

*Buttons:* Continue · In depth: the shuffle instruction

---

## Card 9a — In depth: the shuffle instruction

*id: `shuffle` · step*

A shuffle moves lanes: its pattern gives, for each lane of the result, the lane of the source. Point at a shuffle in the table: its help shows it lane by lane.

*(Nota)* A shuffle is a VFLOAT instruction and goes to P3, like the additions. The real ISAs have several of them (shufps and vpermps in x86; zip, uzp and tbl in ARM).

**C9a.1** (Box 1/3)

`h[0:3] = shuffle(vs[0:3], [2, 3, 0, 1])`: the **pattern** says, for each lane of the result, from which lane of the source it comes. h[0] = vs[2], h[1] = vs[3], h[2] = vs[0] and h[3] = vs[1].

**C9a.2** (Box 2/3)

`l[0:3] = vs[0:3] + h[0:3]` adds each lane with the one in front: l[0] = vs[0] + vs[2] and l[1] = vs[1] + vs[3]. The lanes 2 and 3 repeat the same sums, and are not used.

**C9a.3** (Box 3/3)

`shuffle(l[0:3], [1, 0, 3, 2])` swaps the lanes two by two: h[0] = l[1]. And `sum = l[0] + h[0]` = (vs[0] + vs[2]) + (vs[1] + vs[3]): the 4 partial sums.

---

## Card 10 — Four times faster, and the same sum?

*id: `base-check` · step*

**4 times faster**: the chain of vs takes 4 cycles per iteration, like that of sum in Base, but each iteration does 4 operations.

**Another rounding**: the additions in another order give other last decimals.

**C10.1** (Box 1/4)

We simulate Base-SIMD.

**C10.2** (Box 2/4)

**Base-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation; Base, 4.01. You said `{{answer.q-base-simd.1}}`.

**C10.3** (Box 3/4)

Does it compute the same? We compare its results with those of Base.

**C10.4** (Box 4/4)

**Almost the same**: sum differs from the fourth decimal on. With floats, (a + b) + c is not always a + (b + c), because each addition rounds, and Base-SIMD adds in another order. That is why a compiler does it only if it is allowed (-ffast-math).

---

## Question 11 — And V1-SIMD?

*id: `q-v1-simd` · question · numbers*

V1-SIMD is V1 with SIMD instructions: V and W are added first, lane by lane, and then to vs.

**How many cycles per operation will it take?**

**1. V1-SIMD** — Right answer: 0.5 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: the chain of vs, 2 cycles; P1 and P3, 2 instructions each; the dispatch, 8 ÷ 4: 2 cycles per iteration ÷ 4 = 0.5.
- *If wrong:* Count the latency of the addition of the chain of vs, and the instructions of P1 and of P3.
- *If too high:* The chain of vs has only one addition: how long does it take?

**Hint:** As with Base-SIMD: the chain of vs, each resource, the largest, ÷ 4.

---

## Card 12 — Two ideas together

*id: `v1-check` · step*

**The two ideas add up**: the parentheses of V1 shorten the chain, from 4 to 2 cycles per iteration; SIMD does 4 operations per iteration.

**Now P1, P3 and the dispatch limit too**: 2 cycles per iteration each. Base took 4 cycles per operation; V1-SIMD, 0.52: almost 8 times less.

**C12.1** (Box 1/2)

We simulate V1-SIMD.

**C12.2** (Box 2/2)

**V1-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation; V1, 2.01. You said `{{answer.q-v1-simd.0}}`.

---

## Card 13 — What you have learned

*id: `recap-2` · step*

> Now you can vectorize a reduction, and predict its time.

**A reduction**: a partial sum in each lane, joined at the end.

**The rounding**: another order of the additions, other last decimals.

**The time**: the largest limit per iteration ÷ 4 operations.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. A reduction with SIMD.** How are all the elements of a vector added with SIMD, if each addition needs the one before?

**2. The rounding.** Why does Base-SIMD not give exactly the same sum as Base?

**3. The time.** How many cycles per operation do Base-SIMD and V1-SIMD take, and why?

**Conclusions:**

1. **With a partial sum in each lane**: the lane 0 adds the elements 0, 4, 8…, and so the others. At the end, 4 instructions (2 shuffles and 2 additions) join the 4 lanes. It can be done because only the final value matters: it is a reduction.

2. **The additions are done in another order**, and with floats each addition rounds: the result changes in the last decimals. A compiler does it only if it is allowed (-ffast-math).

3. **Base-SIMD, 1**: the chain of vs takes 4 cycles per iteration, like that of sum in Base, but each iteration does 4 operations. **V1-SIMD, 0.5**: its chain takes 2, and P1, P3 and the dispatch also limit with 2.

---

## Question 14 — PREFIX with SIMD?

*id: `q-prefix-simd` · question · single*

PREFIX, from Lesson 4: Y[i] = k * (X[0] + … + X[i]). Its s also goes from one iteration to the next.

**Can it be vectorized like Base?**

- **Yes: with 4 partial sums, one in each lane, as in Base** — *❌ Wrong*
  - Then the lane 1 would add X[1], X[5]… Is that what Y[5] needs?
- **No: each Y[i] needs the whole sum up to i** — *✅ Right*
  - Exactly: Base keeps only the final sum; PREFIX writes every sum in Y, and each one needs the one before.
- **Yes: X and Y are different vectors, and one does not overwrite the other** — *❌ Wrong*
  - The data do not overlap, but what does Y[i+1] need from the iteration i?

**Hint:** What does the iteration i+1 need from the iteration i? And in Base?

---

## Question 15 — Which loops?

*id: `q-which` · question · multiple*

**Which loops can be vectorized like SCALE or like Base?** Mark all of them.

- **`C[i] = A[i] * B[i]`** — *✅ Right*
  - Yes: each iteration is independent, as in SCALE.
- **`C[i] = C[i-1] * A[i]`** — *❌ Wrong*
  - Each C[i] needs the C[i-1] before it, and all of them are kept: as in PREFIX.
- **`m = m + A[i] * A[i]`** — *✅ Right*
  - Yes: a reduction, as in Base: 4 partial sums.
- **`C[i] = A[i+1] - A[i]`** — *✅ Right*
  - Yes: it reads A in two places, but it does not write A: the iterations are independent.

**Hint:** In each loop: does an iteration need a value written by the one before? If so, does only the final value matter?

---

## Card 16 — Elements that are not consecutive

*id: `even-simd` · step*

EVEN-SIMD: two loads and a shuffle for the 4 even elements of A; B and C as in SCALE-SIMD.

**C16.1** (Box 1/5)

EVEN: `C[i] = A[2*i] + B[i]`. It uses only the even elements of A: A[0], A[2], A[4]…

**C16.2** (Box 2/5)

The iterations of EVEN are independent, as in SCALE. EVEN-SIMD is EVEN with SIMD instructions.

**C16.3** (Box 3/5)

A vector load brings 4 consecutive elements. To have A[0], A[2], A[4] and A[6], two loads bring A[0] to A[7].

**C16.4** (Box 4/5)

The **shuffle** joins the even ones in a. With two sources, its pattern numbers the lanes of x from 0 to 3 and those of y from 4 to 7: [0,2,4,6] are the lanes 0 and 2 of x, and 0 and 2 of y.

**C16.5** (Box 5/5)

Then, as in SCALE-SIMD: B, the addition and the store of C, 4 elements at a time.

---

## Question 17 — EVEN and EVEN-SIMD: predict their time

*id: `q-even` · question · numbers*

Apply the method to both programs: you can choose each one in the list.

**How many cycles per operation will each one take?**

**1. EVEN** — Right answer: 3 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: 3 MEM instructions in P1: 2 loads and 1 store.
- *If wrong:* Count the MEM instructions of EVEN: P1 starts one per cycle.
- *If too high:* Which resource is the busiest? Look at P1, P3 and dispatch.

**2. EVEN-SIMD** — Right answer: 1 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: 4 VMEM instructions in P1.
- *If wrong:* Count the VMEM rows of EVEN-SIMD, and divide by the operations of one iteration.
- *If too high:* Each iteration does 4 operations: have you divided by 4?

**Hint:** The same steps for each one: the busiest resource per iteration, ÷ the operations of one iteration.

**Show me:** In the table of EVEN-SIMD: 4 VMEM rows (P1) and 2 VFLOAT rows (P3).

---

## Card 18 — Four times faster?

*id: `even-check` · step*

EVEN, 3.01 cycles per operation; EVEN-SIMD, 1.01, with the same results. **3 times faster, not 4.**

**C18.1** (Box 1/6)

We simulate EVEN.

**C18.2** (Box 2/6)

**EVEN: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.q-even.0}}`.

**C18.3** (Box 3/6)

We simulate EVEN-SIMD.

**C18.4** (Box 4/6)

**EVEN-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.q-even.1}}`.

**C18.5** (Box 5/6)

Does it compute the same? We compare its results with those of EVEN.

**C18.6** (Box 6/6)

**The same 1,000 elements of C.**

---

## Question 19 — Why not four times?

*id: `q-even-why` · question · single*

**Why is EVEN-SIMD only 3 times faster than EVEN?**

- **P1 has 4 instructions per iteration, not 3** — *✅ Right*
  - Yes: 2 loads bring 8 elements to use 4. EVEN-SIMD: 4 ÷ 4 = 1; EVEN: 3 ÷ 1 = 3.
- **The shuffle lengthens the chain of dependences from one iteration to the next** — *❌ Wrong*
  - Does the shuffle of one iteration need something of the iteration before?
- **The shuffle and the addition compete for P3, twice per iteration** — *❌ Wrong*
  - P3 has 2 instructions per iteration: is it the busiest resource?
- **Each load of A brings 8 elements, and takes P1 for two cycles** — *❌ Wrong*
  - Look at the rows 1 and 2: how many elements does each load bring?

**Hint:** Compare the busiest resource of both programs, per iteration.

---

## Card 20 — What you have learned

*id: `recap-3` · step*

> Now you can say whether a loop can be vectorized, and at what cost.

**Yes**: independent iterations, or a reduction.

**No**: an iteration needs a value of the one before, and every value is kept (PREFIX).

**The cost**: data that are not consecutive need more instructions (EVEN-SIMD: 3 times, not 4).

*(Nota)* There are SIMD versions of the prefix sum, which move data between lanes: more instructions, and far from 4 times faster.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. Base and PREFIX.** Both have a sum that goes from one iteration to the next: why can one be vectorized, and the other not?

**2. When it can be done.** What must a loop fulfil to be vectorized like SCALE or Base?

**3. The cost.** Why can a vectorized loop be less than 4 times faster, as EVEN-SIMD?

**Conclusions:**

1. **Base needs only the final sum**: it is a reduction, and its additions can be regrouped in 4 partial sums. **PREFIX needs every sum**, to write Y[i]: the sum up to i depends on that of i−1.

2. **Independent iterations** (SCALE, `C[i] = A[i] * B[i]`), **or a reduction**: a value that goes from one iteration to the next, but of which only the final value matters (Base, `m = m + A[i] * A[i]`).

3. **When the data are not consecutive, extra instructions are needed**: in EVEN-SIMD, 2 loads bring 8 elements to use 4, and a shuffle joins them. P1 goes from 3 to 4 instructions per iteration: 4 ÷ 4 = 1 cycle per operation, against 3.

---

## Question 21 — A loop that you have not seen

*id: `dot-predict` · question · numbers*

DOT: the dot product of X and Y, `sum = sum + X[i] * Y[i]`. DOT-SIMD: the same, with 4 partial sums. You can choose each one in the list.

**How many cycles per operation will each one take?**

*Prediction only (checked in the next card)*

**1. DOT** — Right answer: 2 cycles/alg oper (tolerance 0.1)

**2. DOT-SIMD** — Right answer: 0.5 cycles/alg oper (tolerance 0.05)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 22 — The simulator checks it

*id: `dot-check` · step*

Your predictions: `{{answerCheck.dot-predict.0}}` and `{{answerCheck.dot-predict.1}}`.

**DOT**: the chain of sum, 2 cycles, and P1 and P3, 2 instructions each: 2 cycles per operation.

**DOT-SIMD**: the same limits ÷ 4 operations: 0.5. It is a reduction, like Base.

**C22.1** (Box 1/6)

We simulate DOT.

**C22.2** (Box 2/6)

**DOT: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.dot-predict.0}}`.

**C22.3** (Box 3/6)

We simulate DOT-SIMD.

**C22.4** (Box 4/6)

**DOT-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.dot-predict.1}}`.

**C22.5** (Box 5/6)

Does it compute the same? We compare its results with those of DOT.

**C22.6** (Box 6/6)

The same, except for the rounding: the additions, in another order.

---

## Question 23 — And with 8 lanes?

*id: `q-avx` · question · numbers*

AXPY-AVX: `C[i] = A[i] + a * B[i]`, with **8 lanes** (registers of 32 bytes). An **FMA** (fused multiply-add) multiplies and adds in a single instruction.

**How many cycles per operation will it take?**

*Prediction only (checked in the next card)*

**1. AXPY-AVX** — Right answer: 0.375 cycles/alg oper (tolerance 0.01)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 24 — Eight operations per iteration

*id: `avx-check` · step*

Your prediction: `{{answerCheck.q-avx.0}}`.

**8 lanes**: P1 limits, with 3 VMEM instructions per iteration: 3 ÷ 8 = 0.375.

**The FMA** saves an instruction of P3, which did not limit: it does not change the time.

**C24.1** (Box 1/2)

We simulate AXPY-AVX.

**C24.2** (Box 2/2)

**AXPY-AVX: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.q-avx.0}}`.

---

## Card 25 — What you can do now

*id: `summary` · step*

**Say whether a loop can be vectorized**: independent iterations, or a reduction.

**Predict the time of its SIMD version**: the largest limit per iteration ÷ 4 or 8 operations.

**Check that it computes the same**, except for the rounding of the floats.

Your predictions: `{{answerCheck.dot-predict.0}}`, `{{answerCheck.dot-predict.1}}` and `{{answerCheck.q-avx.0}}`; the simulator, 2.01, 0.52 and 0.38.

*(Nota)* Real processors have SIMD registers of 16, 32 or 64 bytes: 4, 8 or 16 floats.

Before you read the conclusions of the lesson, **write your own**: the **3 most important ideas** that you think you have learned in the whole lesson, one sentence for each one.

**Conclusions:**

1. **A SIMD instruction does the same operation on several pieces of data, one in each lane**: with the same instructions and cycles per iteration, each iteration does 4 operations. SCALE-SIMD and Base-SIMD go 4 times faster.

2. **The method of Lesson 3 still works**: the largest limit per iteration (chains and resources), ÷ the operations of one iteration. V1-SIMD: 2 ÷ 4 = 0.5 cycles per operation.

3. **A loop can be vectorized if its iterations are independent (a map pattern), or if it is a reduction** (4 partial sums, with another rounding). Not if each iteration needs a value of the one before and every value is kept, as in PREFIX. Data that are not consecutive cost more instructions.

# Castellano: Lección 5. ¿Y si una instrucción hace varias operaciones?

¿Y si una instrucción hace la misma operación sobre varios datos? Las instrucciones **SIMD**: cuánto se gana, qué bucles las pueden usar, y cómo comprobar que el resultado es el mismo.

Cuatro partes cortas, unos 50 minutos en total. Haz antes las lecciones 1 a 4.

*Texto de la lección `L5-simd` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 5. ¿Y si una instrucción hace varias operaciones?

*id: `welcome` · step*

En las lecciones 1 a 4 cada instrucción calculaba un solo resultado. Las instrucciones **SIMD** (*Single Instruction, Multiple Data*: una instrucción, varios datos) hacen la misma operación sobre varios datos a la vez; usarlas en un bucle es **vectorizarlo**. En esta lección predices, con el método de la Lección 3, cuánto se gana, cuándo un bucle no se puede vectorizar, y qué cuesta hacerlo.

Haz las **cuatro partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Una instrucción, cuatro operaciones
2. Una suma de muchos elementos: ¿cuatro a la vez?
3. ¿Se puede vectorizar cualquier bucle, y a qué coste?
4. Tu turno: un bucle que no has visto

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — El mismo bucle, de cuatro en cuatro

*id: `simd-scale` · step*

SCALE-SIMD: las mismas 6 instrucciones por iteración que SCALE, y cada iteración hace 4 operaciones.

SCALE sigue el **patrón Map**: cada elemento de Y se calcula solo con su elemento de X, con independencia de los demás.

**C2.1** (Recuadro 1/5)

SCALE, de la Lección 4: `Y[i] = a * X[i]`. En L5-CPU, igual que L3-CPU, tarda 2 ciclos por operación, limitado por P1: una carga (load) y un almacenamiento (store) por iteración.

**C2.2** (Recuadro 2/5)

SCALE-SIMD es el mismo bucle con **instrucciones SIMD**: cada una hace la misma operación sobre 4 datos. Se puede porque SCALE sigue el **patrón Map**: cada Y[i] depende solo de su X[i].

**C2.3** (Recuadro 3/5)

`x[0:3] = X[i:i+3]` carga (load) 4 elementos seguidos de X en el **registro SIMD** x, de 16 bytes. Cada elemento va en un **carril**: x[0], x[1], x[2] y x[3].

**C2.4** (Recuadro 4/5)

La multiplicación y el almacenamiento (store) también trabajan con los 4 carriles a la vez. La instrucción `i = i + 4` avanza de 4 en 4, porque cada iteración hace **4 operaciones algorítmicas**.

**C2.5** (Recuadro 5/5)

Las instrucciones SIMD usan los mismos puertos que las escalares (no SIMD): VMEM va a P1, como MEM; VFP va a P3, como FP.

---

## Pregunta 3 — SCALE-SIMD: predice su tiempo

*id: `q-scale-simd` · question · numbers*

Aplica el método de la Lección 3 a SCALE-SIMD.

**¿Cuánto tardará?**

**1. El recurso más ocupado** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: P1, con una carga (load) y un almacenamiento (store) vectoriales, 2 ÷ 1.
- *Si falla:* ¿Cuántas instrucciones VMEM hay por iteración? P1 empieza una por ciclo.
- *Si se pasa:* Una instrucción SIMD ocupa P1 un ciclo, aunque lleve 4 datos.

**2. Tiempo mínimo por operación** — Respuesta correcta: 0.5 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: 2 ciclos por iteración ÷ 4 operaciones = **0,5 ciclos por operación**.
- *Si falla:* El mayor límite por iteración, dividido por las operaciones de una iteración.
- *Si se pasa:* Cada iteración hace 4 operaciones: ¿has dividido por 4?

**Pista:** Los mismos pasos: el recurso más ocupado por iteración, y divide por las operaciones de una iteración.

**Muéstrame:** En la columna Puertos: 2 filas en P1, 1 en P3 y 3 de control.

---

## Tarjeta 4 — ¿Cuatro veces más rápido, y el mismo resultado?

*id: `scale-check` · step*

**El mismo resultado**: cada carril calcula un elemento distinto de Y.

**C4.1** (Recuadro 1/7)

Simulamos SCALE-SIMD.

**C4.2** (Recuadro 2/7)

**SCALE-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación; SCALE, 2,01. Dijiste `{{answer.q-scale-simd.1}}`.

**C4.3** (Recuadro 3/7)

Nuevo: la **ejecución funcional**. RVCAT ejecuta las instrucciones con valores reales, los datos del programa.

**C4.4** (Recuadro 4/7)

Los registros al final del bucle. **x** e **y** son registros SIMD: 4 valores, uno en cada carril.

**C4.5** (Recuadro 5/7)

Los primeros elementos de los arrays en memoria. **Y** guarda los resultados: Y[0] = 3 × 0.853063 = 2.55919.

**C4.6** (Recuadro 6/7)

¿Calcula lo mismo? Comparamos sus resultados con los de SCALE.

**C4.7** (Recuadro 7/7)

**Los mismos resultados**: los 1.000 elementos de Y. Es otra versión del mismo programa.

---

## Pregunta 5 — ¿Por qué cuatro veces?

*id: `q-why4` · question · single*

**¿Por qué SCALE-SIMD es 4 veces más rápido que SCALE?**

- **Cada iteración tarda lo mismo, y hace 4 operaciones** — *✅ Correcta*
  - Sí: P1 limita igual, 2 ciclos por iteración, pero cada iteración hace 4 operaciones. Por eso son 4 veces menos iteraciones: 1.501 instrucciones en vez de 6.001.
- **Las instrucciones SIMD tienen menos latencia que las escalares** — *❌ Incorrecta*
  - Mira la columna de latencias: ¿cambian? Y ninguna cadena limitaba SCALE.
- **Usa 4 veces más puertos: un puerto para cada carril del registro** — *❌ Incorrecta*
  - ¿Qué puerto usan las instrucciones VMEM? ¿Y las MEM de SCALE?
- **Ejecuta 4 veces menos iteraciones, y cada una 4 veces más rápida** — *❌ Incorrecta*
  - 4 × 4 daría 16 veces más rápido. ¿Cuántos ciclos tarda cada iteración?

**Pista:** Compara los dos programas: instrucciones por iteración, ciclos por iteración y operaciones por iteración.

**Muéstrame:** En la tabla: la latencia y el puerto de cada instrucción, iguales en los dos programas.

---

## Tarjeta 6 — Lo que has aprendido

*id: `recap-1` · step*

> Ahora puedes predecir el tiempo de un bucle con instrucciones SIMD, y comprobar que calcula lo mismo.

**SIMD**: la misma operación sobre 4 datos, uno en cada carril.

**El tiempo**: el límite por iteración ÷ las operaciones de una iteración.

**El resultado**: el mismo, comprobado por la ejecución funcional.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Una instrucción SIMD.** ¿Qué hace una instrucción SIMD, y qué es un carril?

**2. El tiempo.** ¿Cómo se predice el tiempo de SCALE-SIMD con el método de la Lección 3?

**3. El resultado.** ¿Cómo sabes que SCALE-SIMD calcula lo mismo que SCALE?

**Conclusiones:**

1. **Una instrucción SIMD hace la misma operación sobre varios datos a la vez**, uno en cada carril de un registro SIMD. Con registros de 16 bytes caben 4 floats: `x[0:3] = X[i:i+3]` carga (load) 4 elementos seguidos.

2. **El mismo método, dividiendo por las operaciones de una iteración**: P1 limita con 2 ciclos por iteración, y cada iteración hace 4 operaciones: 0,5 ciclos por operación, 4 veces menos que SCALE.

3. **La ejecución funcional compara los resultados de las dos versiones**: los 1.000 elementos de Y son iguales. Cada carril calcula un elemento distinto de Y, independiente de los otros: un patrón Map, por eso SCALE se puede vectorizar.

---

## Pregunta 7 — ¿Base con SIMD?

*id: `q-base-can` · question · single*

Base suma todos los elementos de V y W en sum: cada suma necesita el valor de sum que deja la anterior.

**¿Se puede hacer con instrucciones SIMD, 4 elementos a la vez?**

- **Sí, con 4 sumas parciales que se juntan al final** — *✅ Correcta*
  - Sí: cada carril suma un elemento de cada 4. Solo importa el sum final, y las sumas se pueden hacer en otro orden: es una reducción, no un patrón Map como SCALE.
- **No: cada suma necesita el resultado de la anterior, y los carriles van a la vez** — *❌ Incorrecta*
  - Cierto para una sola suma. ¿Y si cada carril lleva su propia suma, de un elemento de cada 4?
- **Solo con 4 procesadores, cada uno sumando una cuarta parte de los vectores** — *❌ Incorrecta*
  - Un solo procesador tiene 4 carriles: ¿puede cada carril llevar una suma distinta?

**Pista:** ¿Hay que hacer las sumas en el orden del código C, o solo importa el sum final?

---

## Tarjeta 8 — Cuatro sumas parciales

*id: `base-simd` · step*

Base-SIMD: los 4 carriles de vs llevan 4 sumas parciales, que se juntan en sum después del bucle.

**C8.1** (Recuadro 1/4)

Base-SIMD es Base con instrucciones SIMD.

**C8.2** (Recuadro 2/4)

`vs[0:3] = 0.0`: 4 sumas parciales, una en cada carril de vs.

**C8.3** (Recuadro 3/4)

En cada iteración, cada carril suma su elemento de V y su elemento de W: el carril 0 suma V[0], W[0], V[4], W[4]…

**C8.4** (Recuadro 4/4)

Después del bucle, 2 shuffles y 2 sumas juntan los 4 carriles en sum: primero el carril 2 con el 0 y el 3 con el 1, y después los dos que quedan. Una sola vez.

---

## Pregunta 9 — Base-SIMD: predice su tiempo

*id: `q-base-simd` · question · numbers*

**¿Cuánto tardará Base-SIMD?** Las 4 instrucciones de después del bucle se ejecutan una sola vez: no las cuentes.

**1. Cadena de dependencias (vs)** — Respuesta correcta: 4 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 2 sumas de 2 ciclos, como en Base; los 4 carriles van a la vez.
- *Si falla:* ¿Cuántas instrucciones leen vs y escriben vs? Suma sus latencias.
- *Si se pasa:* Los 4 carriles van a la vez: la cadena de un carril es la de todos.

**2. Tiempo mínimo por operación** — Respuesta correcta: 1 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: 4 ciclos por iteración ÷ 4 operaciones = 1, 4 veces menos que Base.
- *Si falla:* El mayor límite por iteración, dividido por las operaciones de una iteración.
- *Si se pasa:* Cada iteración hace 4 operaciones: ¿has dividido por 4?

**Pista:** Los mismos pasos: la cadena de dependencias más larga, los recursos, el mayor, y divide por las operaciones de una iteración.

**Muéstrame:** La cadena de vs pasa por las filas 3 y 5: sus latencias están en la tabla.

*Botones:* Continuar · En profundidad: la instrucción shuffle

---

## Tarjeta 9a — En profundidad: la instrucción shuffle

*id: `shuffle` · step*

Un shuffle mueve carriles: su patrón da, para cada carril del resultado, el carril de la fuente. Señala un shuffle en la tabla: su ayuda lo muestra carril a carril.

*(Nota)* Un shuffle es una instrucción VFLOAT y va a P3, como las sumas. Las ISA reales tienen varios (shufps y vpermps en x86; zip, uzp y tbl en ARM).

**C9a.1** (Recuadro 1/3)

`h[0:3] = shuffle(vs[0:3], [2, 3, 0, 1])`: el **patrón** dice, para cada carril del resultado, de qué carril de la fuente viene. h[0] = vs[2], h[1] = vs[3], h[2] = vs[0] y h[3] = vs[1].

**C9a.2** (Recuadro 2/3)

`l[0:3] = vs[0:3] + h[0:3]` suma cada carril con el de enfrente: l[0] = vs[0] + vs[2] y l[1] = vs[1] + vs[3]. Los carriles 2 y 3 repiten las mismas sumas, y no se usan.

**C9a.3** (Recuadro 3/3)

`shuffle(l[0:3], [1, 0, 3, 2])` intercambia los carriles de dos en dos: h[0] = l[1]. Y `sum = l[0] + h[0]` = (vs[0] + vs[2]) + (vs[1] + vs[3]): las 4 sumas parciales.

---

## Tarjeta 10 — ¿Cuatro veces más rápido, y la misma suma?

*id: `base-check` · step*

**4 veces más rápido**: la cadena de vs tarda 4 ciclos por iteración, como la de sum en Base, pero cada iteración hace 4 operaciones.

**Otro redondeo**: las sumas en otro orden dan otros últimos decimales.

**C10.1** (Recuadro 1/4)

Simulamos Base-SIMD.

**C10.2** (Recuadro 2/4)

**Base-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación; Base, 4,01. Dijiste `{{answer.q-base-simd.1}}`.

**C10.3** (Recuadro 3/4)

¿Calcula lo mismo? Comparamos sus resultados con los de Base.

**C10.4** (Recuadro 4/4)

**Casi lo mismo**: sum difiere a partir del cuarto decimal. Con floats, (a + b) + c no siempre es a + (b + c), porque cada suma redondea, y Base-SIMD suma en otro orden. Por eso un compilador solo lo hace si se le permite (-ffast-math).

---

## Pregunta 11 — ¿Y V1-SIMD?

*id: `q-v1-simd` · question · numbers*

V1-SIMD es V1 con instrucciones SIMD: primero se suman V y W, carril a carril, y después a vs.

**¿Cuántos ciclos por operación tardará?**

**1. V1-SIMD** — Respuesta correcta: 0.5 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: la cadena de vs, 2 ciclos; P1 y P3, 2 instrucciones cada uno; el dispatch, 8 ÷ 4: 2 ciclos por iteración ÷ 4 = 0,5.
- *Si falla:* Cuenta la latencia de la suma de la cadena de vs, y las instrucciones de P1 y de P3.
- *Si se pasa:* La cadena de vs tiene una sola suma: ¿cuánto tarda?

**Pista:** Como con Base-SIMD: la cadena de vs, cada recurso, el mayor, ÷ 4.

---

## Tarjeta 12 — Dos ideas juntas

*id: `v1-check` · step*

**Las dos ideas se suman**: los paréntesis de V1 acortan la cadena, de 4 a 2 ciclos por iteración; SIMD hace 4 operaciones por iteración.

**Ahora limitan también P1, P3 y el dispatch**: 2 ciclos por iteración cada uno. Base tardaba 4 ciclos por operación; V1-SIMD, 0,52: casi 8 veces menos.

**C12.1** (Recuadro 1/2)

Simulamos V1-SIMD.

**C12.2** (Recuadro 2/2)

**V1-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación; V1, 2,01. Dijiste `{{answer.q-v1-simd.0}}`.

---

## Tarjeta 13 — Lo que has aprendido

*id: `recap-2` · step*

> Ahora sabes vectorizar una reducción, y predecir su tiempo.

**Una reducción**: una suma parcial en cada carril, y se juntan al final.

**El redondeo**: otro orden de las sumas, otros últimos decimales.

**El tiempo**: el mayor límite por iteración ÷ 4 operaciones.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Una reducción con SIMD.** ¿Cómo se suman con SIMD todos los elementos de un vector, si cada suma necesita la anterior?

**2. El redondeo.** ¿Por qué Base-SIMD no da exactamente el mismo sum que Base?

**3. El tiempo.** ¿Cuántos ciclos por operación tardan Base-SIMD y V1-SIMD, y por qué?

**Conclusiones:**

1. **Con una suma parcial en cada carril**: el carril 0 suma los elementos 0, 4, 8…, y así los demás. Al final, 4 instrucciones (2 shuffles y 2 sumas) juntan los 4 carriles. Se puede porque solo importa el valor final: es una reducción.

2. **Las sumas se hacen en otro orden**, y con floats cada suma redondea: el resultado cambia en los últimos decimales. Un compilador solo lo hace si se le permite (-ffast-math).

3. **Base-SIMD, 1**: la cadena de vs tarda 4 ciclos por iteración, como la de sum en Base, pero cada iteración hace 4 operaciones. **V1-SIMD, 0,5**: su cadena tarda 2, y P1, P3 y el dispatch también limitan con 2.

---

## Pregunta 14 — ¿PREFIX con SIMD?

*id: `q-prefix-simd` · question · single*

PREFIX, de la Lección 4: Y[i] = k * (X[0] + … + X[i]). Su s también pasa de una iteración a la siguiente.

**¿Se puede vectorizar como Base?**

- **Sí: con 4 sumas parciales, una en cada carril, como en Base** — *❌ Incorrecta*
  - Entonces el carril 1 sumaría X[1], X[5]… ¿Es eso lo que necesita Y[5]?
- **No: cada Y[i] necesita la suma completa hasta i** — *✅ Correcta*
  - Exacto: Base solo guarda el sum final; PREFIX escribe cada suma en Y, y cada una necesita la anterior.
- **Sí: X e Y son vectores distintos, y uno no pisa al otro** — *❌ Incorrecta*
  - Los datos no se pisan, pero ¿qué necesita Y[i+1] de la iteración i?

**Pista:** ¿Qué necesita la iteración i+1 de la iteración i? ¿Y en Base?

---

## Pregunta 15 — ¿Qué bucles?

*id: `q-which` · question · multiple*

**¿Qué bucles se pueden vectorizar como SCALE o como Base?** Marca todos.

- **`C[i] = A[i] * B[i]`** — *✅ Correcta*
  - Sí: cada iteración es independiente, como en SCALE.
- **`C[i] = C[i-1] * A[i]`** — *❌ Incorrecta*
  - Cada C[i] necesita el C[i-1] anterior, y todos se guardan: como en PREFIX.
- **`m = m + A[i] * A[i]`** — *✅ Correcta*
  - Sí: una reducción, como en Base: 4 sumas parciales.
- **`C[i] = A[i+1] - A[i]`** — *✅ Correcta*
  - Sí: lee A en dos posiciones, pero no escribe A: las iteraciones son independientes.

**Pista:** En cada bucle: ¿necesita una iteración un valor que escribe la anterior? Si es así, ¿solo importa el valor final?

---

## Tarjeta 16 — Elementos que no están seguidos

*id: `even-simd` · step*

EVEN-SIMD: dos cargas (load) y un shuffle para los 4 elementos pares de A; B y C como en SCALE-SIMD.

**C16.1** (Recuadro 1/5)

EVEN: `C[i] = A[2*i] + B[i]`. Usa solo los elementos pares de A: A[0], A[2], A[4]…

**C16.2** (Recuadro 2/5)

Las iteraciones de EVEN son independientes, como en SCALE. EVEN-SIMD es EVEN con instrucciones SIMD.

**C16.3** (Recuadro 3/5)

Una carga (load) vectorial trae 4 elementos seguidos. Para tener A[0], A[2], A[4] y A[6], dos cargas traen de A[0] a A[7].

**C16.4** (Recuadro 4/5)

El **shuffle** junta los pares en a. Con dos fuentes, su patrón numera los carriles de x de 0 a 3 y los de y de 4 a 7: [0,2,4,6] son los carriles 0 y 2 de x, y 0 y 2 de y.

**C16.5** (Recuadro 5/5)

Después, como en SCALE-SIMD: B, la suma y el almacenamiento (store) de C, de 4 en 4.

---

## Pregunta 17 — EVEN y EVEN-SIMD: predice su tiempo

*id: `q-even` · question · numbers*

Aplica el método a los dos programas: puedes elegir cada uno en la lista.

**¿Cuántos ciclos por operación tardará cada uno?**

**1. EVEN** — Respuesta correcta: 3 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: 3 instrucciones MEM en P1: 2 cargas (load) y 1 almacenamiento (store).
- *Si falla:* Cuenta las instrucciones MEM de EVEN: P1 empieza una por ciclo.
- *Si se pasa:* ¿Qué recurso está más ocupado? Mira P1, P3 y el dispatch.

**2. EVEN-SIMD** — Respuesta correcta: 1 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: 4 instrucciones VMEM en P1.
- *Si falla:* Cuenta las filas VMEM de EVEN-SIMD, y divide por las operaciones de una iteración.
- *Si se pasa:* Cada iteración hace 4 operaciones: ¿has dividido por 4?

**Pista:** Los mismos pasos para cada uno: el recurso más ocupado por iteración, ÷ las operaciones de una iteración.

**Muéstrame:** En la tabla de EVEN-SIMD: 4 filas VMEM (P1) y 2 filas VFLOAT (P3).

---

## Tarjeta 18 — ¿Cuatro veces más rápido?

*id: `even-check` · step*

EVEN, 3,01 ciclos por operación; EVEN-SIMD, 1,01, con los mismos resultados. **3 veces más rápido, no 4.**

**C18.1** (Recuadro 1/6)

Simulamos EVEN.

**C18.2** (Recuadro 2/6)

**EVEN: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.q-even.0}}`.

**C18.3** (Recuadro 3/6)

Simulamos EVEN-SIMD.

**C18.4** (Recuadro 4/6)

**EVEN-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.q-even.1}}`.

**C18.5** (Recuadro 5/6)

¿Calcula lo mismo? Comparamos sus resultados con los de EVEN.

**C18.6** (Recuadro 6/6)

**Los mismos 1.000 elementos de C.**

---

## Pregunta 19 — ¿Por qué no cuatro veces?

*id: `q-even-why` · question · single*

**¿Por qué EVEN-SIMD es solo 3 veces más rápido que EVEN?**

- **P1 tiene 4 instrucciones por iteración, no 3** — *✅ Correcta*
  - Sí: 2 cargas traen 8 elementos para usar 4. EVEN-SIMD: 4 ÷ 4 = 1; EVEN: 3 ÷ 1 = 3.
- **El shuffle alarga la cadena de dependencias de una iteración a la siguiente** — *❌ Incorrecta*
  - ¿Necesita el shuffle de una iteración algo de la iteración anterior?
- **El shuffle y la suma compiten por P3, dos veces por iteración** — *❌ Incorrecta*
  - P3 tiene 2 instrucciones por iteración: ¿es el recurso más ocupado?
- **Cada carga (load) de A trae 8 elementos, y ocupa P1 dos ciclos** — *❌ Incorrecta*
  - Mira las filas 1 y 2: ¿cuántos elementos trae cada carga?

**Pista:** Compara el recurso más ocupado de los dos programas, por iteración.

---

## Tarjeta 20 — Lo que has aprendido

*id: `recap-3` · step*

> Ahora puedes decir si un bucle se puede vectorizar, y a qué coste.

**Sí**: iteraciones independientes, o una reducción.

**No**: una iteración necesita un valor de la anterior, y se guardan todos (PREFIX).

**El coste**: los datos que no están seguidos necesitan más instrucciones (EVEN-SIMD: 3 veces, no 4).

*(Nota)* Hay versiones SIMD de la suma prefija, que mueven datos entre carriles: más instrucciones, y lejos de ser 4 veces más rápidas.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Base y PREFIX.** Las dos tienen una suma que pasa de una iteración a la siguiente: ¿por qué una se puede vectorizar y la otra no?

**2. Cuándo se puede.** ¿Qué tiene que cumplir un bucle para vectorizarlo como SCALE o Base?

**3. El coste.** ¿Por qué un bucle vectorizado puede ser menos de 4 veces más rápido, como EVEN-SIMD?

**Conclusiones:**

1. **Base solo necesita la suma final**: es una reducción, y sus sumas se pueden reagrupar en 4 sumas parciales. **PREFIX necesita cada suma**, para escribir Y[i]: la suma hasta i depende de la de i−1.

2. **Iteraciones independientes** (SCALE, `C[i] = A[i] * B[i]`), **o una reducción**: un valor que pasa de una iteración a la siguiente, pero del que solo importa el valor final (Base, `m = m + A[i] * A[i]`).

3. **Cuando los datos no están seguidos, hacen falta instrucciones de más**: en EVEN-SIMD, 2 cargas (load) traen 8 elementos para usar 4, y un shuffle los junta. P1 pasa de 3 a 4 instrucciones por iteración: 4 ÷ 4 = 1 ciclo por operación, frente a 3.

---

## Pregunta 21 — Un bucle que no has visto

*id: `dot-predict` · question · numbers*

DOT: el producto escalar de X e Y, `sum = sum + X[i] * Y[i]`. DOT-SIMD: lo mismo, con 4 sumas parciales. Puedes elegir cada uno en la lista.

**¿Cuántos ciclos por operación tardará cada uno?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. DOT** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

**2. DOT-SIMD** — Respuesta correcta: 0.5 ciclos/oper. alg. (tolerancia 0.05)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 22 — El simulador lo comprueba

*id: `dot-check` · step*

Tus predicciones: `{{answerCheck.dot-predict.0}}` y `{{answerCheck.dot-predict.1}}`.

**DOT**: la cadena de sum, 2 ciclos, y P1 y P3, 2 instrucciones cada uno: 2 ciclos por operación.

**DOT-SIMD**: los mismos límites ÷ 4 operaciones: 0,5. Es una reducción, como Base.

**C22.1** (Recuadro 1/6)

Simulamos DOT.

**C22.2** (Recuadro 2/6)

**DOT: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.dot-predict.0}}`.

**C22.3** (Recuadro 3/6)

Simulamos DOT-SIMD.

**C22.4** (Recuadro 4/6)

**DOT-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.dot-predict.1}}`.

**C22.5** (Recuadro 5/6)

¿Calcula lo mismo? Comparamos sus resultados con los de DOT.

**C22.6** (Recuadro 6/6)

Lo mismo, salvo el redondeo: las sumas, en otro orden.

---

## Pregunta 23 — ¿Y con 8 carriles?

*id: `q-avx` · question · numbers*

AXPY-AVX: `C[i] = A[i] + a * B[i]`, con **8 carriles** (registros de 32 bytes). Una **FMA** (fused multiply-add) multiplica y suma en una sola instrucción.

**¿Cuántos ciclos por operación tardará?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. AXPY-AVX** — Respuesta correcta: 0.375 ciclos/oper. alg. (tolerancia 0.01)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 24 — Ocho operaciones por iteración

*id: `avx-check` · step*

Tu predicción: `{{answerCheck.q-avx.0}}`.

**8 carriles**: limita P1, con 3 instrucciones VMEM por iteración: 3 ÷ 8 = 0,375.

**La FMA** ahorra una instrucción de P3, que no limitaba: no cambia el tiempo.

**C24.1** (Recuadro 1/2)

Simulamos AXPY-AVX.

**C24.2** (Recuadro 2/2)

**AXPY-AVX: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.q-avx.0}}`.

---

## Tarjeta 25 — Lo que ya sabes hacer

*id: `summary` · step*

**Decir si un bucle se puede vectorizar**: iteraciones independientes, o una reducción.

**Predecir el tiempo de su versión SIMD**: el mayor límite por iteración ÷ 4 u 8 operaciones.

**Comprobar que calcula lo mismo**, salvo el redondeo de los floats.

Tus predicciones: `{{answerCheck.dot-predict.0}}`, `{{answerCheck.dot-predict.1}}` y `{{answerCheck.q-avx.0}}`; el simulador, 2,01, 0,52 y 0,38.

*(Nota)* Los procesadores reales tienen registros SIMD de 16, 32 o 64 bytes: 4, 8 o 16 floats.

Antes de leer las conclusiones de la lección, **escribe las tuyas**: las **3 ideas más importantes** que crees haber aprendido en toda la lección, una frase para cada una.

**Conclusiones:**

1. **Una instrucción SIMD hace la misma operación sobre varios datos, uno en cada carril**: con las mismas instrucciones y ciclos por iteración, cada iteración hace 4 operaciones. SCALE-SIMD y Base-SIMD van 4 veces más rápido.

2. **El método de la Lección 3 sigue valiendo**: el mayor límite por iteración (cadenas y recursos), ÷ las operaciones de una iteración. V1-SIMD: 2 ÷ 4 = 0,5 ciclos por operación.

3. **Un bucle se puede vectorizar si sus iteraciones son independientes (un patrón Map), o si es una reducción** (4 sumas parciales, con otro redondeo). No si cada iteración necesita un valor de la anterior y se guardan todos, como en PREFIX. Los datos que no están seguidos cuestan más instrucciones.

# Català: Lliçó 5. I si una instrucció fa diverses operacions?

I si una instrucció fa la mateixa operació sobre diverses dades? Les instruccions **SIMD**: quant es guanya, quins bucles les poden fer servir, i com comprovar que el resultat és el mateix.

Quatre parts curtes, uns 50 minuts en total. Fes abans les lliçons 1 a 4.

*Text de la lliçó `L5-simd` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 5. I si una instrucció fa diverses operacions?

*id: `welcome` · step*

A les lliçons 1 a 4 cada instrucció calculava un sol resultat. Les instruccions **SIMD** (*Single Instruction, Multiple Data*: una instrucció, diverses dades) fan la mateixa operació sobre diverses dades alhora; fer-les servir en un bucle és **vectoritzar-lo**. En aquesta lliçó predius, amb el mètode de la Lliçó 3, quant es guanya, quan un bucle no es pot vectoritzar, i què costa fer-ho.

Fes les **quatre parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Una instrucció, quatre operacions
2. Una suma de molts elements: quatre alhora?
3. Es pot vectoritzar qualsevol bucle, i a quin cost?
4. El teu torn: un bucle que no has vist

Final: El que ja saps fer

---

## Targeta 2 — El mateix bucle, de quatre en quatre

*id: `simd-scale` · step*

SCALE-SIMD: les mateixes 6 instruccions per iteració que SCALE, i cada iteració fa 4 operacions.

SCALE segueix el **patró Map**: cada element de Y es calcula només amb el seu element de X, amb independència dels altres.

**C2.1** (Requadre 1/5)

SCALE, de la Lliçó 4: `Y[i] = a * X[i]`. A L5-CPU, igual que L3-CPU, triga 2 cicles per operació, limitat per P1: una càrrega (load) i un emmagatzematge (store) per iteració.

**C2.2** (Requadre 2/5)

SCALE-SIMD és el mateix bucle amb **instruccions SIMD**: cadascuna fa la mateixa operació sobre 4 dades. Es pot perquè SCALE segueix el **patró Map**: cada Y[i] depèn només del seu X[i].

**C2.3** (Requadre 3/5)

`x[0:3] = X[i:i+3]` carrega (load) 4 elements seguits de X al **registre SIMD** x, de 16 bytes. Cada element va en un **carril**: x[0], x[1], x[2] i x[3].

**C2.4** (Requadre 4/5)

La multiplicació i l'emmagatzematge (store) també treballen amb els 4 carrils alhora. La instrucció `i = i + 4` avança de 4 en 4, perquè cada iteració fa **4 operacions algorísmiques**.

**C2.5** (Requadre 5/5)

Les instruccions SIMD fan servir els mateixos ports que les escalars (no SIMD): VMEM va a P1, com MEM; VFP va a P3, com FP.

---

## Pregunta 3 — SCALE-SIMD: prediu-ne el temps

*id: `q-scale-simd` · question · numbers*

Aplica el mètode de la Lliçó 3 a SCALE-SIMD.

**Quant trigarà?**

**1. El recurs més ocupat** — Resposta correcta: 2 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: P1, amb una càrrega (load) i un emmagatzematge (store) vectorials, 2 ÷ 1.
- *Si falla:* Quantes instruccions VMEM hi ha per iteració? P1 en comença una per cicle.
- *Si es passa:* Una instrucció SIMD ocupa P1 un cicle, encara que porti 4 dades.

**2. Temps mínim per operació** — Resposta correcta: 0.5 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: 2 cicles per iteració ÷ 4 operacions = **0,5 cicles per operació**.
- *Si falla:* El límit més gran per iteració, dividit per les operacions d'una iteració.
- *Si es passa:* Cada iteració fa 4 operacions: has dividit per 4?

**Pista:** Els mateixos passos: el recurs més ocupat per iteració, i divideix per les operacions d'una iteració.

**Mostra-m'ho:** A la columna Ports: 2 files a P1, 1 a P3 i 3 de control.

---

## Targeta 4 — Quatre vegades més ràpid, i el mateix resultat?

*id: `scale-check` · step*

**El mateix resultat**: cada carril calcula un element diferent de Y.

**C4.1** (Requadre 1/7)

Simulem SCALE-SIMD.

**C4.2** (Requadre 2/7)

**SCALE-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació; SCALE, 2,01. Vas dir `{{answer.q-scale-simd.1}}`.

**C4.3** (Requadre 3/7)

Nou: l'**execució funcional**. RVCAT executa les instruccions amb valors reals, les dades del programa.

**C4.4** (Requadre 4/7)

Els registres al final del bucle. **x** i **y** són registres SIMD: 4 valors, un a cada carril.

**C4.5** (Requadre 5/7)

Els primers elements dels arrays a memòria. **Y** guarda els resultats: Y[0] = 3 × 0.853063 = 2.55919.

**C4.6** (Requadre 6/7)

Calcula el mateix? Comparem els seus resultats amb els de SCALE.

**C4.7** (Requadre 7/7)

**Els mateixos resultats**: els 1.000 elements de Y. És una altra versió del mateix programa.

---

## Pregunta 5 — Per què quatre vegades?

*id: `q-why4` · question · single*

**Per què SCALE-SIMD és 4 vegades més ràpid que SCALE?**

- **Cada iteració triga el mateix, i fa 4 operacions** — *✅ Correcta*
  - Sí: P1 limita igual, 2 cicles per iteració, però cada iteració fa 4 operacions. Per això són 4 vegades menys iteracions: 1.501 instruccions en lloc de 6.001.
- **Les instruccions SIMD tenen menys latència que les escalars** — *❌ Incorrecta*
  - Mira la columna de latències: canvien? I cap cadena no limitava SCALE.
- **Fa servir 4 vegades més ports: un port per a cada carril del registre** — *❌ Incorrecta*
  - Quin port fan servir les instruccions VMEM? I les MEM de SCALE?
- **Executa 4 vegades menys iteracions, i cadascuna 4 vegades més ràpida** — *❌ Incorrecta*
  - 4 × 4 donaria 16 vegades més ràpid. Quants cicles triga cada iteració?

**Pista:** Compara els dos programes: instruccions per iteració, cicles per iteració i operacions per iteració.

**Mostra-m'ho:** A la taula: la latència i el port de cada instrucció, iguals als dos programes.

---

## Targeta 6 — El que has après

*id: `recap-1` · step*

> Ara pots predir el temps d'un bucle amb instruccions SIMD, i comprovar que calcula el mateix.

**SIMD**: la mateixa operació sobre 4 dades, una a cada carril.

**El temps**: el límit per iteració ÷ les operacions d'una iteració.

**El resultat**: el mateix, comprovat per l'execució funcional.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Una instrucció SIMD.** Què fa una instrucció SIMD, i què és un carril?

**2. El temps.** Com es prediu el temps de SCALE-SIMD amb el mètode de la Lliçó 3?

**3. El resultat.** Com saps que SCALE-SIMD calcula el mateix que SCALE?

**Conclusions:**

1. **Una instrucció SIMD fa la mateixa operació sobre diverses dades alhora**, una a cada carril d'un registre SIMD. Amb registres de 16 bytes hi caben 4 floats: `x[0:3] = X[i:i+3]` carrega (load) 4 elements seguits.

2. **El mateix mètode, dividint per les operacions d'una iteració**: P1 limita amb 2 cicles per iteració, i cada iteració fa 4 operacions: 0,5 cicles per operació, 4 vegades menys que SCALE.

3. **L'execució funcional compara els resultats de les dues versions**: els 1.000 elements de Y són iguals. Cada carril calcula un element diferent de Y, independent dels altres: un patró Map, per això SCALE es pot vectoritzar.

---

## Pregunta 7 — Base amb SIMD?

*id: `q-base-can` · question · single*

Base suma tots els elements de V i W a sum: cada suma necessita el valor de sum que deixa l'anterior.

**Es pot fer amb instruccions SIMD, 4 elements alhora?**

- **Sí, amb 4 sumes parcials que s'ajunten al final** — *✅ Correcta*
  - Sí: cada carril suma un element de cada 4. Només importa el sum final, i les sumes es poden fer en un altre ordre: és una reducció, no un patró Map com SCALE.
- **No: cada suma necessita el resultat de l'anterior, i els carrils van alhora** — *❌ Incorrecta*
  - Cert per a una sola suma. I si cada carril porta la seva pròpia suma, d'un element de cada 4?
- **Només amb 4 processadors, cadascun sumant una quarta part dels vectors** — *❌ Incorrecta*
  - Un sol processador té 4 carrils: pot cada carril portar una suma diferent?

**Pista:** Cal fer les sumes en l'ordre del codi C, o només importa el sum final?

---

## Targeta 8 — Quatre sumes parcials

*id: `base-simd` · step*

Base-SIMD: els 4 carrils de vs porten 4 sumes parcials, que s'ajunten a sum després del bucle.

**C8.1** (Requadre 1/4)

Base-SIMD és Base amb instruccions SIMD.

**C8.2** (Requadre 2/4)

`vs[0:3] = 0.0`: 4 sumes parcials, una a cada carril de vs.

**C8.3** (Requadre 3/4)

A cada iteració, cada carril suma el seu element de V i el seu element de W: el carril 0 suma V[0], W[0], V[4], W[4]…

**C8.4** (Requadre 4/4)

Després del bucle, 2 shuffles i 2 sumes ajunten els 4 carrils a sum: primer el carril 2 amb el 0 i el 3 amb l'1, i després els dos que queden. Una sola vegada.

---

## Pregunta 9 — Base-SIMD: prediu-ne el temps

*id: `q-base-simd` · question · numbers*

**Quant trigarà Base-SIMD?** Les 4 instruccions de després del bucle s'executen una sola vegada: no les comptis.

**1. Cadena de dependències (vs)** — Resposta correcta: 4 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 2 sumes de 2 cicles, com a Base; els 4 carrils van alhora.
- *Si falla:* Quantes instruccions llegeixen vs i escriuen vs? Suma les seves latències.
- *Si es passa:* Els 4 carrils van alhora: la cadena d'un carril és la de tots.

**2. Temps mínim per operació** — Resposta correcta: 1 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: 4 cicles per iteració ÷ 4 operacions = 1, 4 vegades menys que Base.
- *Si falla:* El límit més gran per iteració, dividit per les operacions d'una iteració.
- *Si es passa:* Cada iteració fa 4 operacions: has dividit per 4?

**Pista:** Els mateixos passos: la cadena de dependències més llarga, els recursos, el més gran, i divideix per les operacions d'una iteració.

**Mostra-m'ho:** La cadena de vs passa per les files 3 i 5: les seves latències són a la taula.

*Botons:* Continua · En profunditat: la instrucció shuffle

---

## Targeta 9a — En profunditat: la instrucció shuffle

*id: `shuffle` · step*

Un shuffle mou carrils: el seu patró dona, per a cada carril del resultat, el carril de la font. Assenyala un shuffle a la taula: la seva ajuda ho mostra carril a carril.

*(Nota)* Un shuffle és una instrucció VFLOAT i va a P3, com les sumes. Les ISA reals en tenen diversos (shufps i vpermps a x86; zip, uzp i tbl a ARM).

**C9a.1** (Requadre 1/3)

`h[0:3] = shuffle(vs[0:3], [2, 3, 0, 1])`: el **patró** diu, per a cada carril del resultat, de quin carril de la font ve. h[0] = vs[2], h[1] = vs[3], h[2] = vs[0] i h[3] = vs[1].

**C9a.2** (Requadre 2/3)

`l[0:3] = vs[0:3] + h[0:3]` suma cada carril amb el del davant: l[0] = vs[0] + vs[2] i l[1] = vs[1] + vs[3]. Els carrils 2 i 3 repeteixen les mateixes sumes, i no es fan servir.

**C9a.3** (Requadre 3/3)

`shuffle(l[0:3], [1, 0, 3, 2])` intercanvia els carrils de dos en dos: h[0] = l[1]. I `sum = l[0] + h[0]` = (vs[0] + vs[2]) + (vs[1] + vs[3]): les 4 sumes parcials.

---

## Targeta 10 — Quatre vegades més ràpid, i la mateixa suma?

*id: `base-check` · step*

**4 vegades més ràpid**: la cadena de vs triga 4 cicles per iteració, com la de sum a Base, però cada iteració fa 4 operacions.

**Un altre arrodoniment**: les sumes en un altre ordre donen uns altres últims decimals.

**C10.1** (Requadre 1/4)

Simulem Base-SIMD.

**C10.2** (Requadre 2/4)

**Base-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació; Base, 4,01. Vas dir `{{answer.q-base-simd.1}}`.

**C10.3** (Requadre 3/4)

Calcula el mateix? Comparem els seus resultats amb els de Base.

**C10.4** (Requadre 4/4)

**Gairebé el mateix**: sum difereix a partir del quart decimal. Amb floats, (a + b) + c no sempre és a + (b + c), perquè cada suma arrodoneix, i Base-SIMD suma en un altre ordre. Per això un compilador només ho fa si se li permet (-ffast-math).

---

## Pregunta 11 — I V1-SIMD?

*id: `q-v1-simd` · question · numbers*

V1-SIMD és V1 amb instruccions SIMD: primer se sumen V i W, carril a carril, i després a vs.

**Quants cicles per operació trigarà?**

**1. V1-SIMD** — Resposta correcta: 0.5 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: la cadena de vs, 2 cicles; P1 i P3, 2 instruccions cadascun; el dispatch, 8 ÷ 4: 2 cicles per iteració ÷ 4 = 0,5.
- *Si falla:* Compta la latència de la suma de la cadena de vs, i les instruccions de P1 i de P3.
- *Si es passa:* La cadena de vs té una sola suma: quant triga?

**Pista:** Com amb Base-SIMD: la cadena de vs, cada recurs, el més gran, ÷ 4.

---

## Targeta 12 — Dues idees juntes

*id: `v1-check` · step*

**Les dues idees se sumen**: els parèntesis de V1 escurcen la cadena, de 4 a 2 cicles per iteració; SIMD fa 4 operacions per iteració.

**Ara limiten també P1, P3 i el dispatch**: 2 cicles per iteració cadascun. Base trigava 4 cicles per operació; V1-SIMD, 0,52: gairebé 8 vegades menys.

**C12.1** (Requadre 1/2)

Simulem V1-SIMD.

**C12.2** (Requadre 2/2)

**V1-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació; V1, 2,01. Vas dir `{{answer.q-v1-simd.0}}`.

---

## Targeta 13 — El que has après

*id: `recap-2` · step*

> Ara saps vectoritzar una reducció, i predir-ne el temps.

**Una reducció**: una suma parcial a cada carril, i s'ajunten al final.

**L'arrodoniment**: un altre ordre de les sumes, uns altres últims decimals.

**El temps**: el límit més gran per iteració ÷ 4 operacions.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Una reducció amb SIMD.** Com se sumen amb SIMD tots els elements d'un vector, si cada suma necessita l'anterior?

**2. L'arrodoniment.** Per què Base-SIMD no dona exactament el mateix sum que Base?

**3. El temps.** Quants cicles per operació triguen Base-SIMD i V1-SIMD, i per què?

**Conclusions:**

1. **Amb una suma parcial a cada carril**: el carril 0 suma els elements 0, 4, 8…, i així els altres. Al final, 4 instruccions (2 shuffles i 2 sumes) ajunten els 4 carrils. Es pot perquè només importa el valor final: és una reducció.

2. **Les sumes es fan en un altre ordre**, i amb floats cada suma arrodoneix: el resultat canvia en els últims decimals. Un compilador només ho fa si se li permet (-ffast-math).

3. **Base-SIMD, 1**: la cadena de vs triga 4 cicles per iteració, com la de sum a Base, però cada iteració fa 4 operacions. **V1-SIMD, 0,5**: la seva cadena triga 2, i P1, P3 i el dispatch també limiten amb 2.

---

## Pregunta 14 — PREFIX amb SIMD?

*id: `q-prefix-simd` · question · single*

PREFIX, de la Lliçó 4: Y[i] = k * (X[0] + … + X[i]). La seva s també passa d'una iteració a la següent.

**Es pot vectoritzar com Base?**

- **Sí: amb 4 sumes parcials, una a cada carril, com a Base** — *❌ Incorrecta*
  - Aleshores el carril 1 sumaria X[1], X[5]… És això el que necessita Y[5]?
- **No: cada Y[i] necessita la suma completa fins a i** — *✅ Correcta*
  - Exacte: Base només guarda el sum final; PREFIX escriu cada suma a Y, i cadascuna necessita l'anterior.
- **Sí: X i Y són vectors diferents, i l'un no trepitja l'altre** — *❌ Incorrecta*
  - Les dades no es trepitgen, però què necessita Y[i+1] de la iteració i?

**Pista:** Què necessita la iteració i+1 de la iteració i? I a Base?

---

## Pregunta 15 — Quins bucles?

*id: `q-which` · question · multiple*

**Quins bucles es poden vectoritzar com SCALE o com Base?** Marca'ls tots.

- **`C[i] = A[i] * B[i]`** — *✅ Correcta*
  - Sí: cada iteració és independent, com a SCALE.
- **`C[i] = C[i-1] * A[i]`** — *❌ Incorrecta*
  - Cada C[i] necessita el C[i-1] anterior, i tots es guarden: com a PREFIX.
- **`m = m + A[i] * A[i]`** — *✅ Correcta*
  - Sí: una reducció, com a Base: 4 sumes parcials.
- **`C[i] = A[i+1] - A[i]`** — *✅ Correcta*
  - Sí: llegeix A en dues posicions, però no escriu A: les iteracions són independents.

**Pista:** A cada bucle: necessita una iteració un valor que escriu l'anterior? Si és així, només importa el valor final?

---

## Targeta 16 — Elements que no són seguits

*id: `even-simd` · step*

EVEN-SIMD: dues càrregues (load) i un shuffle per als 4 elements parells de A; B i C com a SCALE-SIMD.

**C16.1** (Requadre 1/5)

EVEN: `C[i] = A[2*i] + B[i]`. Fa servir només els elements parells de A: A[0], A[2], A[4]…

**C16.2** (Requadre 2/5)

Les iteracions de EVEN són independents, com a SCALE. EVEN-SIMD és EVEN amb instruccions SIMD.

**C16.3** (Requadre 3/5)

Una càrrega (load) vectorial porta 4 elements seguits. Per tenir A[0], A[2], A[4] i A[6], dues càrregues porten d'A[0] a A[7].

**C16.4** (Requadre 4/5)

El **shuffle** ajunta els parells a a. Amb dues fonts, el seu patró numera els carrils de x de 0 a 3 i els de y de 4 a 7: [0,2,4,6] són els carrils 0 i 2 de x, i 0 i 2 de y.

**C16.5** (Requadre 5/5)

Després, com a SCALE-SIMD: B, la suma i l'emmagatzematge (store) de C, de 4 en 4.

---

## Pregunta 17 — EVEN i EVEN-SIMD: prediu-ne el temps

*id: `q-even` · question · numbers*

Aplica el mètode als dos programes: pots triar cadascun a la llista.

**Quants cicles per operació trigarà cadascun?**

**1. EVEN** — Resposta correcta: 3 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: 3 instruccions MEM a P1: 2 càrregues (load) i 1 emmagatzematge (store).
- *Si falla:* Compta les instruccions MEM de EVEN: P1 en comença una per cicle.
- *Si es passa:* Quin recurs està més ocupat? Mira P1, P3 i el dispatch.

**2. EVEN-SIMD** — Resposta correcta: 1 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: 4 instruccions VMEM a P1.
- *Si falla:* Compta les files VMEM de EVEN-SIMD, i divideix per les operacions d'una iteració.
- *Si es passa:* Cada iteració fa 4 operacions: has dividit per 4?

**Pista:** Els mateixos passos per a cadascun: el recurs més ocupat per iteració, ÷ les operacions d'una iteració.

**Mostra-m'ho:** A la taula de EVEN-SIMD: 4 files VMEM (P1) i 2 files VFLOAT (P3).

---

## Targeta 18 — Quatre vegades més ràpid?

*id: `even-check` · step*

EVEN, 3,01 cicles per operació; EVEN-SIMD, 1,01, amb els mateixos resultats. **3 vegades més ràpid, no 4.**

**C18.1** (Requadre 1/6)

Simulem EVEN.

**C18.2** (Requadre 2/6)

**EVEN: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.q-even.0}}`.

**C18.3** (Requadre 3/6)

Simulem EVEN-SIMD.

**C18.4** (Requadre 4/6)

**EVEN-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.q-even.1}}`.

**C18.5** (Requadre 5/6)

Calcula el mateix? Comparem els seus resultats amb els de EVEN.

**C18.6** (Requadre 6/6)

**Els mateixos 1.000 elements de C.**

---

## Pregunta 19 — Per què no quatre vegades?

*id: `q-even-why` · question · single*

**Per què EVEN-SIMD és només 3 vegades més ràpid que EVEN?**

- **P1 té 4 instruccions per iteració, no 3** — *✅ Correcta*
  - Sí: 2 càrregues porten 8 elements per fer-ne servir 4. EVEN-SIMD: 4 ÷ 4 = 1; EVEN: 3 ÷ 1 = 3.
- **El shuffle allarga la cadena de dependències d'una iteració a la següent** — *❌ Incorrecta*
  - Necessita el shuffle d'una iteració alguna cosa de la iteració anterior?
- **El shuffle i la suma competeixen per P3, dues vegades per iteració** — *❌ Incorrecta*
  - P3 té 2 instruccions per iteració: és el recurs més ocupat?
- **Cada càrrega (load) de A porta 8 elements, i ocupa P1 dos cicles** — *❌ Incorrecta*
  - Mira les files 1 i 2: quants elements porta cada càrrega?

**Pista:** Compara el recurs més ocupat dels dos programes, per iteració.

---

## Targeta 20 — El que has après

*id: `recap-3` · step*

> Ara pots dir si un bucle es pot vectoritzar, i a quin cost.

**Sí**: iteracions independents, o una reducció.

**No**: una iteració necessita un valor de l'anterior, i es guarden tots (PREFIX).

**El cost**: les dades que no són seguides necessiten més instruccions (EVEN-SIMD: 3 vegades, no 4).

*(Nota)* Hi ha versions SIMD de la suma prefixa, que mouen dades entre carrils: més instruccions, i lluny de ser 4 vegades més ràpides.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Base i PREFIX.** Les dues tenen una suma que passa d'una iteració a la següent: per què una es pot vectoritzar i l'altra no?

**2. Quan es pot.** Què ha de complir un bucle per vectoritzar-lo com SCALE o Base?

**3. El cost.** Per què un bucle vectoritzat pot ser menys de 4 vegades més ràpid, com EVEN-SIMD?

**Conclusions:**

1. **Base només necessita la suma final**: és una reducció, i les seves sumes es poden reagrupar en 4 sumes parcials. **PREFIX necessita cada suma**, per escriure Y[i]: la suma fins a i depèn de la d'i−1.

2. **Iteracions independents** (SCALE, `C[i] = A[i] * B[i]`), **o una reducció**: un valor que passa d'una iteració a la següent, però del qual només importa el valor final (Base, `m = m + A[i] * A[i]`).

3. **Quan les dades no són seguides, calen instruccions de més**: a EVEN-SIMD, 2 càrregues (load) porten 8 elements per fer-ne servir 4, i un shuffle els ajunta. P1 passa de 3 a 4 instruccions per iteració: 4 ÷ 4 = 1 cicle per operació, davant de 3.

---

## Pregunta 21 — Un bucle que no has vist

*id: `dot-predict` · question · numbers*

DOT: el producte escalar de X i Y, `sum = sum + X[i] * Y[i]`. DOT-SIMD: el mateix, amb 4 sumes parcials. Pots triar cadascun a la llista.

**Quants cicles per operació trigarà cadascun?**

*Només predicció (es comprova a la targeta següent)*

**1. DOT** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

**2. DOT-SIMD** — Resposta correcta: 0.5 cicles/oper. alg. (tolerància 0.05)

*En desar:* Predicció desada. A continuació, el simulador la comprovarà.

---

## Targeta 22 — El simulador ho comprova

*id: `dot-check` · step*

Les teves prediccions: `{{answerCheck.dot-predict.0}}` i `{{answerCheck.dot-predict.1}}`.

**DOT**: la cadena de sum, 2 cicles, i P1 i P3, 2 instruccions cadascun: 2 cicles per operació.

**DOT-SIMD**: els mateixos límits ÷ 4 operacions: 0,5. És una reducció, com Base.

**C22.1** (Requadre 1/6)

Simulem DOT.

**C22.2** (Requadre 2/6)

**DOT: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.dot-predict.0}}`.

**C22.3** (Requadre 3/6)

Simulem DOT-SIMD.

**C22.4** (Requadre 4/6)

**DOT-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.dot-predict.1}}`.

**C22.5** (Requadre 5/6)

Calcula el mateix? Comparem els seus resultats amb els de DOT.

**C22.6** (Requadre 6/6)

El mateix, llevat de l'arrodoniment: les sumes, en un altre ordre.

---

## Pregunta 23 — I amb 8 carrils?

*id: `q-avx` · question · numbers*

AXPY-AVX: `C[i] = A[i] + a * B[i]`, amb **8 carrils** (registres de 32 bytes). Una **FMA** (fused multiply-add) multiplica i suma en una sola instrucció.

**Quants cicles per operació trigarà?**

*Només predicció (es comprova a la targeta següent)*

**1. AXPY-AVX** — Resposta correcta: 0.375 cicles/oper. alg. (tolerància 0.01)

*En desar:* Predicció desada. A continuació, el simulador la comprovarà.

---

## Targeta 24 — Vuit operacions per iteració

*id: `avx-check` · step*

La teva predicció: `{{answerCheck.q-avx.0}}`.

**8 carrils**: limita P1, amb 3 instruccions VMEM per iteració: 3 ÷ 8 = 0,375.

**La FMA** estalvia una instrucció de P3, que no limitava: no canvia el temps.

**C24.1** (Requadre 1/2)

Simulem AXPY-AVX.

**C24.2** (Requadre 2/2)

**AXPY-AVX: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.q-avx.0}}`.

---

## Targeta 25 — El que ja saps fer

*id: `summary` · step*

**Dir si un bucle es pot vectoritzar**: iteracions independents, o una reducció.

**Predir el temps de la seva versió SIMD**: el límit més gran per iteració ÷ 4 o 8 operacions.

**Comprovar que calcula el mateix**, llevat de l'arrodoniment dels floats.

Les teves prediccions: `{{answerCheck.dot-predict.0}}`, `{{answerCheck.dot-predict.1}}` i `{{answerCheck.q-avx.0}}`; el simulador, 2,01, 0,52 i 0,38.

*(Nota)* Els processadors reals tenen registres SIMD de 16, 32 o 64 bytes: 4, 8 o 16 floats.

Abans de llegir les conclusions de la lliçó, **escriu les teves**: les **3 idees més importants** que creus haver après en tota la lliçó, una frase per a cadascuna.

**Conclusions:**

1. **Una instrucció SIMD fa la mateixa operació sobre diverses dades, una a cada carril**: amb les mateixes instruccions i cicles per iteració, cada iteració fa 4 operacions. SCALE-SIMD i Base-SIMD van 4 vegades més ràpid.

2. **El mètode de la Lliçó 3 continua valent**: el límit més gran per iteració (cadenes i recursos), ÷ les operacions d'una iteració. V1-SIMD: 2 ÷ 4 = 0,5 cicles per operació.

3. **Un bucle es pot vectoritzar si les seves iteracions són independents (un patró Map), o si és una reducció** (4 sumes parcials, amb un altre arrodoniment). No si cada iteració necessita un valor de l'anterior i es guarden tots, com a PREFIX. Les dades que no són seguides costen més instruccions.

