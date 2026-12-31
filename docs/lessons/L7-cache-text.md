# English: Lesson 7. The cache and a sum of a vector

Four versions of a loop that adds the elements of a vector (scalar, SIMD, and unrolled with several accumulators) on a processor like the Golden Cove core: latency and throughput.

*Text of the lesson `L7-cache` (v28). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 7. The cache and a sum of a vector

*id: `welcome` · step*

This lesson analyses how the **cache memory** affects the performance of a very simple loop: the function **my_sum** adds the N elements of a vector V of doubles.

The same C code, compiled with different options, gives **four different loops** of machine instructions: the four programs of this lesson, which exhibit different performance behaviours.

*To go on:* Click ▸ C, above the table, to see the C code

---

## Card 2 — Four compilations of the same loop

*id: `compile` · step*

The four versions differ in two transformations that the compiler can do:

• **Vectorization** (SIMD): one instruction processes 4 doubles at once, in a 256-bit register (AVX2, enabled by *-march=native*). *-fno-tree-vectorize* disables it.  
• **Unrolling with several accumulators**: *-funroll-loops* (at most 4 times) and *-fvariable-expansion-in-unroller* split sum into 4 partial sums (sum0 to sum3), which are added after the loop.

*-Ofast* lets the compiler change the order of the floating-point additions: both transformations need it.

| Program | SIMD | Accumulators | Elements per iteration (S) |
|---|---|---|---|
| **SUM-scalar** | no | 1 | 1 |
| **SUM-simd** | 4 doubles | 1 (vector) | 4 |
| **SUM-scalar4** | no | 4 | 4 |
| **SUM-simd4** | 4 doubles | 4 (vectors) | 16 |

The next cards show the machine code (x86-64) of each loop and its RVCAT program.

---

## Card 3 — SUM-scalar

*id: `p-scalar` · step*

*gcc -Ofast -fno-tree-vectorize -fno-unroll-loops -march=native*: neither vectorized nor unrolled.

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]   (load + add)
    add    $0x8,%rdx                # i = i + 1          (8 bytes)
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

x86-64 can add an operand read from memory: *vaddsd* is a **load** and an **addition**, two rows of RVCAT. The RVCAT program has **5 instructions** and adds **1 element** per iteration (S = 1), with a single accumulator sum: each addition depends on the previous one.

---

## Card 4 — SUM-simd

*id: `p-simd` · step*

*gcc -Ofast -march=native*: the loop is **vectorized**. *vaddpd* on a 256-bit register (ymm) adds **4 doubles** at once.

110: vaddpd (%rax),%ymm0,%ymm0       # sum[0:3] = sum[0:3] + V[i:i+3]  (load + add)
     add    $0x20,%rax               # i = i + 4        (32 bytes)
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

RVCAT program: a vector load of 4 doubles, a vector addition, and the loop control: **5 instructions**, **4 elements** per iteration (S = 4). The accumulator sum[0:3] keeps 4 partial sums (one per lane), which are added after the loop.

---

## Card 5 — SUM-scalar4

*id: `p-scalar4` · step*

Unrolled 4 times, with **4 accumulators** (sum0 to sum3, variable expansion), and not vectorized.

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4        (32 bytes)
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

RVCAT program: **11 instructions**, **4 elements** per iteration (S = 4), and **4 independent chains of additions** instead of one.

---

## Card 6 — SUM-simd4

*id: `p-simd4` · step*

Vectorized and unrolled 4 times, with **4 vector accumulators** of 4 doubles each.

1ec: vaddpd (%r11),%ymm1,%ymm1           # sum0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # sum1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16       (+128 bytes)
     vaddpd -0x40(%r11),%ymm2,%ymm2      # sum2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # sum3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

RVCAT program: **11 instructions**, **16 elements** per iteration (S = 16). Each iteration reads 16 × 8 = **128 bytes** of V. N = 1,000 is not a multiple of 16: RVCAT rounds it down to 992 (62 iterations); the real program adds the last 8 elements of V after the loop, together with the 16 accumulated sums.

---

## Card 7 — Metrics per sum

*id: `metrics` · step*

The four programs do the same work with different loops, so we compare them **per sum** (one element of V, one algorithmic operation). For the loops with S > 1, the simulation will show **Cycles/Alg Oper** (cycles per sum) and **Instr/Alg Oper** (instructions per sum), besides the IPC. For the program SUM-scalar (S = 1), one iteration is one sum: **Cycles/iter** is already the time per sum.

RVCAT simulates **one call** of the function my_sum (Rep = 1).

---

## Question 8 — Predict the bounds

*id: `q-predict` · question · numbers*

Click **perf** in the Program panel: the table shows the **latency** and the **execution ports** of each instruction.

With these data, estimate the **minimum time per sum** (cycles per algorithmic operation) of each version: remember that performance can be **latency-bound** or **throughput-bound**, and take into account the elements processed per loop iteration (S).

It is a prediction: the next card checks it.

*Prediction only (checked in the next card)*

**1. SUM-scalar** — Right answer: 2 cycles/sum (tolerance 0.02)

**2. SUM-simd** — Right answer: 0.5 cycles/sum (tolerance 0.02)

**3. SUM-scalar4** — Right answer: 0.5 cycles/sum (tolerance 0.02)

**4. SUM-simd4** — Right answer: 0.125 cycles/sum (tolerance 0.01)

*When saved:* Prediction saved. Continue to check it.

---

## Question 9 — The bounds of each version

*id: `q-bounds` · question · numbers*

Explore the **Static Analysis** panel to check the **minimum time per sum** of each version, correct the numbers if needed, and submit them.

The **dependence graph** of the program SUM-scalar shows one iteration. Close the pop-up window to explore the throughput bounds. To see another program, open the Program panel (the strip at the left) and choose it.

**1. SUM-scalar** — Right answer: 2 cycles/sum (tolerance 0.02)
- *If right:* Right: the chain sum → sum has one addition of 2 cycles per iteration, and each iteration adds 1 element: latency-bound.
- *If wrong:* Look at the line at the top of the panel: the minimum time per iteration (S = 1).

**2. SUM-simd** — Right answer: 0.5 cycles/sum (tolerance 0.02)
- *If right:* Right: one vector addition of 2 cycles per iteration, which adds 4 elements: 2 / 4 = 0.5. Latency-bound.
- *If wrong:* The minimum time per iteration divided by S = 4.

**3. SUM-scalar4** — Right answer: 0.5 cycles/sum (tolerance 0.02)
- *If right:* Right: 4 chains of 2 cycles, and 4 additions per iteration in 2 ports (P1, P5): 2 cycles per 4 elements.
- *If wrong:* The minimum time per iteration divided by S = 4.

**4. SUM-simd4** — Right answer: 0.125 cycles/sum (tolerance 0.01)
- *If right:* Right: 4 vector additions in 2 ports: 2 cycles per 16 elements = 0.125.
- *If wrong:* The minimum time per iteration divided by S = 16.

**Hint:** In **Static Analysis**, the line at the top gives the minimum time per iteration (the larger of the latency and the throughput bounds). Each iteration adds S elements: divide by S.

**Show me:** Choose each program in the Program panel and read the minimum of the top line: the programs SUM-scalar and SUM-simd have one chain of additions (2 cycles); the programs SUM-scalar4 and SUM-simd4 have 4 additions per iteration in 2 ports. Then divide by S: 1, 4, 4 and 16.

---

## Card 10 — Latency-bound or throughput-bound

*id: `diagnosis` · step*

The simulated processor adds doubles in **2 ports** (P1 and P5), with a **latency of 2 cycles**: up to 2 additions start per cycle, and each one takes 2 cycles.

• The programs **SUM-scalar** and **SUM-simd** have **one chain** of additions (one accumulator): each addition waits for the previous one. They are **latency-bound**: 2 cycles per addition, and the two adders (P1, P5) are busy only 1/4 of the time.

• The programs **SUM-scalar4** and **SUM-simd4** have **4 independent chains**: 4 additions in flight, just what 2 ports × 2 cycles of latency admit (Little's law). They reach the **throughput bound** of the ports: 4 times faster than one chain.

So the bounds predict: the programs SUM-simd and SUM-scalar4 are 4 times faster than the programs SUM-scalar, and SUM-simd4 is **16 times** faster (4 for the vector × 4 for the chains).

---

## Card 11 — The processor GC-base

*id: `check-ports` · step*

The **Processor** panel is now shown on the top-left, with the name **GC-base** (it cannot be changed in this lesson).

Click **Explore** and check that the latency and the ports of each instruction in the Program panel (columns **Latency** and **Ports**, with **perf**) are those of the processor: each port shows in its box the types of operations that it executes (**FP +**: the additions of doubles; **MEM LD**: the loads), and a click on a port shows their latencies. For instance, the additions of doubles (FLOAT.ADD, VFLOAT.ADD) in P1 and P5, and the loads (MEM.LOAD, VMEM.LOAD) in P2 and P3.

*While exploring:* The **Processor** panel shows the configuration of the processor GC-base (it cannot be changed in this lesson). Each port shows its types of operations (a click on it, their latencies): check that the columns **Latency** and **Ports** of the Program panel (**perf**) match it: e.g. FLOAT.ADD and VFLOAT.ADD in P1 and P5, the loads in P2 and P3. When you are done, close this window and click ✔ Continue.

---

## Card 12 — Automatic simulation?

*id: `sim-auto` · step*

From now on you will simulate. RVCAT can simulate **automatically** every time you change something of the program or of the processor: the results are always up to date, but each change may take a moment longer. Or it can simulate only when you click **Run Simulation**.

Choose one. You can change it at any time in **⚙ Options**, next to Run Simulation: *Simulate automatically after every change*. (The changes made by the cards of the lesson never start a simulation by themselves.)

**Choices:**

- Simulate automatically → 
- With the Run Simulation button → 

---

## Card 13 — Simulate the four versions

*id: `simulate-all` · step*

**Explore:** simulate the four programs with N = 1,000 (choose each one with the selector of the Program panel, then **Run Simulation**). Click **Store Results** after each simulation to compare them in the table of results.

Compare the time per sum of each one with its bound. Look also at the **percentages of use of the resources** of the processor (the diagram of the Processor panel) and at the **percentage of the critical path** of each instruction (the column **% crit.** of the Program panel).

**Continue** is enabled when the results of the four programs are stored.

*To go on:* Simulate the four programs and store each result (Store Results)

*While exploring:* Simulate the four programs and store each result (**Store Results**). When you are done, click **Continue**.

---

## Question 14 — Speedup of the best version

*id: `q-speedup` · question · number*

What **speedup** does the fastest version reach over the program SUM-scalar?

In the stored results, click **☆** in the **Speedup** column of the program SUM-scalar row: it becomes the reference, and the column gives the speedup of each version over it.

**Right answer:** 14.87 × (tolerance 0.3)

- *If right:* Right: the program SUM-simd4 is almost 15 times faster: 4 for the vector × 4 for the independent chains, a bit less than 16 because of its first cycles.
- *If wrong:* Click ☆ in the row of the program SUM-scalar and read the Speedup of the fastest version.

**Hint:** In the stored results, click ☆ in the row of the program SUM-scalar: it becomes the reference, and the column **Speedup** gives the speedup of each version over it.

**Show me:** The column Speedup is marked: read the largest value.

---

## Card 15 — Two limits of performance

*id: `summary` · step*

The same original loop shows two limits of performance, depending on the transformations that the compiler is asked to do:

• **Latency**: one chain of additions (programs SUM-scalar, SUM-simd).  
• **Throughput** of the execution ports: several chains (programs SUM-scalar4, SUM-simd4).

Breaking the dependence (×4) and vectorizing (×4) multiply: up to ×16 (almost ×15 here).

So far the data always arrived in time: now we will analyze the effect of a realistic memory hierarchy.

*Buttons:* Memory hierarchy: the cache · In depth: the real time of the program SUM-scalar

---

## Card 15a — In depth: the real time of the program SUM-scalar

*id: `real-time` · step*

The program SUM-scalar was run on a real **Intel Core i5-12400** (a Golden Cove core) with N = 1,000, calling my_sum **Rep = 100,000,000 times** (10^11 sums):

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Per sum: **1.86 cycles** and 4.02 instructions. And one mispredicted branch per call: the exit of the loop (the predictor guesses *go back* also the last time).

**1.86 is below the latency bound of 2 cycles!** How can it be? We will help you find the explanation by yourself. The next cards simulate it in RVCAT with **N = 20 and Rep = 2** (Rep: calls of my_sum), already set in the Program panel.

---

## Card 15b — Two calls in the timeline

*id: `calls-detailed` · step*

The **Timeline** shows the program SUM-scalar with **N = 20 and Rep = 2**: two calls of 20 iterations. One call takes 48 cycles; the two calls, **83 cycles**: the second one adds 35.

Explore it: scroll down to the end of the first call. Its last *if c go back* is **mispredicted**: the processor goes on along the **wrong path**, one more iteration of the loop, whose instructions enter the execution engine. When the branch executes, they are **squashed** (x), and the processor waits the **branch penalty** (10 cycles) before dispatching the first instructions of the next call.

The branch only needs *i*, computed very soon, so it executes long before the last additions of sum. That is why the second call starts before the chain of the first one ends, but 10 cycles later than it could.

*While exploring:* Scroll down (wheel, or Page Down) to the end of the first call: the last *if c go back*, the instructions of the wrong path (x) and the first instructions of the second call. Click a cell, or an instruction (the first column), to pin it and read its details; the minimap (the strip at the right) shows the whole timeline: click it to go there. When you are done, close this window and click ✔ Continue.

---

## Card 15c — Without the branch penalty

*id: `calls-no-penalty` · step*

The same two calls with a **branch penalty of 0 cycles**: they take **73 cycles** instead of 83. The second call adds only 25 cycles: its chain of additions runs at the same time as the end of the chain of the first call, in the other adder.

Explore it and compare the end of the first call with the previous card.

*While exploring:* Branch penalty 0: scroll down to the end of the first call and compare it with the previous card. When you are done, close this window and click ✔ Continue.

---

## Card 15d — The compact view of the timeline

*id: `calls-compact` · step*

The **compact** view of the timeline shows many more iterations: no letters, only colours (dark grey: execution; a thin line: the rest of the life of the instruction). It shows the instructions ticked in the Program panel: here all of them.

Here N = 100, Rep = 2 and a branch penalty of 0: the compact view simulates up to 600 instructions (120 iterations), enough to see the end of the first call and the beginning of the second one.

The first addition of the second call starts in cycle **191**, while the last addition of the first call starts in cycle **204**.

Explore it: find where the additions of the second call start while those of the first call have not finished.

*While exploring:* Compact view: find where the additions of the second call start while those of the first call have not finished. The second call starts at iteration 100: click near the bottom of the minimap (the strip at the right). When you are done, close this window and click ✔ Continue.

---

## Card 15e — Why 1.86 cycles per sum

*id: `calls-end` · step*

The calls overlap only while the end of one call and the beginning of the next one fit together in the **ROB**. The processor GC-base has 64 entries: about 12 iterations of 5 instructions. With N = 1,000 a call takes about 2,000 cycles, and the overlap saves less than 20: RVCAT gives **2.00** cycles per sum, with any branch penalty.

The real core has a ROB of **512 entries**, and its loop has 4 x86 instructions: more than 100 iterations fit in it. The next call starts some 140 cycles before the previous one ends, and the time per sum falls to **1.86**.

The processor is back to its configuration, with N = 1,000 and Rep = 1.

---

## Card 16 — Memory hierarchy: the cache

*id: `cache-intro` · step*

So far every LOAD got its data with the latency of its instruction, as if the data were always close to the processor. Now the data come from the **main memory** (MM), through a **cache**:

ExecutionportsLOADL1 cacheblocksFill buffersMainmemory(MM)latency
1. LOAD: its block?
1. hit: data
1. miss
1. request
1. block
1.
1. block installed

data to the waiting LOADs

• The memory is divided into **blocks** of the same size (64 bytes, 8 doubles, is a usual size; RVCAT lets you configure it), and the **L1 cache** keeps a copy of some of them. A LOAD whose block is in the cache (**hit**) gets its data with the latency of its instruction.  
• A LOAD whose block is not in the cache (**miss**) needs a **fill buffer**, which requests the block to MM and waits for it: the latency of MM and the time of the transfer. When the block arrives, it is installed in a line of the cache, and the LOADs that wait for it receive their data.  
• A miss to a block already requested waits in the same fill buffer. When all the fill buffers are busy, a new miss waits for a free one: the fill buffers limit how many blocks can be on the way at the same time.

The programs of this lesson have no STOREs: the write buffers and the store buffer of RVCAT have no effect on them.

---

## Card 17 — A cache of 4 lines, in order

*id: `cache-setup` · step*

The processor now has a **cache of 4 lines**, each one with a memory block of 32 bytes (4 doubles): 128 bytes, room for **16 elements** of V. A miss brings its block from MM in 12 cycles. Look at the **Memory** box of the Processor panel.

And the **ROB has 1 entry**: an instruction is dispatched only when the previous one has retired. The execution is **in order and without overlap**: each miss adds the time to bring its block from MM.

V has N = 16 elements (128 bytes, 4 blocks), and my_sum is called once (Rep = 1). The cache starts empty.

---

## Question 18 — Cold misses

*id: `q-cold` · question · numbers*

The program SUM-scalar with N = 16 and Rep = 1 (already set). **First answer**: how many **misses** are there, and what is the time per sum? Think: how many consecutive accesses to V go to the same block? And, with ROB = 1, how long does each instruction take?

Then **check it** by simulating (**Run Simulation**): the misses are **Primary Misses**, and the time per sum is **Cycles/iter**.

**1. Misses** — Right answer: 4 misses (tolerance 0)
- *If right:* Right: V occupies 4 blocks, and the first access to each block misses: **cold misses**, because the cache starts empty. The next 3 accesses to the block hit.
- *If wrong:* Simulate, and read Primary Misses in the Simulation panel.

**2. Time per sum** — Right answer: 23.06 cycles/sum (tolerance 0.07)
- *If right:* Right. With ROB = 1, each instruction takes its latency plus 2 cycles (its dispatch D and its write W; the next one is dispatched in the cycle of its retire R): the LOAD 5 + 2 = 7, the addition 2 + 2 = 4, and the other three 1 + 2 = 3 each: 20 cycles per iteration when the LOAD hits. A miss adds 12 cycles, once every 4 iterations: 20 + 12 / 4 = 23.
- *If wrong:* With ROB = 1, each instruction takes its latency plus 2 cycles; a miss adds 12 cycles. Simulate and read Cycles/iter.

**Hint:** A block holds 4 doubles: only the first access to each block misses. With ROB = 1, each instruction takes its latency + 2 cycles, one after another.

**Show me:** Misses: 16 elements ÷ 4 per block. Time of an iteration that hits: (5 + 2) + (2 + 2) + 3 × (1 + 2); a miss adds 12 cycles, once every 4 iterations.

---

## Card 19 — Misses in the timeline

*id: `cache-timeline` · step*

The **Timeline** shows the whole execution: 16 iterations. With ROB = 1 there is only one instruction in flight: each one starts when the previous one retires.

The LOAD *t0 = V[i]* of iteration 0 **misses**: after its 5 cycles of access, **m** (its block comes from memory), 12 cycles more. The LOADs of iterations 1, 2 and 3 **hit**: their elements are in the same block, already in the cache. Iteration 4 reads a new block and misses again.

Unfold the rows of the memory: click **▸ Memory**, and then **▸ Cache** and **▸ Fill**. You will see the use of the bus to MM (**MM**), the lines of the cache (**C0** to **C3**) and the fill buffers (**F0**, **F1**). (The rows of the write buffers and of the store buffer are not shown: there are no STOREs.)

*While exploring:* Unfold **▸ Memory**, **▸ Cache** and **▸ Fill**. Click the cells **m** of a LOAD that misses, and the cells of the rows **MM**, **C0** and **F0** in the same cycles, to read their details. The arrow keys (← → ↑ ↓) move along the timeline. When you are done, close this window and click ✔ Continue.

---

## Question 20 — Calling it again

*id: `q-reuse` · question · numbers*

Now my_sum is called **twice** with the same vector (N = 16 and Rep = 2, already set). How many misses does the **second call** have, and what is the time per sum, **on average over the two calls** (the cycles of both calls divided by their 32 sums)? Answer, and then check it by simulating (**Misses per call**: next, and **Cycles/iter**).

**1. Misses of the 2nd call** — Right answer: 0 misses (tolerance 0)
- *If right:* Right: the 4 blocks of V fit in the cache, so the second call finds all of them: only hits. The data are **reused**.
- *If wrong:* Simulate, and read Misses per call (1st · next) in the Simulation panel.

**2. Time per sum (average)** — Right answer: 21.66 cycles/sum (tolerance 0.17)
- *If right:* Right: the 4 misses of the first call are now shared by 32 sums: 20 + 4 × 12 / 32 = 21.5. The simulation gives a bit more, 21.81: the exit of the first call is a mispredicted branch (10 cycles, 10 / 32 = 0.31 per sum).
- *If wrong:* Read Cycles/iter in the Simulation panel.

**Hint:** Do the 4 blocks of V fit in the cache of 4 lines? Then the second call finds them there. The time per sum is the average of the 32 sums of the two calls.

**Show me:** Cycles of the two calls: 32 sums × 20 cycles + the misses of the first call × 12 cycles; divide by 32. (The simulation adds a little: the exit of the first call is a mispredicted branch.)

---

## Question 21 — Twice the cache

*id: `q-capacity` · question · numbers*

Now V has **N = 32** elements: 256 bytes, 8 blocks, twice the cache. my_sum is still called twice (Rep = 2). How many misses does each call have, and what is the time per sum on average over the two calls? Answer, and then check it by simulating.

**1. Misses of the 1st call** — Right answer: 8 misses (tolerance 0)
- *If right:* Right: 8 blocks, 8 cold misses.
- *If wrong:* Read Misses per call (1st) in the Simulation panel.

**2. Misses of the 2nd call** — Right answer: 8 misses (tolerance 0)
- *If right:* Right: when the first call reads V[16], the cache is full, and the block used longest ago (V[0..3]) is replaced; and so on, so that at the end the cache keeps the second half of V. The second call starts with V[0], which is no longer there, and again every block misses: **capacity misses**, the cache is too small for the data that are reused.
- *If wrong:* Read Misses per call (next) in the Simulation panel.

**3. Time per sum (average)** — Right answer: 23.08 cycles/sum (tolerance 0.09)
- *If right:* Right: 23, as one call with cold misses: calling it again does not help. The simulation gives 23.16: the mispredicted exit of the first call adds 10 / 64 = 0.16 per sum.
- *If wrong:* Read Cycles/iter in the Simulation panel.

**Hint:** V has now 8 blocks, and the cache has 4 lines: when the first call ends, which blocks are in the cache (the one used longest ago is replaced)? Does the second call find V[0..3]?

**Show me:** The simulation is done: the values are marked in the Simulation panel.

---

## Question 22 — The program SUM-simd with the cache

*id: `q-cache-simd` · question · numbers*

Now the program **SUM-simd**, with N = 16 and Rep = 1 (already set). Each vector LOAD reads 4 doubles: 32 bytes, a whole block. How many misses are there, and what is the time per sum (**Cycles/Alg Oper**)? Answer, and then check it by simulating.

You can count the cycles of an iteration in the Timeline, and deduce the time per sum.

**1. Misses** — Right answer: 4 misses (tolerance 0)
- *If right:* Right: the same 4 blocks, the same 4 cold misses. But now **every LOAD misses**: there is one LOAD per block.
- *If wrong:* Simulate, and read Primary Misses in the Simulation panel.

**2. Time per sum** — Right answer: 8.28 cycles/sum (tolerance 0.05)
- *If right:* Right: in order, an iteration takes (6 + 2) + (2 + 2) + 3 × 3 = 21 cycles without the miss, and 33 with it, for 4 sums: 33 / 4 = 8.25 (the simulation, 8.31: one cycle more at the end). The miss adds the same per sum as in the program SUM-scalar (12 / 4 = 3 cycles), but the rest is 4 times faster.
- *If wrong:* Read Cycles/Alg Oper in the Simulation panel (S = 4).

**Hint:** Each vector LOAD reads a whole block: how many LOADs miss? In order, an iteration takes the latency + 2 cycles of each of its 5 instructions (the vector LOAD: 6 cycles), and 12 more if it misses; it adds 4 elements.

**Show me:** An iteration: (6 + 2) + (2 + 2) + 3 × (1 + 2) cycles, + 12 for its miss; divide by 4. You can also count the cycles of an iteration in the Timeline.

---

## Card 23 — Cold and capacity misses

*id: `cache-summary` · step*

Executed in order, each miss adds the time to bring its block from MM (12 cycles here):

• **Cold misses**: the first access to each block (1 of every 4 LOADs in the program SUM-scalar; every LOAD in the program SUM-simd).  
• **Reuse**: when the data fit in the cache (N ≤ 16 here), calling the function again finds them there: only hits.  
• **Capacity misses**: when the data do not fit (N = 32), their blocks are replaced before they are used again, and every call misses as much as the first one.

Vectorizing does not change the misses per sum (3 cycles per sum here), but it makes the rest faster, so the misses weigh more: the program SUM-simd goes from 5.3 to 8.3 cycles per sum (+56%), the program SUM-scalar from 20 to 23 (+15%).

---

## Card 24 — Back to out-of-order execution

*id: `ooo-intro` · step*

The processor is the processor **GC-base** again, with its ROB of **64 entries**, and the cache of 4 lines (blocks of 32 bytes). The program SUM-scalar with **N = 1,000** and Rep = 1, as at the beginning of the lesson.

Remember:  
• Without misses, the program SUM-scalar takes **2 cycles per sum**: each addition waits for the previous one (the cyclic dependence sum → sum).  
• One LOAD of every 4 misses (one per block), and a miss adds at least **12 cycles** to its LOAD.

But now the execution is not in order: which instructions have to wait for a miss?

---

## Question 25 — Predict the time per sum

*id: `q-ooo-predict` · question · numbers*

Before simulating: what time per sum do you expect for the program SUM-scalar with the processor GC-base and this cache? Model how the misses will affect it.

It is a prediction: the next cards check it.

*Prediction only (checked in the next card)*

**1. Time per sum** — Right answer: 2.02 cycles/sum (tolerance 0.05)

*When saved:* Prediction saved. Continue to check it.

---

## Question 26 — The simulation

*id: `q-ooo-result` · question · numbers*

Simulate it (**Run Simulation**) and compare the result with your prediction. What time per sum (**Cycles/iter**) do you obtain, and how many **Primary Misses** and **Secondary Misses**?

**1. Time per sum** — Right answer: 2.02 cycles/sum (tolerance 0.02)
- *If right:* Right: 2.02, almost the 2 cycles per sum without misses. The misses are **hidden**: the next cards show how.
- *If wrong:* Simulate, and read Cycles/iter in the Simulation panel.

**2. Primary misses** — Right answer: 250 misses (tolerance 0)
- *If right:* Right: V has 1,000 × 8 = 8,000 bytes, 250 blocks: one primary miss per block, which brings it from MM.
- *If wrong:* Read Primary Misses in the Simulation panel.

**3. Secondary misses** — Right answer: 750 misses (tolerance 0)
- *If right:* Right: the LOADs of the other 3 elements of each block execute while the block is still arriving: they wait for the same fill buffer (secondary misses), without a new request to MM.
- *If wrong:* Read Secondary Misses in the Simulation panel.

**Hint:** Click **Run Simulation**, and read **Cycles/iter**, **Primary Misses** and **Secondary Misses** in the Simulation panel.

**Show me:** The simulation is done: the values are marked in the Simulation panel.

---

## Card 27 — Where did the misses go?

*id: `ooo-timeline` · step*

The **Timeline** shows the first 40 iterations. Explore it with these questions:

• Go down to iteration 20 or so (Page Down), past the first iterations, and find a LOAD *t0 = V[i]* that misses (**m**). When does its data arrive (**W**), and when does the addition of the same iteration execute (**E**)?  
• What does that addition wait for (**·**): its LOAD, or the previous addition?  
• How many iterations are in flight at the same time?

*While exploring:* Around iteration 20 (Page Down), click the cell **W** of a LOAD that misses, and then a cell **·** of the addition of the same iteration: the arrows and the panel of details show what it waits for. Use the arrow keys to move along the row. When you are done, close this window and click ✔ Continue.

---

## Question 28 — What limits the time

*id: `q-ooo-why` · question · single*

With the processor GC-base and this cache, what limits the time per sum of the program SUM-scalar?

- **The misses of the cache: each addition waits for the data of its LOAD** — *❌ Wrong*
  - No: look at the addition of an iteration whose LOAD misses: its data arrive (W) before the addition can execute.
- **The chain of additions sum → sum: the LOADs execute several iterations ahead, and their misses end before the additions need their data** — *✅ Right*
  - Yes: each addition waits for the previous one, not for its LOAD. Out of order, the LOADs of the next iterations are dispatched and executed early, and the 12 cycles of a miss fit in that slack.
- **The fill buffers: only 2 blocks can be on the way at the same time** — *❌ Wrong*
  - No: a block every 4 iterations, that is, every 8 cycles, and it takes less than 20 cycles to arrive: 2 fill buffers are enough.

**Hint:** In the timeline, around iteration 20, point at a cell · of an addition *sum = sum + t0*: the line above the timeline says what it waits for.

**Show me:** Compare, in the same iteration, the W of the LOAD that misses with the first E of its addition: does the data arrive before the addition could execute? Which instruction does the addition wait for?

---

## Card 29 — The program SUM-simd with the cache

*id: `simd-intro` · step*

Now the program **SUM-simd**, with the same processor, the same cache and N = 1,000. Without misses it takes **0.51 cycles per sum**: one vector addition of 4 doubles every 2 cycles.

Each vector LOAD reads 4 doubles, 32 bytes: a whole block. So **every LOAD misses**, and the computation needs a new block every 2 cycles.

Can the out-of-order execution hide the misses again?

---

## Question 30 — Predict the time per sum

*id: `q-simd-predict` · question · numbers*

Before simulating: what time per sum do you expect for the program SUM-simd with the processor GC-base and this cache?

It is a prediction: the next card checks it.

*Prediction only (checked in the next card)*

**1. Time per sum** — Right answer: 1.51 cycles/sum (tolerance 0.05)

*When saved:* Prediction saved. Continue to check it.

---

## Question 31 — The simulation of the program SUM-simd

*id: `q-simd-result` · question · numbers*

Simulate it (**Run Simulation**) and compare the result with your prediction. What time per sum (**Cycles/Alg Oper**) do you obtain, and how many **Primary Misses** and **Secondary Misses**?

**1. Time per sum** — Right answer: 1.51 cycles/sum (tolerance 0.02)
- *If right:* Right: 1.51, three times the 0.51 without misses. This time the misses are **not hidden**.
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**2. Primary misses** — Right answer: 250 misses (tolerance 0)
- *If right:* Right: the same 250 blocks of V.
- *If wrong:* Simulate, and read Primary Misses in the Simulation panel.

**3. Secondary misses** — Right answer: 0 misses (tolerance 0)
- *If right:* Right: each LOAD reads a whole block, so no other LOAD waits for it.
- *If wrong:* Simulate, and read Secondary Misses in the Simulation panel.

**Hint:** Click **Run Simulation**, and read **Cycles/Alg Oper**, **Primary Misses** and **Secondary Misses** in the Simulation panel.

**Show me:** The simulation is done: the values are marked in the Simulation panel.

---

## Card 32 — The blocks do not arrive in time

*id: `simd-timeline` · step*

Explore the **Timeline**. Unfold **▸ Memory** and then **▸ Fill**, and look at the fill buffers **F0** and **F1** and at the LOADs:

• How long is a fill buffer busy with each block?  
• What do the LOADs wait for before their miss can go to MM (**f**)?  
• Then, how often can a new block arrive?

*While exploring:* Unfold **▸ Memory** and **▸ Fill**. Click a cell of **F0** and a cell **f** of a LOAD to read their details; the arrow keys move along the row. When you are done, close this window and click ✔ Continue.

---

## Question 33 — The rate of arrival of the blocks

*id: `q-simd-rate` · question · numbers*

Each fill buffer is busy some **12 cycles** with each block, and there are **2**. How many cycles per iteration does the arrival of the blocks allow (one block per iteration), and how many cycles per sum?

**1. Time per iteration** — Right answer: 6 cycles/iteration (tolerance 0.1)
- *If right:* Right: 2 blocks on the way every 12 cycles: a block arrives every 12 / 2 = 6 cycles, and each iteration needs one.
- *If wrong:* Blocks on the way at the same time ÷ time of each block = blocks per cycle.

**2. Time per sum** — Right answer: 1.5 cycles/sum (tolerance 0.02)
- *If right:* Right: 6 / 4 = 1.5 cycles per sum (the simulation: 1.51). The limit is the rate of arrival of the data, not the additions (2 cycles per iteration).
- *If wrong:* Each iteration adds 4 elements.

**Hint:** Blocks on the way at the same time ÷ cycles that each block keeps its fill buffer = blocks per cycle. Each iteration needs one block, and adds 4 elements.

**Show me:** 2 fill buffers, 12 cycles each: a block every 12 ÷ 2 cycles, that is, an iteration every 12 ÷ 2 cycles; per sum, divide by 4.

---

## Question 34 — More fill buffers

*id: `q-simd-fill` · question · numbers*

Increase the number of **fill buffers** (click the **Memory** box of the Processor panel, and then *Configure the cache…*) and simulate. What time per sum do you obtain with 3 and with 4 fill buffers?

**1. 3 fill buffers** — Right answer: 1.02 cycles/sum (tolerance 0.02)
- *If right:* Right: a block every 12 / 3 = 4 cycles: 4 / 4 = 1 cycle per sum.
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**2. 4 fill buffers** — Right answer: 0.83 cycles/sum (tolerance 0.02)
- *If right:* Right: a block every 12 / 4 = 3 cycles would give 0.75; the simulation gives 0.83: another resource limits the blocks on the way. (The cache has 4 lines, and it cannot have more fill buffers than lines.)
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**Hint:** Click the **Memory** box of the Processor panel, then **Configure the cache…**; change **Fill buffers** to 3, apply, and simulate. Then the same with 4.

**Show me:** The processor has now 3 fill buffers and the simulation is done: read Cycles/Alg Oper. Then change it to 4 and simulate again.

---

## Card 35 — The lines of the cache

*id: `lines-intro` · step*

With 4 fill buffers the program SUM-simd takes 0.83 cycles per sum, not 0.75. A miss needs also a **line of the cache**, where its block is written when it arrives: the line is busy (**r**) while the block is on the way. For this reason a cache cannot have more fill buffers than lines: they could never be used.

The processor has now **4 fill buffers** and **4 cache lines**. Explore the **Timeline**: unfold **▸ Memory**, **▸ Cache** and **▸ Fill**.

• How many fill buffers are busy, and how many lines are receiving a block?  
• What do the LOADs wait for (**f**): a fill buffer or a line?  
• How often does a fill buffer receive a new block? And a line?

*While exploring:* Unfold **▸ Memory**, **▸ Cache** and **▸ Fill**. Click a cell **f** of a LOAD, and the cells of a line (**C0**) while it receives its block, to read their details; the arrow keys move along the row. When you are done, close this window and click ✔ Continue.

---

## Question 36 — Blocks on the way and lines

*id: `q-lines-rate` · question · numbers*

Each line receives a block for **12 cycles** and gets the next one a cycle later: a block every 13 cycles (a fill buffer, every 12 cycles). With **4 lines**, how many cycles per iteration does the arrival of the blocks allow (one block per iteration), and how many cycles per sum?

**1. Time per iteration** — Right answer: 3.27 cycles/iteration (tolerance 0.06)
- *If right:* Right: 4 lines, each one a block every 13 cycles: a block every 13 / 4 = 3.25 cycles.
- *If wrong:* Lines ÷ cycles per block of each line = blocks per cycle.

**2. Time per sum** — Right answer: 0.82 cycles/sum (tolerance 0.02)
- *If right:* Right: 3.25 / 4 = 0.81 cycles per sum (the simulation: 0.83). With 4 fill buffers and 4 lines, the lines limit the blocks on the way a little more than the fill buffers.
- *If wrong:* Each iteration adds 4 elements.

**Hint:** As with the fill buffers: lines that receive a block at the same time ÷ cycles per block of each line = blocks per cycle.

**Show me:** 4 lines, a block every 13 cycles each: a block every 13 ÷ 4 cycles, that is, an iteration every 13 ÷ 4 cycles; per sum, divide by 4.

---

## Question 37 — More lines and fill buffers

*id: `q-lines-more` · question · numbers*

Increase at the same time the number of **cache lines** and of **fill buffers** (click the **Memory** box of the Processor panel, and then *Configure the cache…*) and simulate. What time per sum do you obtain with 5, 6 and 7 lines (and as many fill buffers)?

**1. 5 lines** — Right answer: 0.67 cycles/sum (tolerance 0.02)
- *If right:* Right: 13 / 5 = 2.6 cycles per block: 0.65 per sum (the simulation: 0.67).
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**2. 6 lines** — Right answer: 0.56 cycles/sum (tolerance 0.02)
- *If right:* Right: 13 / 6 = 2.2 cycles per block: 0.54 per sum (the simulation: 0.56).
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**3. 7 lines** — Right answer: 0.52 cycles/sum (tolerance 0.02)
- *If right:* Right: 13 / 7 = 1.9 cycles per block, less than the 2 cycles of each vector addition: the data arrive in time, and the chain of additions is the limit again (0.52, as without misses).
- *If wrong:* Simulate, and read Cycles/Alg Oper in the Simulation panel.

**Hint:** Click the **Memory** box, then **Configure the cache…**; change the cache lines and the fill buffers to 5, apply, and simulate. Then 6 and 7.

**Show me:** The cache has now 5 lines and 5 fill buffers, and the simulation is done: read Cycles/Alg Oper. Then 6 and 7.

---

## Card 38 — Out of order: hiding the misses

*id: `ooo-summary` · step*

While a LOAD waits for its block, the processor goes on dispatching and executing the next iterations: up to 64 instructions in the ROB. In the program SUM-scalar the LOADs run ahead of the additions, and a miss ends before its addition needs its data: **the latency of the misses is hidden**, and the chain of additions (2 cycles per sum) is still the limit. With a smaller ROB the slack is shorter: with 32 entries, 2.9 cycles per sum; with 16, 5.5.

But hiding the latency is not enough when the data are needed faster than they arrive. The program SUM-simd needs a block every 2 cycles, and each fill buffer brings one every 12 cycles: with 2 fill buffers, a block every 6 cycles (1.51 cycles per sum instead of 0.51). **More blocks on the way at the same time** (more fill buffers) bring the data faster. A miss needs also a line of the cache while its block arrives: the blocks on the way are limited by the fill buffers **and** by the lines. With 7 fill buffers and 7 lines, the program SUM-simd takes 0.52 cycles per sum, as without misses.

---

## Card 39 — Hardware prefetching

*id: `pf-intro` · step*

With a ROB of 64 entries, the out-of-order execution hides the misses of the program SUM-scalar. Now the processor has a **ROB of 16 entries**: the slack is too short to hide them.

Real processors have another help: a **prefetcher**, a hardware unit that sees that a LOAD walks through a vector and requests its next blocks before the LOAD needs them. RVCAT models a simple one: when a LOAD accesses block B, it also requests block **B + D** (D: the **prefetch distance**, in blocks; 0: no prefetching).

A prefetch uses a fill buffer and a line of the cache, like a miss; if none is free, it is dropped. Look at the **Memory** box of the Processor panel (a click on it explains the cache).

---

## Question 40 — Without prefetching

*id: `q-pf-base` · question · numbers*

First without prefetching (D = 0): simulate the program SUM-scalar with the ROB of 16 entries. What time per sum (**Cycles/iter**) do you obtain?

**1. Time per sum** — Right answer: 5.51 cycles/sum (tolerance 0.03)
- *If right:* Right: 5.51, almost 3 times the 2.02 with the ROB of 64: with 16 entries, the LOADs cannot run far enough ahead to hide the 12 cycles of the misses.
- *If wrong:* Simulate, and read Cycles/iter in the Simulation panel.

**Hint:** Click **Run Simulation**, and read **Cycles/iter** (program SUM-scalar: one sum per iteration).

**Show me:** The simulation is done: the value is marked in the Simulation panel.

---

## Question 41 — How far ahead?

*id: `q-pf-distance` · question · numbers*

A prefetch is useful if its block arrives before the LOAD needs it. A block holds 4 elements, and the program SUM-scalar adds one element every 2 cycles; a block takes 12 cycles to arrive from MM.

What is the **smallest prefetch distance D** (in blocks) that brings the blocks in time?

**1. Distance D** — Right answer: 2 blocks (tolerance 0)
- *If right:* Right: the loop uses a block every 4 × 2 = 8 cycles. Requested D blocks ahead, a block has D × 8 cycles to arrive: D × 8 ≥ 12, so D = 2.
- *If wrong:* How many cycles does the loop take to use a whole block? How many blocks ahead must the prefetch go to cover 12 cycles?

**Hint:** Compute the cycles that the loop takes to use one block (4 elements, 2 cycles each). A prefetch D blocks ahead has D times those cycles to arrive.

**Show me:** A block lasts 4 × 2 cycles in the loop. Find the smallest D with D × (cycles of a block) ≥ 12.

---

## Question 42 — Try the distances

*id: `q-pf-sim` · question · numbers*

Change the **prefetch distance** (click the **Memory** box of the Processor panel, then *Configure the cache…*) to 1, 2 and 3, and simulate each one. What time per sum do you obtain? Look also at the **Prefetches** of the Simulation panel.

**1. D = 1** — Right answer: 2.77 cycles/sum (tolerance 0.03)
- *If right:* Right: half of the prefetches are late (the LOAD waits for the block on the way): D = 1 covers only 8 of the 12 cycles.
- *If wrong:* Simulate, and read Cycles/iter in the Simulation panel.

**2. D = 2** — Right answer: 2.53 cycles/sum (tolerance 0.03)
- *If right:* Right: almost all the prefetches are useful, and the time falls from 5.51 to 2.53, close to the 2.02 of the ROB of 64.
- *If wrong:* Simulate, and read Cycles/iter in the Simulation panel.

**3. D = 3** — Right answer: 5.51 cycles/sum (tolerance 0.03)
- *If right:* Right: back to 5.51, and no prefetch is used. With D = 3 the cache would need the blocks B to B + 3 and the one arriving: 5 lines, and it has 4. Each prefetch replaces a block brought before it is used: the prefetches **pollute** the cache.
- *If wrong:* Simulate, and read Cycles/iter in the Simulation panel.

**Hint:** Click the **Memory** box, then **Configure the cache…**; change the prefetch distance, apply, and simulate. Read **Cycles/iter** each time.

**Show me:** The processor has now D = 1 and the simulation is done: read Cycles/iter and the Prefetches. Then D = 2 and D = 3.

---

## Card 43 — The prefetches in the timeline

*id: `pf-timeline` · step*

The **Timeline** shows the program SUM-scalar with D = 2. Unfold **▸ Memory**, **▸ Cache** and **▸ Fill**:

• In the row **MM**, **P** is a block read by a prefetch; in the lines of the cache, **p** is a prefetched block arriving, and **P** a block that has arrived and waits to be used.  
• The LOADs of the first blocks still miss (! and :). Which is the first iteration whose LOAD hits? From then on, do the LOADs wait for the memory?

*While exploring:* Unfold **▸ Memory**, **▸ Cache** and **▸ Fill**. Click a cell **P** of MM and a cell **P** of a line to read their details; the arrow keys move along the row. When you are done, close this window and click ✔ Continue.

---

## Question 44 — And the program SUM-simd?

*id: `q-pf-simd` · question · single*

The program SUM-simd, with the ROB of 64 entries and 2 fill buffers, took 1.51 cycles per sum. The processor has now a prefetch distance D = 2: simulate it. Does prefetching help? Why?

- **Yes: the blocks arrive earlier, and the time per sum falls** — *❌ Wrong*
  - No: simulate it: the time is still 1.51, and the Simulation panel shows that almost all the prefetches are dropped.
- **No: the 2 fill buffers are always busy, so the prefetches are dropped; the limit is the blocks on the way at the same time, not the latency** — *✅ Right*
  - Yes: a prefetch uses the same resources as a miss. When the fill buffers are the limit, prefetching cannot bring more blocks per cycle.
- **No: the prefetcher only follows scalar LOADs** — *❌ Wrong*
  - No: it follows any LOAD that walks through a vector, also the vector LOADs.

**Hint:** Simulate it, and look at the **Prefetches** of the Simulation panel: how many are issued, and how many dropped? Why is a prefetch dropped?

**Show me:** The simulation is done: compare Cycles/Alg Oper with 1.51, and read the Prefetches.

---

## Card 45 — Prefetching: in time, and with resources

*id: `pf-summary` · step*

A prefetcher brings the blocks of a vector before the LOADs need them: it **hides the latency of the misses without a large ROB** (program SUM-scalar with a ROB of 16: from 5.51 to 2.53 cycles per sum).

• **Distance**: the block must arrive in time, D × (cycles to use a block) ≥ latency of MM. Too short, the prefetches are late; too long, they need more lines, and they replace blocks before they are used (pollution).  
• **Resources**: a prefetch uses a fill buffer, a line and the bus to MM, like a miss. When those resources are the limit (program SUM-simd with 2 fill buffers), prefetching does not help.

# Castellano: Lección 7. La cache y la suma de un vector

Cuatro versiones de un bucle que suma los elementos de un vector (escalar, SIMD y desenrollado con varios acumuladores) en un procesador como el núcleo Golden Cove: latencia y throughput.

*Texto de la lección `L7-cache` (v28). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 7. La cache y la suma de un vector

*id: `welcome` · step*

Esta lección analiza cómo afecta la **memoria cache** al rendimiento de un bucle muy sencillo: la función **my_sum** suma los N elementos de un vector V de doubles.

El mismo código C, compilado con opciones distintas, da **cuatro bucles distintos** de instrucciones máquina: los cuatro programas de esta lección, que tienen comportamientos de rendimiento distintos.

*Para seguir:* Haz clic en ▸ C, encima de la tabla, para ver el código C

---

## Tarjeta 2 — Cuatro compilaciones del mismo bucle

*id: `compile` · step*

Las cuatro versiones se diferencian en dos transformaciones que puede hacer el compilador:

• **Vectorización** (SIMD): una instrucción procesa 4 doubles a la vez, en un registro de 256 bits (AVX2, activado por *-march=native*). *-fno-tree-vectorize* la desactiva.  
• **Desenrollado con varios acumuladores**: *-funroll-loops* (como máximo 4 veces) y *-fvariable-expansion-in-unroller* dividen sum en 4 sumas parciales (sum0 a sum3), que se suman después del bucle.

*-Ofast* permite al compilador cambiar el orden de las sumas en coma flotante: las dos transformaciones lo necesitan.

| Programa | SIMD | Acumuladores | Elementos por iteración (S) |
|---|---|---|---|
| **SUM-scalar** | no | 1 | 1 |
| **SUM-simd** | 4 doubles | 1 (vector) | 4 |
| **SUM-scalar4** | no | 4 | 4 |
| **SUM-simd4** | 4 doubles | 4 (vectores) | 16 |

Las tarjetas siguientes muestran el código máquina (x86-64) de cada bucle y su programa de RVCAT.

---

## Tarjeta 3 — SUM-scalar

*id: `p-scalar` · step*

*gcc -Ofast -fno-tree-vectorize -fno-unroll-loops -march=native*: ni vectorizado ni desenrollado.

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]   (load + add)
    add    $0x8,%rdx                # i = i + 1          (8 bytes)
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

x86-64 puede sumar un operando leído de memoria: *vaddsd* es un **load** y una **suma**, dos filas de RVCAT. El programa de RVCAT tiene **5 instrucciones** y suma **1 elemento** por iteración (S = 1), con un solo acumulador sum: cada suma depende de la anterior.

---

## Tarjeta 4 — SUM-simd

*id: `p-simd` · step*

*gcc -Ofast -march=native*: el bucle está **vectorizado**. *vaddpd* sobre un registro de 256 bits (ymm) suma **4 doubles** a la vez.

110: vaddpd (%rax),%ymm0,%ymm0       # sum[0:3] = sum[0:3] + V[i:i+3]  (load + add)
     add    $0x20,%rax               # i = i + 4        (32 bytes)
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

Programa de RVCAT: un load vectorial de 4 doubles, una suma vectorial y el control del bucle: **5 instrucciones**, **4 elementos** por iteración (S = 4). El acumulador sum[0:3] guarda 4 sumas parciales (una por lane), que se suman después del bucle.

---

## Tarjeta 5 — SUM-scalar4

*id: `p-scalar4` · step*

Desenrollado 4 veces, con **4 acumuladores** (sum0 a sum3, expansión de variables), y sin vectorizar.

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4        (32 bytes)
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

Programa de RVCAT: **11 instrucciones**, **4 elementos** por iteración (S = 4) y **4 cadenas de sumas independientes** en lugar de una.

---

## Tarjeta 6 — SUM-simd4

*id: `p-simd4` · step*

Vectorizado y desenrollado 4 veces, con **4 acumuladores vectoriales** de 4 doubles cada uno.

1ec: vaddpd (%r11),%ymm1,%ymm1           # sum0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # sum1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16       (+128 bytes)
     vaddpd -0x40(%r11),%ymm2,%ymm2      # sum2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # sum3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

Programa de RVCAT: **11 instrucciones**, **16 elementos** por iteración (S = 16). Cada iteración lee 16 × 8 = **128 bytes** de V. N = 1.000 no es múltiplo de 16: RVCAT lo redondea a la baja a 992 (62 iteraciones); el programa real suma los 8 últimos elementos de V después del bucle, junto a las 16 sumas acumuladas.

---

## Tarjeta 7 — Métricas por suma

*id: `metrics` · step*

Los cuatro programas hacen el mismo trabajo con bucles distintos, así que los comparamos **por suma** (un elemento de V, una operación algorítmica). Para los bucles con S > 1, la simulación mostrará **Cycles/Alg Oper** (ciclos por suma) e **Instr/Alg Oper** (instrucciones por suma), además del IPC. En el programa SUM-scalar (S = 1), una iteración es una suma: **Cycles/iter** ya es el tiempo por suma.

RVCAT simula **una llamada** a la función my_sum (Rep = 1).

---

## Pregunta 8 — Predice las cotas

*id: `q-predict` · question · numbers*

Pulsa **perf** en el panel del programa: la tabla muestra la **latencia** y los **puertos de ejecución** de cada instrucción.

Con estos datos, estima el **tiempo mínimo por suma** (ciclos por operación algorítmica) de cada versión: recuerda que el rendimiento puede estar **limitado por la latencia** o **limitado por el throughput**, y ten en cuenta los elementos procesados por iteración del bucle (S).

Es una predicción: la tarjeta siguiente la comprueba.

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. SUM-scalar** — Respuesta correcta: 2 ciclos/suma (tolerancia 0.02)

**2. SUM-simd** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)

**3. SUM-scalar4** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)

**4. SUM-simd4** — Respuesta correcta: 0.125 ciclos/suma (tolerancia 0.01)

*Al guardar:* Predicción guardada. Continúa para comprobarla.

---

## Pregunta 9 — Las cotas de cada versión

*id: `q-bounds` · question · numbers*

Explora el panel de **Análisis estático** para comprobar el **tiempo mínimo por suma** de cada versión, corrige los números si hace falta y envíalos.

El **grafo de dependencias** del programa SUM-scalar muestra una iteración. Cierra la ventana emergente para explorar las cotas de throughput. Para ver otro programa, abre el panel del programa (la franja de la izquierda) y elígelo.

**1. SUM-scalar** — Respuesta correcta: 2 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: la cadena sum → sum tiene una suma de 2 ciclos por iteración, y cada iteración suma 1 elemento: limitado por la latencia.
- *Si falla:* Mira la línea de arriba del panel: el tiempo mínimo por iteración (S = 1).

**2. SUM-simd** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: una suma vectorial de 2 ciclos por iteración, que suma 4 elementos: 2 / 4 = 0,5. Limitado por la latencia.
- *Si falla:* El tiempo mínimo por iteración dividido por S = 4.

**3. SUM-scalar4** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 4 cadenas de 2 ciclos, y 4 sumas por iteración en 2 puertos (P1, P5): 2 ciclos por 4 elementos.
- *Si falla:* El tiempo mínimo por iteración dividido por S = 4.

**4. SUM-simd4** — Respuesta correcta: 0.125 ciclos/suma (tolerancia 0.01)
- *Si acierta:* Correcto: 4 sumas vectoriales en 2 puertos: 2 ciclos por 16 elementos = 0,125.
- *Si falla:* El tiempo mínimo por iteración dividido por S = 16.

**Pista:** En **Análisis estático**, la línea de arriba da el tiempo mínimo por iteración (el mayor de las cotas de latencia y de throughput). Cada iteración suma S elementos: divide por S.

**Muéstrame:** Elige cada programa en el panel del programa y lee el mínimo de la línea de arriba: los programas SUM-scalar y SUM-simd tienen una cadena de sumas (2 ciclos); los programas SUM-scalar4 y SUM-simd4 tienen 4 sumas por iteración en 2 puertos. Después divide por S: 1, 4, 4 y 16.

---

## Tarjeta 10 — Limitado por la latencia o por el throughput

*id: `diagnosis` · step*

El procesador simulado suma doubles en **2 puertos** (P1 y P5), con una **latencia de 2 ciclos**: empiezan hasta 2 sumas por ciclo, y cada una tarda 2 ciclos.

• Los programas **SUM-scalar** y **SUM-simd** tienen **una cadena** de sumas (un acumulador): cada suma espera a la anterior. Están **limitados por la latencia**: 2 ciclos por suma, y los dos sumadores (P1, P5) solo están ocupados 1/4 del tiempo.

• Los programas **SUM-scalar4** y **SUM-simd4** tienen **4 cadenas independientes**: 4 sumas en curso, justo las que admiten 2 puertos × 2 ciclos de latencia (ley de Little). Alcanzan la **cota de throughput** de los puertos: 4 veces más rápido que una cadena.

Así, las cotas predicen: los programas SUM-simd y SUM-scalar4 son 4 veces más rápidos que el programa SUM-scalar, y el programa SUM-simd4 es **16 veces** más rápido (4 por el vector × 4 por las cadenas).

---

## Tarjeta 11 — El procesador GC-base

*id: `check-ports` · step*

Ahora se muestra el panel del **procesador** arriba a la izquierda, con el nombre **GC-base** (en esta lección no se puede cambiar).

Pulsa **Explorar** y comprueba que la latencia y los puertos de cada instrucción del panel del programa (columnas **Latencia** y **Puertos**, con **perf**) son los del procesador: cada puerto muestra en su caja los tipos de operación que ejecuta (**FP +**: las sumas de doubles; **MEM LD**: los loads), y un clic en un puerto muestra sus latencias. Por ejemplo, las sumas de doubles (FLOAT.ADD, VFLOAT.ADD) en P1 y P5, y los loads (MEM.LOAD, VMEM.LOAD) en P2 y P3.

*Mientras explora:* El panel del **procesador** muestra la configuración del procesador GC-base (en esta lección no se puede cambiar). Cada puerto muestra sus tipos de operación (un clic en él, sus latencias): comprueba que las columnas **Latencia** y **Puertos** del panel del programa (**perf**) coinciden con ella: p. ej., FLOAT.ADD y VFLOAT.ADD en P1 y P5, los loads en P2 y P3. Cuando acabes, pulsa aquí.

---

## Tarjeta 12 — ¿Simulación automática?

*id: `sim-auto` · step*

A partir de ahora vas a simular. RVCAT puede simular **automáticamente** cada vez que cambias algo del programa o del procesador: los resultados están siempre al día, pero cada cambio puede tardar un poco más. O puede simular solo cuando pulsas **Simular**.

Elige una opción. Puedes cambiarla cuando quieras en **⚙ Opciones**, junto a Simular: *Simular automáticamente después de cada cambio*. (Los cambios que hacen las tarjetas de la lección nunca lanzan una simulación por sí solos.)

**Opciones:**

- Simular automáticamente → 
- Con el botón Simular → 

---

## Tarjeta 13 — Simula las cuatro versiones

*id: `simulate-all` · step*

**Explora:** simula los cuatro programas con N = 1.000 (elige cada uno con el selector del panel del programa y pulsa **Simular**). Pulsa **Guardar resultados** después de cada simulación para compararlas en la tabla de resultados.

Compara el tiempo por suma de cada uno con su cota. Fíjate también en los **porcentajes de uso de los recursos** del procesador (el diagrama del panel del procesador) y en el **porcentaje del camino crítico** de cada instrucción (la columna **% crít.** del panel del programa).

**Continuar** se activa cuando los resultados de los cuatro programas están guardados.

*Para seguir:* Simula los cuatro programas y guarda cada resultado (Guardar resultados)

*Mientras explora:* Simula los cuatro programas y guarda cada resultado (**Guardar resultados**). Cuando acabes, pulsa **Continuar**.

---

## Pregunta 14 — Speedup de la mejor versión

*id: `q-speedup` · question · number*

¿Qué **speedup** consigue la versión más rápida respecto al programa SUM-scalar?

En los resultados guardados, pulsa **☆** en la columna **Speedup** de la fila del programa SUM-scalar: pasa a ser la referencia, y la columna da el speedup de cada versión respecto a ella.

**Respuesta correcta:** 14.87 × (tolerancia 0.3)

- *Si acierta:* Correcto: el programa SUM-simd4 es casi 15 veces más rápido: 4 por el vector × 4 por las cadenas independientes, algo menos de 16 por sus primeros ciclos.
- *Si falla:* Pulsa ☆ en la fila del programa SUM-scalar y lee el Speedup de la versión más rápida.

**Pista:** En los resultados guardados, pulsa ☆ en la fila del programa SUM-scalar: pasa a ser la referencia, y la columna **Speedup** da el speedup de cada versión respecto a ella.

**Muéstrame:** La columna Speedup está marcada: lee el valor más grande.

---

## Tarjeta 15 — Dos límites del rendimiento

*id: `summary` · step*

El mismo bucle original muestra dos límites del rendimiento, según las transformaciones que se piden al compilador:

• **Latencia**: una cadena de sumas (programas SUM-scalar, SUM-simd).  
• **Throughput** de los puertos de ejecución: varias cadenas (programas SUM-scalar4, SUM-simd4).

Romper la dependencia (×4) y vectorizar (×4) se multiplican: hasta ×16 (casi ×15 aquí).

Hasta ahora los datos han llegado siempre a tiempo: ahora analizaremos el efecto de una jerarquía de memoria realista.

*Botones:* Jerarquía de memoria: la cache · En profundidad: el tiempo real del programa SUM-scalar

---

## Tarjeta 15a — En profundidad: el tiempo real del programa SUM-scalar

*id: `real-time` · step*

El programa SUM-scalar se ejecutó en un **Intel Core i5-12400** real (un núcleo Golden Cove) con N = 1.000, llamando a my_sum **Rep = 100.000.000 veces** (10^11 sumas):

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Por suma: **1,86 ciclos** y 4,02 instrucciones. Y un salto mal predicho por llamada: la salida del bucle (el predictor apuesta por *go back* también la última vez).

**¡1,86 está por debajo de la cota de latencia de 2 ciclos!** ¿Cómo puede ser? Te ayudaremos a encontrar la explicación por ti mismo. Las tarjetas siguientes lo simulan en RVCAT con **N = 20 y Rep = 2** (Rep: llamadas a my_sum), ya puestos en el panel del programa.

---

## Tarjeta 15b — Dos llamadas en el timeline

*id: `calls-detailed` · step*

El **Timeline** muestra el programa SUM-scalar con **N = 20 y Rep = 2**: dos llamadas de 20 iteraciones. Una llamada tarda 48 ciclos; las dos llamadas, **83 ciclos**: la segunda añade 35.

Explóralo: baja hasta el final de la primera llamada. Su último *if c go back* está **mal predicho**: el procesador sigue por el **camino equivocado**, una iteración más del bucle, cuyas instrucciones entran en el motor de ejecución. Cuando el salto se ejecuta, se **descartan** (x), y el procesador espera la **penalización del salto** (10 ciclos) antes de hacer el dispatch de las primeras instrucciones de la llamada siguiente.

El salto solo necesita *i*, que se calcula muy pronto, así que se ejecuta mucho antes que las últimas sumas de sum. Por eso la segunda llamada empieza antes de que acabe la cadena de la primera, pero 10 ciclos más tarde de lo que podría.

*Mientras explora:* Baja (rueda, o Av Pág) hasta el final de la primera llamada: el último *if c go back*, las instrucciones del camino equivocado (x) y las primeras instrucciones de la segunda llamada. Haz clic en una celda, o en una instrucción (la primera columna), para fijarla y leer sus detalles; el minimapa (la franja de la derecha) muestra todo el timeline: haz clic en él para ir allí. Cuando acabes, pulsa aquí.

---

## Tarjeta 15c — Sin la penalización del salto

*id: `calls-no-penalty` · step*

Las mismas dos llamadas con una **penalización del salto de 0 ciclos**: tardan **73 ciclos** en lugar de 83. La segunda llamada solo añade 25 ciclos: su cadena de sumas se ejecuta a la vez que el final de la cadena de la primera llamada, en el otro sumador.

Explóralo y compara el final de la primera llamada con la tarjeta anterior.

*Mientras explora:* Penalización del salto 0: baja hasta el final de la primera llamada y compáralo con la tarjeta anterior. Cuando acabes, pulsa aquí.

---

## Tarjeta 15d — La vista compacta del timeline

*id: `calls-compact` · step*

La vista **compacta** del timeline muestra muchas más iteraciones: sin letras, solo colores (gris oscuro: ejecución; una línea fina: el resto de la vida de la instrucción). Muestra las instrucciones marcadas en el panel del programa: aquí todas.

Aquí N = 100, Rep = 2 y una penalización del salto de 0: la vista compacta simula hasta 600 instrucciones (120 iteraciones), lo justo para ver el final de la primera llamada y el principio de la segunda.

La primera suma de la segunda llamada empieza en el ciclo **191**, mientras que la última suma de la primera llamada empieza en el ciclo **204**.

Explórala: busca dónde empiezan las sumas de la segunda llamada cuando las de la primera todavía no han acabado.

*Mientras explora:* Vista compacta: busca dónde empiezan las sumas de la segunda llamada cuando las de la primera todavía no han acabado. La segunda llamada empieza en la iteración 100: haz clic cerca del final del minimapa (la franja de la derecha). Cuando acabes, pulsa aquí.

---

## Tarjeta 15e — Por qué 1,86 ciclos por suma

*id: `calls-end` · step*

Las llamadas solo se solapan mientras el final de una llamada y el principio de la siguiente caben juntos en el **ROB**. El procesador GC-base tiene 64 entradas: unas 12 iteraciones de 5 instrucciones. Con N = 1.000 una llamada tarda unos 2.000 ciclos, y el solapamiento ahorra menos de 20: RVCAT da **2,00** ciclos por suma, con cualquier penalización del salto.

El núcleo real tiene un ROB de **512 entradas**, y su bucle tiene 4 instrucciones x86: caben más de 100 iteraciones. La llamada siguiente empieza unos 140 ciclos antes de que acabe la anterior, y el tiempo por suma baja a **1,86**.

El procesador vuelve a su configuración, con N = 1.000 y Rep = 1.

---

## Tarjeta 16 — Jerarquía de memoria: la cache

*id: `cache-intro` · step*

Hasta ahora cada LOAD ha obtenido su dato con la latencia de su instrucción, como si los datos estuvieran siempre cerca del procesador. Ahora los datos vienen de la **memoria principal** (MM), a través de una **cache**:

Puertos deejecuciónLOADCache L1bloquesFill buffersMemoriaprincipal(MM)latencia
1. LOAD: ¿su bloque?
1. acierto: dato
1. fallo
1. petición
1. bloque
1.
1. bloque instalado

datos a los LOAD que esperan

• La memoria se divide en **bloques** del mismo tamaño (64 bytes, 8 doubles, es un tamaño habitual; RVCAT permite configurarlo), y la **cache L1** guarda una copia de algunos. Un LOAD cuyo bloque está en la cache (**acierto**) obtiene su dato con la latencia de su instrucción.  
• Un LOAD cuyo bloque no está en la cache (**fallo**) necesita un **fill buffer**, que pide el bloque a la MM y lo espera: la latencia de la MM y el tiempo de la transferencia. Cuando el bloque llega, se instala en una línea de la cache, y los LOAD que lo esperan reciben su dato.  
• Un fallo a un bloque ya pedido espera en el mismo fill buffer. Cuando todos los fill buffers están ocupados, un fallo nuevo espera a que quede uno libre: los fill buffers limitan cuántos bloques pueden estar en camino a la vez.

Los programas de esta lección no tienen STOREs: los write buffers y el store buffer de RVCAT no les afectan.

---

## Tarjeta 17 — Una cache de 4 líneas, en orden

*id: `cache-setup` · step*

El procesador tiene ahora una **cache de 4 líneas**, cada una con un bloque de memoria de 32 bytes (4 doubles): 128 bytes, sitio para **16 elementos** de V. Un fallo trae su bloque de la MM en 12 ciclos. Mira la caja **Memoria** del panel del procesador.

Y el **ROB tiene 1 entrada**: una instrucción solo hace el dispatch cuando la anterior se ha retirado. La ejecución es **en orden y sin solapamiento**: cada fallo añade el tiempo de traer su bloque de la MM.

V tiene N = 16 elementos (128 bytes, 4 bloques), y my_sum se llama una vez (Rep = 1). La cache empieza vacía.

---

## Pregunta 18 — Fallos en frío

*id: `q-cold` · question · numbers*

El programa SUM-scalar con N = 16 y Rep = 1 (ya puestos). **Primero responde**: ¿cuántos **fallos** hay, y cuál es el tiempo por suma? Piensa: ¿cuántos accesos consecutivos a V van al mismo bloque? Y, con ROB = 1, ¿cuánto tarda cada instrucción?

Después **compruébalo** simulando (**Simular**): los fallos son **Fallos primarios**, y el tiempo por suma es **Cycles/iter**.

**1. Fallos** — Respuesta correcta: 4 fallos (tolerancia 0)
- *Si acierta:* Correcto: V ocupa 4 bloques, y el primer acceso a cada bloque falla: **fallos en frío**, porque la cache empieza vacía. Los 3 accesos siguientes al bloque aciertan.
- *Si falla:* Simula, y lee Fallos primarios en el panel de simulación.

**2. Tiempo por suma** — Respuesta correcta: 23.06 ciclos/suma (tolerancia 0.07)
- *Si acierta:* Correcto. Con ROB = 1, cada instrucción tarda su latencia más 2 ciclos (su dispatch D y su escritura W; la siguiente hace el dispatch en el ciclo de su retire R): el LOAD 5 + 2 = 7, la suma 2 + 2 = 4, y las otras tres 1 + 2 = 3 cada una: 20 ciclos por iteración cuando el LOAD acierta. Un fallo añade 12 ciclos, una vez cada 4 iteraciones: 20 + 12 / 4 = 23.
- *Si falla:* Con ROB = 1, cada instrucción tarda su latencia más 2 ciclos; un fallo añade 12 ciclos. Simula y lee Cycles/iter.

**Pista:** Un bloque guarda 4 doubles: solo falla el primer acceso a cada bloque. Con ROB = 1, cada instrucción tarda su latencia + 2 ciclos, una detrás de otra.

**Muéstrame:** Fallos: 16 elementos ÷ 4 por bloque. Tiempo de una iteración que acierta: (5 + 2) + (2 + 2) + 3 × (1 + 2); un fallo añade 12 ciclos, una vez cada 4 iteraciones.

---

## Tarjeta 19 — Los fallos en el timeline

*id: `cache-timeline` · step*

El **Timeline** muestra toda la ejecución: 16 iteraciones. Con ROB = 1 solo hay una instrucción en curso: cada una empieza cuando la anterior se retira.

El LOAD *t0 = V[i]* de la iteración 0 **falla**: después de sus 5 ciclos de acceso, **m** (su bloque viene de la memoria), 12 ciclos más. Los LOAD de las iteraciones 1, 2 y 3 **aciertan**: sus elementos están en el mismo bloque, ya en la cache. La iteración 4 lee un bloque nuevo y vuelve a fallar.

Despliega las filas de la memoria: haz clic en **▸ Memoria**, y después en **▸ Cache** y **▸ Fill**. Verás el uso del bus con la MM (**MM**), las líneas de la cache (**C0** a **C3**) y los fill buffers (**F0**, **F1**). (No se muestran las filas de los write buffers ni del store buffer: no hay STOREs.)

*Mientras explora:* Despliega **▸ Memoria**, **▸ Cache** y **▸ Fill**. Haz clic en las celdas **m** de un LOAD que falla, y en las celdas de las filas **MM**, **C0** y **F0** en los mismos ciclos, para leer sus detalles. Las flechas del teclado (← → ↑ ↓) mueven por el timeline. Cuando acabes, pulsa aquí.

---

## Pregunta 20 — Volver a llamarla

*id: `q-reuse` · question · numbers*

Ahora my_sum se llama **dos veces** con el mismo vector (N = 16 y Rep = 2, ya puestos). ¿Cuántos fallos tiene la **segunda llamada**, y cuál es el tiempo por suma, **en promedio en las dos llamadas** (los ciclos de las dos llamadas divididos por sus 32 sumas)? Responde, y después compruébalo simulando (**Fallos por llamada**: siguientes, y **Cycles/iter**).

**1. Fallos de la 2.ª llamada** — Respuesta correcta: 0 fallos (tolerancia 0)
- *Si acierta:* Correcto: los 4 bloques de V caben en la cache, así que la segunda llamada los encuentra todos: solo aciertos. Los datos se **reutilizan**.
- *Si falla:* Simula, y lee Fallos por llamada (1.ª · siguientes) en el panel de simulación.

**2. Tiempo por suma (promedio)** — Respuesta correcta: 21.66 ciclos/suma (tolerancia 0.17)
- *Si acierta:* Correcto: los 4 fallos de la primera llamada se reparten ahora entre 32 sumas: 20 + 4 × 12 / 32 = 21,5. La simulación da un poco más, 21,81: la salida de la primera llamada es un salto mal predicho (10 ciclos, 10 / 32 = 0,31 por suma).
- *Si falla:* Lee Cycles/iter en el panel de simulación.

**Pista:** ¿Caben los 4 bloques de V en la cache de 4 líneas? Entonces la segunda llamada los encuentra allí. El tiempo por suma es el promedio de las 32 sumas de las dos llamadas.

**Muéstrame:** Ciclos de las dos llamadas: 32 sumas × 20 ciclos + los fallos de la primera llamada × 12 ciclos; divide por 32. (La simulación añade un poco: la salida de la primera llamada es un salto mal predicho.)

---

## Pregunta 21 — El doble de la cache

*id: `q-capacity` · question · numbers*

Ahora V tiene **N = 32** elementos: 256 bytes, 8 bloques, el doble de la cache. my_sum se sigue llamando dos veces (Rep = 2). ¿Cuántos fallos tiene cada llamada, y cuál es el tiempo por suma en promedio en las dos llamadas? Responde, y después compruébalo simulando.

**1. Fallos de la 1.ª llamada** — Respuesta correcta: 8 fallos (tolerancia 0)
- *Si acierta:* Correcto: 8 bloques, 8 fallos en frío.
- *Si falla:* Lee Fallos por llamada (1.ª) en el panel de simulación.

**2. Fallos de la 2.ª llamada** — Respuesta correcta: 8 fallos (tolerancia 0)
- *Si acierta:* Correcto: cuando la primera llamada lee V[16], la cache está llena, y se reemplaza el bloque usado hace más tiempo (V[0..3]); y así sucesivamente, de modo que al final la cache guarda la segunda mitad de V. La segunda llamada empieza por V[0], que ya no está, y otra vez falla cada bloque: **fallos de capacidad**, la cache es demasiado pequeña para los datos que se reutilizan.
- *Si falla:* Lee Fallos por llamada (siguientes) en el panel de simulación.

**3. Tiempo por suma (promedio)** — Respuesta correcta: 23.08 ciclos/suma (tolerancia 0.09)
- *Si acierta:* Correcto: 23, como una llamada con fallos en frío: volver a llamarla no ayuda. La simulación da 23,16: la salida mal predicha de la primera llamada añade 10 / 64 = 0,16 por suma.
- *Si falla:* Lee Cycles/iter en el panel de simulación.

**Pista:** V tiene ahora 8 bloques, y la cache tiene 4 líneas: cuando acaba la primera llamada, ¿qué bloques hay en la cache (se reemplaza el usado hace más tiempo)? ¿Encuentra la segunda llamada V[0..3]?

**Muéstrame:** La simulación está hecha: los valores están marcados en el panel de simulación.

---

## Pregunta 22 — El programa SUM-simd con la cache

*id: `q-cache-simd` · question · numbers*

Ahora el programa **SUM-simd**, con N = 16 y Rep = 1 (ya puestos). Cada LOAD vectorial lee 4 doubles: 32 bytes, un bloque entero. ¿Cuántos fallos hay, y cuál es el tiempo por suma (**Cycles/Alg Oper**)? Responde, y después compruébalo simulando.

Puedes contar los ciclos de una iteración en el Timeline, y deducir el tiempo por suma.

**1. Fallos** — Respuesta correcta: 4 fallos (tolerancia 0)
- *Si acierta:* Correcto: los mismos 4 bloques, los mismos 4 fallos en frío. Pero ahora **falla cada LOAD**: hay un LOAD por bloque.
- *Si falla:* Simula, y lee Fallos primarios en el panel de simulación.

**2. Tiempo por suma** — Respuesta correcta: 8.28 ciclos/suma (tolerancia 0.05)
- *Si acierta:* Correcto: en orden, una iteración tarda (6 + 2) + (2 + 2) + 3 × 3 = 21 ciclos sin el fallo, y 33 con él, para 4 sumas: 33 / 4 = 8,25 (la simulación, 8,31: un ciclo más al final). El fallo añade lo mismo por suma que en el programa SUM-scalar (12 / 4 = 3 ciclos), pero el resto es 4 veces más rápido.
- *Si falla:* Lee Cycles/Alg Oper en el panel de simulación (S = 4).

**Pista:** Cada LOAD vectorial lee un bloque entero: ¿cuántos LOAD fallan? En orden, una iteración tarda la latencia + 2 ciclos de cada una de sus 5 instrucciones (el LOAD vectorial: 6 ciclos), y 12 más si falla; suma 4 elementos.

**Muéstrame:** Una iteración: (6 + 2) + (2 + 2) + 3 × (1 + 2) ciclos, + 12 por su fallo; divide por 4. También puedes contar los ciclos de una iteración en el Timeline.

---

## Tarjeta 23 — Fallos en frío y de capacidad

*id: `cache-summary` · step*

Con ejecución en orden, cada fallo añade el tiempo de traer su bloque de la MM (aquí 12 ciclos):

• **Fallos en frío**: el primer acceso a cada bloque (1 de cada 4 LOAD en el programa SUM-scalar; todos los LOAD en el programa SUM-simd).  
• **Reutilización**: cuando los datos caben en la cache (aquí N ≤ 16), volver a llamar a la función los encuentra allí: solo aciertos.  
• **Fallos de capacidad**: cuando los datos no caben (N = 32), sus bloques se reemplazan antes de volver a usarlos, y cada llamada falla tanto como la primera.

Vectorizar no cambia los fallos por suma (aquí 3 ciclos por suma), pero hace más rápido el resto, así que los fallos pesan más: el programa SUM-simd pasa de 5,3 a 8,3 ciclos por suma (+56%), el programa SUM-scalar de 20 a 23 (+15%).

---

## Tarjeta 24 — De vuelta a la ejecución fuera de orden

*id: `ooo-intro` · step*

El procesador vuelve a ser el procesador **GC-base**, con su ROB de **64 entradas**, y la cache de 4 líneas (bloques de 32 bytes). El programa SUM-scalar con **N = 1.000** y Rep = 1, como al principio de la lección.

Recuerda:  
• Sin fallos, el programa SUM-scalar tarda **2 ciclos por suma**: cada suma espera a la anterior (la dependencia cíclica sum → sum).  
• Falla un LOAD de cada 4 (uno por bloque), y un fallo añade como mínimo **12 ciclos** a su LOAD.

Pero ahora la ejecución no es en orden: ¿qué instrucciones tienen que esperar a un fallo?

---

## Pregunta 25 — Predice el tiempo por suma

*id: `q-ooo-predict` · question · numbers*

Antes de simular: ¿qué tiempo por suma esperas para el programa SUM-scalar con el procesador GC-base y esta cache? Modela cómo van a afectar los fallos.

Es una predicción: las tarjetas siguientes la comprueban.

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. Tiempo por suma** — Respuesta correcta: 2.02 ciclos/suma (tolerancia 0.05)

*Al guardar:* Predicción guardada. Continúa para comprobarla.

---

## Pregunta 26 — La simulación

*id: `q-ooo-result` · question · numbers*

Simúlalo (**Simular**) y compara el resultado con tu predicción. ¿Qué tiempo por suma (**Cycles/iter**) obtienes, y cuántos **Fallos primarios** y **Fallos secundarios**?

**1. Tiempo por suma** — Respuesta correcta: 2.02 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 2,02, casi los 2 ciclos por suma sin fallos. Los fallos quedan **ocultos**: las tarjetas siguientes muestran cómo.
- *Si falla:* Simula, y lee Cycles/iter en el panel de simulación.

**2. Fallos primarios** — Respuesta correcta: 250 fallos (tolerancia 0)
- *Si acierta:* Correcto: V tiene 1.000 × 8 = 8.000 bytes, 250 bloques: un fallo primario por bloque, que lo trae de la MM.
- *Si falla:* Lee Fallos primarios en el panel de simulación.

**3. Fallos secundarios** — Respuesta correcta: 750 fallos (tolerancia 0)
- *Si acierta:* Correcto: los LOAD de los otros 3 elementos de cada bloque se ejecutan mientras el bloque todavía está llegando: esperan al mismo fill buffer (fallos secundarios), sin una petición nueva a la MM.
- *Si falla:* Lee Fallos secundarios en el panel de simulación.

**Pista:** Pulsa **Simular**, y lee **Cycles/iter**, **Fallos primarios** y **Fallos secundarios** en el panel de simulación.

**Muéstrame:** La simulación está hecha: los valores están marcados en el panel de simulación.

---

## Tarjeta 27 — ¿Dónde han ido los fallos?

*id: `ooo-timeline` · step*

El **Timeline** muestra las primeras 40 iteraciones. Explóralo con estas preguntas:

• Baja hasta la iteración 20 más o menos (Av Pág), pasadas las primeras iteraciones, y busca un LOAD *t0 = V[i]* que falle (**m**). ¿Cuándo llega su dato (**W**), y cuándo se ejecuta la suma de la misma iteración (**E**)?  
• ¿A qué espera esa suma (**·**): a su LOAD, o a la suma anterior?  
• ¿Cuántas iteraciones hay en curso a la vez?

*Mientras explora:* Hacia la iteración 20 (Av Pág), haz clic en la celda **W** de un LOAD que falle, y después en una celda **·** de la suma de la misma iteración: las flechas y el panel de detalles muestran a qué espera. Usa las flechas del teclado para moverte por la fila. Cuando acabes, pulsa aquí.

---

## Pregunta 28 — Qué limita el tiempo

*id: `q-ooo-why` · question · single*

Con el procesador GC-base y esta cache, ¿qué limita el tiempo por suma del programa SUM-scalar?

- **Los fallos de la cache: cada suma espera el dato de su LOAD** — *❌ Incorrecta*
  - No: mira la suma de una iteración cuyo LOAD falla: su dato llega (W) antes de que la suma se pueda ejecutar.
- **La cadena de sumas sum → sum: los LOAD se ejecutan varias iteraciones antes, y sus fallos acaban antes de que las sumas necesiten sus datos** — *✅ Correcta*
  - Sí: cada suma espera a la anterior, no a su LOAD. Fuera de orden, los LOAD de las iteraciones siguientes se despachan y se ejecutan pronto, y los 12 ciclos de un fallo caben en ese margen.
- **Los fill buffers: solo 2 bloques pueden estar en camino a la vez** — *❌ Incorrecta*
  - No: un bloque cada 4 iteraciones, es decir, cada 8 ciclos, y tarda menos de 20 ciclos en llegar: 2 fill buffers bastan.

**Pista:** En el timeline, hacia la iteración 20, apunta a una celda · de una suma *sum = sum + t0*: la línea de encima del timeline dice a qué espera.

**Muéstrame:** Compara, en la misma iteración, la W del LOAD que falla con la primera E de su suma: ¿llega el dato antes de que la suma se pueda ejecutar? ¿A qué instrucción espera la suma?

---

## Tarjeta 29 — El programa SUM-simd con la cache

*id: `simd-intro` · step*

Ahora el programa **SUM-simd**, con el mismo procesador, la misma cache y N = 1.000. Sin fallos tarda **0,51 ciclos por suma**: una suma vectorial de 4 doubles cada 2 ciclos.

Cada LOAD vectorial lee 4 doubles, 32 bytes: un bloque entero. Así que **falla cada LOAD**, y el cálculo necesita un bloque nuevo cada 2 ciclos.

¿Podrá la ejecución fuera de orden volver a ocultar los fallos?

---

## Pregunta 30 — Predice el tiempo por suma

*id: `q-simd-predict` · question · numbers*

Antes de simular: ¿qué tiempo por suma esperas para el programa SUM-simd con el procesador GC-base y esta cache?

Es una predicción: la tarjeta siguiente la comprueba.

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. Tiempo por suma** — Respuesta correcta: 1.51 ciclos/suma (tolerancia 0.05)

*Al guardar:* Predicción guardada. Continúa para comprobarla.

---

## Pregunta 31 — La simulación del programa SUM-simd

*id: `q-simd-result` · question · numbers*

Simúlalo (**Simular**) y compara el resultado con tu predicción. ¿Qué tiempo por suma (**Cycles/Alg Oper**) obtienes, y cuántos **Fallos primarios** y **Fallos secundarios**?

**1. Tiempo por suma** — Respuesta correcta: 1.51 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 1,51, el triple de los 0,51 sin fallos. Esta vez los fallos **no quedan ocultos**.
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**2. Fallos primarios** — Respuesta correcta: 250 fallos (tolerancia 0)
- *Si acierta:* Correcto: los mismos 250 bloques de V.
- *Si falla:* Simula, y lee Fallos primarios en el panel de simulación.

**3. Fallos secundarios** — Respuesta correcta: 0 fallos (tolerancia 0)
- *Si acierta:* Correcto: cada LOAD lee un bloque entero, así que ningún otro LOAD lo espera.
- *Si falla:* Simula, y lee Fallos secundarios en el panel de simulación.

**Pista:** Pulsa **Simular**, y lee **Cycles/Alg Oper**, **Fallos primarios** y **Fallos secundarios** en el panel de simulación.

**Muéstrame:** La simulación está hecha: los valores están marcados en el panel de simulación.

---

## Tarjeta 32 — Los bloques no llegan a tiempo

*id: `simd-timeline` · step*

Explora el **Timeline**. Despliega **▸ Memoria** y después **▸ Fill**, y mira los fill buffers **F0** y **F1** y los LOAD:

• ¿Cuánto tiempo está ocupado un fill buffer con cada bloque?  
• ¿A qué esperan los LOAD antes de que su fallo pueda ir a la MM (**f**)?  
• Entonces, ¿cada cuánto puede llegar un bloque nuevo?

*Mientras explora:* Despliega **▸ Memoria** y **▸ Fill**. Haz clic en una celda de **F0** y en una celda **f** de un LOAD para leer sus detalles; las flechas del teclado mueven por la fila. Cuando acabes, pulsa aquí.

---

## Pregunta 33 — El ritmo de llegada de los bloques

*id: `q-simd-rate` · question · numbers*

Cada fill buffer está ocupado unos **12 ciclos** con cada bloque, y hay **2**. ¿Cuántos ciclos por iteración permite la llegada de los bloques (un bloque por iteración), y cuántos ciclos por suma?

**1. Tiempo por iteración** — Respuesta correcta: 6 ciclos/iteración (tolerancia 0.1)
- *Si acierta:* Correcto: 2 bloques en camino cada 12 ciclos: llega un bloque cada 12 / 2 = 6 ciclos, y cada iteración necesita uno.
- *Si falla:* Bloques en camino a la vez ÷ tiempo de cada bloque = bloques por ciclo.

**2. Tiempo por suma** — Respuesta correcta: 1.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 6 / 4 = 1,5 ciclos por suma (la simulación: 1,51). El límite es el ritmo de llegada de los datos, no las sumas (2 ciclos por iteración).
- *Si falla:* Cada iteración suma 4 elementos.

**Pista:** Bloques en camino a la vez ÷ ciclos que cada bloque ocupa su fill buffer = bloques por ciclo. Cada iteración necesita un bloque, y suma 4 elementos.

**Muéstrame:** 2 fill buffers, 12 ciclos cada uno: un bloque cada 12 ÷ 2 ciclos, es decir, una iteración cada 12 ÷ 2 ciclos; por suma, divide por 4.

---

## Pregunta 34 — Más fill buffers

*id: `q-simd-fill` · question · numbers*

Aumenta el número de **fill buffers** (haz clic en la caja **Memoria** del panel del procesador, y después en *Configurar la cache…*) y simula. ¿Qué tiempo por suma obtienes con 3 y con 4 fill buffers?

**1. 3 fill buffers** — Respuesta correcta: 1.02 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: un bloque cada 12 / 3 = 4 ciclos: 4 / 4 = 1 ciclo por suma.
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**2. 4 fill buffers** — Respuesta correcta: 0.83 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: un bloque cada 12 / 4 = 3 ciclos daría 0,75; la simulación da 0,83: otro recurso limita los bloques en camino. (La cache tiene 4 líneas, y no puede tener más fill buffers que líneas.)
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**Pista:** Haz clic en la caja **Memoria** del panel del procesador, y después en **Configurar la cache…**; cambia **Fill buffers** a 3, aplica, y simula. Después lo mismo con 4.

**Muéstrame:** El procesador tiene ahora 3 fill buffers y la simulación está hecha: lee Cycles/Alg Oper. Después cámbialo a 4 y vuelve a simular.

---

## Tarjeta 35 — Las líneas de la cache

*id: `lines-intro` · step*

Con 4 fill buffers el programa SUM-simd tarda 0,83 ciclos por suma, no 0,75. Un fallo también necesita una **línea de la cache**, donde se escribe su bloque cuando llega: la línea está ocupada (**r**) mientras el bloque está en camino. Por eso una cache no puede tener más fill buffers que líneas: nunca se podrían usar.

El procesador tiene ahora **4 fill buffers** y **4 líneas de cache**. Explora el **Timeline**: despliega **▸ Memoria**, **▸ Cache** y **▸ Fill**.

• ¿Cuántos fill buffers están ocupados, y cuántas líneas están recibiendo un bloque?  
• ¿A qué esperan los LOAD (**f**): a un fill buffer o a una línea?  
• ¿Cada cuánto recibe un fill buffer un bloque nuevo? ¿Y una línea?

*Mientras explora:* Despliega **▸ Memoria**, **▸ Cache** y **▸ Fill**. Haz clic en una celda **f** de un LOAD, y en las celdas de una línea (**C0**) mientras recibe su bloque, para leer sus detalles; las flechas del teclado mueven por la fila. Cuando acabes, pulsa aquí.

---

## Pregunta 36 — Bloques en camino y líneas

*id: `q-lines-rate` · question · numbers*

Cada línea recibe un bloque durante **12 ciclos** y empieza a recibir el siguiente un ciclo después: un bloque cada 13 ciclos (un fill buffer, cada 12 ciclos). Con **4 líneas**, ¿cuántos ciclos por iteración permite la llegada de los bloques (un bloque por iteración), y cuántos ciclos por suma?

**1. Tiempo por iteración** — Respuesta correcta: 3.27 ciclos/iteración (tolerancia 0.06)
- *Si acierta:* Correcto: 4 líneas, cada una un bloque cada 13 ciclos: un bloque cada 13 / 4 = 3,25 ciclos.
- *Si falla:* Líneas ÷ ciclos por bloque de cada línea = bloques por ciclo.

**2. Tiempo por suma** — Respuesta correcta: 0.82 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 3,25 / 4 = 0,81 ciclos por suma (la simulación: 0,83). Con 4 fill buffers y 4 líneas, las líneas limitan los bloques en camino un poco más que los fill buffers.
- *Si falla:* Cada iteración suma 4 elementos.

**Pista:** Como con los fill buffers: líneas que reciben un bloque a la vez ÷ ciclos por bloque de cada línea = bloques por ciclo.

**Muéstrame:** 4 líneas, un bloque cada 13 ciclos cada una: un bloque cada 13 ÷ 4 ciclos, es decir, una iteración cada 13 ÷ 4 ciclos; por suma, divide por 4.

---

## Pregunta 37 — Más líneas y fill buffers

*id: `q-lines-more` · question · numbers*

Aumenta a la vez el número de **líneas de cache** y de **fill buffers** (haz clic en la caja **Memoria** del panel del procesador, y después en *Configurar la cache…*) y simula. ¿Qué tiempo por suma obtienes con 5, 6 y 7 líneas (y otros tantos fill buffers)?

**1. 5 líneas** — Respuesta correcta: 0.67 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 13 / 5 = 2,6 ciclos por bloque: 0,65 por suma (la simulación: 0,67).
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**2. 6 líneas** — Respuesta correcta: 0.56 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 13 / 6 = 2,2 ciclos por bloque: 0,54 por suma (la simulación: 0,56).
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**3. 7 líneas** — Respuesta correcta: 0.52 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 13 / 7 = 1,9 ciclos por bloque, menos que los 2 ciclos de cada suma vectorial: los datos llegan a tiempo, y la cadena de sumas vuelve a ser el límite (0,52, como sin fallos).
- *Si falla:* Simula, y lee Cycles/Alg Oper en el panel de simulación.

**Pista:** Haz clic en la caja **Memoria**, y después en **Configurar la cache…**; cambia las líneas de cache y los fill buffers a 5, aplica, y simula. Después 6 y 7.

**Muéstrame:** La cache tiene ahora 5 líneas y 5 fill buffers, y la simulación está hecha: lee Cycles/Alg Oper. Después 6 y 7.

---

## Tarjeta 38 — Fuera de orden: ocultar los fallos

*id: `ooo-summary` · step*

Mientras un LOAD espera su bloque, el procesador sigue despachando y ejecutando las iteraciones siguientes: hasta 64 instrucciones en el ROB. En el programa SUM-scalar los LOAD van por delante de las sumas, y un fallo acaba antes de que su suma necesite el dato: **la latencia de los fallos queda oculta**, y la cadena de sumas (2 ciclos por suma) sigue siendo el límite. Con un ROB más pequeño el margen es más corto: con 32 entradas, 2,9 ciclos por suma; con 16, 5,5.

Pero ocultar la latencia no basta cuando los datos se necesitan más deprisa de lo que llegan. El programa SUM-simd necesita un bloque cada 2 ciclos, y cada fill buffer trae uno cada 12 ciclos: con 2 fill buffers, un bloque cada 6 ciclos (1,51 ciclos por suma en lugar de 0,51). **Más bloques en camino a la vez** (más fill buffers) traen los datos más deprisa. Un fallo también necesita una línea de la cache mientras llega su bloque: los bloques en camino están limitados por los fill buffers **y** por las líneas. Con 7 fill buffers y 7 líneas, el programa SUM-simd tarda 0,52 ciclos por suma, como sin fallos.

---

## Tarjeta 39 — Prefetching por hardware

*id: `pf-intro` · step*

Con un ROB de 64 entradas, la ejecución fuera de orden oculta los fallos del programa SUM-scalar. Ahora el procesador tiene un **ROB de 16 entradas**: el margen es demasiado corto para ocultarlos.

Los procesadores reales tienen otra ayuda: un **prefetcher**, una unidad que ve que un LOAD recorre un vector y pide sus bloques siguientes antes de que el LOAD los necesite. RVCAT modela uno sencillo: cuando un LOAD accede al bloque B, pide también el bloque **B + D** (D: la **distancia de prefetch**, en bloques; 0: sin prefetching).

Un prefetch usa un fill buffer y una línea de la cache, como un fallo; si no hay ninguno libre, se descarta. Mira la caja **Memoria** del panel del procesador (un clic en ella explica la cache).

---

## Pregunta 40 — Sin prefetching

*id: `q-pf-base` · question · numbers*

Primero sin prefetching (D = 0): simula el programa SUM-scalar con el ROB de 16 entradas. ¿Qué tiempo por suma (**Cycles/iter**) obtienes?

**1. Tiempo por suma** — Respuesta correcta: 5.51 ciclos/suma (tolerancia 0.03)
- *Si acierta:* Correcto: 5,51, casi el triple de los 2,02 con el ROB de 64: con 16 entradas, los LOAD no pueden ir lo bastante por delante para ocultar los 12 ciclos de los fallos.
- *Si falla:* Simula, y lee Cycles/iter en el panel de simulación.

**Pista:** Pulsa **Simular**, y lee **Cycles/iter** (programa SUM-scalar: una suma por iteración).

**Muéstrame:** La simulación está hecha: el valor está marcado en el panel de simulación.

---

## Pregunta 41 — ¿A qué distancia?

*id: `q-pf-distance` · question · numbers*

Un prefetch es útil si su bloque llega antes de que el LOAD lo necesite. Un bloque guarda 4 elementos, y el programa SUM-scalar suma un elemento cada 2 ciclos; un bloque tarda 12 ciclos en llegar de la MM.

¿Cuál es la **distancia de prefetch D más pequeña** (en bloques) que trae los bloques a tiempo?

**1. Distancia D** — Respuesta correcta: 2 bloques (tolerancia 0)
- *Si acierta:* Correcto: el bucle usa un bloque cada 4 × 2 = 8 ciclos. Pedido D bloques antes, un bloque tiene D × 8 ciclos para llegar: D × 8 ≥ 12, así que D = 2.
- *Si falla:* ¿Cuántos ciclos tarda el bucle en usar un bloque entero? ¿Cuántos bloques por delante debe ir el prefetch para cubrir 12 ciclos?

**Pista:** Calcula los ciclos que tarda el bucle en usar un bloque (4 elementos, 2 ciclos cada uno). Un prefetch D bloques por delante tiene D veces esos ciclos para llegar.

**Muéstrame:** Un bloque dura 4 × 2 ciclos en el bucle. Busca la D más pequeña con D × (ciclos de un bloque) ≥ 12.

---

## Pregunta 42 — Prueba las distancias

*id: `q-pf-sim` · question · numbers*

Cambia la **distancia de prefetch** (haz clic en la caja **Memoria** del panel del procesador, y después en *Configurar la cache…*) a 1, 2 y 3, y simula cada una. ¿Qué tiempo por suma obtienes? Fíjate también en los **Prefetches** del panel de simulación.

**1. D = 1** — Respuesta correcta: 2.77 ciclos/suma (tolerancia 0.03)
- *Si acierta:* Correcto: la mitad de los prefetches son tardíos (el LOAD espera al bloque en camino): D = 1 solo cubre 8 de los 12 ciclos.
- *Si falla:* Simula, y lee Cycles/iter en el panel de simulación.

**2. D = 2** — Respuesta correcta: 2.53 ciclos/suma (tolerancia 0.03)
- *Si acierta:* Correcto: casi todos los prefetches son útiles, y el tiempo baja de 5,51 a 2,53, cerca de los 2,02 del ROB de 64.
- *Si falla:* Simula, y lee Cycles/iter en el panel de simulación.

**3. D = 3** — Respuesta correcta: 5.51 ciclos/suma (tolerancia 0.03)
- *Si acierta:* Correcto: vuelve a 5,51, y no se usa ningún prefetch. Con D = 3 la cache necesitaría los bloques B a B + 3 y el que llega: 5 líneas, y tiene 4. Cada prefetch reemplaza un bloque traído antes de que se use: los prefetches **contaminan** la cache.
- *Si falla:* Simula, y lee Cycles/iter en el panel de simulación.

**Pista:** Haz clic en la caja **Memoria**, y después en **Configurar la cache…**; cambia la distancia de prefetch, aplica, y simula. Lee **Cycles/iter** cada vez.

**Muéstrame:** El procesador tiene ahora D = 1 y la simulación está hecha: lee Cycles/iter y los Prefetches. Después D = 2 y D = 3.

---

## Tarjeta 43 — Los prefetches en el timeline

*id: `pf-timeline` · step*

El **Timeline** muestra el programa SUM-scalar con D = 2. Despliega **▸ Memoria**, **▸ Cache** y **▸ Fill**:

• En la fila **MM**, **P** es un bloque leído por un prefetch; en las líneas de la cache, **p** es un bloque de prefetch llegando, y **P** un bloque que ya ha llegado y espera a ser usado.  
• Los LOAD de los primeros bloques todavía fallan (! y :). ¿Cuál es la primera iteración cuyo LOAD acierta? A partir de ahí, ¿esperan los LOAD a la memoria?

*Mientras explora:* Despliega **▸ Memoria**, **▸ Cache** y **▸ Fill**. Haz clic en una celda **P** de MM y en una celda **P** de una línea para leer sus detalles; las flechas del teclado mueven por la fila. Cuando acabes, pulsa aquí.

---

## Pregunta 44 — ¿Y el programa SUM-simd?

*id: `q-pf-simd` · question · single*

El programa SUM-simd, con el ROB de 64 entradas y 2 fill buffers, tardaba 1,51 ciclos por suma. El procesador tiene ahora una distancia de prefetch D = 2: simúlalo. ¿Ayuda el prefetching? ¿Por qué?

- **Sí: los bloques llegan antes, y el tiempo por suma baja** — *❌ Incorrecta*
  - No: simúlalo: el tiempo sigue siendo 1,51, y el panel de simulación muestra que casi todos los prefetches se descartan.
- **No: los 2 fill buffers están siempre ocupados, así que los prefetches se descartan; el límite son los bloques en camino a la vez, no la latencia** — *✅ Correcta*
  - Sí: un prefetch usa los mismos recursos que un fallo. Cuando el límite son los fill buffers, el prefetching no puede traer más bloques por ciclo.
- **No: el prefetcher solo sigue los LOAD escalares** — *❌ Incorrecta*
  - No: sigue cualquier LOAD que recorre un vector, también los LOAD vectoriales.

**Pista:** Simúlalo, y mira los **Prefetches** del panel de simulación: ¿cuántos se lanzan, y cuántos se descartan? ¿Por qué se descarta un prefetch?

**Muéstrame:** La simulación está hecha: compara Cycles/Alg Oper con 1,51, y lee los Prefetches.

---

## Tarjeta 45 — Prefetching: a tiempo, y con recursos

*id: `pf-summary` · step*

Un prefetcher trae los bloques de un vector antes de que los LOAD los necesiten: **oculta la latencia de los fallos sin un ROB grande** (programa SUM-scalar con un ROB de 16: de 5,51 a 2,53 ciclos por suma).

• **Distancia**: el bloque debe llegar a tiempo, D × (ciclos para usar un bloque) ≥ latencia de la MM. Demasiado corta, los prefetches llegan tarde; demasiado larga, necesitan más líneas, y reemplazan bloques antes de que se usen (contaminación).  
• **Recursos**: un prefetch usa un fill buffer, una línea y el bus con la MM, como un fallo. Cuando el límite son esos recursos (programa SUM-simd con 2 fill buffers), el prefetching no ayuda.

# Català: Lliçó 7. La cache i la suma d'un vector

Quatre versions d'un bucle que suma els elements d'un vector (escalar, SIMD i desenrotllat amb diversos acumuladors) en un processador com el nucli Golden Cove: latència i throughput.

*Text de la lliçó `L7-cache` (v28). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 7. La cache i la suma d'un vector

*id: `welcome` · step*

Aquesta lliçó analitza com afecta la **memòria cache** al rendiment d'un bucle molt senzill: la funció **my_sum** suma els N elements d'un vector V de doubles.

El mateix codi C, compilat amb opcions diferents, dona **quatre bucles diferents** d'instruccions màquina: els quatre programes d'aquesta lliçó, que tenen comportaments de rendiment diferents.

*Per continuar:* Fes clic a ▸ C, damunt de la taula, per veure el codi C

---

## Targeta 2 — Quatre compilacions del mateix bucle

*id: `compile` · step*

Les quatre versions es diferencien en dues transformacions que pot fer el compilador:

• **Vectorització** (SIMD): una instrucció processa 4 doubles alhora, en un registre de 256 bits (AVX2, activat per *-march=native*). *-fno-tree-vectorize* la desactiva.  
• **Desenrotllament amb diversos acumuladors**: *-funroll-loops* (com a màxim 4 vegades) i *-fvariable-expansion-in-unroller* divideixen sum en 4 sumes parcials (sum0 a sum3), que se sumen després del bucle.

*-Ofast* permet al compilador canviar l'ordre de les sumes en coma flotant: totes dues transformacions ho necessiten.

| Programa | SIMD | Acumuladors | Elements per iteració (S) |
|---|---|---|---|
| **SUM-scalar** | no | 1 | 1 |
| **SUM-simd** | 4 doubles | 1 (vector) | 4 |
| **SUM-scalar4** | no | 4 | 4 |
| **SUM-simd4** | 4 doubles | 4 (vectors) | 16 |

Les targetes següents mostren el codi màquina (x86-64) de cada bucle i el seu programa de RVCAT.

---

## Targeta 3 — SUM-scalar

*id: `p-scalar` · step*

*gcc -Ofast -fno-tree-vectorize -fno-unroll-loops -march=native*: ni vectoritzat ni desenrotllat.

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]   (load + add)
    add    $0x8,%rdx                # i = i + 1          (8 bytes)
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

x86-64 pot sumar un operand llegit de memòria: *vaddsd* és un **load** i una **suma**, dues files de RVCAT. El programa de RVCAT té **5 instruccions** i suma **1 element** per iteració (S = 1), amb un sol acumulador sum: cada suma depèn de l'anterior.

---

## Targeta 4 — SUM-simd

*id: `p-simd` · step*

*gcc -Ofast -march=native*: el bucle està **vectoritzat**. *vaddpd* sobre un registre de 256 bits (ymm) suma **4 doubles** alhora.

110: vaddpd (%rax),%ymm0,%ymm0       # sum[0:3] = sum[0:3] + V[i:i+3]  (load + add)
     add    $0x20,%rax               # i = i + 4        (32 bytes)
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

Programa de RVCAT: un load vectorial de 4 doubles, una suma vectorial i el control del bucle: **5 instruccions**, **4 elements** per iteració (S = 4). L'acumulador sum[0:3] guarda 4 sumes parcials (una per lane), que se sumen després del bucle.

---

## Targeta 5 — SUM-scalar4

*id: `p-scalar4` · step*

Desenrotllat 4 vegades, amb **4 acumuladors** (sum0 a sum3, expansió de variables), i sense vectoritzar.

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4        (32 bytes)
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

Programa de RVCAT: **11 instruccions**, **4 elements** per iteració (S = 4) i **4 cadenes de sumes independents** en lloc d'una.

---

## Targeta 6 — SUM-simd4

*id: `p-simd4` · step*

Vectoritzat i desenrotllat 4 vegades, amb **4 acumuladors vectorials** de 4 doubles cadascun.

1ec: vaddpd (%r11),%ymm1,%ymm1           # sum0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # sum1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16       (+128 bytes)
     vaddpd -0x40(%r11),%ymm2,%ymm2      # sum2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # sum3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

Programa de RVCAT: **11 instruccions**, **16 elements** per iteració (S = 16). Cada iteració llegeix 16 × 8 = **128 bytes** de V. N = 1.000 no és múltiple de 16: RVCAT l'arrodoneix a la baixa a 992 (62 iteracions); el programa real suma els 8 últims elements de V després del bucle, juntament amb les 16 sumes acumulades.

---

## Targeta 7 — Mètriques per suma

*id: `metrics` · step*

Els quatre programes fan la mateixa feina amb bucles diferents, així que els comparem **per suma** (un element de V, una operació algorísmica). Per als bucles amb S > 1, la simulació mostrarà **Cycles/Alg Oper** (cicles per suma) i **Instr/Alg Oper** (instruccions per suma), a més de l'IPC. Al programa SUM-scalar (S = 1), una iteració és una suma: **Cycles/iter** ja és el temps per suma.

RVCAT simula **una crida** a la funció my_sum (Rep = 1).

---

## Pregunta 8 — Prediu les cotes

*id: `q-predict` · question · numbers*

Prem **perf** al panell del programa: la taula mostra la **latència** i els **ports d'execució** de cada instrucció.

Amb aquestes dades, estima el **temps mínim per suma** (cicles per operació algorísmica) de cada versió: recorda que el rendiment pot estar **limitat per la latència** o **limitat pel throughput**, i tingues en compte els elements processats per iteració del bucle (S).

És una predicció: la targeta següent la comprova.

*Només predicció (es comprova a la targeta següent)*

**1. SUM-scalar** — Resposta correcta: 2 cicles/suma (tolerància 0.02)

**2. SUM-simd** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)

**3. SUM-scalar4** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)

**4. SUM-simd4** — Resposta correcta: 0.125 cicles/suma (tolerància 0.01)

*En desar:* Predicció desada. Continua per comprovar-la.

---

## Pregunta 9 — Les cotes de cada versió

*id: `q-bounds` · question · numbers*

Explora el panell d'**Anàlisi estàtica** per comprovar el **temps mínim per suma** de cada versió, corregeix els números si cal i envia'ls.

El **graf de dependències** del programa SUM-scalar mostra una iteració. Tanca la finestra emergent per explorar les cotes de throughput. Per veure un altre programa, obre el panell del programa (la franja de l'esquerra) i tria'l.

**1. SUM-scalar** — Resposta correcta: 2 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: la cadena sum → sum té una suma de 2 cicles per iteració, i cada iteració suma 1 element: limitat per la latència.
- *Si falla:* Mira la línia de dalt del panell: el temps mínim per iteració (S = 1).

**2. SUM-simd** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: una suma vectorial de 2 cicles per iteració, que suma 4 elements: 2 / 4 = 0,5. Limitat per la latència.
- *Si falla:* El temps mínim per iteració dividit per S = 4.

**3. SUM-scalar4** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 4 cadenes de 2 cicles, i 4 sumes per iteració en 2 ports (P1, P5): 2 cicles per 4 elements.
- *Si falla:* El temps mínim per iteració dividit per S = 4.

**4. SUM-simd4** — Resposta correcta: 0.125 cicles/suma (tolerància 0.01)
- *Si encerta:* Correcte: 4 sumes vectorials en 2 ports: 2 cicles per 16 elements = 0,125.
- *Si falla:* El temps mínim per iteració dividit per S = 16.

**Pista:** A **Anàlisi estàtica**, la línia de dalt dona el temps mínim per iteració (el més gran de les cotes de latència i de throughput). Cada iteració suma S elements: divideix per S.

**Mostra-m'ho:** Tria cada programa al panell del programa i llegeix el mínim de la línia de dalt: els programes SUM-scalar i SUM-simd tenen una cadena de sumes (2 cicles); els programes SUM-scalar4 i SUM-simd4 tenen 4 sumes per iteració en 2 ports. Després divideix per S: 1, 4, 4 i 16.

---

## Targeta 10 — Limitat per la latència o pel throughput

*id: `diagnosis` · step*

El processador simulat suma doubles en **2 ports** (P1 i P5), amb una **latència de 2 cicles**: comencen fins a 2 sumes per cicle, i cadascuna triga 2 cicles.

• Els programes **SUM-scalar** i **SUM-simd** tenen **una cadena** de sumes (un acumulador): cada suma espera l'anterior. Estan **limitats per la latència**: 2 cicles per suma, i els dos sumadors (P1, P5) només estan ocupats 1/4 del temps.

• Els programes **SUM-scalar4** i **SUM-simd4** tenen **4 cadenes independents**: 4 sumes en curs, just les que admeten 2 ports × 2 cicles de latència (llei de Little). Arriben a la **cota de throughput** dels ports: 4 vegades més ràpid que una cadena.

Així, les cotes prediuen: els programes SUM-simd i SUM-scalar4 són 4 vegades més ràpids que el programa SUM-scalar, i el programa SUM-simd4 és **16 vegades** més ràpid (4 pel vector × 4 per les cadenes).

---

## Targeta 11 — El processador GC-base

*id: `check-ports` · step*

Ara es mostra el panell del **processador** a dalt a l'esquerra, amb el nom **GC-base** (en aquesta lliçó no es pot canviar).

Prem **Explora** i comprova que la latència i els ports de cada instrucció del panell del programa (columnes **Latència** i **Ports**, amb **perf**) són els del processador: cada port mostra a la seva caixa els tipus d'operació que executa (**FP +**: les sumes de doubles; **MEM LD**: els loads), i un clic en un port en mostra les latències. Per exemple, les sumes de doubles (FLOAT.ADD, VFLOAT.ADD) a P1 i P5, i els loads (MEM.LOAD, VMEM.LOAD) a P2 i P3.

*Mentre explora:* El panell del **processador** mostra la configuració del processador GC-base (en aquesta lliçó no es pot canviar). Cada port mostra els seus tipus d'operació (un clic a sobre, les seves latències): comprova que les columnes **Latència** i **Ports** del panell del programa (**perf**) hi coincideixen: p. ex., FLOAT.ADD i VFLOAT.ADD a P1 i P5, els loads a P2 i P3. Quan acabis, prem aquí.

---

## Targeta 12 — Simulació automàtica?

*id: `sim-auto` · step*

A partir d'ara simularàs. RVCAT pot simular **automàticament** cada vegada que canvies alguna cosa del programa o del processador: els resultats estan sempre al dia, però cada canvi pot trigar una mica més. O pot simular només quan prems **Simula**.

Tria una opció. La pots canviar quan vulguis a **⚙ Opcions**, al costat de Simula: *Simular automàticament després de cada canvi*. (Els canvis que fan les targetes de la lliçó mai no llancen una simulació per si sols.)

**Opcions:**

- Simular automàticament → 
- Amb el botó Simula → 

---

## Targeta 13 — Simula les quatre versions

*id: `simulate-all` · step*

**Explora:** simula els quatre programes amb N = 1.000 (tria cadascun amb el selector del panell del programa i prem **Simula**). Prem **Desa els resultats** després de cada simulació per comparar-les a la taula de resultats.

Compara el temps per suma de cadascun amb la seva cota. Fixa't també en els **percentatges d'ús dels recursos** del processador (el diagrama del panell del processador) i en el **percentatge del camí crític** de cada instrucció (la columna **% crít.** del panell del programa).

**Continua** s'activa quan els resultats dels quatre programes estan desats.

*Per continuar:* Simula els quatre programes i desa cada resultat (Desa els resultats)

*Mentre explora:* Simula els quatre programes i desa cada resultat (**Desa els resultats**). Quan acabis, prem **Continua**.

---

## Pregunta 14 — Speedup de la millor versió

*id: `q-speedup` · question · number*

Quin **speedup** aconsegueix la versió més ràpida respecte al programa SUM-scalar?

Als resultats desats, prem **☆** a la columna **Speedup** de la fila del programa SUM-scalar: passa a ser la referència, i la columna dona el speedup de cada versió respecte a ella.

**Resposta correcta:** 14.87 × (tolerància 0.3)

- *Si encerta:* Correcte: el programa SUM-simd4 és gairebé 15 vegades més ràpid: 4 pel vector × 4 per les cadenes independents, una mica menys de 16 pels seus primers cicles.
- *Si falla:* Prem ☆ a la fila del programa SUM-scalar i llegeix el Speedup de la versió més ràpida.

**Pista:** Als resultats desats, prem ☆ a la fila del programa SUM-scalar: passa a ser la referència, i la columna **Speedup** dona el speedup de cada versió respecte a ella.

**Mostra-m'ho:** La columna Speedup està marcada: llegeix el valor més gran.

---

## Targeta 15 — Dos límits del rendiment

*id: `summary` · step*

El mateix bucle original mostra dos límits del rendiment, segons les transformacions que es demanen al compilador:

• **Latència**: una cadena de sumes (programes SUM-scalar, SUM-simd).  
• **Throughput** dels ports d'execució: diverses cadenes (programes SUM-scalar4, SUM-simd4).

Trencar la dependència (×4) i vectoritzar (×4) es multipliquen: fins a ×16 (gairebé ×15 aquí).

Fins ara les dades han arribat sempre a temps: ara analitzarem l'efecte d'una jerarquia de memòria realista.

*Botons:* Jerarquia de memòria: la cache · En profunditat: el temps real del programa SUM-scalar

---

## Targeta 15a — En profunditat: el temps real del programa SUM-scalar

*id: `real-time` · step*

El programa SUM-scalar es va executar en un **Intel Core i5-12400** real (un nucli Golden Cove) amb N = 1.000, cridant my_sum **Rep = 100.000.000 vegades** (10^11 sumes):

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Per suma: **1,86 cicles** i 4,02 instruccions. I un salt mal predit per crida: la sortida del bucle (el predictor aposta per *go back* també l'última vegada).

**1,86 és per sota de la cota de latència de 2 cicles!** Com pot ser? T'ajudarem a trobar l'explicació per tu mateix. Les targetes següents ho simulen a RVCAT amb **N = 20 i Rep = 2** (Rep: crides a my_sum), ja posats al panell del programa.

---

## Targeta 15b — Dues crides al timeline

*id: `calls-detailed` · step*

El **Timeline** mostra el programa SUM-scalar amb **N = 20 i Rep = 2**: dues crides de 20 iteracions. Una crida triga 48 cicles; les dues crides, **83 cicles**: la segona n'afegeix 35.

Explora'l: baixa fins al final de la primera crida. El seu últim *if c go back* està **mal predit**: el processador continua pel **camí equivocat**, una iteració més del bucle, les instruccions de la qual entren al motor d'execució. Quan el salt s'executa, es **descarten** (x), i el processador espera la **penalització del salt** (10 cicles) abans de fer el dispatch de les primeres instruccions de la crida següent.

El salt només necessita *i*, que es calcula molt aviat, així que s'executa molt abans que les últimes sumes de sum. Per això la segona crida comença abans que acabi la cadena de la primera, però 10 cicles més tard del que podria.

*Mentre explora:* Baixa (roda, o Av Pàg) fins al final de la primera crida: l'últim *if c go back*, les instruccions del camí equivocat (x) i les primeres instruccions de la segona crida. Fes clic en una cel·la, o en una instrucció (la primera columna), per fixar-la i llegir-ne els detalls; el minimapa (la franja de la dreta) mostra tot el timeline: fes-hi clic per anar-hi. Quan acabis, prem aquí.

---

## Targeta 15c — Sense la penalització del salt

*id: `calls-no-penalty` · step*

Les mateixes dues crides amb una **penalització del salt de 0 cicles**: triguen **73 cicles** en lloc de 83. La segona crida només n'afegeix 25: la seva cadena de sumes s'executa alhora que el final de la cadena de la primera crida, a l'altre sumador.

Explora'l i compara el final de la primera crida amb la targeta anterior.

*Mentre explora:* Penalització del salt 0: baixa fins al final de la primera crida i compara-ho amb la targeta anterior. Quan acabis, prem aquí.

---

## Targeta 15d — La vista compacta del timeline

*id: `calls-compact` · step*

La vista **compacta** del timeline mostra moltes més iteracions: sense lletres, només colors (gris fosc: execució; una línia fina: la resta de la vida de la instrucció). Mostra les instruccions marcades al panell del programa: aquí totes.

Aquí N = 100, Rep = 2 i una penalització del salt de 0: la vista compacta simula fins a 600 instruccions (120 iteracions), just per veure el final de la primera crida i el principi de la segona.

La primera suma de la segona crida comença al cicle **191**, mentre que l'última suma de la primera crida comença al cicle **204**.

Explora-la: busca on comencen les sumes de la segona crida quan les de la primera encara no han acabat.

*Mentre explora:* Vista compacta: busca on comencen les sumes de la segona crida quan les de la primera encara no han acabat. La segona crida comença a la iteració 100: fes clic a prop del final del minimapa (la franja de la dreta). Quan acabis, prem aquí.

---

## Targeta 15e — Per què 1,86 cicles per suma

*id: `calls-end` · step*

Les crides només se solapen mentre el final d'una crida i el principi de la següent caben juntes al **ROB**. El processador GC-base té 64 entrades: unes 12 iteracions de 5 instruccions. Amb N = 1.000 una crida triga uns 2.000 cicles, i el solapament n'estalvia menys de 20: RVCAT dona **2,00** cicles per suma, amb qualsevol penalització del salt.

El nucli real té un ROB de **512 entrades**, i el seu bucle té 4 instruccions x86: hi caben més de 100 iteracions. La crida següent comença uns 140 cicles abans que acabi l'anterior, i el temps per suma baixa a **1,86**.

El processador torna a la seva configuració, amb N = 1.000 i Rep = 1.

---

## Targeta 16 — Jerarquia de memòria: la cache

*id: `cache-intro` · step*

Fins ara cada LOAD ha obtingut la seva dada amb la latència de la seva instrucció, com si les dades fossin sempre a prop del processador. Ara les dades vénen de la **memòria principal** (MM), a través d'una **cache**:

Portsd'execucióLOADCache L1blocsFill buffersMemòriaprincipal(MM)latència
1. LOAD: el seu bloc?
1. encert: dada
1. fallada
1. petició
1. bloc
1.
1. bloc instal·lat

dades als LOAD que esperen

• La memòria es divideix en **blocs** de la mateixa mida (64 bytes, 8 doubles, és una mida habitual; RVCAT permet configurar-la), i la **cache L1** en guarda una còpia d'alguns. Un LOAD el bloc del qual és a la cache (**encert**) obté la seva dada amb la latència de la seva instrucció.  
• Un LOAD el bloc del qual no és a la cache (**fallada**) necessita un **fill buffer**, que demana el bloc a la MM i l'espera: la latència de la MM i el temps de la transferència. Quan el bloc arriba, s'instal·la en una línia de la cache, i els LOAD que l'esperen reben la seva dada.  
• Una fallada a un bloc ja demanat espera al mateix fill buffer. Quan tots els fill buffers estan ocupats, una fallada nova espera que en quedi un de lliure: els fill buffers limiten quants blocs poden estar en camí alhora.

Els programes d'aquesta lliçó no tenen STOREs: els write buffers i el store buffer de RVCAT no els afecten.

---

## Targeta 17 — Una cache de 4 línies, en ordre

*id: `cache-setup` · step*

El processador té ara una **cache de 4 línies**, cadascuna amb un bloc de memòria de 32 bytes (4 doubles): 128 bytes, lloc per a **16 elements** de V. Una fallada porta el seu bloc de la MM en 12 cicles. Mira la caixa **Memòria** del panell del processador.

I el **ROB té 1 entrada**: una instrucció només fa el dispatch quan l'anterior s'ha retirat. L'execució és **en ordre i sense solapament**: cada fallada afegeix el temps de portar el seu bloc de la MM.

V té N = 16 elements (128 bytes, 4 blocs), i my_sum es crida una vegada (Rep = 1). La cache comença buida.

---

## Pregunta 18 — Fallades en fred

*id: `q-cold` · question · numbers*

El programa SUM-scalar amb N = 16 i Rep = 1 (ja posats). **Primer respon**: quantes **fallades** hi ha, i quin és el temps per suma? Pensa: quants accessos consecutius a V van al mateix bloc? I, amb ROB = 1, quant triga cada instrucció?

Després **comprova-ho** simulant (**Simula**): les fallades són **Fallades primàries**, i el temps per suma és **Cycles/iter**.

**1. Fallades** — Resposta correcta: 4 fallades (tolerància 0)
- *Si encerta:* Correcte: V ocupa 4 blocs, i el primer accés a cada bloc falla: **fallades en fred**, perquè la cache comença buida. Els 3 accessos següents al bloc encerten.
- *Si falla:* Simula, i llegeix Fallades primàries al panell de simulació.

**2. Temps per suma** — Resposta correcta: 23.06 cicles/suma (tolerància 0.07)
- *Si encerta:* Correcte. Amb ROB = 1, cada instrucció triga la seva latència més 2 cicles (el seu dispatch D i la seva escriptura W; la següent fa el dispatch al cicle del seu retire R): el LOAD 5 + 2 = 7, la suma 2 + 2 = 4, i les altres tres 1 + 2 = 3 cadascuna: 20 cicles per iteració quan el LOAD encerta. Una fallada afegeix 12 cicles, una vegada cada 4 iteracions: 20 + 12 / 4 = 23.
- *Si falla:* Amb ROB = 1, cada instrucció triga la seva latència més 2 cicles; una fallada afegeix 12 cicles. Simula i llegeix Cycles/iter.

**Pista:** Un bloc guarda 4 doubles: només falla el primer accés a cada bloc. Amb ROB = 1, cada instrucció triga la seva latència + 2 cicles, una darrere l'altra.

**Mostra-m'ho:** Fallades: 16 elements ÷ 4 per bloc. Temps d'una iteració que encerta: (5 + 2) + (2 + 2) + 3 × (1 + 2); una fallada afegeix 12 cicles, una vegada cada 4 iteracions.

---

## Targeta 19 — Les fallades al timeline

*id: `cache-timeline` · step*

El **Timeline** mostra tota l'execució: 16 iteracions. Amb ROB = 1 només hi ha una instrucció en curs: cadascuna comença quan l'anterior es retira.

El LOAD *t0 = V[i]* de la iteració 0 **falla**: després dels seus 5 cicles d'accés, **m** (el seu bloc ve de la memòria), 12 cicles més. Els LOAD de les iteracions 1, 2 i 3 **encerten**: els seus elements són al mateix bloc, ja a la cache. La iteració 4 llegeix un bloc nou i torna a fallar.

Desplega les files de la memòria: fes clic a **▸ Memòria**, i després a **▸ Cache** i **▸ Fill**. Veuràs l'ús del bus amb la MM (**MM**), les línies de la cache (**C0** a **C3**) i els fill buffers (**F0**, **F1**). (No es mostren les files dels write buffers ni del store buffer: no hi ha STOREs.)

*Mentre explora:* Desplega **▸ Memòria**, **▸ Cache** i **▸ Fill**. Fes clic a les cel·les **m** d'un LOAD que falla, i a les cel·les de les files **MM**, **C0** i **F0** als mateixos cicles, per llegir-ne els detalls. Les fletxes del teclat (← → ↑ ↓) mouen pel timeline. Quan acabis, prem aquí.

---

## Pregunta 20 — Tornar a cridar-la

*id: `q-reuse` · question · numbers*

Ara my_sum es crida **dues vegades** amb el mateix vector (N = 16 i Rep = 2, ja posats). Quantes fallades té la **segona crida**, i quin és el temps per suma, **de mitjana a les dues crides** (els cicles de les dues crides dividits per les seves 32 sumes)? Respon, i després comprova-ho simulant (**Fallades per crida**: següents, i **Cycles/iter**).

**1. Fallades de la 2a crida** — Resposta correcta: 0 fallades (tolerància 0)
- *Si encerta:* Correcte: els 4 blocs de V caben a la cache, així que la segona crida els troba tots: només encerts. Les dades es **reutilitzen**.
- *Si falla:* Simula, i llegeix Fallades per crida (1a · següents) al panell de simulació.

**2. Temps per suma (mitjana)** — Resposta correcta: 21.66 cicles/suma (tolerància 0.17)
- *Si encerta:* Correcte: les 4 fallades de la primera crida es reparteixen ara entre 32 sumes: 20 + 4 × 12 / 32 = 21,5. La simulació dona una mica més, 21,81: la sortida de la primera crida és un salt mal predit (10 cicles, 10 / 32 = 0,31 per suma).
- *Si falla:* Llegeix Cycles/iter al panell de simulació.

**Pista:** Caben els 4 blocs de V a la cache de 4 línies? Aleshores la segona crida els hi troba. El temps per suma és la mitjana de les 32 sumes de les dues crides.

**Mostra-m'ho:** Cicles de les dues crides: 32 sumes × 20 cicles + les fallades de la primera crida × 12 cicles; divideix per 32. (La simulació hi afegeix una mica: la sortida de la primera crida és un salt mal predit.)

---

## Pregunta 21 — El doble de la cache

*id: `q-capacity` · question · numbers*

Ara V té **N = 32** elements: 256 bytes, 8 blocs, el doble de la cache. my_sum es continua cridant dues vegades (Rep = 2). Quantes fallades té cada crida, i quin és el temps per suma de mitjana a les dues crides? Respon, i després comprova-ho simulant.

**1. Fallades de la 1a crida** — Resposta correcta: 8 fallades (tolerància 0)
- *Si encerta:* Correcte: 8 blocs, 8 fallades en fred.
- *Si falla:* Llegeix Fallades per crida (1a) al panell de simulació.

**2. Fallades de la 2a crida** — Resposta correcta: 8 fallades (tolerància 0)
- *Si encerta:* Correcte: quan la primera crida llegeix V[16], la cache és plena, i es reemplaça el bloc usat fa més temps (V[0..3]); i així successivament, de manera que al final la cache guarda la segona meitat de V. La segona crida comença per V[0], que ja no hi és, i un altre cop falla cada bloc: **fallades de capacitat**, la cache és massa petita per a les dades que es reutilitzen.
- *Si falla:* Llegeix Fallades per crida (següents) al panell de simulació.

**3. Temps per suma (mitjana)** — Resposta correcta: 23.08 cicles/suma (tolerància 0.09)
- *Si encerta:* Correcte: 23, com una crida amb fallades en fred: tornar a cridar-la no ajuda. La simulació dona 23,16: la sortida mal predita de la primera crida afegeix 10 / 64 = 0,16 per suma.
- *Si falla:* Llegeix Cycles/iter al panell de simulació.

**Pista:** V té ara 8 blocs, i la cache té 4 línies: quan acaba la primera crida, quins blocs hi ha a la cache (es reemplaça el que fa més temps que es va fer servir)? Troba la segona crida V[0..3]?

**Mostra-m'ho:** La simulació està feta: els valors estan marcats al panell de simulació.

---

## Pregunta 22 — El programa SUM-simd amb la cache

*id: `q-cache-simd` · question · numbers*

Ara el programa **SUM-simd**, amb N = 16 i Rep = 1 (ja posats). Cada LOAD vectorial llegeix 4 doubles: 32 bytes, un bloc sencer. Quantes fallades hi ha, i quin és el temps per suma (**Cycles/Alg Oper**)? Respon, i després comprova-ho simulant.

Pots comptar els cicles d'una iteració al Timeline, i deduir el temps per suma.

**1. Fallades** — Resposta correcta: 4 fallades (tolerància 0)
- *Si encerta:* Correcte: els mateixos 4 blocs, les mateixes 4 fallades en fred. Però ara **falla cada LOAD**: hi ha un LOAD per bloc.
- *Si falla:* Simula, i llegeix Fallades primàries al panell de simulació.

**2. Temps per suma** — Resposta correcta: 8.28 cicles/suma (tolerància 0.05)
- *Si encerta:* Correcte: en ordre, una iteració triga (6 + 2) + (2 + 2) + 3 × 3 = 21 cicles sense la fallada, i 33 amb ella, per a 4 sumes: 33 / 4 = 8,25 (la simulació, 8,31: un cicle més al final). La fallada afegeix el mateix per suma que al programa SUM-scalar (12 / 4 = 3 cicles), però la resta és 4 vegades més ràpida.
- *Si falla:* Llegeix Cycles/Alg Oper al panell de simulació (S = 4).

**Pista:** Cada LOAD vectorial llegeix un bloc sencer: quants LOAD fallen? En ordre, una iteració triga la latència + 2 cicles de cadascuna de les seves 5 instruccions (el LOAD vectorial: 6 cicles), i 12 més si falla; suma 4 elements.

**Mostra-m'ho:** Una iteració: (6 + 2) + (2 + 2) + 3 × (1 + 2) cicles, + 12 per la seva fallada; divideix per 4. També pots comptar els cicles d'una iteració al Timeline.

---

## Targeta 23 — Fallades en fred i de capacitat

*id: `cache-summary` · step*

Amb execució en ordre, cada fallada afegeix el temps de portar el seu bloc de la MM (aquí 12 cicles):

• **Fallades en fred**: el primer accés a cada bloc (1 de cada 4 LOAD al programa SUM-scalar; tots els LOAD al programa SUM-simd).  
• **Reutilització**: quan les dades caben a la cache (aquí N ≤ 16), tornar a cridar la funció les troba allà: només encerts.  
• **Fallades de capacitat**: quan les dades no hi caben (N = 32), els seus blocs es reemplacen abans de tornar-los a usar, i cada crida falla tant com la primera.

Vectoritzar no canvia les fallades per suma (aquí 3 cicles per suma), però fa més ràpida la resta, així que les fallades pesen més: el programa SUM-simd passa de 5,3 a 8,3 cicles per suma (+56%), el programa SUM-scalar de 20 a 23 (+15%).

---

## Targeta 24 — De tornada a l'execució fora d'ordre

*id: `ooo-intro` · step*

El processador torna a ser el processador **GC-base**, amb el seu ROB de **64 entrades**, i la cache de 4 línies (blocs de 32 bytes). El programa SUM-scalar amb **N = 1.000** i Rep = 1, com al principi de la lliçó.

Recorda:  
• Sense fallades, el programa SUM-scalar triga **2 cicles per suma**: cada suma espera l'anterior (la dependència cíclica sum → sum).  
• Falla un LOAD de cada 4 (un per bloc), i una fallada afegeix com a mínim **12 cicles** al seu LOAD.

Però ara l'execució no és en ordre: quines instruccions han d'esperar una fallada?

---

## Pregunta 25 — Prediu el temps per suma

*id: `q-ooo-predict` · question · numbers*

Abans de simular: quin temps per suma esperes per al programa SUM-scalar amb el processador GC-base i aquesta cache? Modela com afectaran les fallades.

És una predicció: les targetes següents la comproven.

*Només predicció (es comprova a la targeta següent)*

**1. Temps per suma** — Resposta correcta: 2.02 cicles/suma (tolerància 0.05)

*En desar:* Predicció desada. Continua per comprovar-la.

---

## Pregunta 26 — La simulació

*id: `q-ooo-result` · question · numbers*

Simula-ho (**Simula**) i compara el resultat amb la teva predicció. Quin temps per suma (**Cycles/iter**) obtens, i quantes **Fallades primàries** i **Fallades secundàries**?

**1. Temps per suma** — Resposta correcta: 2.02 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 2,02, gairebé els 2 cicles per suma sense fallades. Les fallades queden **amagades**: les targetes següents mostren com.
- *Si falla:* Simula, i llegeix Cycles/iter al panell de simulació.

**2. Fallades primàries** — Resposta correcta: 250 fallades (tolerància 0)
- *Si encerta:* Correcte: V té 1.000 × 8 = 8.000 bytes, 250 blocs: una fallada primària per bloc, que el porta de la MM.
- *Si falla:* Llegeix Fallades primàries al panell de simulació.

**3. Fallades secundàries** — Resposta correcta: 750 fallades (tolerància 0)
- *Si encerta:* Correcte: els LOAD dels altres 3 elements de cada bloc s'executen mentre el bloc encara està arribant: esperen el mateix fill buffer (fallades secundàries), sense una petició nova a la MM.
- *Si falla:* Llegeix Fallades secundàries al panell de simulació.

**Pista:** Prem **Simula**, i llegeix **Cycles/iter**, **Fallades primàries** i **Fallades secundàries** al panell de simulació.

**Mostra-m'ho:** La simulació està feta: els valors estan marcats al panell de simulació.

---

## Targeta 27 — On han anat les fallades?

*id: `ooo-timeline` · step*

El **Timeline** mostra les primeres 40 iteracions. Explora'l amb aquestes preguntes:

• Baixa fins a la iteració 20 més o menys (Av Pàg), passades les primeres iteracions, i busca un LOAD *t0 = V[i]* que falli (**m**). Quan arriba la seva dada (**W**), i quan s'executa la suma de la mateixa iteració (**E**)?  
• A què espera aquesta suma (**·**): al seu LOAD, o a la suma anterior?  
• Quantes iteracions hi ha en curs alhora?

*Mentre explora:* Cap a la iteració 20 (Av Pàg), fes clic a la cel·la **W** d'un LOAD que falli, i després a una cel·la **·** de la suma de la mateixa iteració: les fletxes i el panell de detalls mostren a què espera. Fes servir les fletxes del teclat per moure't per la fila. Quan acabis, prem aquí.

---

## Pregunta 28 — Què limita el temps

*id: `q-ooo-why` · question · single*

Amb el processador GC-base i aquesta cache, què limita el temps per suma del programa SUM-scalar?

- **Les fallades de la cache: cada suma espera la dada del seu LOAD** — *❌ Incorrecta*
  - No: mira la suma d'una iteració el LOAD de la qual falla: la seva dada arriba (W) abans que la suma es pugui executar.
- **La cadena de sumes sum → sum: els LOAD s'executen diverses iteracions abans, i les seves fallades acaben abans que les sumes necessitin les seves dades** — *✅ Correcta*
  - Sí: cada suma espera l'anterior, no el seu LOAD. Fora d'ordre, els LOAD de les iteracions següents es despatxen i s'executen aviat, i els 12 cicles d'una fallada caben en aquest marge.
- **Els fill buffers: només 2 blocs poden estar en camí alhora** — *❌ Incorrecta*
  - No: un bloc cada 4 iteracions, és a dir, cada 8 cicles, i triga menys de 20 cicles a arribar: 2 fill buffers són suficients.

**Pista:** Al timeline, cap a la iteració 20, apunta a una cel·la · d'una suma *sum = sum + t0*: la línia de sobre del timeline diu a què espera.

**Mostra-m'ho:** Compara, a la mateixa iteració, la W del LOAD que falla amb la primera E de la seva suma: arriba la dada abans que la suma es pugui executar? A quina instrucció espera la suma?

---

## Targeta 29 — El programa SUM-simd amb la cache

*id: `simd-intro` · step*

Ara el programa **SUM-simd**, amb el mateix processador, la mateixa cache i N = 1.000. Sense fallades triga **0,51 cicles per suma**: una suma vectorial de 4 doubles cada 2 cicles.

Cada LOAD vectorial llegeix 4 doubles, 32 bytes: un bloc sencer. Així que **falla cada LOAD**, i el càlcul necessita un bloc nou cada 2 cicles.

Podrà l'execució fora d'ordre tornar a amagar les fallades?

---

## Pregunta 30 — Prediu el temps per suma

*id: `q-simd-predict` · question · numbers*

Abans de simular: quin temps per suma esperes per al programa SUM-simd amb el processador GC-base i aquesta cache?

És una predicció: la targeta següent la comprova.

*Només predicció (es comprova a la targeta següent)*

**1. Temps per suma** — Resposta correcta: 1.51 cicles/suma (tolerància 0.05)

*En desar:* Predicció desada. Continua per comprovar-la.

---

## Pregunta 31 — La simulació del programa SUM-simd

*id: `q-simd-result` · question · numbers*

Simula-ho (**Simula**) i compara el resultat amb la teva predicció. Quin temps per suma (**Cycles/Alg Oper**) obtens, i quantes **Fallades primàries** i **Fallades secundàries**?

**1. Temps per suma** — Resposta correcta: 1.51 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 1,51, el triple dels 0,51 sense fallades. Aquesta vegada les fallades **no queden amagades**.
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**2. Fallades primàries** — Resposta correcta: 250 fallades (tolerància 0)
- *Si encerta:* Correcte: els mateixos 250 blocs de V.
- *Si falla:* Simula, i llegeix Fallades primàries al panell de simulació.

**3. Fallades secundàries** — Resposta correcta: 0 fallades (tolerància 0)
- *Si encerta:* Correcte: cada LOAD llegeix un bloc sencer, així que cap altre LOAD l'espera.
- *Si falla:* Simula, i llegeix Fallades secundàries al panell de simulació.

**Pista:** Prem **Simula**, i llegeix **Cycles/Alg Oper**, **Fallades primàries** i **Fallades secundàries** al panell de simulació.

**Mostra-m'ho:** La simulació està feta: els valors estan marcats al panell de simulació.

---

## Targeta 32 — Els blocs no arriben a temps

*id: `simd-timeline` · step*

Explora el **Timeline**. Desplega **▸ Memòria** i després **▸ Fill**, i mira els fill buffers **F0** i **F1** i els LOAD:

• Quant de temps està ocupat un fill buffer amb cada bloc?  
• A què esperen els LOAD abans que la seva fallada pugui anar a la MM (**f**)?  
• Aleshores, cada quant pot arribar un bloc nou?

*Mentre explora:* Desplega **▸ Memòria** i **▸ Fill**. Fes clic a una cel·la de **F0** i a una cel·la **f** d'un LOAD per llegir-ne els detalls; les fletxes del teclat mouen per la fila. Quan acabis, prem aquí.

---

## Pregunta 33 — El ritme d'arribada dels blocs

*id: `q-simd-rate` · question · numbers*

Cada fill buffer està ocupat uns **12 cicles** amb cada bloc, i n'hi ha **2**. Quants cicles per iteració permet l'arribada dels blocs (un bloc per iteració), i quants cicles per suma?

**1. Temps per iteració** — Resposta correcta: 6 cicles/iteració (tolerància 0.1)
- *Si encerta:* Correcte: 2 blocs en camí cada 12 cicles: arriba un bloc cada 12 / 2 = 6 cicles, i cada iteració en necessita un.
- *Si falla:* Blocs en camí alhora ÷ temps de cada bloc = blocs per cicle.

**2. Temps per suma** — Resposta correcta: 1.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 6 / 4 = 1,5 cicles per suma (la simulació: 1,51). El límit és el ritme d'arribada de les dades, no les sumes (2 cicles per iteració).
- *Si falla:* Cada iteració suma 4 elements.

**Pista:** Blocs en camí alhora ÷ cicles que cada bloc ocupa el seu fill buffer = blocs per cicle. Cada iteració necessita un bloc, i suma 4 elements.

**Mostra-m'ho:** 2 fill buffers, 12 cicles cadascun: un bloc cada 12 ÷ 2 cicles, és a dir, una iteració cada 12 ÷ 2 cicles; per suma, divideix per 4.

---

## Pregunta 34 — Més fill buffers

*id: `q-simd-fill` · question · numbers*

Augmenta el nombre de **fill buffers** (fes clic a la caixa **Memòria** del panell del processador, i després a *Configura la cache…*) i simula. Quin temps per suma obtens amb 3 i amb 4 fill buffers?

**1. 3 fill buffers** — Resposta correcta: 1.02 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: un bloc cada 12 / 3 = 4 cicles: 4 / 4 = 1 cicle per suma.
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**2. 4 fill buffers** — Resposta correcta: 0.83 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: un bloc cada 12 / 4 = 3 cicles donaria 0,75; la simulació dona 0,83: un altre recurs limita els blocs en camí. (La cache té 4 línies, i no pot tenir més fill buffers que línies.)
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**Pista:** Fes clic a la caixa **Memòria** del panell del processador, i després a **Configura la cache…**; canvia **Fill buffers** a 3, aplica, i simula. Després el mateix amb 4.

**Mostra-m'ho:** El processador té ara 3 fill buffers i la simulació està feta: llegeix Cycles/Alg Oper. Després canvia-ho a 4 i torna a simular.

---

## Targeta 35 — Les línies de la cache

*id: `lines-intro` · step*

Amb 4 fill buffers el programa SUM-simd triga 0,83 cicles per suma, no 0,75. Una fallada també necessita una **línia de la cache**, on s'escriu el seu bloc quan arriba: la línia està ocupada (**r**) mentre el bloc està en camí. Per això una cache no pot tenir més fill buffers que línies: no es podrien fer servir mai.

El processador té ara **4 fill buffers** i **4 línies de cache**. Explora el **Timeline**: desplega **▸ Memòria**, **▸ Cache** i **▸ Fill**.

• Quants fill buffers estan ocupats, i quantes línies estan rebent un bloc?  
• A què esperen els LOAD (**f**): a un fill buffer o a una línia?  
• Cada quant rep un fill buffer un bloc nou? I una línia?

*Mentre explora:* Desplega **▸ Memòria**, **▸ Cache** i **▸ Fill**. Fes clic a una cel·la **f** d'un LOAD, i a les cel·les d'una línia (**C0**) mentre rep el seu bloc, per llegir-ne els detalls; les fletxes del teclat mouen per la fila. Quan acabis, prem aquí.

---

## Pregunta 36 — Blocs en camí i línies

*id: `q-lines-rate` · question · numbers*

Cada línia rep un bloc durant **12 cicles** i comença a rebre el següent un cicle després: un bloc cada 13 cicles (un fill buffer, cada 12 cicles). Amb **4 línies**, quants cicles per iteració permet l'arribada dels blocs (un bloc per iteració), i quants cicles per suma?

**1. Temps per iteració** — Resposta correcta: 3.27 cicles/iteració (tolerància 0.06)
- *Si encerta:* Correcte: 4 línies, cadascuna un bloc cada 13 cicles: un bloc cada 13 / 4 = 3,25 cicles.
- *Si falla:* Línies ÷ cicles per bloc de cada línia = blocs per cicle.

**2. Temps per suma** — Resposta correcta: 0.82 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 3,25 / 4 = 0,81 cicles per suma (la simulació: 0,83). Amb 4 fill buffers i 4 línies, les línies limiten els blocs en camí una mica més que els fill buffers.
- *Si falla:* Cada iteració suma 4 elements.

**Pista:** Com amb els fill buffers: línies que reben un bloc alhora ÷ cicles per bloc de cada línia = blocs per cicle.

**Mostra-m'ho:** 4 línies, un bloc cada 13 cicles cadascuna: un bloc cada 13 ÷ 4 cicles, és a dir, una iteració cada 13 ÷ 4 cicles; per suma, divideix per 4.

---

## Pregunta 37 — Més línies i fill buffers

*id: `q-lines-more` · question · numbers*

Augmenta alhora el nombre de **línies de cache** i de **fill buffers** (fes clic a la caixa **Memòria** del panell del processador, i després a *Configura la cache…*) i simula. Quin temps per suma obtens amb 5, 6 i 7 línies (i tants fill buffers com línies)?

**1. 5 línies** — Resposta correcta: 0.67 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 13 / 5 = 2,6 cicles per bloc: 0,65 per suma (la simulació: 0,67).
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**2. 6 línies** — Resposta correcta: 0.56 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 13 / 6 = 2,2 cicles per bloc: 0,54 per suma (la simulació: 0,56).
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**3. 7 línies** — Resposta correcta: 0.52 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 13 / 7 = 1,9 cicles per bloc, menys que els 2 cicles de cada suma vectorial: les dades arriben a temps, i la cadena de sumes torna a ser el límit (0,52, com sense fallades).
- *Si falla:* Simula, i llegeix Cycles/Alg Oper al panell de simulació.

**Pista:** Fes clic a la caixa **Memòria**, i després a **Configura la cache…**; canvia les línies de cache i els fill buffers a 5, aplica, i simula. Després 6 i 7.

**Mostra-m'ho:** La cache té ara 5 línies i 5 fill buffers, i la simulació està feta: llegeix Cycles/Alg Oper. Després 6 i 7.

---

## Targeta 38 — Fora d'ordre: amagar les fallades

*id: `ooo-summary` · step*

Mentre un LOAD espera el seu bloc, el processador continua despatxant i executant les iteracions següents: fins a 64 instruccions al ROB. Al programa SUM-scalar els LOAD van per davant de les sumes, i una fallada acaba abans que la seva suma necessiti la dada: **la latència de les fallades queda amagada**, i la cadena de sumes (2 cicles per suma) continua sent el límit. Amb un ROB més petit el marge és més curt: amb 32 entrades, 2,9 cicles per suma; amb 16, 5,5.

Però amagar la latència no és suficient quan les dades es necessiten més de pressa del que arriben. El programa SUM-simd necessita un bloc cada 2 cicles, i cada fill buffer en porta un cada 12 cicles: amb 2 fill buffers, un bloc cada 6 cicles (1,51 cicles per suma en lloc de 0,51). **Més blocs en camí alhora** (més fill buffers) porten les dades més de pressa. Una fallada també necessita una línia de la cache mentre arriba el seu bloc: els blocs en camí estan limitats pels fill buffers **i** per les línies. Amb 7 fill buffers i 7 línies, el programa SUM-simd triga 0,52 cicles per suma, com sense fallades.

---

## Targeta 39 — Prefetching per maquinari

*id: `pf-intro` · step*

Amb un ROB de 64 entrades, l'execució fora d'ordre amaga les fallades del programa SUM-scalar. Ara el processador té un **ROB de 16 entrades**: el marge és massa curt per amagar-les.

Els processadors reals tenen una altra ajuda: un **prefetcher**, una unitat que veu que un LOAD recorre un vector i en demana els blocs següents abans que el LOAD els necessiti. RVCAT en modela un de senzill: quan un LOAD accedeix al bloc B, demana també el bloc **B + D** (D: la **distància de prefetch**, en blocs; 0: sense prefetching).

Un prefetch fa servir un fill buffer i una línia de la cache, com una fallada; si no n'hi ha cap de lliure, es descarta. Mira la caixa **Memòria** del panell del processador (un clic a sobre explica la cache).

---

## Pregunta 40 — Sense prefetching

*id: `q-pf-base` · question · numbers*

Primer sense prefetching (D = 0): simula el programa SUM-scalar amb el ROB de 16 entrades. Quin temps per suma (**Cycles/iter**) obtens?

**1. Temps per suma** — Resposta correcta: 5.51 cicles/suma (tolerància 0.03)
- *Si encerta:* Correcte: 5,51, gairebé el triple dels 2,02 amb el ROB de 64: amb 16 entrades, els LOAD no poden anar prou per davant per amagar els 12 cicles de les fallades.
- *Si falla:* Simula, i llegeix Cycles/iter al panell de simulació.

**Pista:** Prem **Simula**, i llegeix **Cycles/iter** (programa SUM-scalar: una suma per iteració).

**Mostra-m'ho:** La simulació està feta: el valor està marcat al panell de simulació.

---

## Pregunta 41 — A quina distància?

*id: `q-pf-distance` · question · numbers*

Un prefetch és útil si el seu bloc arriba abans que el LOAD el necessiti. Un bloc guarda 4 elements, i el programa SUM-scalar suma un element cada 2 cicles; un bloc triga 12 cicles a arribar de la MM.

Quina és la **distància de prefetch D més petita** (en blocs) que porta els blocs a temps?

**1. Distància D** — Resposta correcta: 2 blocs (tolerància 0)
- *Si encerta:* Correcte: el bucle fa servir un bloc cada 4 × 2 = 8 cicles. Demanat D blocs abans, un bloc té D × 8 cicles per arribar: D × 8 ≥ 12, així que D = 2.
- *Si falla:* Quants cicles triga el bucle a fer servir un bloc sencer? Quants blocs per davant ha d'anar el prefetch per cobrir 12 cicles?

**Pista:** Calcula els cicles que triga el bucle a fer servir un bloc (4 elements, 2 cicles cadascun). Un prefetch D blocs per davant té D vegades aquests cicles per arribar.

**Mostra-m'ho:** Un bloc dura 4 × 2 cicles al bucle. Busca la D més petita amb D × (cicles d'un bloc) ≥ 12.

---

## Pregunta 42 — Prova les distàncies

*id: `q-pf-sim` · question · numbers*

Canvia la **distància de prefetch** (fes clic a la caixa **Memòria** del panell del processador, i després a *Configura la cache…*) a 1, 2 i 3, i simula cadascuna. Quin temps per suma obtens? Fixa't també en els **Prefetches** del panell de simulació.

**1. D = 1** — Resposta correcta: 2.77 cicles/suma (tolerància 0.03)
- *Si encerta:* Correcte: la meitat dels prefetches són tardans (el LOAD espera el bloc en camí): D = 1 només cobreix 8 dels 12 cicles.
- *Si falla:* Simula, i llegeix Cycles/iter al panell de simulació.

**2. D = 2** — Resposta correcta: 2.53 cicles/suma (tolerància 0.03)
- *Si encerta:* Correcte: gairebé tots els prefetches són útils, i el temps baixa de 5,51 a 2,53, a prop dels 2,02 del ROB de 64.
- *Si falla:* Simula, i llegeix Cycles/iter al panell de simulació.

**3. D = 3** — Resposta correcta: 5.51 cicles/suma (tolerància 0.03)
- *Si encerta:* Correcte: torna a 5,51, i no es fa servir cap prefetch. Amb D = 3 la cache necessitaria els blocs B a B + 3 i el que arriba: 5 línies, i en té 4. Cada prefetch reemplaça un bloc portat abans que es faci servir: els prefetches **contaminen** la cache.
- *Si falla:* Simula, i llegeix Cycles/iter al panell de simulació.

**Pista:** Fes clic a la caixa **Memòria**, i després a **Configura la cache…**; canvia la distància de prefetch, aplica, i simula. Llegeix **Cycles/iter** cada vegada.

**Mostra-m'ho:** El processador té ara D = 1 i la simulació està feta: llegeix Cycles/iter i els Prefetches. Després D = 2 i D = 3.

---

## Targeta 43 — Els prefetches al timeline

*id: `pf-timeline` · step*

El **Timeline** mostra el programa SUM-scalar amb D = 2. Desplega **▸ Memòria**, **▸ Cache** i **▸ Fill**:

• A la fila **MM**, **P** és un bloc llegit per un prefetch; a les línies de la cache, **p** és un bloc de prefetch arribant, i **P** un bloc que ja ha arribat i espera que el facin servir.  
• Els LOAD dels primers blocs encara fallen (! i :). Quina és la primera iteració el LOAD de la qual encerta? A partir d'aquí, esperen els LOAD la memòria?

*Mentre explora:* Desplega **▸ Memòria**, **▸ Cache** i **▸ Fill**. Fes clic a una cel·la **P** de MM i a una cel·la **P** d'una línia per llegir-ne els detalls; les fletxes del teclat mouen per la fila. Quan acabis, prem aquí.

---

## Pregunta 44 — I el programa SUM-simd?

*id: `q-pf-simd` · question · single*

El programa SUM-simd, amb el ROB de 64 entrades i 2 fill buffers, trigava 1,51 cicles per suma. El processador té ara una distància de prefetch D = 2: simula-ho. Ajuda el prefetching? Per què?

- **Sí: els blocs arriben abans, i el temps per suma baixa** — *❌ Incorrecta*
  - No: simula-ho: el temps continua sent 1,51, i el panell de simulació mostra que gairebé tots els prefetches es descarten.
- **No: els 2 fill buffers estan sempre ocupats, així que els prefetches es descarten; el límit són els blocs en camí alhora, no la latència** — *✅ Correcta*
  - Sí: un prefetch fa servir els mateixos recursos que una fallada. Quan el límit són els fill buffers, el prefetching no pot portar més blocs per cicle.
- **No: el prefetcher només segueix els LOAD escalars** — *❌ Incorrecta*
  - No: segueix qualsevol LOAD que recorre un vector, també els LOAD vectorials.

**Pista:** Simula-ho, i mira els **Prefetches** del panell de simulació: quants se'n llancen, i quants se'n descarten? Per què es descarta un prefetch?

**Mostra-m'ho:** La simulació està feta: compara Cycles/Alg Oper amb 1,51, i llegeix els Prefetches.

---

## Targeta 45 — Prefetching: a temps, i amb recursos

*id: `pf-summary` · step*

Un prefetcher porta els blocs d'un vector abans que els LOAD els necessitin: **amaga la latència de les fallades sense un ROB gran** (programa SUM-scalar amb un ROB de 16: de 5,51 a 2,53 cicles per suma).

• **Distància**: el bloc ha d'arribar a temps, D × (cicles per fer servir un bloc) ≥ latència de la MM. Massa curta, els prefetches arriben tard; massa llarga, necessiten més línies, i reemplacen blocs abans que es facin servir (contaminació).  
• **Recursos**: un prefetch fa servir un fill buffer, una línia i el bus amb la MM, com una fallada. Quan el límit són aquests recursos (programa SUM-simd amb 2 fill buffers), el prefetching no ajuda.

