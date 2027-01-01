# English: Lesson 7. The cache and a sum of a vector

How much time a miss of the cache costs, in order and out of order; blocks in flight (fill buffers and lines) and prefetching, with four versions of a sum of a vector.

*Text of the lesson `L7-cache` (v30). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 7. The cache and a sum of a vector

*id: `welcome` · step*

In Lessons 1 to 5 every load took the same time. In Lesson 6 you counted the misses of the cache, without time. This lesson joins both: **how much time does a miss cost, and when does the processor hide it?**

The function **my_sum** adds the N elements of a vector V of doubles, compiled in four ways.

Do the **four parts** in order: at the end of each one you come back here.

**Parts:**

1. Four compilations, without misses
2. How much does a miss cost, in order?
3. Out of order: hide the misses
4. Prefetching

End: Summary of the lesson

---

## Card 2 — Four compilations of the same loop

*id: `compile` · step*

Two transformations of the compiler: **SIMD** (4 doubles per instruction) and **4 accumulators** (4 independent chains of sums).

| Program | SIMD | Accumulators | Sums per iteration (S) |
|---|---|---|---|
| SUM-scalar | no | 1 | 1 |
| SUM-simd | 4 doubles | 1 | 4 |
| SUM-scalar4 | no | 4 | 4 |
| SUM-simd4 | 4 doubles | 4 | 16 |

*(Nota)* gcc -Ofast -march=native; -fno-tree-vectorize disables SIMD; -funroll-loops and -fvariable-expansion-in-unroller make the 4 accumulators.

**C2.1** (Box 1/5)

The C code of my_sum: **sum = sum + V[i]**, for i from 0 to N − 1.

**C2.2** (Box 2/5)

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]
    add    $0x8,%rdx                # i = i + 1
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

SUM-scalar: *vaddsd* is a load and an addition, two rows of RVCAT. One sum per iteration, one chain.

**C2.3** (Box 3/5)

110: vaddpd (%rax),%ymm0,%ymm0       # vs[0:3] = vs[0:3] + V[i:i+3]
     add    $0x20,%rax               # i = i + 4
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

SUM-simd: *vaddpd* on a register of 256 bits adds 4 doubles: 4 partial sums, added after the loop.

**C2.4** (Box 4/5)

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

SUM-scalar4: unrolled 4 times, with 4 accumulators, sum0 to sum3: 4 independent chains.

**C2.5** (Box 5/5)

1ec: vaddpd (%r11),%ymm1,%ymm1           # vs0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # vs1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16
     vaddpd -0x40(%r11),%ymm2,%ymm2      # vs2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # vs3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

SUM-simd4: both: 4 vector accumulators, 16 sums per iteration.

---

## Question 3 — The minimum time of each version

*id: `q-bounds` · question · numbers*

The processor GC-base adds doubles in **2 ports** (P1, P5), with a latency of **2 cycles**. What is the **minimum time per sum** of each program?

**1. SUM-scalar** — Right answer: 2 cycles/sum (tolerance 0.02)
- *If right:* Right: the chain of sum, 2 cycles per iteration, 1 sum: limited by the latency.
- *If wrong:* One chain: each addition waits for the previous one.

**2. SUM-simd** — Right answer: 0.5 cycles/sum (tolerance 0.02)
- *If right:* Right: the same chain of 2 cycles, now with 4 sums per iteration: 2 / 4.
- *If wrong:* The chain per iteration, divided by S = 4.

**3. SUM-scalar4** — Right answer: 0.5 cycles/sum (tolerance 0.02)
- *If right:* Right: 4 additions per iteration in 2 ports: 2 cycles for 4 sums. Little: 2 ports × 2 cycles = 4 sums in flight.
- *If wrong:* Four chains: what limits now, a chain or the 2 ports?

**4. SUM-simd4** — Right answer: 0.125 cycles/sum (tolerance 0.01)
- *If right:* Right: 4 vector additions in 2 ports, 2 cycles, for 16 sums: 0.125.
- *If wrong:* 4 vector additions per iteration, in 2 ports, for S = 16 sums.

**Hint:** One chain: the latency of its addition per iteration. Several chains: the additions ÷ 2 ports. Then divide by S.

**Show me:** The minimum time per iteration of the program chosen; divide it by S.

**After answering:**

*Box 1/2:* The processor GC-base, like a Golden Cove core: P1 and P5 add doubles (FP +), also vectors of 4.

*Box 2/2:* Static Analysis of SUM-scalar4: 2 cycles per iteration, for 4 sums.

---

## Question 4 — How much faster?

*id: `q-speedup` · question · single*

How many times faster than SUM-scalar do you expect SUM-simd4 to be?

- **About 4 times: SIMD or the chains, not both** — *❌ Wrong*
  - Compare your four minimum times: 2 and 0.125.
- **About 8 times: 4 for SIMD plus 4 for the chains** — *❌ Wrong*
  - Do the two gains add up, or multiply?
- **Almost 16 times** — *✅ Right*
  - Yes: 2 / 0.125 = 16: 4 for SIMD × 4 for the chains.

**After answering:**

*Box 1/3:* The lesson simulates SUM-scalar (N = 4,096) and saves its result.

*Box 2/3:* And the other three programs.

*Box 3/3:* ☆ in the row of SUM-scalar: the column Speedup compares with it. SUM-simd4: 15.2, almost 16.

---

## Card 5 — Conclusions

*id: `conclusions-bounds` · step*

> One chain: the latency limits. Four chains: the 2 adders limit. SIMD and the chains multiply: × 16.

So far every load found its data in time. Next part: the data come from main memory.

*Buttons:* Back to the contents · In depth: the time of a real core

---

## Card 5a — In depth: the time of a real core

*id: `real-time` · step*

SUM-scalar on an **Intel Core i5-12400** (a Golden Cove core), N = 1,000, calling my_sum **10^8 times**:

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Per sum: **1.86 cycles**, below the latency bound of 2. **How can it be?**

The next card simulates two calls with SUM-twice (N = 20).

---

## Card 5b — Two calls in the timeline

*id: `calls-detailed` · step*

SUM-twice runs the loop of my_sum twice, as two calls, with N = 20: **86 cycles** with the branch penalty of 10 cycles, **76** without it. The second call starts before the chain of the first one ends.

**C5b.1** (Box 1/4)

The exit of the first call, the last *if c go to Loop*, is **mispredicted**: the predictor bets on going back.

**C5b.2** (Box 2/4)

The second call is dispatched after the **penalty** of the branch, 10 cycles.

**C5b.3** (Box 3/4)

Its first sum (cycle 43) starts before the last sum of the first call (cycle 45): the two calls **overlap** in the ROB, each chain in one adder.

**C5b.4** (Box 4/4)

With a penalty of 0, the second call starts at cycle 26: 76 cycles instead of 86.

---

## Question 5c — Why 1.86 cycles per sum?

*id: `calls-end` · question · single*

With N = 1,000, also with two calls, RVCAT gives **2.00** cycles per sum, and the real core **1.86**. Why?

- **The ROB of the real core is larger** — *✅ Right*
  - Yes: GC-base has 64 entries, about 12 iterations: the overlap saves less than 20 of the 2,000 cycles of a call. The real core has 512: more than 100 iterations, about 140 cycles per call.
- **The real core predicts the exit of the loop, and pays no penalty** — *❌ Wrong*
  - perf counts one misprediction per call (branch-misses), also in the real core.
- **The real core adds doubles with a latency below 2 cycles** — *❌ Wrong*
  - Its latency is 2 cycles too. What did the overlap of two calls depend on?

---

## Card 6 — A miss costs time

*id: `cache-intro` · step*

As in Lesson 6, the cache keeps blocks of memory in its lines. Now time counts:

ExecutionportsLOADL1 cacheblocksFill buffersMainmemory(MM)latency
1. LOAD: its block?
1. hit: data
1. miss
1. request
1. block
1.
1. block installed

data to the waiting LOADs

**Hit**: the load takes its latency.

**Miss**: a **fill buffer** asks the main memory (MM) for the block, which arrives 12 cycles later.

A miss to a block already on its way waits in the same fill buffer (**secondary miss**).

*(Nota)* A real MM takes about 100 ns, hundreds of cycles: here 12, so that it fits on the screen. The programs have no STOREs.

---

## Card 7 — A cache of 4 lines, in order

*id: `cache-setup` · step*

SUM-scalar with N = 16: V takes 4 blocks of 32 bytes, and the cache starts empty.

With ROB = 1 each instruction takes its **latency + 2 cycles** (D and W), one after the other.

**C7.1** (Box 1/2)

The cache: **4 lines** of 32 bytes (4 doubles), 2 fill buffers, MM latency 12.

**C7.2** (Box 2/2)

A **ROB of 1 entry**: an instruction is dispatched when the previous one retires. Execution in order.

---

## Question 8 — The time of the misses, in order

*id: `q-cold` · question · numbers*

How many cycles does an iteration take when its load **hits**? How many **cycles per sum** do the misses add?

**1. Iteration that hits** — Right answer: 20 cycles/iteration (tolerance 0)
- *If right:* Right: load 5 + 2, addition 2 + 2, and three instructions of 1 + 2: 20.
- *If wrong:* Latency + 2 of each of the 5 instructions (column Latency).

**2. Added by the misses** — Right answer: 3 cycles/sum (tolerance 0)
- *If right:* Right: a miss of 12 cycles every 4 iterations: 12 / 4 = 3.
- *If wrong:* How many loads of each block miss? Each miss adds 12 cycles.

**Hint:** A block holds 4 doubles: only the first load of each block misses.

**Show me:** The latencies of the instructions: add 2 to each one.

**After answering:**

*Box 1/2:* The lesson simulates without a cache (every load hits) and with the cache of 4 lines, and saves both results.

*Box 2/2:* 20.5 and 23.5 cycles per sum: the 4 misses add 3. The other 0.5: the 2 instructions before the loop (N = 16).

---

## Card 9 — The misses in the timeline

*id: `cache-timeline` · step*

In order, each miss adds its 12 cycles: one every 4 iterations. Click a cell `m` to read its details.

**C9.1** (Box 1/3)

The load of iteration 0 **misses**: after its 5 cycles of access, `m`: 12 cycles waiting for the block from the MM.

**C9.2** (Box 2/3)

At the top, the rows of the memory: the bus with the MM, the lines of the cache (C0 to C3) and the fill buffers (F0, F1).

**C9.3** (Box 3/3)

The load of iteration 1 **hits**: V[1] is in the same block.

---

## Question 10 — Going through V again

*id: `q-reuse` · question · numbers*

SUM-twice adds V **twice**, as two calls of my_sum (an outer loop). How many cycles per sum do the misses add, on average, with N = 16? And with N = 32?

**1. N = 16** — Right answer: 1.5 cycles/sum (tolerance 0)
- *If right:* Right: the 4 blocks stay in the cache: 4 misses of 12 cycles for 32 sums: 1.5.
- *If wrong:* Do the 4 blocks of V fit in the 4 lines? What does the second call find?

**2. N = 32** — Right answer: 3 cycles/sum (tolerance 0)
- *If right:* Right: 3, as with cold misses only: 8 blocks and 4 lines, each call misses 8 times (capacity): 16 × 12 / 64.
- *If wrong:* 8 blocks and 4 lines: which blocks are left for the second call (LRU)?

**Hint:** As in Lesson 6 (Base-twice): the second call only hits if V fits in the cache.

**Show me:** The misses of the simulation, with N = 16.

**After answering:**

*Box 1/3:* The lesson simulates N = 16 without a cache and with it, and saves both results.

*Box 2/3:* N = 16: 21.69 and 23.19 cycles per sum, with 4 misses: 1.5 more.

*Box 3/3:* N = 32: 20.84 and 23.84, with 16 misses: 3 more.

---

## Question 11 — SUM-simd, in order

*id: `q-cache-simd` · question · numbers*

SUM-simd with N = 16: each vector load reads 4 doubles, a whole block. How many cycles per sum do the misses add?

**1. Added by the misses** — Right answer: 3 cycles/sum (tolerance 0)
- *If right:* Right: every load misses, 12 cycles per iteration of 4 sums: 3, as in SUM-scalar.
- *If wrong:* Now every load misses. But how many sums does an iteration do?

**Hint:** One miss of 12 cycles per iteration; how many sums per iteration?

**Show me:** The vector load and its 4 lanes: 4 sums per iteration.

**After answering:**

*Box 1/2:* The lesson simulates without a cache and with it, and saves both results.

*Box 2/2:* 7.31 and 10.31 cycles per sum: the misses add 3 again.

---

## Card 12 — Conclusions

*id: `cache-summary` · step*

> In order, each miss adds its time: 12 cycles per block.

Vectorizing does not change the misses per sum, but it makes the rest faster: SUM-simd goes from 7.3 to 10.3 cycles per sum (+41 %), SUM-scalar from 20.5 to 23.5 (+15 %).

---

## Question 13 — Out of order, with misses

*id: `q-ooo-predict` · question · single*

GC-base again (ROB 64), with the same cache. SUM-scalar, N = 1,000: 2 cycles per sum without misses. With misses?

- **About 2** — *✅ Right*
  - Yes: the next cards show why.
- **About 5: 2 + 12 / 4 for each miss** — *❌ Wrong*
  - A miss adds its time only if someone waits for it. Does each sum wait for its load?
- **About 23, as in order: each miss stops the processor** — *❌ Wrong*
  - Out of order, the processor goes on with the next instructions while a load waits.

**After answering:**

*Box 1/2:* The lesson simulates.

*Box 2/2:* 2.02: almost as without misses. The misses are **hidden**.

---

## Question 14 — Primary and secondary misses

*id: `q-ooo-secondary` · question · numbers*

The 1,000 loads go to 250 blocks: 250 **primary** misses. How many loads are **secondary** misses?

**1. Secondary misses** — Right answer: 750 loads (tolerance 0)
- *If right:* Right: the other 3 loads of each block run while the block is still on its way: they wait in the same fill buffer.
- *If wrong:* The loads run ahead: when the second load of a block runs, has its block arrived?

**Hint:** Out of order, the loads of the next iterations run a few cycles apart.

**Show me:** The misses of the simulation.

**After answering:**

*Box 1/1:* 250 primary and 750 secondary misses.

---

## Question 15 — What limits the time?

*id: `q-ooo-why` · question · single*

**C15.1** (Box 1/2)

Iteration 20: its load misses (`m`), and its data arrives in cycle 54 (`W`).

**C15.2** (Box 2/2)

Its sum executes in cycle 59 (`E`).

What limits the time per sum of SUM-scalar?

- **The misses: each sum waits for the data of its load** — *❌ Wrong*
  - Compare the W of the load with the first E of its sum.
- **The chain of sums** — *✅ Right*
  - Yes: the loads go several iterations ahead of the sums, and the 12 cycles of a miss fit in that margin. With a ROB of 32: 2.89 cycles per sum; of 16: 5.51.
- **The fill buffers: only 2 blocks can be on their way at once** — *❌ Wrong*
  - A block every 4 iterations, every 8 cycles: how many are on their way at once?

**After answering:**

*Box 1/1:* The sum of iteration 20 waits for the sum of iteration 19, not for its load.

---

## Question 16 — SUM-simd, out of order

*id: `q-simd-predict` · question · single*

SUM-simd: 0.52 cycles per sum without misses. Each of its loads reads a whole block, every 2 cycles. With misses?

- **About 0.5: out of order hides the misses again** — *❌ Wrong*
  - A miss takes 12 cycles and there are 2 fill buffers: can they bring a block every 2 cycles?
- **More than 0.5** — *✅ Right*
  - Yes: the blocks do not arrive in time.
- **About 8.3, as in order: every load misses** — *❌ Wrong*
  - Out of order, the next loads do not wait for a miss to end.

**After answering:**

*Box 1/2:* The lesson simulates.

*Box 2/2:* 1.52 cycles per sum: three times 0.52.

---

## Question 17 — The rate of the blocks

*id: `q-simd-rate` · question · numbers*

**C17.1** (Box 1/3)

The loads of iterations 0 and 1 miss: their two blocks travel at once, one in each fill buffer.

**C17.2** (Box 2/3)

The load of iteration 2 waits (`f`) for a free fill buffer, until cycle 20.

**C17.3** (Box 3/3)

At the top, the rows F0 and F1: each fill buffer is busy 12 cycles with each block.

2 fill buffers, each busy 12 cycles per block, and one block per iteration. How many cycles per iteration? Per sum?

**1. Per iteration** — Right answer: 6 cycles/iteration (tolerance 0.1)
- *If right:* Right: 2 blocks every 12 cycles: one every 6.
- *If wrong:* How many blocks arrive every 12 cycles?

**2. Per sum** — Right answer: 1.5 cycles/sum (tolerance 0.02)
- *If right:* Right: 6 / 4 = 1.5 (simulated, 1.52): the limit is the arrival of the data, not the sums.
- *If wrong:* Each iteration does 4 sums.

---

## Question 18 — More fill buffers

*id: `q-simd-fill` · question · numbers*

With **3 fill buffers**, what time per sum do you expect?

**1. 3 fill buffers** — Right answer: 1.02 cycles/sum (tolerance 0.03)
- *If right:* Right: a block every 12 / 3 = 4 cycles, for 4 sums: 1.
- *If wrong:* 3 blocks every 12 cycles; 4 sums per block.

**After answering:**

*Box 1/4:* The lesson puts 3 fill buffers.

*Box 2/4:* And simulates.

*Box 3/4:* 1.03 cycles per sum.

*Box 4/4:* With 4 fill buffers: 0.84, not 12 / 4 / 4 = 0.75. **What else limits?**

---

## Card 19 — The lines of the cache

*id: `lines-intro` · step*

> Blocks on their way at once: as many as free fill buffers **and** free lines.

**C19.1** (Box 1/3)

4 fill buffers: the loads of iterations 0 to 3 miss, and their 4 blocks travel at once.

**C19.2** (Box 2/3)

The load of iteration 4 waits (`f`) until cycle 21, although a fill buffer is free in cycle 20.

**C19.3** (Box 3/3)

A miss also needs a **line**, where its block is written: the line is busy (`r`) while the block arrives, and one more cycle: 13 cycles per block.

---

## Question 20 — Lines and blocks

*id: `q-lines-rate` · question · numbers*

4 lines, each receiving a block every 13 cycles. How many cycles per iteration? Per sum?

**1. Per iteration** — Right answer: 3.27 cycles/iteration (tolerance 0.06)
- *If right:* Right: a block every 13 / 4 = 3.25 cycles.
- *If wrong:* As with the fill buffers: 4 blocks every 13 cycles.

**2. Per sum** — Right answer: 0.82 cycles/sum (tolerance 0.02)
- *If right:* Right: 3.25 / 4 = 0.81 (simulated, 0.84): the lines limit a little more than the fill buffers.
- *If wrong:* Each iteration does 4 sums.

---

## Question 21 — How many lines?

*id: `q-lines-more` · question · numbers*

How many lines (and as many fill buffers) are needed for the chain of sums, 2 cycles per iteration, to be the limit again?

**1. Lines** — Right answer: 7 lines (tolerance 0)
- *If right:* Right: 13 / 7 = 1.9 cycles per block, less than the 2 cycles of each vector addition.
- *If wrong:* Each line brings a block every 13 cycles; the chain needs one every 2.

**After answering:**

*Box 1/2:* With 6 lines and 6 fill buffers: 0.57, still above 0.52.

*Box 2/2:* With 7: 0.53, as without misses.

---

## Card 22 — Conclusions

*id: `ooo-summary` · step*

> Out of order hides the latency of a miss, not a lack of blocks on their way.

SUM-scalar: the loads go ahead of the chain of sums; with a ROB of 64, 2.02 cycles per sum.

SUM-simd: a block every 2 cycles. The fill buffers and the lines limit: 1.52 with 2, 0.53 with 7.

---

## Card 23 — Hardware prefetching

*id: `pf-intro` · step*

A **prefetcher** sees a load going through a vector, and asks for its next blocks before the load needs them. In RVCAT, when a load accesses block B, it also asks for block **B + D** (D: the **prefetch distance**).

The block of a prefetch goes into a line of the cache, like the block of a miss.

**C23.1** (Box 1/3)

Now GC-base has a **ROB of 16 entries**.

**C23.2** (Box 2/3)

The lesson simulates SUM-scalar.

**C23.3** (Box 3/3)

5.51 cycles per sum: the ROB is too short to hide the misses.

---

## Question 24 — At what distance?

*id: `q-pf-distance` · question · numbers*

SUM-scalar uses a block every 8 cycles (4 sums of 2 cycles), and a block takes 12 cycles to arrive. What is the **smallest D** that brings the blocks in time?

**1. Distance D** — Right answer: 2 blocks (tolerance 0)
- *If right:* Right: asked D blocks before, a block has D × 8 cycles to arrive: D × 8 ≥ 12, D = 2.
- *If wrong:* Asked D blocks before it is used, how many cycles does a block have to arrive?

**Hint:** A prefetch D blocks ahead has D × 8 cycles to arrive.

**Show me:** The smallest D with D × 8 ≥ 12.

**After answering:**

*Box 1/2:* D = 1: 2.77 cycles per sum. Half of the prefetches arrive late: 8 cycles do not cover 12.

*Box 2/2:* D = 2: 2.53, near the 2.02 of the ROB of 64. Almost every prefetch is useful.

---

## Card 25 — The prefetches in the timeline

*id: `pf-timeline` · step*

From iteration 8 on, the loads do not wait for the memory: their blocks arrive before.

**C25.1** (Box 1/3)

The loads of the first blocks still miss: the prefetcher starts with them.

**C25.2** (Box 2/3)

The load of iteration 8 **hits**: a prefetch brought its block.

**C25.3** (Box 3/3)

At the top: `P` in the row of the MM, a block read by a prefetch; in a line, a block that waits to be used.

---

## Question 26 — Further away?

*id: `q-pf-why3` · question · single*

**C26.1** (Box 1/3)

The lesson puts D = 3.

**C26.2** (Box 2/3)

And simulates.

**C26.3** (Box 3/3)

5.51 cycles per sum, and no prefetch is used.

With D = 3, SUM-scalar takes 5.51 cycles per sum again, as without prefetching. Why?

- **The blocks arrive too late, as with D = 1** — *❌ Wrong*
  - A larger D asks for the block earlier, not later.
- **The cache has only 4 lines** — *✅ Right*
  - Yes: blocks B to B + 3 and the one arriving need 5 lines. Each prefetch evicts a block brought before it is used: the prefetches **pollute** the cache.
- **With D = 3 there are more prefetches than fill buffers, and they are dropped** — *❌ Wrong*
  - D changes which block is asked for, not how many per iteration.

---

## Question 27 — And SUM-simd?

*id: `q-pf-simd` · question · single*

SUM-simd, with the ROB of 64 and 2 fill buffers, took 1.52 cycles per sum. With D = 2, does prefetching help?

- **Yes: the blocks arrive earlier, and the time per sum goes down** — *❌ Wrong*
  - What limited SUM-simd: the latency of a miss, or the blocks on their way?
- **No: the fill buffers are always busy** — *✅ Right*
  - Yes: a prefetch needs a fill buffer and a line, like a miss: almost all are dropped. Prefetching hides latency; it does not bring more blocks per cycle.
- **No: the prefetcher only follows the scalar loads, not the vector ones** — *❌ Wrong*
  - It follows any load that goes through a vector, also a vector load.

**Hint:** What does a prefetch need to be issued?

**Show me:** The prefetches of the simulation: how many are dropped?

**After answering:**

*Box 1/2:* The lesson simulates.

*Box 2/2:* 1.52 again, and almost every prefetch is dropped.

---

## Card 28 — Conclusions

*id: `pf-summary` · step*

> A prefetcher hides the latency of the misses without a large ROB: 5.51 → 2.53 cycles per sum.

**Distance**: D × (cycles to use a block) ≥ MM latency; too far, and the prefetches pollute the cache.

**Resources**: a prefetch needs a fill buffer and a line; when they limit, it does not help.

---

## Card 29 — What you can do now

*id: `summary` · step*

**Compute the time in order**: each miss adds the latency of the MM.

**Say whether out of order hides the misses**: yes, if a chain is slower than the arrival of the blocks.

**Compute the rate of the blocks**: fill buffers and lines ÷ cycles per block.

**Choose a prefetch distance**: D × cycles per block ≥ latency of the MM.

*(Nota)* Real processors have blocks of 64 bytes, several levels of cache, and a MM of hundreds of cycles.

# Castellano: Lección 7. La cache y la suma de un vector

Cuánto tiempo cuesta un fallo de la cache, en orden y fuera de orden; bloques en camino (fill buffers y líneas) y prefetching, con cuatro versiones de la suma de un vector.

*Texto de la lección `L7-cache` (v30). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 7. La cache y la suma de un vector

*id: `welcome` · step*

En las lecciones 1 a 5, cada carga (load) tardaba siempre lo mismo. En la lección 6 contaste los fallos de la cache, sin tiempo. Esta lección junta las dos cosas: **¿cuánto tiempo cuesta un fallo, y cuándo lo oculta el procesador?**

La función **my_sum** suma los N elementos de un vector V de doubles, compilada de cuatro maneras.

Haz las **cuatro partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Cuatro compilaciones, sin fallos
2. ¿Cuánto cuesta un fallo, en orden?
3. Fuera de orden: ocultar los fallos
4. Prefetching

Final: Resumen de la lección

---

## Tarjeta 2 — Cuatro compilaciones del mismo bucle

*id: `compile` · step*

Dos transformaciones del compilador: **SIMD** (4 doubles por instrucción) y **4 acumuladores** (4 cadenas de sumas independientes).

| Programa | SIMD | Acumuladores | Sumas por iteración (S) |
|---|---|---|---|
| SUM-scalar | no | 1 | 1 |
| SUM-simd | 4 doubles | 1 | 4 |
| SUM-scalar4 | no | 4 | 4 |
| SUM-simd4 | 4 doubles | 4 | 16 |

*(Nota)* gcc -Ofast -march=native; -fno-tree-vectorize desactiva SIMD; -funroll-loops y -fvariable-expansion-in-unroller crean los 4 acumuladores.

**C2.1** (Recuadro 1/5)

El código C de my_sum: **sum = sum + V[i]**, para i de 0 a N − 1.

**C2.2** (Recuadro 2/5)

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]
    add    $0x8,%rdx                # i = i + 1
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

SUM-scalar: *vaddsd* es un load y una suma, dos filas de RVCAT. Una suma por iteración, una cadena.

**C2.3** (Recuadro 3/5)

110: vaddpd (%rax),%ymm0,%ymm0       # vs[0:3] = vs[0:3] + V[i:i+3]
     add    $0x20,%rax               # i = i + 4
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

SUM-simd: *vaddpd* sobre un registro de 256 bits suma 4 doubles: 4 sumas parciales, que se suman después del bucle.

**C2.4** (Recuadro 4/5)

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

SUM-scalar4: desenrollado 4 veces, con 4 acumuladores, sum0 a sum3: 4 cadenas independientes.

**C2.5** (Recuadro 5/5)

1ec: vaddpd (%r11),%ymm1,%ymm1           # vs0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # vs1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16
     vaddpd -0x40(%r11),%ymm2,%ymm2      # vs2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # vs3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

SUM-simd4: las dos cosas: 4 acumuladores vectoriales, 16 sumas por iteración.

---

## Pregunta 3 — El tiempo mínimo de cada versión

*id: `q-bounds` · question · numbers*

El procesador GC-base suma doubles en **2 puertos** (P1, P5), con una latencia de **2 ciclos**. ¿Cuál es el **tiempo mínimo por suma** de cada programa?

**1. SUM-scalar** — Respuesta correcta: 2 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: la cadena de sum, 2 ciclos por iteración, 1 suma: limitado por la latencia.
- *Si falla:* Una cadena: cada suma espera a la anterior.

**2. SUM-simd** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: la misma cadena de 2 ciclos, ahora con 4 sumas por iteración: 2 / 4.
- *Si falla:* La cadena por iteración, dividida por S = 4.

**3. SUM-scalar4** — Respuesta correcta: 0.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 4 sumas por iteración en 2 puertos: 2 ciclos para 4 sumas. Little: 2 puertos × 2 ciclos = 4 sumas en curso.
- *Si falla:* Cuatro cadenas: ¿qué limita ahora, una cadena o los 2 puertos?

**4. SUM-simd4** — Respuesta correcta: 0.125 ciclos/suma (tolerancia 0.01)
- *Si acierta:* Correcto: 4 sumas vectoriales en 2 puertos, 2 ciclos, para 16 sumas: 0,125.
- *Si falla:* 4 sumas vectoriales por iteración, en 2 puertos, para S = 16 sumas.

**Pista:** Una cadena: la latencia de su suma por iteración. Varias cadenas: las sumas ÷ 2 puertos. Después divide por S.

**Muéstrame:** El tiempo mínimo por iteración del programa elegido; divídelo por S.

**Después de responder:**

*Recuadro 1/2:* El procesador GC-base, como un núcleo Golden Cove: P1 y P5 suman doubles (FP +), también vectores de 4.

*Recuadro 2/2:* El Análisis estático de SUM-scalar4: 2 ciclos por iteración, para 4 sumas.

---

## Pregunta 4 — ¿Cuánto más rápido?

*id: `q-speedup` · question · single*

¿Cuántas veces más rápido que SUM-scalar esperas que sea SUM-simd4?

- **Unas 4 veces: SIMD o las cadenas, no las dos** — *❌ Incorrecta*
  - Compara tus cuatro tiempos mínimos: 2 y 0,125.
- **Unas 8 veces: 4 por SIMD más 4 por las cadenas** — *❌ Incorrecta*
  - ¿Las dos ganancias se suman, o se multiplican?
- **Casi 16 veces** — *✅ Correcta*
  - Sí: 2 / 0,125 = 16: 4 por SIMD × 4 por las cadenas.

**Después de responder:**

*Recuadro 1/3:* La lección simula SUM-scalar (N = 4.096) y guarda su resultado.

*Recuadro 2/3:* Y los otros tres programas.

*Recuadro 3/3:* ☆ en la fila de SUM-scalar: la columna Speedup compara con él. SUM-simd4: 15,2, casi 16.

---

## Tarjeta 5 — Conclusiones

*id: `conclusions-bounds` · step*

> Una cadena: limita la latencia. Cuatro cadenas: limitan los 2 sumadores. SIMD y las cadenas se multiplican: × 16.

Hasta ahora cada load ha encontrado su dato a tiempo. En la parte siguiente, los datos vienen de la memoria principal.

*Botones:* Volver al contenido · En profundidad: el tiempo de un núcleo real

---

## Tarjeta 5a — En profundidad: el tiempo de un núcleo real

*id: `real-time` · step*

SUM-scalar en un **Intel Core i5-12400** (un núcleo Golden Cove), N = 1.000, llamando a my_sum **10^8 veces**:

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Por suma: **1,86 ciclos**, por debajo de la cota de latencia de 2. **¿Cómo puede ser?**

La tarjeta siguiente simula dos llamadas con SUM-twice (N = 20).

---

## Tarjeta 5b — Dos llamadas en el timeline

*id: `calls-detailed` · step*

SUM-twice ejecuta dos veces el bucle de my_sum, como dos llamadas, con N = 20: **86 ciclos** con la penalización de salto de 10 ciclos, **76** sin ella. La segunda llamada empieza antes de que acabe la cadena de la primera.

**C5b.1** (Recuadro 1/4)

La salida de la primera llamada, el último *if c go to Loop*, está **mal predicha**: el predictor apuesta por volver.

**C5b.2** (Recuadro 2/4)

La segunda llamada hace el dispatch después de la **penalización** del salto, 10 ciclos.

**C5b.3** (Recuadro 3/4)

Su primera suma (ciclo 43) empieza antes que la última suma de la primera llamada (ciclo 45): las dos llamadas se **solapan** en el ROB, cada cadena en un sumador.

**C5b.4** (Recuadro 4/4)

Con una penalización de 0, la segunda llamada empieza en el ciclo 26: 76 ciclos en lugar de 86.

---

## Pregunta 5c — ¿Por qué 1,86 ciclos por suma?

*id: `calls-end` · question · single*

Con N = 1.000, también con dos llamadas, RVCAT da **2,00** ciclos por suma, y el núcleo real **1,86**. ¿Por qué?

- **El ROB del núcleo real es más grande** — *✅ Correcta*
  - Sí: GC-base tiene 64 entradas, unas 12 iteraciones: el solapamiento ahorra menos de 20 de los 2.000 ciclos de una llamada. El núcleo real tiene 512: más de 100 iteraciones, unos 140 ciclos por llamada.
- **El núcleo real predice la salida del bucle, y no paga la penalización** — *❌ Incorrecta*
  - perf cuenta un fallo de predicción por llamada (branch-misses), también en el núcleo real.
- **El núcleo real suma doubles con una latencia de menos de 2 ciclos** — *❌ Incorrecta*
  - Su latencia también es de 2 ciclos. ¿De qué dependía el solapamiento de dos llamadas?

---

## Tarjeta 6 — Un fallo cuesta tiempo

*id: `cache-intro` · step*

Como en la lección 6, la cache guarda bloques de memoria en sus líneas. Ahora cuenta el tiempo:

Puertos deejecuciónLOADCache L1bloquesFill buffersMemoriaprincipal(MM)latencia
1. LOAD: ¿su bloque?
1. acierto: dato
1. fallo
1. petición
1. bloque
1.
1. bloque instalado

datos a los LOAD que esperan

**Acierto**: el load tarda su latencia.

**Fallo**: un **fill buffer** pide el bloque a la memoria principal (MM), y llega 12 ciclos después.

Un fallo a un bloque que ya está en camino espera en el mismo fill buffer (**fallo secundario**).

*(Nota)* Una MM real tarda unos 100 ns, cientos de ciclos: aquí 12, para que quepa en la pantalla. Los programas no tienen STOREs.

---

## Tarjeta 7 — Una cache de 4 líneas, en orden

*id: `cache-setup` · step*

SUM-scalar con N = 16: V ocupa 4 bloques de 32 bytes, y la cache empieza vacía.

Con ROB = 1 cada instrucción tarda su **latencia + 2 ciclos** (D y W), una detrás de otra.

**C7.1** (Recuadro 1/2)

La cache: **4 líneas** de 32 bytes (4 doubles), 2 fill buffers, latencia de la MM 12.

**C7.2** (Recuadro 2/2)

Un **ROB de 1 entrada**: una instrucción hace el dispatch cuando la anterior se retira. Ejecución en orden.

---

## Pregunta 8 — El tiempo de los fallos, en orden

*id: `q-cold` · question · numbers*

¿Cuántos ciclos tarda una iteración cuando su load **acierta**? ¿Cuántos **ciclos por suma** añaden los fallos?

**1. Iteración que acierta** — Respuesta correcta: 20 ciclos/iteración (tolerancia 0)
- *Si acierta:* Correcto: load 5 + 2, suma 2 + 2, y tres instrucciones de 1 + 2: 20.
- *Si falla:* Latencia + 2 de cada una de las 5 instrucciones (columna Latencia).

**2. Añadido por los fallos** — Respuesta correcta: 3 ciclos/suma (tolerancia 0)
- *Si acierta:* Correcto: un fallo de 12 ciclos cada 4 iteraciones: 12 / 4 = 3.
- *Si falla:* ¿Cuántos loads de cada bloque fallan? Cada fallo añade 12 ciclos.

**Pista:** Un bloque guarda 4 doubles: solo falla el primer load de cada bloque.

**Muéstrame:** Las latencias de las instrucciones: suma 2 a cada una.

**Después de responder:**

*Recuadro 1/2:* La lección simula sin cache (todo load acierta) y con la cache de 4 líneas, y guarda los dos resultados.

*Recuadro 2/2:* 20,5 y 23,5 ciclos por suma: los 4 fallos añaden 3. El otro 0,5: las 2 instrucciones antes del bucle (N = 16).

---

## Tarjeta 9 — Los fallos en el timeline

*id: `cache-timeline` · step*

En orden, cada fallo añade sus 12 ciclos: uno cada 4 iteraciones. Haz clic en una celda `m` para leer sus detalles.

**C9.1** (Recuadro 1/3)

El load de la iteración 0 **falla**: después de sus 5 ciclos de acceso, `m`: 12 ciclos esperando el bloque de la MM.

**C9.2** (Recuadro 2/3)

Arriba, las filas de la memoria: el bus con la MM, las líneas de la cache (C0 a C3) y los fill buffers (F0, F1).

**C9.3** (Recuadro 3/3)

El load de la iteración 1 **acierta**: V[1] está en el mismo bloque.

---

## Pregunta 10 — Recorrer V otra vez

*id: `q-reuse` · question · numbers*

SUM-twice suma V **dos veces**, como dos llamadas de my_sum (un bucle externo). ¿Cuántos ciclos por suma añaden los fallos, en promedio, con N = 16? ¿Y con N = 32?

**1. N = 16** — Respuesta correcta: 1.5 ciclos/suma (tolerancia 0)
- *Si acierta:* Correcto: los 4 bloques se quedan en la cache: 4 fallos de 12 ciclos para 32 sumas: 1,5.
- *Si falla:* ¿Caben los 4 bloques de V en las 4 líneas? ¿Qué encuentra la segunda llamada?

**2. N = 32** — Respuesta correcta: 3 ciclos/suma (tolerancia 0)
- *Si acierta:* Correcto: 3, como con fallos en frío: 8 bloques y 4 líneas, cada llamada falla 8 veces (capacidad): 16 × 12 / 64.
- *Si falla:* 8 bloques y 4 líneas: ¿qué bloques quedan para la segunda llamada (LRU)?

**Pista:** Como en la lección 6 (Base-twice): la segunda llamada solo acierta si V cabe en la cache.

**Muéstrame:** Los fallos de la simulación, con N = 16.

**Después de responder:**

*Recuadro 1/3:* La lección simula N = 16 sin cache y con ella, y guarda los dos resultados.

*Recuadro 2/3:* N = 16: 21,69 y 23,19 ciclos por suma, con 4 fallos: 1,5 más.

*Recuadro 3/3:* N = 32: 20,84 y 23,84, con 16 fallos: 3 más.

---

## Pregunta 11 — SUM-simd, en orden

*id: `q-cache-simd` · question · numbers*

SUM-simd con N = 16: cada load vectorial lee 4 doubles, un bloque entero. ¿Cuántos ciclos por suma añaden los fallos?

**1. Añadido por los fallos** — Respuesta correcta: 3 ciclos/suma (tolerancia 0)
- *Si acierta:* Correcto: falla cada load, 12 ciclos por iteración de 4 sumas: 3, como en SUM-scalar.
- *Si falla:* Ahora falla cada load. Pero ¿cuántas sumas hace una iteración?

**Pista:** Un fallo de 12 ciclos por iteración; ¿cuántas sumas por iteración?

**Muéstrame:** El load vectorial y sus 4 lanes: 4 sumas por iteración.

**Después de responder:**

*Recuadro 1/2:* La lección simula sin cache y con ella, y guarda los dos resultados.

*Recuadro 2/2:* 7,31 y 10,31 ciclos por suma: los fallos añaden 3 otra vez.

---

## Tarjeta 12 — Conclusiones

*id: `cache-summary` · step*

> En orden, cada fallo añade su tiempo: 12 ciclos por bloque.

Vectorizar no cambia los fallos por suma, pero hace más rápido el resto: SUM-simd pasa de 7,3 a 10,3 ciclos por suma (+41 %), SUM-scalar de 20,5 a 23,5 (+15 %).

---

## Pregunta 13 — Fuera de orden, con fallos

*id: `q-ooo-predict` · question · single*

Otra vez GC-base (ROB 64), con la misma cache. SUM-scalar, N = 1.000: 2 ciclos por suma sin fallos. ¿Con fallos?

- **Unos 2** — *✅ Correcta*
  - Sí: las tarjetas siguientes muestran por qué.
- **Unos 5: 2 + 12 / 4 por cada fallo** — *❌ Incorrecta*
  - Un fallo añade su tiempo solo si alguien lo espera. ¿Espera cada suma a su load?
- **Unos 23, como en orden: cada fallo para el procesador** — *❌ Incorrecta*
  - Fuera de orden, el procesador sigue con las instrucciones siguientes mientras un load espera.

**Después de responder:**

*Recuadro 1/2:* La lección simula.

*Recuadro 2/2:* 2,02: casi como sin fallos. Los fallos quedan **ocultos**.

---

## Pregunta 14 — Fallos primarios y secundarios

*id: `q-ooo-secondary` · question · numbers*

Los 1.000 loads van a 250 bloques: 250 fallos **primarios**. ¿Cuántos loads son fallos **secundarios**?

**1. Fallos secundarios** — Respuesta correcta: 750 loads (tolerancia 0)
- *Si acierta:* Correcto: los otros 3 loads de cada bloque se ejecutan mientras el bloque todavía está en camino: esperan en el mismo fill buffer.
- *Si falla:* Los loads van por delante: cuando se ejecuta el segundo load de un bloque, ¿ha llegado su bloque?

**Pista:** Fuera de orden, los loads de las iteraciones siguientes se ejecutan con pocos ciclos de diferencia.

**Muéstrame:** Los fallos de la simulación.

**Después de responder:**

*Recuadro 1/1:* 250 fallos primarios y 750 secundarios.

---

## Pregunta 15 — ¿Qué limita el tiempo?

*id: `q-ooo-why` · question · single*

**C15.1** (Recuadro 1/2)

Iteración 20: su load falla (`m`), y su dato llega en el ciclo 54 (`W`).

**C15.2** (Recuadro 2/2)

Su suma se ejecuta en el ciclo 59 (`E`).

¿Qué limita el tiempo por suma de SUM-scalar?

- **Los fallos: cada suma espera el dato de su load** — *❌ Incorrecta*
  - Compara la W del load con la primera E de su suma.
- **La cadena de sumas** — *✅ Correcta*
  - Sí: los loads van varias iteraciones por delante de las sumas, y los 12 ciclos de un fallo caben en ese margen. Con un ROB de 32: 2,89 ciclos por suma; de 16: 5,51.
- **Los fill buffers: solo 2 bloques pueden estar en camino a la vez** — *❌ Incorrecta*
  - Un bloque cada 4 iteraciones, cada 8 ciclos: ¿cuántos están en camino a la vez?

**Después de responder:**

*Recuadro 1/1:* La suma de la iteración 20 espera a la suma de la iteración 19, no a su load.

---

## Pregunta 16 — SUM-simd, fuera de orden

*id: `q-simd-predict` · question · single*

SUM-simd: 0,52 ciclos por suma sin fallos. Cada uno de sus loads lee un bloque entero, cada 2 ciclos. ¿Con fallos?

- **Unos 0,5: fuera de orden vuelve a ocultar los fallos** — *❌ Incorrecta*
  - Un fallo tarda 12 ciclos y hay 2 fill buffers: ¿pueden traer un bloque cada 2 ciclos?
- **Más de 0,5** — *✅ Correcta*
  - Sí: los bloques no llegan a tiempo.
- **Unos 8,3, como en orden: cada load falla** — *❌ Incorrecta*
  - Fuera de orden, los loads siguientes no esperan a que acabe un fallo.

**Después de responder:**

*Recuadro 1/2:* La lección simula.

*Recuadro 2/2:* 1,52 ciclos por suma: el triple de 0,52.

---

## Pregunta 17 — El ritmo de los bloques

*id: `q-simd-rate` · question · numbers*

**C17.1** (Recuadro 1/3)

Los loads de las iteraciones 0 y 1 fallan: sus dos bloques viajan a la vez, uno en cada fill buffer.

**C17.2** (Recuadro 2/3)

El load de la iteración 2 espera (`f`) un fill buffer libre, hasta el ciclo 20.

**C17.3** (Recuadro 3/3)

Arriba, las filas F0 y F1: cada fill buffer está ocupado 12 ciclos con cada bloque.

2 fill buffers, cada uno ocupado 12 ciclos por bloque, y un bloque por iteración. ¿Cuántos ciclos por iteración? ¿Y por suma?

**1. Por iteración** — Respuesta correcta: 6 ciclos/iteración (tolerancia 0.1)
- *Si acierta:* Correcto: 2 bloques cada 12 ciclos: uno cada 6.
- *Si falla:* ¿Cuántos bloques llegan cada 12 ciclos?

**2. Por suma** — Respuesta correcta: 1.5 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 6 / 4 = 1,5 (simulado, 1,52): el límite es la llegada de los datos, no las sumas.
- *Si falla:* Cada iteración hace 4 sumas.

---

## Pregunta 18 — Más fill buffers

*id: `q-simd-fill` · question · numbers*

Con **3 fill buffers**, ¿qué tiempo por suma esperas?

**1. 3 fill buffers** — Respuesta correcta: 1.02 ciclos/suma (tolerancia 0.03)
- *Si acierta:* Correcto: un bloque cada 12 / 3 = 4 ciclos, para 4 sumas: 1.
- *Si falla:* 3 bloques cada 12 ciclos; 4 sumas por bloque.

**Después de responder:**

*Recuadro 1/4:* La lección pone 3 fill buffers.

*Recuadro 2/4:* Y simula.

*Recuadro 3/4:* 1,03 ciclos por suma.

*Recuadro 4/4:* Con 4 fill buffers: 0,84, no 12 / 4 / 4 = 0,75. **¿Qué más limita?**

---

## Tarjeta 19 — Las líneas de la cache

*id: `lines-intro` · step*

> Bloques en camino a la vez: tantos como fill buffers **y** líneas libres.

**C19.1** (Recuadro 1/3)

4 fill buffers: los loads de las iteraciones 0 a 3 fallan, y sus 4 bloques viajan a la vez.

**C19.2** (Recuadro 2/3)

El load de la iteración 4 espera (`f`) hasta el ciclo 21, aunque un fill buffer queda libre en el ciclo 20.

**C19.3** (Recuadro 3/3)

Un fallo también necesita una **línea**, donde se escribe su bloque: la línea está ocupada (`r`) mientras llega el bloque, y un ciclo más: 13 ciclos por bloque.

---

## Pregunta 20 — Líneas y bloques

*id: `q-lines-rate` · question · numbers*

4 líneas, cada una recibe un bloque cada 13 ciclos. ¿Cuántos ciclos por iteración? ¿Y por suma?

**1. Por iteración** — Respuesta correcta: 3.27 ciclos/iteración (tolerancia 0.06)
- *Si acierta:* Correcto: un bloque cada 13 / 4 = 3,25 ciclos.
- *Si falla:* Como con los fill buffers: 4 bloques cada 13 ciclos.

**2. Por suma** — Respuesta correcta: 0.82 ciclos/suma (tolerancia 0.02)
- *Si acierta:* Correcto: 3,25 / 4 = 0,81 (simulado, 0,84): las líneas limitan un poco más que los fill buffers.
- *Si falla:* Cada iteración hace 4 sumas.

---

## Pregunta 21 — ¿Cuántas líneas?

*id: `q-lines-more` · question · numbers*

¿Cuántas líneas (y otros tantos fill buffers) hacen falta para que la cadena de sumas, 2 ciclos por iteración, vuelva a ser el límite?

**1. Líneas** — Respuesta correcta: 7 líneas (tolerancia 0)
- *Si acierta:* Correcto: 13 / 7 = 1,9 ciclos por bloque, menos que los 2 ciclos de cada suma vectorial.
- *Si falla:* Cada línea trae un bloque cada 13 ciclos; la cadena necesita uno cada 2.

**Después de responder:**

*Recuadro 1/2:* Con 6 líneas y 6 fill buffers: 0,57, todavía por encima de 0,52.

*Recuadro 2/2:* Con 7: 0,53, como sin fallos.

---

## Tarjeta 22 — Conclusiones

*id: `ooo-summary` · step*

> Fuera de orden se oculta la latencia de un fallo, no la falta de bloques en camino.

SUM-scalar: los loads van por delante de la cadena de sumas; con un ROB de 64, 2,02 ciclos por suma.

SUM-simd: un bloque cada 2 ciclos. Limitan los fill buffers y las líneas: 1,52 con 2, 0,53 con 7.

---

## Tarjeta 23 — Prefetching por hardware

*id: `pf-intro` · step*

Un **prefetcher** ve que un load recorre un vector, y pide sus bloques siguientes antes de que el load los necesite. En RVCAT, cuando un load accede al bloque B, pide también el bloque **B + D** (D: la **distancia de prefetch**).

El bloque de un prefetch va a una línea de la cache, como el bloque de un fallo.

**C23.1** (Recuadro 1/3)

Ahora GC-base tiene un **ROB de 16 entradas**.

**C23.2** (Recuadro 2/3)

La lección simula SUM-scalar.

**C23.3** (Recuadro 3/3)

5,51 ciclos por suma: el ROB es demasiado corto para ocultar los fallos.

---

## Pregunta 24 — ¿A qué distancia?

*id: `q-pf-distance` · question · numbers*

SUM-scalar usa un bloque cada 8 ciclos (4 sumas de 2 ciclos), y un bloque tarda 12 ciclos en llegar. ¿Cuál es la **D más pequeña** que trae los bloques a tiempo?

**1. Distancia D** — Respuesta correcta: 2 bloques (tolerancia 0)
- *Si acierta:* Correcto: pedido D bloques antes, un bloque tiene D × 8 ciclos para llegar: D × 8 ≥ 12, D = 2.
- *Si falla:* Pedido D bloques antes de usarlo, ¿cuántos ciclos tiene un bloque para llegar?

**Pista:** Un prefetch D bloques por delante tiene D × 8 ciclos para llegar.

**Muéstrame:** La D más pequeña con D × 8 ≥ 12.

**Después de responder:**

*Recuadro 1/2:* D = 1: 2,77 ciclos por suma. La mitad de los prefetches llegan tarde: 8 ciclos no cubren 12.

*Recuadro 2/2:* D = 2: 2,53, cerca de los 2,02 del ROB de 64. Casi todos los prefetches son útiles.

---

## Tarjeta 25 — Los prefetches en el timeline

*id: `pf-timeline` · step*

A partir de la iteración 8, los loads no esperan a la memoria: sus bloques llegan antes.

**C25.1** (Recuadro 1/3)

Los loads de los primeros bloques todavía fallan: el prefetcher empieza con ellos.

**C25.2** (Recuadro 2/3)

El load de la iteración 8 **acierta**: un prefetch trajo su bloque.

**C25.3** (Recuadro 3/3)

Arriba: `P` en la fila de la MM, un bloque leído por un prefetch; en una línea, un bloque que espera a ser usado.

---

## Pregunta 26 — ¿Más lejos?

*id: `q-pf-why3` · question · single*

**C26.1** (Recuadro 1/3)

La lección pone D = 3.

**C26.2** (Recuadro 2/3)

Y simula.

**C26.3** (Recuadro 3/3)

5,51 ciclos por suma, y no se usa ningún prefetch.

Con D = 3, SUM-scalar vuelve a tardar 5,51 ciclos por suma, como sin prefetching. ¿Por qué?

- **Los bloques llegan demasiado tarde, como con D = 1** — *❌ Incorrecta*
  - Una D más grande pide el bloque antes, no después.
- **La cache solo tiene 4 líneas** — *✅ Correcta*
  - Sí: los bloques B a B + 3 y el que llega necesitan 5 líneas. Cada prefetch expulsa un bloque traído antes de que se use: los prefetches **contaminan** la cache.
- **Con D = 3 hay más prefetches que fill buffers, y se descartan** — *❌ Incorrecta*
  - D cambia qué bloque se pide, no cuántos por iteración.

---

## Pregunta 27 — ¿Y SUM-simd?

*id: `q-pf-simd` · question · single*

SUM-simd, con el ROB de 64 y 2 fill buffers, tardaba 1,52 ciclos por suma. Con D = 2, ¿ayuda el prefetching?

- **Sí: los bloques llegan antes, y el tiempo por suma baja** — *❌ Incorrecta*
  - ¿Qué limitaba a SUM-simd: la latencia de un fallo, o los bloques en camino?
- **No: los fill buffers están siempre ocupados** — *✅ Correcta*
  - Sí: un prefetch necesita un fill buffer y una línea, como un fallo: casi todos se descartan. El prefetching oculta latencia; no trae más bloques por ciclo.
- **No: el prefetcher solo sigue los loads escalares, no los vectoriales** — *❌ Incorrecta*
  - Sigue cualquier load que recorre un vector, también un load vectorial.

**Pista:** ¿Qué necesita un prefetch para lanzarse?

**Muéstrame:** Los prefetches de la simulación: ¿cuántos se descartan?

**Después de responder:**

*Recuadro 1/2:* La lección simula.

*Recuadro 2/2:* Otra vez 1,52, y casi todos los prefetches se descartan.

---

## Tarjeta 28 — Conclusiones

*id: `pf-summary` · step*

> Un prefetcher oculta la latencia de los fallos sin un ROB grande: 5,51 → 2,53 ciclos por suma.

**Distancia**: D × (ciclos para usar un bloque) ≥ latencia de la MM; demasiado lejos, y los prefetches contaminan la cache.

**Recursos**: un prefetch necesita un fill buffer y una línea; cuando limitan, no ayuda.

---

## Tarjeta 29 — Lo que ya sabes hacer

*id: `summary` · step*

**Calcular el tiempo en orden**: cada fallo añade la latencia de la MM.

**Decir si fuera de orden se ocultan los fallos**: sí, si una cadena es más lenta que la llegada de los bloques.

**Calcular el ritmo de los bloques**: fill buffers y líneas ÷ ciclos por bloque.

**Elegir una distancia de prefetch**: D × ciclos por bloque ≥ latencia de la MM.

*(Nota)* Los procesadores reales tienen bloques de 64 bytes, varios niveles de cache, y una MM de cientos de ciclos.

# Català: Lliçó 7. La cache i la suma d'un vector

Quant de temps costa una fallada de la cache, en ordre i fora d'ordre; blocs en camí (fill buffers i línies) i prefetching, amb quatre versions de la suma d'un vector.

*Text de la lliçó `L7-cache` (v30). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 7. La cache i la suma d'un vector

*id: `welcome` · step*

A les lliçons 1 a 5, cada càrrega (load) trigava sempre el mateix. A la lliçó 6 vas comptar les fallades de la cache, sense temps. Aquesta lliçó ajunta les dues coses: **quant de temps costa una fallada, i quan l'amaga el processador?**

La funció **my_sum** suma els N elements d'un vector V de doubles, compilada de quatre maneres.

Fes les **quatre parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Quatre compilacions, sense fallades
2. Quant costa una fallada, en ordre?
3. Fora d'ordre: amagar les fallades
4. Prefetching

Final: Resum de la lliçó

---

## Targeta 2 — Quatre compilacions del mateix bucle

*id: `compile` · step*

Dues transformacions del compilador: **SIMD** (4 doubles per instrucció) i **4 acumuladors** (4 cadenes de sumes independents).

| Programa | SIMD | Acumuladors | Sumes per iteració (S) |
|---|---|---|---|
| SUM-scalar | no | 1 | 1 |
| SUM-simd | 4 doubles | 1 | 4 |
| SUM-scalar4 | no | 4 | 4 |
| SUM-simd4 | 4 doubles | 4 | 16 |

*(Nota)* gcc -Ofast -march=native; -fno-tree-vectorize desactiva SIMD; -funroll-loops i -fvariable-expansion-in-unroller creen els 4 acumuladors.

**C2.1** (Requadre 1/5)

El codi C de my_sum: **sum = sum + V[i]**, per a i de 0 a N − 1.

**C2.2** (Requadre 2/5)

c0: vaddsd (%rdx),%xmm0,%xmm0      # sum = sum + V[i]
    add    $0x8,%rdx                # i = i + 1
    cmp    %rcx,%rdx                # c = i != N
    jne    c0                       # if c go back

SUM-scalar: *vaddsd* és un load i una suma, dues files de RVCAT. Una suma per iteració, una cadena.

**C2.3** (Requadre 3/5)

110: vaddpd (%rax),%ymm0,%ymm0       # vs[0:3] = vs[0:3] + V[i:i+3]
     add    $0x20,%rax               # i = i + 4
     cmp    %rax,%rdx                # c = i != N
     jne    110                      # if c go back

SUM-simd: *vaddpd* sobre un registre de 256 bits suma 4 doubles: 4 sumes parcials, que se sumen després del bucle.

**C2.4** (Requadre 4/5)

1b3: vaddsd (%r8),%xmm1,%xmm1        # sum0 = sum0 + V[i]
     vaddsd 0x8(%r8),%xmm4,%xmm4     # sum1 = sum1 + V[i+1]
     add    $0x20,%r8                # i = i + 4
     vaddsd -0x10(%r8),%xmm2,%xmm2   # sum2 = sum2 + V[i+2]
     vaddsd -0x8(%r8),%xmm3,%xmm3    # sum3 = sum3 + V[i+3]
     cmp    %r12,%r8                 # c = i != N
     jne    1b3                      # if c go back

SUM-scalar4: desenrotllat 4 vegades, amb 4 acumuladors, sum0 a sum3: 4 cadenes independents.

**C2.5** (Requadre 5/5)

1ec: vaddpd (%r11),%ymm1,%ymm1           # vs0[0:3] += V[i:i+3]
     vaddpd 0x20(%r11),%ymm4,%ymm4       # vs1[0:3] += V[i+4:i+7]
     sub    $0xffffffffffffff80,%r11     # i = i + 16
     vaddpd -0x40(%r11),%ymm2,%ymm2      # vs2[0:3] += V[i+8:i+11]
     vaddpd -0x20(%r11),%ymm3,%ymm3      # vs3[0:3] += V[i+12:i+15]
     cmp    %r11,%rsi                    # c = i != N
     jne    1ec                          # if c go back

SUM-simd4: les dues coses: 4 acumuladors vectorials, 16 sumes per iteració.

---

## Pregunta 3 — El temps mínim de cada versió

*id: `q-bounds` · question · numbers*

El processador GC-base suma doubles en **2 ports** (P1, P5), amb una latència de **2 cicles**. Quin és el **temps mínim per suma** de cada programa?

**1. SUM-scalar** — Resposta correcta: 2 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: la cadena de sum, 2 cicles per iteració, 1 suma: limitat per la latència.
- *Si falla:* Una cadena: cada suma espera l'anterior.

**2. SUM-simd** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: la mateixa cadena de 2 cicles, ara amb 4 sumes per iteració: 2 / 4.
- *Si falla:* La cadena per iteració, dividida per S = 4.

**3. SUM-scalar4** — Resposta correcta: 0.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 4 sumes per iteració en 2 ports: 2 cicles per a 4 sumes. Little: 2 ports × 2 cicles = 4 sumes en curs.
- *Si falla:* Quatre cadenes: què limita ara, una cadena o els 2 ports?

**4. SUM-simd4** — Resposta correcta: 0.125 cicles/suma (tolerància 0.01)
- *Si encerta:* Correcte: 4 sumes vectorials en 2 ports, 2 cicles, per a 16 sumes: 0,125.
- *Si falla:* 4 sumes vectorials per iteració, en 2 ports, per a S = 16 sumes.

**Pista:** Una cadena: la latència de la seva suma per iteració. Diverses cadenes: les sumes ÷ 2 ports. Després divideix per S.

**Mostra-m'ho:** El temps mínim per iteració del programa triat; divideix-lo per S.

**Després de respondre:**

*Requadre 1/2:* El processador GC-base, com un nucli Golden Cove: P1 i P5 sumen doubles (FP +), també vectors de 4.

*Requadre 2/2:* L'Anàlisi estàtica de SUM-scalar4: 2 cicles per iteració, per a 4 sumes.

---

## Pregunta 4 — Quant més ràpid?

*id: `q-speedup` · question · single*

Quantes vegades més ràpid que SUM-scalar esperes que sigui SUM-simd4?

- **Unes 4 vegades: SIMD o les cadenes, no les dues** — *❌ Incorrecta*
  - Compara els teus quatre temps mínims: 2 i 0,125.
- **Unes 8 vegades: 4 per SIMD més 4 per les cadenes** — *❌ Incorrecta*
  - Els dos guanys se sumen, o es multipliquen?
- **Gairebé 16 vegades** — *✅ Correcta*
  - Sí: 2 / 0,125 = 16: 4 per SIMD × 4 per les cadenes.

**Després de respondre:**

*Requadre 1/3:* La lliçó simula SUM-scalar (N = 4.096) i desa el seu resultat.

*Requadre 2/3:* I els altres tres programes.

*Requadre 3/3:* ☆ a la fila de SUM-scalar: la columna Speedup compara amb ell. SUM-simd4: 15,2, gairebé 16.

---

## Targeta 5 — Conclusions

*id: `conclusions-bounds` · step*

> Una cadena: limita la latència. Quatre cadenes: limiten els 2 sumadors. SIMD i les cadenes es multipliquen: × 16.

Fins ara cada load ha trobat la seva dada a temps. A la part següent, les dades vénen de la memòria principal.

*Botons:* Tornar al contingut · En profunditat: el temps d'un nucli real

---

## Targeta 5a — En profunditat: el temps d'un nucli real

*id: `real-time` · step*

SUM-scalar en un **Intel Core i5-12400** (un nucli Golden Cove), N = 1.000, cridant my_sum **10^8 vegades**:

$ perf stat SUM-scalar 1000 100000000
  186,075,852,286   cycles
  401,900,326,492   instructions
  100,200,102,304   branches
      100,031,691   branch-misses

Per suma: **1,86 cicles**, per sota de la cota de latència de 2. **Com pot ser?**

La targeta següent simula dues crides amb SUM-twice (N = 20).

---

## Targeta 5b — Dues crides al timeline

*id: `calls-detailed` · step*

SUM-twice executa dues vegades el bucle de my_sum, com dues crides, amb N = 20: **86 cicles** amb la penalització de salt de 10 cicles, **76** sense. La segona crida comença abans que acabi la cadena de la primera.

**C5b.1** (Requadre 1/4)

La sortida de la primera crida, l'últim *if c go to Loop*, està **mal predita**: el predictor aposta per tornar.

**C5b.2** (Requadre 2/4)

La segona crida fa el dispatch després de la **penalització** del salt, 10 cicles.

**C5b.3** (Requadre 3/4)

La seva primera suma (cicle 43) comença abans que l'última suma de la primera crida (cicle 45): les dues crides se **solapen** al ROB, cada cadena en un sumador.

**C5b.4** (Requadre 4/4)

Amb una penalització de 0, la segona crida comença al cicle 26: 76 cicles en lloc de 86.

---

## Pregunta 5c — Per què 1,86 cicles per suma?

*id: `calls-end` · question · single*

Amb N = 1.000, també amb dues crides, RVCAT dona **2,00** cicles per suma, i el nucli real **1,86**. Per què?

- **El ROB del nucli real és més gran** — *✅ Correcta*
  - Sí: GC-base té 64 entrades, unes 12 iteracions: el solapament estalvia menys de 20 dels 2.000 cicles d'una crida. El nucli real en té 512: més de 100 iteracions, uns 140 cicles per crida.
- **El nucli real prediu la sortida del bucle, i no paga la penalització** — *❌ Incorrecta*
  - perf compta una fallada de predicció per crida (branch-misses), també al nucli real.
- **El nucli real suma doubles amb una latència de menys de 2 cicles** — *❌ Incorrecta*
  - La seva latència també és de 2 cicles. De què depenia el solapament de dues crides?

---

## Targeta 6 — Una fallada costa temps

*id: `cache-intro` · step*

Com a la lliçó 6, la cache desa blocs de memòria a les seves línies. Ara compta el temps:

Portsd'execucióLOADCache L1blocsFill buffersMemòriaprincipal(MM)latència
1. LOAD: el seu bloc?
1. encert: dada
1. fallada
1. petició
1. bloc
1.
1. bloc instal·lat

dades als LOAD que esperen

**Encert**: el load triga la seva latència.

**Fallada**: un **fill buffer** demana el bloc a la memòria principal (MM), i arriba 12 cicles després.

Una fallada a un bloc que ja és en camí espera al mateix fill buffer (**fallada secundària**).

*(Nota)* Una MM real triga uns 100 ns, centenars de cicles: aquí 12, perquè càpiga a la pantalla. Els programes no tenen STOREs.

---

## Targeta 7 — Una cache de 4 línies, en ordre

*id: `cache-setup` · step*

SUM-scalar amb N = 16: V ocupa 4 blocs de 32 bytes, i la cache comença buida.

Amb ROB = 1 cada instrucció triga la seva **latència + 2 cicles** (D i W), una darrere l'altra.

**C7.1** (Requadre 1/2)

La cache: **4 línies** de 32 bytes (4 doubles), 2 fill buffers, latència de la MM 12.

**C7.2** (Requadre 2/2)

Un **ROB d'1 entrada**: una instrucció fa el dispatch quan l'anterior es retira. Execució en ordre.

---

## Pregunta 8 — El temps de les fallades, en ordre

*id: `q-cold` · question · numbers*

Quants cicles triga una iteració quan el seu load **encerta**? Quants **cicles per suma** afegeixen les fallades?

**1. Iteració que encerta** — Resposta correcta: 20 cicles/iteració (tolerància 0)
- *Si encerta:* Correcte: load 5 + 2, suma 2 + 2, i tres instruccions d'1 + 2: 20.
- *Si falla:* Latència + 2 de cadascuna de les 5 instruccions (columna Latència).

**2. Afegit per les fallades** — Resposta correcta: 3 cicles/suma (tolerància 0)
- *Si encerta:* Correcte: una fallada de 12 cicles cada 4 iteracions: 12 / 4 = 3.
- *Si falla:* Quants loads de cada bloc fallen? Cada fallada afegeix 12 cicles.

**Pista:** Un bloc desa 4 doubles: només falla el primer load de cada bloc.

**Mostra-m'ho:** Les latències de les instruccions: suma 2 a cadascuna.

**Després de respondre:**

*Requadre 1/2:* La lliçó simula sense cache (tot load encerta) i amb la cache de 4 línies, i desa els dos resultats.

*Requadre 2/2:* 20,5 i 23,5 cicles per suma: les 4 fallades afegeixen 3. L'altre 0,5: les 2 instruccions abans del bucle (N = 16).

---

## Targeta 9 — Les fallades al timeline

*id: `cache-timeline` · step*

En ordre, cada fallada afegeix els seus 12 cicles: una cada 4 iteracions. Fes clic en una cel·la `m` per llegir-ne els detalls.

**C9.1** (Requadre 1/3)

El load de la iteració 0 **falla**: després dels seus 5 cicles d'accés, `m`: 12 cicles esperant el bloc de la MM.

**C9.2** (Requadre 2/3)

A dalt, les files de la memòria: el bus amb la MM, les línies de la cache (C0 a C3) i els fill buffers (F0, F1).

**C9.3** (Requadre 3/3)

El load de la iteració 1 **encerta**: V[1] és al mateix bloc.

---

## Pregunta 10 — Tornar a recórrer V

*id: `q-reuse` · question · numbers*

SUM-twice suma V **dues vegades**, com dues crides de my_sum (un bucle extern). Quants cicles per suma afegeixen les fallades, de mitjana, amb N = 16? I amb N = 32?

**1. N = 16** — Resposta correcta: 1.5 cicles/suma (tolerància 0)
- *Si encerta:* Correcte: els 4 blocs es queden a la cache: 4 fallades de 12 cicles per a 32 sumes: 1,5.
- *Si falla:* Hi caben els 4 blocs de V a les 4 línies? Què troba la segona crida?

**2. N = 32** — Resposta correcta: 3 cicles/suma (tolerància 0)
- *Si encerta:* Correcte: 3, com amb fallades en fred: 8 blocs i 4 línies, cada crida falla 8 vegades (capacitat): 16 × 12 / 64.
- *Si falla:* 8 blocs i 4 línies: quins blocs queden per a la segona crida (LRU)?

**Pista:** Com a la lliçó 6 (Base-twice): la segona crida només encerta si V cap a la cache.

**Mostra-m'ho:** Les fallades de la simulació, amb N = 16.

**Després de respondre:**

*Requadre 1/3:* La lliçó simula N = 16 sense cache i amb cache, i desa els dos resultats.

*Requadre 2/3:* N = 16: 21,69 i 23,19 cicles per suma, amb 4 fallades: 1,5 més.

*Requadre 3/3:* N = 32: 20,84 i 23,84, amb 16 fallades: 3 més.

---

## Pregunta 11 — SUM-simd, en ordre

*id: `q-cache-simd` · question · numbers*

SUM-simd amb N = 16: cada load vectorial llegeix 4 doubles, un bloc sencer. Quants cicles per suma afegeixen les fallades?

**1. Afegit per les fallades** — Resposta correcta: 3 cicles/suma (tolerància 0)
- *Si encerta:* Correcte: falla cada load, 12 cicles per iteració de 4 sumes: 3, com a SUM-scalar.
- *Si falla:* Ara falla cada load. Però quantes sumes fa una iteració?

**Pista:** Una fallada de 12 cicles per iteració; quantes sumes per iteració?

**Mostra-m'ho:** El load vectorial i els seus 4 lanes: 4 sumes per iteració.

**Després de respondre:**

*Requadre 1/2:* La lliçó simula sense cache i amb cache, i desa els dos resultats.

*Requadre 2/2:* 7,31 i 10,31 cicles per suma: les fallades afegeixen 3 una altra vegada.

---

## Targeta 12 — Conclusions

*id: `cache-summary` · step*

> En ordre, cada fallada afegeix el seu temps: 12 cicles per bloc.

Vectoritzar no canvia les fallades per suma, però fa més ràpid la resta: SUM-simd passa de 7,3 a 10,3 cicles per suma (+41 %), SUM-scalar de 20,5 a 23,5 (+15 %).

---

## Pregunta 13 — Fora d'ordre, amb fallades

*id: `q-ooo-predict` · question · single*

Un altre cop GC-base (ROB 64), amb la mateixa cache. SUM-scalar, N = 1.000: 2 cicles per suma sense fallades. Amb fallades?

- **Uns 2** — *✅ Correcta*
  - Sí: les targetes següents mostren per què.
- **Uns 5: 2 + 12 / 4 per cada fallada** — *❌ Incorrecta*
  - Una fallada afegeix el seu temps només si algú l'espera. Espera cada suma el seu load?
- **Uns 23, com en ordre: cada fallada atura el processador** — *❌ Incorrecta*
  - Fora d'ordre, el processador continua amb les instruccions següents mentre un load espera.

**Després de respondre:**

*Requadre 1/2:* La lliçó simula.

*Requadre 2/2:* 2,02: gairebé com sense fallades. Les fallades queden **amagades**.

---

## Pregunta 14 — Fallades primàries i secundàries

*id: `q-ooo-secondary` · question · numbers*

Els 1.000 loads van a 250 blocs: 250 fallades **primàries**. Quants loads són fallades **secundàries**?

**1. Fallades secundàries** — Resposta correcta: 750 loads (tolerància 0)
- *Si encerta:* Correcte: els altres 3 loads de cada bloc s'executen mentre el bloc encara és en camí: esperen al mateix fill buffer.
- *Si falla:* Els loads van per davant: quan s'executa el segon load d'un bloc, ha arribat el seu bloc?

**Pista:** Fora d'ordre, els loads de les iteracions següents s'executen amb pocs cicles de diferència.

**Mostra-m'ho:** Les fallades de la simulació.

**Després de respondre:**

*Requadre 1/1:* 250 fallades primàries i 750 secundàries.

---

## Pregunta 15 — Què limita el temps?

*id: `q-ooo-why` · question · single*

**C15.1** (Requadre 1/2)

Iteració 20: el seu load falla (`m`), i la seva dada arriba al cicle 54 (`W`).

**C15.2** (Requadre 2/2)

La seva suma s'executa al cicle 59 (`E`).

Què limita el temps per suma de SUM-scalar?

- **Les fallades: cada suma espera la dada del seu load** — *❌ Incorrecta*
  - Compara la W del load amb la primera E de la seva suma.
- **La cadena de sumes** — *✅ Correcta*
  - Sí: els loads van diverses iteracions per davant de les sumes, i els 12 cicles d'una fallada hi caben, en aquest marge. Amb un ROB de 32: 2,89 cicles per suma; de 16: 5,51.
- **Els fill buffers: només 2 blocs poden ser en camí alhora** — *❌ Incorrecta*
  - Un bloc cada 4 iteracions, cada 8 cicles: quants en són en camí alhora?

**Després de respondre:**

*Requadre 1/1:* La suma de la iteració 20 espera la suma de la iteració 19, no el seu load.

---

## Pregunta 16 — SUM-simd, fora d'ordre

*id: `q-simd-predict` · question · single*

SUM-simd: 0,52 cicles per suma sense fallades. Cadascun dels seus loads llegeix un bloc sencer, cada 2 cicles. Amb fallades?

- **Uns 0,5: fora d'ordre torna a amagar les fallades** — *❌ Incorrecta*
  - Una fallada triga 12 cicles i hi ha 2 fill buffers: poden portar un bloc cada 2 cicles?
- **Més de 0,5** — *✅ Correcta*
  - Sí: els blocs no arriben a temps.
- **Uns 8,3, com en ordre: cada load falla** — *❌ Incorrecta*
  - Fora d'ordre, els loads següents no esperen que acabi una fallada.

**Després de respondre:**

*Requadre 1/2:* La lliçó simula.

*Requadre 2/2:* 1,52 cicles per suma: el triple de 0,52.

---

## Pregunta 17 — El ritme dels blocs

*id: `q-simd-rate` · question · numbers*

**C17.1** (Requadre 1/3)

Els loads de les iteracions 0 i 1 fallen: els seus dos blocs viatgen alhora, un a cada fill buffer.

**C17.2** (Requadre 2/3)

El load de la iteració 2 espera (`f`) un fill buffer lliure, fins al cicle 20.

**C17.3** (Requadre 3/3)

A dalt, les files F0 i F1: cada fill buffer està ocupat 12 cicles amb cada bloc.

2 fill buffers, cadascun ocupat 12 cicles per bloc, i un bloc per iteració. Quants cicles per iteració? I per suma?

**1. Per iteració** — Resposta correcta: 6 cicles/iteració (tolerància 0.1)
- *Si encerta:* Correcte: 2 blocs cada 12 cicles: un cada 6.
- *Si falla:* Quants blocs arriben cada 12 cicles?

**2. Per suma** — Resposta correcta: 1.5 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 6 / 4 = 1,5 (simulat, 1,52): el límit és l'arribada de les dades, no les sumes.
- *Si falla:* Cada iteració fa 4 sumes.

---

## Pregunta 18 — Més fill buffers

*id: `q-simd-fill` · question · numbers*

Amb **3 fill buffers**, quin temps per suma esperes?

**1. 3 fill buffers** — Resposta correcta: 1.02 cicles/suma (tolerància 0.03)
- *Si encerta:* Correcte: un bloc cada 12 / 3 = 4 cicles, per a 4 sumes: 1.
- *Si falla:* 3 blocs cada 12 cicles; 4 sumes per bloc.

**Després de respondre:**

*Requadre 1/4:* La lliçó posa 3 fill buffers.

*Requadre 2/4:* I simula.

*Requadre 3/4:* 1,03 cicles per suma.

*Requadre 4/4:* Amb 4 fill buffers: 0,84, no 12 / 4 / 4 = 0,75. **Què més limita?**

---

## Targeta 19 — Les línies de la cache

*id: `lines-intro` · step*

> Blocs en camí alhora: tants com fill buffers **i** línies lliures.

**C19.1** (Requadre 1/3)

4 fill buffers: els loads de les iteracions 0 a 3 fallen, i els seus 4 blocs viatgen alhora.

**C19.2** (Requadre 2/3)

El load de la iteració 4 espera (`f`) fins al cicle 21, encara que un fill buffer queda lliure al cicle 20.

**C19.3** (Requadre 3/3)

Una fallada també necessita una **línia**, on s'escriu el seu bloc: la línia està ocupada (`r`) mentre arriba el bloc, i un cicle més: 13 cicles per bloc.

---

## Pregunta 20 — Línies i blocs

*id: `q-lines-rate` · question · numbers*

4 línies, cadascuna rep un bloc cada 13 cicles. Quants cicles per iteració? I per suma?

**1. Per iteració** — Resposta correcta: 3.27 cicles/iteració (tolerància 0.06)
- *Si encerta:* Correcte: un bloc cada 13 / 4 = 3,25 cicles.
- *Si falla:* Com amb els fill buffers: 4 blocs cada 13 cicles.

**2. Per suma** — Resposta correcta: 0.82 cicles/suma (tolerància 0.02)
- *Si encerta:* Correcte: 3,25 / 4 = 0,81 (simulat, 0,84): les línies limiten una mica més que els fill buffers.
- *Si falla:* Cada iteració fa 4 sumes.

---

## Pregunta 21 — Quantes línies?

*id: `q-lines-more` · question · numbers*

Quantes línies (i tants fill buffers) calen perquè la cadena de sumes, 2 cicles per iteració, torni a ser el límit?

**1. Línies** — Resposta correcta: 7 línies (tolerància 0)
- *Si encerta:* Correcte: 13 / 7 = 1,9 cicles per bloc, menys que els 2 cicles de cada suma vectorial.
- *Si falla:* Cada línia porta un bloc cada 13 cicles; la cadena en necessita un cada 2.

**Després de respondre:**

*Requadre 1/2:* Amb 6 línies i 6 fill buffers: 0,57, encara per sobre de 0,52.

*Requadre 2/2:* Amb 7: 0,53, com sense fallades.

---

## Targeta 22 — Conclusions

*id: `ooo-summary` · step*

> Fora d'ordre s'amaga la latència d'una fallada, no la manca de blocs en camí.

SUM-scalar: els loads van per davant de la cadena de sumes; amb un ROB de 64, 2,02 cicles per suma.

SUM-simd: un bloc cada 2 cicles. Limiten els fill buffers i les línies: 1,52 amb 2, 0,53 amb 7.

---

## Targeta 23 — Prefetching per maquinari

*id: `pf-intro` · step*

Un **prefetcher** veu que un load recorre un vector, i en demana els blocs següents abans que el load els necessiti. A RVCAT, quan un load accedeix al bloc B, demana també el bloc **B + D** (D: la **distància de prefetch**).

El bloc d'un prefetch va a una línia de la cache, com el bloc d'una fallada.

**C23.1** (Requadre 1/3)

Ara GC-base té un **ROB de 16 entrades**.

**C23.2** (Requadre 2/3)

La lliçó simula SUM-scalar.

**C23.3** (Requadre 3/3)

5,51 cicles per suma: el ROB és massa curt per amagar les fallades.

---

## Pregunta 24 — A quina distància?

*id: `q-pf-distance` · question · numbers*

SUM-scalar fa servir un bloc cada 8 cicles (4 sumes de 2 cicles), i un bloc triga 12 cicles a arribar. Quina és la **D més petita** que porta els blocs a temps?

**1. Distància D** — Resposta correcta: 2 blocs (tolerància 0)
- *Si encerta:* Correcte: demanat D blocs abans, un bloc té D × 8 cicles per arribar: D × 8 ≥ 12, D = 2.
- *Si falla:* Demanat D blocs abans de fer-lo servir, quants cicles té un bloc per arribar?

**Pista:** Un prefetch D blocs per davant té D × 8 cicles per arribar.

**Mostra-m'ho:** La D més petita amb D × 8 ≥ 12.

**Després de respondre:**

*Requadre 1/2:* D = 1: 2,77 cicles per suma. La meitat dels prefetches arriben tard: 8 cicles no cobreixen 12.

*Requadre 2/2:* D = 2: 2,53, a prop dels 2,02 del ROB de 64. Gairebé tots els prefetches són útils.

---

## Targeta 25 — Els prefetches al timeline

*id: `pf-timeline` · step*

A partir de la iteració 8, els loads no esperen la memòria: els seus blocs arriben abans.

**C25.1** (Requadre 1/3)

Els loads dels primers blocs encara fallen: el prefetcher comença amb ells.

**C25.2** (Requadre 2/3)

El load de la iteració 8 **encerta**: un prefetch va portar el seu bloc.

**C25.3** (Requadre 3/3)

A dalt: `P` a la fila de la MM, un bloc llegit per un prefetch; en una línia, un bloc que espera ser usat.

---

## Pregunta 26 — Més lluny?

*id: `q-pf-why3` · question · single*

**C26.1** (Requadre 1/3)

La lliçó posa D = 3.

**C26.2** (Requadre 2/3)

I simula.

**C26.3** (Requadre 3/3)

5,51 cicles per suma, i no es fa servir cap prefetch.

Amb D = 3, SUM-scalar torna a trigar 5,51 cicles per suma, com sense prefetching. Per què?

- **Els blocs arriben massa tard, com amb D = 1** — *❌ Incorrecta*
  - Una D més gran demana el bloc abans, no després.
- **La cache només té 4 línies** — *✅ Correcta*
  - Sí: els blocs B a B + 3 i el que arriba necessiten 5 línies. Cada prefetch expulsa un bloc portat abans que es faci servir: els prefetches **contaminen** la cache.
- **Amb D = 3 hi ha més prefetches que fill buffers, i es descarten** — *❌ Incorrecta*
  - D canvia quin bloc es demana, no quants per iteració.

---

## Pregunta 27 — I SUM-simd?

*id: `q-pf-simd` · question · single*

SUM-simd, amb el ROB de 64 i 2 fill buffers, trigava 1,52 cicles per suma. Amb D = 2, ajuda el prefetching?

- **Sí: els blocs arriben abans, i el temps per suma baixa** — *❌ Incorrecta*
  - Què limitava SUM-simd: la latència d'una fallada, o els blocs en camí?
- **No: els fill buffers estan sempre ocupats** — *✅ Correcta*
  - Sí: un prefetch necessita un fill buffer i una línia, com una fallada: gairebé tots es descarten. El prefetching amaga latència; no porta més blocs per cicle.
- **No: el prefetcher només segueix els loads escalars, no els vectorials** — *❌ Incorrecta*
  - Segueix qualsevol load que recorre un vector, també un load vectorial.

**Pista:** Què necessita un prefetch per llançar-se?

**Mostra-m'ho:** Els prefetches de la simulació: quants es descarten?

**Després de respondre:**

*Requadre 1/2:* La lliçó simula.

*Requadre 2/2:* Un altre cop 1,52, i gairebé tots els prefetches es descarten.

---

## Targeta 28 — Conclusions

*id: `pf-summary` · step*

> Un prefetcher amaga la latència de les fallades sense un ROB gran: 5,51 → 2,53 cicles per suma.

**Distància**: D × (cicles per fer servir un bloc) ≥ latència de la MM; massa lluny, i els prefetches contaminen la cache.

**Recursos**: un prefetch necessita un fill buffer i una línia; quan limiten, no ajuda.

---

## Targeta 29 — El que ja saps fer

*id: `summary` · step*

**Calcular el temps en ordre**: cada fallada afegeix la latència de la MM.

**Dir si fora d'ordre s'amaguen les fallades**: sí, si una cadena és més lenta que l'arribada dels blocs.

**Calcular el ritme dels blocs**: fill buffers i línies ÷ cicles per bloc.

**Triar una distància de prefetch**: D × cicles per bloc ≥ latència de la MM.

*(Nota)* Els processadors reals tenen blocs de 64 bytes, diversos nivells de cache, i una MM de centenars de cicles.

