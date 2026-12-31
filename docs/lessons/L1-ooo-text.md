# English: Lesson 1. Explaining performance: when does each instruction start?

Why do three loops that do the same work take different times? Out-of-order execution and the **dependences between instructions**, on a processor with resources to spare.

Three short parts, about 35 minutes in all; optional cards go deeper.

*Text of the lesson `L1-ooo` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 1. Explaining performance: when does each instruction start?

*id: `welcome` · step*

**RVCAT explains why a loop takes the time it takes.** Here, three programs do exactly the same work, the sum of two vectors, and one of them takes half the time. Why? This lesson and the next one explain it.

Learn the basics of computer performance engineering, and how to use RVCAT, by doing the next **three parts** in order.

**Parts:**

1. Do fewer instructions take less time?
2. One at a time: what does an iteration cost?
3. When does each instruction start?

End: What you can do now

---

## Card 2 — Measuring the performance of a loop

*id: `loop` · step*

**4.0 cycles per operation** describe the loop's performance, whatever the problem size, N.

Each operation is one iteration of **7 machine instructions**.

A real processor (Intel Core i5-12400) also takes 4 cycles per algorithmic operation.

**Why 4?** That is the question of this lesson.

**C2.1** (Box 1/8)

The loop of the program Base adds all the elements of two vectors, **V** and **W**.

Let us measure its time with a **problem size** of N = 500 elements.

**C2.2** (Box 2/8)

We simulate the execution of the loop.

**C2.3** (Box 3/8)

**`{{cycles}}` clock cycles** for N = 500 **algorithmic operations**.

Here, an algorithmic operation is adding V[i] and W[i] to sum.

How many clock cycles does an algorithmic operation take, on average?

**`{{cyclesPerAlgOp|1}}` clock cycles.**

**C2.4** (Box 4/8)

How many clock cycles will the loop take to perform N = 1,000 operations?

**`{{cycles}}` cycles**. Twice the work, twice the time: linear complexity, Θ(N).

The **Cycles/Alg Oper** metric, `{{cyclesPerAlgOp|1}}` cycles per operation, is the constant of Θ(N), and is independent of the problem size.

**C2.5** (Box 5/8)

Executing N = 1,000 algorithmic operations requires executing **`{{instructions}}` machine instructions**: on average, **`{{instrPerAlgOp|0}}` instructions per operation**.

**C2.6** (Box 6/8)

The processor does not run C: the **compiler** translates it into **machine instructions**.

You have just measured 7 instructions per operation. This line becomes **4 of them**: two loads from memory and two additions.

**C2.7** (Box 7/8)

In all, each iteration of the loop is **7 instructions**, one per row: the 7 instructions per operation that you measured. The two instructions above execute only once: that is why a total of 7,002 execute instead of 7,000.

**C2.8** (Box 8/8)

On average, the `{{instructions}}` machine instructions, which encode 1,000 algorithmic operations, execute at a rate of **`{{ipc}}` instructions per cycle (IPC)**.

What does this value (IPC = `{{ipc}}`) tell you about how the processor works?

**Several instructions execute in parallel.**

---

## Card 3 — Machine instructions and ISA

*id: `isa-what` · step*

> RVCAT does not model a real ISA: it simulates abstract instructions, similar in all of them.

Optional cards show the machine code (assembly) of the loop of the program Base in each ISA.

**C3.1** (Box 1/8)

A **machine instruction** is a simple operation, coded in binary, that the processor executes directly. Each row is one of them; let us see them by kind.

**C3.2** (Box 2/8)

**Read memory** (a load): tmp = V[i] brings an element of V to a register of the processor.

**C3.3** (Box 3/8)

**Arithmetic operations**: additions of real numbers (sum = sum + tmp) and of integers (i = i + 1), and first values (sum = 0.0, i = 0).

**C3.4** (Box 4/8)

A **comparison**: c = i != N is true while the loop has not finished.

**C3.5** (Box 5/8)

A **branch** to another instruction: while c is true, the processor goes back to Loop.

**C3.6** (Box 6/8)

An **Instruction Set Architecture (ISA)** specifies the machine instructions of a family of processors: operations, operands, registers, memory addressing and binary format. A program compiled for an ISA runs on every processor that implements it. Its instructions are of these kinds:

| Kind | Examples |
|---|---|
| Memory | load (read), store (write) |
| Arithmetic and logic | with integers, with real numbers (floating point), vector (SIMD: several elements at a time) |
| Comparison | i != N, x < y |
| Control | branch, jump, call and return of a function |

**C3.7** (Box 7/8)

Three common ISAs:

|  | x86-64 | ARM (AArch64) | RISC-V |
|---|---|---|---|
| Who | Intel and AMD | Arm, licensed to many makers | open and free |
| Where | PCs and servers | phones, Apple computers, servers | embedded systems, research, more and more processors |
| Style | CISC: an instruction can also read memory | RISC: only loads and stores access memory | RISC |
| Length | 1 to 15 bytes | 4 bytes | 4 bytes (2 if compressed) |
| Integer registers | 16 | 31 | 32 (x0 is always 0) |

**C3.8** (Box 8/8)

**RVCAT does not model a real ISA**: it simulates abstract instructions, similar in all of them. This column describes each one, **Type.Oper.Size**: MEM.LOAD.word is a load of a word. In the example programs:

| Type | Operations | Sizes |
|---|---|---|
| INT (integer) | ARITH, SHIFT | word (4 bytes) |
| FLOAT (real) | ADD, MUL, FMA, CMP, CVT | single (4), double (8) |
| MEM (memory) | LOAD, STORE, PREFETCH | word (4), long (8) |
| BRANCH | – | – |
| VINT, VFLOAT, VMEM (vector, SIMD) | the same, and LOGIC, PERMUTE, SHUFFLE | the same |

*Buttons:* Continue · In depth: x86-64 code

---

## Card 4 — What the compiler can do

*id: `isa-more` · step*

The **compiler** can transform the code to run faster, and the programmer controls it in two ways:

**(A) enabling or disabling strategies** with options (flags) added to the compilation command,  
e.g. *-O2* in the one of Base (highlighted, above its C code), or *clang -O3 -ffast-math sum.c*;

**(B) rewriting the source code by hand**  
to make the compiler's task easier.

The versions **V1** and **V2** that you will see are examples of (B).

---

## Card 5 — In depth: the loop of the program Base in x86-64

*id: `asm-x86` · step*

Machine code (assembly, in the UNIX/AT&T syntax) of the loop, compiled with *gcc -O2* (it may change with the compiler version):

.L3:                                    # RVCAT rows
        addss   (%rdi,%rax), %xmm0      # 2, 3: tmp = V[i]; sum = sum + tmp
        addss   (%rsi,%rax), %xmm0      # 4, 5: tmp = W[i]; sum = sum + tmp
        addq    $4, %rax                # 6: i = i + 1
        cmpq    %rax, %rdx              # 7: c = i != N
        jne     .L3                     # 8: if c go to Loop

x86-64 can combine a load and an addition in one instruction (an operand in memory): 5 instructions.  
Inside, the processor splits them into simple operations (micro-operations), like the 7 rows of RVCAT.

The compiler advances a byte offset instead of the index i: %rax is the position of V[i] and W[i]  
in bytes, so it adds 4 (the size of a float) to go to the next element, and %rdx holds 4·N.

*Buttons:* Continue · In depth: ARM code

---

## Card 6 — In depth: the loop of the program Base in ARM (AArch64)

*id: `asm-arm` · step*

Machine code (assembly) of the loop, compiled with *gcc -O2* (simplified; it may change with the compiler version):

.L3:                                    // RVCAT rows
  ldr    s1, [x0, x3, lsl 2]            // 2: tmp = V[i]
  ldr    s2, [x1, x3, lsl 2]            // 4: tmp = W[i]
  add    x3, x3, 1                      // 6: i = i + 1
  fadd   s0, s0, s1                     // 3: sum = sum + tmp
  cmp    x2, x3                         // 7: c = i != N
  fadd   s0, s0, s2                     // 5: sum = sum + tmp
  bne    .L3                            // 8: if c go to Loop

ARM loads and computes in separate instructions: 7 instructions, one for each row of RVCAT.

*Buttons:* Continue · In depth: RISC-V code

---

## Card 7 — In depth: the loop of the program Base in RISC-V

*id: `asm-riscv` · step*

Machine code (assembly) of the loop, compiled with *gcc -O2* (simplified; it may change with the compiler version):

.L3:                                    # RVCAT rows
  flw     fa4, 0(a0)                    # 2: tmp = V[i]
  flw     fa5, 0(a1)                    # 4: tmp = W[i]
  addi    a0, a0, 4                     # 6: next element of V
  addi    a1, a1, 4                     #    next element of W
  fadd.s  fa0, fa0, fa4                 # 3: sum = sum + tmp
  fadd.s  fa0, fa0, fa5                 # 5: sum = sum + tmp
  bne     a0, a2, .L3                   # 7, 8: if not at the end, go back

Also 7 instructions, but different: the compiler advances two pointers instead of the index i,  
and one branch instruction (bne) compares and jumps.

---

## Question 8 — The work and the control

*id: `q-control` · question · single*

If the body of the loop were empty, **for (…) { }**, which instructions of the iteration would still be there?

- **i = i + 1, the comparison and the branch** — *✅ Right*
  - Yes: 3 of the 7 instructions only control the loop; the work is done by the other 4. Later you will see a way to save some of those 3.
- **Only the branch, which goes back to the start** — *❌ Wrong*
  - The branch needs a condition: who computes it?
- **The two loads, which read the data of each iteration** — *❌ Wrong*
  - The loads read V[i] and W[i], the data of the sum: with an empty body nobody needs them.
- **None of them** — *❌ Wrong*
  - The loop would still go round N times: something has to count and go back.

**Hint:** Unfold the C code (▸) and point at the line of the **for**: its instructions are marked in the table.

**Show me:** The **for** does three things in each iteration: i++, comparing i with N, and going back if it has not finished.

---

## Card 9 — Predict: version V1

*id: `predict-v1` · step*

**How long will V1 take, compared with Base?**

**C9.1** (Box 1/3)

**Base** adds V[i] to sum, and then W[i] to sum.

**C9.2** (Box 2/3)

Another program: **V1**.

**C9.3** (Box 3/3)

**V1** adds V[i] + W[i] first, and then the result to sum.

The same instructions, in another order.

**Choices:**

- Less → ✓ Right! `{{cyclesPerAlgOp|2}}` cycles per operation
- The same → ✗ Surprise! `{{cyclesPerAlgOp|2}}` cycles per operation
- More → ✗ Surprise! `{{cyclesPerAlgOp|2}}` cycles per operation

**After answering:**

Half of the 4 cycles per op. of Base, executing the same number of instructions.

Why? You will know in part 4.

---

## Card 10 — Predict: version V2

*id: `predict-v2` · step*

**How long will V2 take per operation, compared with Base?**

**C10.1** (Box 1/3)

And another one: **V2**.

**C10.2** (Box 2/3)

V2 is Base **unrolled**: each iteration adds **two** elements of each vector. It does **2 algorithmic operations**.

**C10.3** (Box 3/3)

The control of the loop is done only **once every 2 operations**: 11 instructions inside the loop, not 14. It is the saving announced before: some of the 3 of the control.

**Choices:**

- Less → ✗ Surprise! `{{cyclesPerAlgOp|2}}` cycles per operation
- The same → ✓ Right! `{{cyclesPerAlgOp|2}}` cycles per operation
- More → ✗ Surprise! `{{cyclesPerAlgOp|2}}` cycles per operation

**After answering:**

The same as the 4 cycles per op. of Base, executing fewer instructions: `{{instrPerAlgOp}}` per operation, instead of 7.

---

## Question 11 — A paradox?

*id: `paradox` · question · multiple*

| Per operation | Instructions | Cycles |
|---|---|---|
| **Base** | 7 | 4 |
| **V1** | 7 | 2 |
| **V2** | 5.5 | 4 |

**Which statements are true?**

- **The number of instructions alone does not determine the time** — *✅ Right*
  - Right: the program V1 is twice as fast with the same instructions, and the program V2 is not faster with fewer. We need a model of how the processor executes them.
- **Fewer instructions always run faster** — *❌ Wrong*
  - The program V2 executes fewer instructions per element than the program Base, and takes the same time.
- **Changing the order of the additions cannot change the time** — *❌ Wrong*
  - The program V1 only changes that order, and runs twice as fast.
- **Half the iterations means half the time** — *❌ Wrong*
  - The program V2 does half the iterations, but each one does twice the work: same time per element.

**Hint:** Compare the versions two by two: the programs Base and V1 have the same instructions, but different times; the program V2 has fewer instructions than the program Base, but the same time.

**Show me:** Base → V1: the same 7 instructions, 4 → 2 cycles: only the order of the additions changed.  
Base → V2: 7 → 5.5 instructions and half the iterations, and still 4 cycles per element.

So: does the number of instructions decide the time? Can the order of the additions change it? Does half the iterations give half the time?

---

## Card 12 — What you have learned

*id: `recap-1` · step*

> Now you can measure a loop and split its time, and you know that counting its instructions is not enough: the next parts explain what sets the time.

**Cycles per operation**: the constant of Θ(N), the same for any N; it is instructions per operation × cycles per instruction (1/IPC).

**Machine instructions**: the compiler translates the C code, and the same computation admits many translations; the programmer chooses with the options of the compiler or by rewriting the code.

**Instructions are not time**: V1 is twice as fast as Base with the same instructions, and V2 is not faster with fewer.

**The processor executes several instructions at the same time**: parallelism is the key to the execution time.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1.** What does the processor execute?

**2.** Why is the computational work measured in algorithmic operations?

**3.** What other idea do you think is fundamental?

**Conclusions:**

1. The processor does not execute C, but the **machine instructions** that the compiler generates. The same computation admits many translations into instructions (another order, unrolled), and the programmer influences that translation with the options of the compiler or by rewriting the code.

2. It measures the performance of a loop with a number that does not depend on N and that is the constant of the complexity Θ(N): the **cycles per algorithmic operation**, which split into **instructions per operation** × **cycles per instruction** (1/IPC).

3. Either of these two is right. **(a) Counting instructions does not predict the time**: V1, with the same instructions, takes half the time; V2, with fewer instructions, takes the same time. **(b) With an IPC above 1**, the processor executes several instructions at the same time.

---

## Card 13 — What an instruction costs

*id: `latency` · step*

Executing is only one of the **stages** needed to process an instruction. The processor fetches it, dispatches it, executes it, writes its result and retires it:

Fetch
1. Dispatch
1. Execute
1. Write result
1. Retire

latency: cycles in Execute

The other stages take **1 cycle each**. With this you can compute what an iteration costs.

**C13.1** (Box 1/1)

How many cycles each instruction takes to execute: its **latency**.

In this processor, a load from memory takes **4**; a float addition, **2**; the rest, **1**.

---

## Question 14 — One instruction at a time

*id: `sequential` · question · numbers*

**One instruction at a time**: **D** (1 cycle), **E** (its latency), **W** (1 cycle), and then the next one.

**Predict: how many cycles does an iteration take?**

*(Nota)* The Fetch stage is not simulated in RVCAT: it is assumed not to affect the execution time.

*(Nota)* The Retire stage (**R**) does not affect the execution time: it overlaps with the dispatch (**D**) of the next instruction.

*Prediction only (checked in the next card)*

**1. Base** — Right answer: 29 cycles per iteration (tolerance 0.01)

*When saved:* Prediction saved. Next, the timeline will check it.

**Hint:** One instruction at a time: each one takes D (1 cycle) + its latency + W (1 cycle). The latencies are in the column **Latency** of the Program panel (**perf**).

---

## Card 15 — Check it: the timeline

*id: `seq-sim` · step*

Your prediction: `{{answerCheck.sequential.0}}`. The timeline: **29 cycles**.

> 6 + 4 + 6 + 4 + 3 + 3 + 3 = **29 cycles**: each instruction takes 1 + its latency + 1, and they do not overlap. Seven times more than the 4 measured!

**C15.1** (Box 1/5)

The **Timeline** shows each instruction (rows) cycle by cycle (columns).

**C15.2** (Box 2/5)

On the right, the **program state**: the value of each variable of the program, in the registers (sum, i, tmp…) and in memory (the vectors V and W, with N = 4 elements).

An instruction changes the program state when it writes its result (**W**): the new value appears in red.

Press **Enter** to go from cycle to cycle, or hold it down. **Shift + Enter** goes back.

**C15.3** (Box 3/5)

A load, **tmp = V[i]**:

**D** Dispatch

**E** Execute: 4 cycles, its latency

**W** Write the result: tmp gets V[0] (**program state**, on the right)

**R** Retire

**C15.4** (Box 4/5)

The next instruction starts (**D**) while the previous one retires (**R**): **R** adds no time.

It is a float addition: **E** lasts 2 cycles.

**C15.5** (Box 5/5)

Only **E** changes: 4, 2 or 1 cycles.

Cycles of each instruction, without **R**:

6 + 4 + 6 + 4 + 3 + 3 + 3 **= 29 cycles**

---

## Question 16 — And the program V1?

*id: `q-seq-v1` · question · single*

One at a time, Base takes 29 cycles. Measured: 4 for Base and 2 for V1.

**What does this model give for V1?**

- **It also gives 29: it explains neither the 4 cycles nor why V1 takes half** — *✅ Right*
  - Yes. The processor must be executing several instructions at the same time, and the way it does so must be different in Base and in V1. That is what part 3 looks at.
- **It gives half: V1 is faster also in this model** — *❌ Wrong*
  - Add it up: which instructions does V1 have, and how many cycles does each one take?
- **It also gives 29: the real processor is simply 7 times faster** — *❌ Wrong*
  - With the same factor, Base and V1 would take the same time. Do they?
- **It gives less than 29: V[i] + W[i] overlaps with the addition to sum** — *❌ Wrong*
  - In this model nothing overlaps: each instruction waits for the previous one to finish.

**Hint:** Compare the instructions of the two programs by type: does the order of the additions change how many there are, or their latencies?

**Show me:** V1: 2 × (1 + 4 + 1) + 2 × (1 + 2 + 1) + 3 × (1 + 1 + 1).

---

## Card 17 — V1, one at a time

*id: `seq-v1` · step*

> V1, one instruction at a time, also takes 6 + 6 + 4 + 4 + 3 + 3 + 3 = **29 cycles**: in this model, the order of the additions changes nothing.

Go over the timeline with **Enter** (one cycle) or **Page Down** (one instruction), and watch the **program state**: **tmp** gets V[0] + W[0] before it is added to **sum**.

---

## Card 18 — What you have learned

*id: `recap-2` · step*

> Now you know what an instruction costs, and how long a loop would take one instruction at a time; and you know that the processor does not work like that.

**Stages and latency**: **D** **E** **W** **R**; only **E** depends on the instruction, and it lasts its latency.

**One at a time** (sequential model): the sum of **D** + **E** + **W** of each instruction, 29 cycles per iteration; **R** overlaps with the next **D**.

**The theoretical model disagrees with the measured reality**: 29 cycles for Base and for V1, but 4 and 2 cycles are measured; the processor executes several instructions at the same time. How, the next part shows.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1.** Which phases of the processing of an instruction affect the time?

**2.** Which model of how the processor works predicts a time of 29 cycles per iteration for Base?

**3.** Which fundamental rule of Performance Engineering have you learned?

**Conclusions:**

1. Each instruction goes through **stages** (**D** **E** **W** **R**): the stages **D** and **W** add 1 cycle each, and the execution (**E**) adds a **latency** that depends on the instruction: a load 4 cycles, a float addition 2, the rest 1.

2. The **sequential execution model**: executing each instruction one at a time; the time per iteration is a sum, **D** + **E** + **W**, because **R** adds no time, as it overlaps with the dispatch of the next one.

3. **A model of how the processor works must be validated against empirical measurements**, and the sequential execution model fails: it predicts 29 cycles for Base and for V1, while 4 and 2 cycles are measured. The processor executes several instructions at the same time, and differently in Base and in V1: a more realistic model is needed.

---

## Card 19 — Many instructions at a time

*id: `overlap` · step*

The program **Base** on our processor, with resources to spare: up to `{{dispatch}}` instructions enter each cycle (**D**), **in program order**, and there is room to execute them all (**E**); a coming lesson will remove this assumption. One colour for each iteration.

---

## Card 20 — Explore the timeline

*id: `explore-tl` · step*

Now explore the timeline freely: point at cells, pin them and move along.

Two new symbols appear, `·` and `-`: **what do they mean?**

Click **🔍 Explore** to give the timeline more room.

**C20.1** (Box 1/3)

**Point** at a cell: the line above the timeline says what it means, and the instructions related to it are marked.

**C20.2** (Box 2/3)

**Click** it to pin it: the line keeps its explanation while you move the mouse. **Esc** releases it.

**C20.3** (Box 3/3)

Experiment with **Enter**, **Space**, the **arrows** and **Page Up / Page Down**.

*While exploring:* When you are done exploring, click **Continue**: next, questions about what you see in the timeline.

---

## Question 21 — Does the program run in its order?

*id: `q-overtake` · question · single*

Which instruction of iteration 0 starts executing (its first **E** cell) **before an older one**?

- **[0,4] tmp = W[i], before [0,3] sum = sum + tmp** — *✅ Right*
  - Yes: the load starts in cycle 2, and the older addition in cycle 6. The processor does not respect the turns: an instruction executes **as soon as its data are ready**. It is the **out-of-order execution**.
- **[0,3] sum = sum + tmp, before [0,2] tmp = V[i]** — *❌ Wrong*
  - Look at their first E cell: the addition starts when the load has finished.
- **[0,5] sum = sum + tmp, before [0,3] sum = sum + tmp** — *❌ Wrong*
  - Compare the cycles of their E cells: the second addition comes after the first one.
- **None: the rows start in order, from top to bottom** — *❌ Wrong*
  - The **D** cells are in order. Is the first **E** cell of each row in order too?

**Hint:** For each row, look for the column of its first E cell. Is it ever to the left of the one of the row above?

**Show me:** Compare the rows [0,3] and [0,4]: the first has · while the second already executes.

---

## Question 22 — Why does an addition wait?

*id: `q-dot` · question · single*

The row [0,3] sum = sum + tmp has several cells with a dot (**·**) before its first E cell. What is the instruction doing in those cycles?

- **The instruction waits for its input data** — *✅ Right*
  - Yes: it waits because of a data dependence. When the result it needs is ready, it executes. Click a `·`: an arrow comes from each instruction it is waiting for.
- **The instruction is waiting to be dispatched, because the processor is full** — *❌ Wrong*
  - No: the instruction has already been dispatched (see the **D** cell before the cells with a dot).
- **The instruction is executing** — *❌ Wrong*
  - No: execution is drawn with **E** cells.
- **The instruction has finished, and waits for its turn to retire** — *❌ Wrong*
  - No: that wait would be drawn in the cell with a dash (-).

**Hint:** Point at a cell with that symbol in the timeline: the line above the timeline explains it.

**Show me:** Find a cell with a dot (·) in the row of an addition, *sum = sum + tmp*, before its first E cell: what is it still missing to execute?

---

## Question 23 — Data dependences

*id: `q-dep` · question · multiple*

Which of these statements about the **data dependences** of the program Base are true? Select **all** the true ones.

- **sum = sum + tmp needs the result of a load (tmp)** — *✅ Right*
  - Yes: each addition waits for the load of V[i] or W[i].
- **sum = sum + tmp needs the result of the previous addition, also from the previous iteration** — *✅ Right*
  - Yes: the chain of dependences of sum goes across iterations.
- **c = i != N needs the result of i = i + 1** — *✅ Right*
  - Yes: the comparison uses the new value of i.
- **An instruction starts executing in the cycle after the last **E** cell of the **last** instruction it depends on** — *✅ Right*
  - Yes: it does not wait for their W. The next card shows how.
- **An instruction can start executing only after the **W** stage of the instruction it depends on has finished** — *❌ Wrong*
  - No: look at the timeline: it executes right after the last **E** cell of the instruction it depends on.
- **The loads need the results of the additions** — *❌ Wrong*
  - No: the additions need the loads, not the other way round.

**Hint:** Point at the first E cell of *sum = sum + tmp*: the blue arrows show where its inputs come from. Point at the W cell of a load: the green arrows show who uses its result.

**Show me:** Check each statement with the arrows: which instructions give their result to the addition? to the comparison *c = i != N*? In which cycle does an instruction start, compared with the last E cell of the instruction it needs?

---

## Card 24 — Without waiting for W: the bypass

*id: `bypass` · step*

> An instruction starts in the cycle after the last E cell of the last instruction it depends on: the **bypass** gives it the result.

The **W** stage writes the result for the instructions that come later.

**C24.1** (Box 1/3)

Cycle 5: the last **E** cell of [0,2] *tmp = V[i]*. At the end of this cycle, its result, tmp, is ready.

**C24.2** (Box 2/3)

Cycle 6: [0,2] writes tmp (**W**) and, **in the same cycle**, [0,3] *sum = sum + tmp* already executes with that tmp.

**C24.3** (Box 3/3)

How? The result goes from the output of the execution **directly** to the input of the instruction that waits for it, while it is being written. This shortcut is the **bypass**:

[0,2] tmp = V[i]Dispatch
1. Execute
1. Write
1. Retire[0,3] sum += tmpDispatch
1. Execute
1. Write
1. Retire

bypass
1. the same cycle

---

## Question 25 — Two values of tmp at the same time?

*id: `q-tmp` · question · single*

**C25.1** (Box 1/2)

Cycle 7: [1,2] *tmp = V[i]*, of iteration 1, writes a **new** tmp (**W**).

**C25.2** (Box 2/2)

Cycle 8: [0,5] *sum = sum + tmp*, of iteration 0, starts executing: it reads tmp **after** the new one has been written.

[1,2] writes **tmp** in cycle 7. [0,5], older, reads it in cycle 8.

**Why does [0,5] not add a wrong value?**

- **[0,5] uses another copy of tmp: the one of [0,4]** — *✅ Right*
  - Yes: when it entered the processor, [0,5] was connected with [0,4], the producer of its data. Each result has its own place (**register renaming**). Using the same name again is not a dependence; only needing its value is.
- **[1,2] waits until [0,5] has read tmp before writing it** — *❌ Wrong*
  - Look at the row [1,2]: does it wait for anything after it starts?
- **[0,5] loads W[i] from memory again** — *❌ Wrong*
  - An addition does not access memory: its data come from other instructions.
- **It does add the wrong number, and the processor corrects it later** — *❌ Wrong*
  - Nothing is executed twice: each row has its E cells only once.

**Hint:** Two different values, with the same name in the program. Must they be in the same place inside the processor?

**Show me:** Point at the first E cell of [0,5]: the blue arrows come from [0,3] (sum) and from [0,4] (tmp), not from [1,2].

---

## Question 26 — Finished, but still there

*id: `q-dash` · question · single*

[0,6] i = i + 1 finishes early, and then waits, with cells with a dash (**-**), until its **R** cell.

**Does that wait delay any other instruction?**

- **No: their result is already available** — *✅ Right*
  - Yes: their result has been available since their last E cell; they only wait to retire in program order. Out of order inside the execution engine (**E**), in order outside the engine (**D** and **R**). From now on, the waits that matter are the cells with a dot (·).
- **Yes: the next iteration cannot use i until this instruction retires** — *❌ Wrong*
  - Look for the instructions that use the new i, [0,7] and [1,2]: in which cycle do they start? And [0,6], when does it retire?
- **Yes: they are waiting for their inputs, like the cells with a dot (·)** — *❌ Wrong*
  - The cells with a dash (-) come after the E cells: the instruction already had its inputs.
- **No: those instructions have been cancelled and do nothing useful** — *❌ Wrong*
  - All of them end with an R cell: they are useful instructions.

**Hint:** Click a cell with a dash (-) and read its explanation. Then look at the instructions that use the new value of i: do they wait for the R cell of [0,6]?

**Show me:** Look at the columns of the R cells: from top to bottom, they never go back. An instruction that has finished waits for the older ones.

---

## Card 27 — Why dispatch and retire in order?

*id: `in-order` · step*

> In program order: **D** and **R**. Out of order: **E**, as the graph of the dependences allows.

This way of working, invisible in the ISA, is part of the microarchitecture of the processor: two processors with the same ISA can take different times for the same program.

**C27.1** (Box 1/5)

The execution engine **dispatches** and **retires** the instructions **in program order**, but **executes** them **out of order**. Why?

**C27.2** (Box 2/5)

**Dispatch in order.** When it dispatches an instruction, the processor connects it with the instructions that produce its input data (**register renaming**). So it builds the **graph of the dependences** of the program; for an iteration of Base:

[0,2] tmp = V[i][0,4] tmp = W[i][0,3] sum = sum + tmp[0,5] sum = sum + tmp[0,6] i = i + 1[0,7] c = i != N[0,8] if c go to Loop
1. tmp
1. tmp
1. sum
1. sumnext iteration
1. i
1. c

**C27.3** (Box 3/5)

Order of execution in iteration 0: **2 | 4 | 6, 7, 8, 3, 5**

(|: in the same cycle)

Each instruction executes as soon as its inputs are ready: in the order that the graph allows, not in the order of the program.

**C27.4** (Box 4/5)

**Retire in order**: **2, 3 | 4, 5 | 6 | 7 | 8**

Why? An instruction executed early may have to be **undone** (for instance after a mispredicted branch, or an exception). Its result becomes final only when it retires, in program order: if something goes wrong, the instructions after it are discarded, and the program behaves as if it were executed sequentially.

**C27.5** (Box 5/5)

To keep the program order from **D** to **R**, the processor keeps the instructions in a queue, the **ROB** (ReOrder Buffer): each instruction gets its place in the ROB when it is dispatched, and leaves the ROB when it retires, the oldest first. The ROB will be explained later.

Dispatch
1. Execute
1. Write
1. RetireROB[0,8][0,7][0,6][0,5][0,4][0,3][0,2]
1.
1. enter in orderleave in order

---

## Question 28 — You are the processor

*id: `by-hand` · question · numbers*

The loads of iteration 0 finish in cycle 5; those of iteration 1, in cycle 6.

**In which cycle is the last **E** cell of each addition?**

Draw on paper the rows of the loads and of the FLOAT additions, cycle by cycle: it helps.

**1. [0,4] tmp = tmp + tmp2** — Right answer: 7 cycle (tolerance 0.01)
- *If right:* Yes: its data are ready after cycle 5: it executes in 6 and 7.
- *If wrong:* It needs the two loads of iteration 0, and starts in the cycle after their last E cell. How long does an addition take?

**2. [0,5] sum = sum + tmp** — Right answer: 9 cycle (tolerance 0.01)
- *If right:* Yes: it waits for tmp, ready after cycle 7: it executes in 8 and 9.
- *If wrong:* It needs the result of [0,4]: it cannot start at the same time.

**3. [1,5] sum = sum + tmp** — Right answer: 11 cycle (tolerance 0.01)
- *If right:* Yes: its tmp was ready after cycle 8, but the previous sum only after cycle 9. It waits for the last of its data: 10 and 11.
- *If wrong:* It needs **two** data: tmp, from [1,4], and the previous value of sum. Who computes each one, when are they ready, and which is the last?

**Hint:** An instruction starts in the cycle after the last E cell of the instruction that gives it the **last** of its inputs.

**Show me:** Draw it on paper, one row for each instruction: the loads of iteration 1, then [1,4], which needs them, and [1,5], which needs [1,4] and also [0,5].

---

## Card 29 — Compare it with the timeline

*id: `by-hand-check` · step*

Your three numbers were **`{{answer.by-hand.0}}`**, **`{{answer.by-hand.1}}`** and **`{{answer.by-hand.2}}`**.

You have done the work of the processor, for a program whose timeline you had not seen, with a single rule: **each instruction starts when the last of its data is ready**.

With this rule you can say, for any row of any timeline, when it starts and who it was waiting for.

**C29.1** (Box 1/4)

[0,4] needs the two loads of iteration 0. Their last **E** cell is in cycle 5: it executes in 6 and **7**.

**C29.2** (Box 2/4)

[0,5] needs the tmp of [0,4], ready after cycle 7: it executes in 8 and **9**.

**C29.3** (Box 3/4)

In iteration 1 the loads end in cycle 6: [1,4] executes in 7 and 8.

**C29.4** (Box 4/4)

[1,5] needs two data: the tmp of [1,4], ready after cycle 8, and the sum of [0,5], ready after cycle 9. It waits for the **last** one: 10 and **11**.

---

## Question 30 — Recap: when does it start?

*id: `recap-start` · question · number*

An instruction needs the results of two instructions. The last **E** cell of one is in cycle 5; that of the other, in cycle 7.

**In which cycle is its first **E** cell?**

**Right answer:** 8 cycle (tolerance 0.01)

- *If right:* Yes: it waits for the last of its data, ready after cycle 7, and the bypass gives it the result in cycle 8, without waiting for the W.
- *If wrong:* It waits for the **last** of its data. Does it wait for the W of that instruction?

**Hint:** Remember [1,5] of V1: it needed tmp and sum, and it started after the last of the two.

---

## Question 31 — Recap: which tmp?

*id: `recap-rename` · question · single*

In Base, [0,2] *tmp = V[i]* and [0,4] *tmp = W[i]* both write tmp, and [1,2] writes it again in the next iteration.

**Which tmp does [0,5] *sum = sum + tmp* use?**

- **The one of [0,4], the last one before it that writes tmp** — *✅ Right*
  - Yes: when it is dispatched, **register renaming** connects it with that result, whatever the order of execution.
- **The one written last in time: that of [1,2], whose W comes before** — *❌ Wrong*
  - No: [1,2] writes another copy of tmp. Remember the two values of tmp at the same time.
- **The one of [0,2], the first that writes tmp in the iteration** — *❌ Wrong*
  - [0,3] uses that one. After [0,4], the name tmp refers to the result of [0,4].
- **It waits until all of them have written tmp, so as not to make a mistake** — *❌ Wrong*
  - No: it only waits for the result it needs.

**Hint:** Read the program in order: which instruction gave tmp its value just before [0,5]?

---

## Question 32 — Recap: what goes in order?

*id: `recap-order` · question · multiple*

**Which stages happen in program order?** Select **all** of them.

- ****D** Dispatch** — *✅ Right*
  - Yes: in program order, so that each instruction is connected with the instructions that produce its data.
- ****E** Execute** — *❌ Wrong*
  - No: an instruction executes as soon as its data are ready, as the graph of the dependences allows.
- ****W** Write the result** — *❌ Wrong*
  - No: W comes right after the last E, so it is out of order, like E.
- ****R** Retire** — *✅ Right*
  - Yes: the result becomes final in program order; the ROB keeps that order.

**Hint:** In the timeline, which letters never go back from one row to the next?

---

## Card 33 — What you have learned

*id: `recap-3` · step*

> Now you can say, for any row of a timeline, when it starts and who it waits for: you did it for V1 without seeing its timeline.

**Data dependence**: an instruction starts after the last E cell of the last instruction it depends on.

**Bypass**: the result goes from the execution to the instruction that waits for it, without waiting for the W.

**Register renaming**: each result has its own place; reusing a name is not a dependence.

**Out of order inside, in order outside**: E follows the graph of the dependences; D and R follow the program, and the waits with a dash (-) delay nobody.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1.** What have you learned about the order in which the instructions are processed?

**2.** What do the wait symbols in the cells of the timeline mean?

**3.** Name (and describe) a strategy of the processor to improve the performance.

**Conclusions:**

1. **The instructions execute (**E**) out of order**: an instruction can execute before older ones, as the graph of the dependences allows. But the dispatch (**D**) and the retire (**R**) of the instructions are done **in program order**.

2. An instruction **waits for its inputs** (cells with a dot, ·) and starts after the last E cell of the last instruction it depends on, and **waits to retire** (cells with a dash, -) without delaying any other instruction.

3. Either of these two is right. **(a) The bypass** gives the results in the next cycle, without waiting for the stage W. **(b) Register renaming** gives each result its own place, so that using a name again (tmp) does not create a (false) dependence.

---

## Card 34 — What you can do now

*id: `summary` · step*

**Say when an instruction starts, and who it waits for.** You computed it for V1 before seeing its timeline: cycles `{{answer.by-hand.0}}`, `{{answer.by-hand.1}}` and `{{answer.by-hand.2}}`.

**Read a timeline**: the stages D, E, W and R of each instruction, and its waits (cells with a dot, ·, or with a dash, -).

**Check a model with measures**: the sequential model predicts 29 cycles per iteration for Base, and 4 are measured.

The paradox is still open: V1 takes half the time of Base with the same instructions. **In Lesson 2**: who sets the time of the loop?

Before you read the conclusions of the lesson, **write your own**: the **3 most important ideas** that you think you have learned in the whole lesson, one sentence for each one.

**Conclusions:**

1. **Counting instructions does not explain the time**: Base and V1 run the same instructions, and V1 takes half the time.

2. **A model is checked with measures**: the sequential model (one at a time) predicts 29 cycles per iteration for Base and V1, and 4 and 2 are measured. The processor runs several instructions at once.

3. **Each instruction runs as soon as it has its data, out of order**, while dispatch and retire go in program order. The bypass and the renaming of registers avoid waits.

# Castellano: Lección 1. Explicar el rendimiento: ¿cuándo empieza cada instrucción?

¿Por qué tres bucles que hacen el mismo trabajo tardan tiempos distintos? La ejecución fuera de orden y las **dependencias entre instrucciones**, en un procesador con recursos de sobra.

Tres partes cortas, unos 35 minutos en total; hay tarjetas opcionales que profundizan más.

*Texto de la lección `L1-ooo` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 1. Explicar el rendimiento: ¿cuándo empieza cada instrucción?

*id: `welcome` · step*

**RVCAT explica por qué un bucle tarda el tiempo que tarda.** Aquí, tres programas hacen exactamente el mismo trabajo, la suma de dos vectores, y uno de ellos tarda la mitad. ¿Por qué? Esta lección y la siguiente lo explican.

Aprende los fundamentos de la ingeniería del rendimiento de los computadores, y a usar RVCAT, haciendo las **tres partes** siguientes en orden.

**Partes:**

1. ¿Menos instrucciones tardan menos?
2. De una en una: ¿cuánto cuesta una iteración?
3. ¿Cuándo empieza cada instrucción?

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — Medir el rendimiento de un bucle

*id: `loop` · step*

**4,0 ciclos por operación** describen el rendimiento del bucle, sea cual sea el tamaño del problema, N.

Cada operación es una iteración de **7 instrucciones máquina**.

Un procesador real (Intel Core i5-12400) también tarda 4 ciclos por operación algorítmica.

**¿Por qué 4?** Esa es la pregunta de esta lección.

**C2.1** (Recuadro 1/8)

El bucle del programa Base suma todos los elementos de dos vectores, **V** y **W**.

Vamos a medir su tiempo con un **tamaño del problema** de N = 500 elementos.

**C2.2** (Recuadro 2/8)

Simulamos la ejecución del bucle.

**C2.3** (Recuadro 3/8)

**`{{cycles}}` ciclos de reloj** para N = 500 **operaciones algorítmicas**.

Aquí, una operación algorítmica es sumar V[i] y W[i] a sum.

¿Cuántos ciclos de reloj tarda una operación algorítmica, de media?

**`{{cyclesPerAlgOp|1}}` ciclos de reloj.**

**C2.4** (Recuadro 4/8)

¿Cuántos ciclos de reloj tardará el bucle en hacer N = 1.000 operaciones?

**`{{cycles}}` ciclos**. El doble de trabajo, el doble de tiempo: complejidad lineal, Θ(N).

La métrica **Cycles/Alg Oper**, `{{cyclesPerAlgOp|1}}` ciclos por operación, es la constante de Θ(N), y no depende del tamaño del problema.

**C2.5** (Recuadro 5/8)

La ejecución de N = 1.000 operaciones algorítmicas requiere ejecutar **`{{instructions}}` instrucciones máquina**: en promedio, **`{{instrPerAlgOp|0}}` instrucciones por operación**.

**C2.6** (Recuadro 6/8)

El procesador no ejecuta C: el **compilador** lo traduce a **instrucciones máquina**.

Acabas de medir 7 instrucciones por operación. Esta línea se convierte en **4**: dos cargas (loads) de memoria y dos sumas.

**C2.7** (Recuadro 7/8)

En total, cada iteración del bucle son **7 instrucciones**, una por fila: las 7 instrucciones por operación que has medido. Las dos instrucciones de encima se ejecutan una sola vez: por eso se ejecutan un total de 7.002 en lugar de 7.000.

**C2.8** (Recuadro 8/8)

En promedio, las `{{instructions}}` instrucciones máquina, que codifican 1.000 operaciones algorítmicas, se ejecutan a un ritmo de **`{{ipc}}` instrucciones por ciclo (IPC)**.

¿Qué te dice este valor (IPC = `{{ipc}}`) sobre el funcionamiento del procesador?

**Se ejecutan múltiples instrucciones en paralelo.**

---

## Tarjeta 3 — Instrucciones máquina e ISA

*id: `isa-what` · step*

> RVCAT no modela una ISA real: simula instrucciones abstractas, parecidas en todas ellas.

Las tarjetas opcionales muestran el código máquina (ensamblador) del bucle del programa Base en cada ISA.

**C3.1** (Recuadro 1/8)

Una **instrucción máquina** es una operación simple, codificada en binario, que el procesador ejecuta directamente. Cada fila es una; veámoslas por clases.

**C3.2** (Recuadro 2/8)

**Leer la memoria** (una carga, load): tmp = V[i] trae un elemento de V a un registro del procesador.

**C3.3** (Recuadro 3/8)

**Operaciones aritméticas**: sumas de reales (sum = sum + tmp) y de enteros (i = i + 1), y valores iniciales (sum = 0.0, i = 0).

**C3.4** (Recuadro 4/8)

Una **comparación**: c = i != N es cierta mientras el bucle no ha acabado.

**C3.5** (Recuadro 5/8)

Un **salto** a otra instrucción: mientras c es cierta, el procesador vuelve a Loop.

**C3.6** (Recuadro 6/8)

Una **arquitectura del repertorio de instrucciones (ISA)** especifica las instrucciones máquina de una familia de procesadores: operaciones, operandos, registros, direccionamiento de memoria y formato binario. Un programa compilado para una ISA se ejecuta en cualquier procesador que la implemente. Sus instrucciones son de estas clases:

| Clase | Ejemplos |
|---|---|
| Memoria | carga (load, leer), almacenamiento (escribir) |
| Aritméticas y lógicas | con enteros, con reales (coma flotante), vectoriales (SIMD: varios elementos a la vez) |
| Comparación | i != N, x < y |
| Control | salto condicional, salto, llamada y retorno de una función |

**C3.7** (Recuadro 7/8)

Tres ISA habituales:

|  | x86-64 | ARM (AArch64) | RISC-V |
|---|---|---|---|
| Quién | Intel y AMD | Arm, con licencias a muchos fabricantes | abierta y libre |
| Dónde | PC y servidores | móviles, ordenadores Apple, servidores | sistemas empotrados, investigación, cada vez más procesadores |
| Estilo | CISC: una instrucción también puede leer la memoria | RISC: solo las cargas (loads) y los almacenamientos acceden a memoria | RISC |
| Longitud | de 1 a 15 bytes | 4 bytes | 4 bytes (2 si está comprimida) |
| Registros enteros | 16 | 31 | 32 (x0 siempre vale 0) |

**C3.8** (Recuadro 8/8)

**RVCAT no modela una ISA real**: simula instrucciones abstractas, parecidas en todas ellas. Esta columna describe cada una, **Tipo.Oper.Tamaño**: MEM.LOAD.word es una carga de una palabra. En los programas de ejemplo:

| Tipo | Operaciones | Tamaños |
|---|---|---|
| INT (entero) | ARITH, SHIFT | word (4 bytes) |
| FLOAT (real) | ADD, MUL, FMA, CMP, CVT | single (4), double (8) |
| MEM (memoria) | LOAD, STORE, PREFETCH | word (4), long (8) |
| BRANCH | – | – |
| VINT, VFLOAT, VMEM (vectoriales, SIMD) | las mismas, y LOGIC, PERMUTE, SHUFFLE | los mismos |

*Botones:* Continuar · En profundidad: código x86-64

---

## Tarjeta 4 — Qué puede hacer el compilador

*id: `isa-more` · step*

El **compilador** puede transformar el código para que se ejecute más rápido, y el programador lo controla de dos maneras:

**(A) activando o desactivando estrategias** con opciones (flags) añadidas a la orden de compilación,  
p. ej. *-O2* en la de Base (resaltada, encima de su código C), o *clang -O3 -ffast-math sum.c*;

**(B) reescribiendo a mano el código fuente**  
para facilitar la tarea del compilador.

Las versiones **V1** y **V2** que verás son ejemplos de (B).

---

## Tarjeta 5 — En profundidad: el bucle del programa Base en x86-64

*id: `asm-x86` · step*

Código máquina (ensamblador, en la sintaxis UNIX/AT&T) del bucle, compilado con *gcc -O2* (puede cambiar con la versión del compilador):

.L3:                                    # RVCAT rows
        addss   (%rdi,%rax), %xmm0      # 2, 3: tmp = V[i]; sum = sum + tmp
        addss   (%rsi,%rax), %xmm0      # 4, 5: tmp = W[i]; sum = sum + tmp
        addq    $4, %rax                # 6: i = i + 1
        cmpq    %rax, %rdx              # 7: c = i != N
        jne     .L3                     # 8: if c go to Loop

x86-64 puede combinar una carga (load) y una suma en una sola instrucción (un operando en memoria): 5 instrucciones.  
Por dentro, el procesador las divide en operaciones simples (micro-operaciones), como las 7 filas de RVCAT.

El compilador avanza un desplazamiento en bytes en lugar del índice i: %rax es la posición de V[i] y W[i]  
en bytes, por eso suma 4 (el tamaño de un float) para pasar al elemento siguiente, y %rdx contiene 4·N.

*Botones:* Continuar · En profundidad: código ARM

---

## Tarjeta 6 — En profundidad: el bucle del programa Base en ARM (AArch64)

*id: `asm-arm` · step*

Código máquina (ensamblador) del bucle, compilado con *gcc -O2* (simplificado; puede cambiar con la versión del compilador):

.L3:                                    // RVCAT rows
  ldr    s1, [x0, x3, lsl 2]            // 2: tmp = V[i]
  ldr    s2, [x1, x3, lsl 2]            // 4: tmp = W[i]
  add    x3, x3, 1                      // 6: i = i + 1
  fadd   s0, s0, s1                     // 3: sum = sum + tmp
  cmp    x2, x3                         // 7: c = i != N
  fadd   s0, s0, s2                     // 5: sum = sum + tmp
  bne    .L3                            // 8: if c go to Loop

ARM carga y calcula en instrucciones separadas: 7 instrucciones, una por cada fila de RVCAT.

*Botones:* Continuar · En profundidad: código RISC-V

---

## Tarjeta 7 — En profundidad: el bucle del programa Base en RISC-V

*id: `asm-riscv` · step*

Código máquina (ensamblador) del bucle, compilado con *gcc -O2* (simplificado; puede cambiar con la versión del compilador):

.L3:                                    # RVCAT rows
  flw     fa4, 0(a0)                    # 2: tmp = V[i]
  flw     fa5, 0(a1)                    # 4: tmp = W[i]
  addi    a0, a0, 4                     # 6: next element of V
  addi    a1, a1, 4                     #    next element of W
  fadd.s  fa0, fa0, fa4                 # 3: sum = sum + tmp
  fadd.s  fa0, fa0, fa5                 # 5: sum = sum + tmp
  bne     a0, a2, .L3                   # 7, 8: if not at the end, go back

También 7 instrucciones, pero distintas: el compilador avanza dos punteros en lugar del índice i,  
y una sola instrucción de salto (bne) compara y salta.

---

## Pregunta 8 — El trabajo y el control

*id: `q-control` · question · single*

Si el cuerpo del bucle estuviera vacío, **for (…) { }**, ¿qué instrucciones de la iteración seguirían ahí?

- **i = i + 1, la comparación y el salto** — *✅ Correcta*
  - Sí: 3 de las 7 instrucciones solo controlan el bucle; el trabajo lo hacen las otras 4. Más adelante verás una forma de ahorrarse parte de esas 3.
- **Solo el salto, que es el que vuelve al principio** — *❌ Incorrecta*
  - El salto necesita una condición: ¿quién la calcula?
- **Las dos cargas (loads), que leen los datos de cada iteración** — *❌ Incorrecta*
  - Las cargas (loads) leen V[i] y W[i], los datos de la suma: con el cuerpo vacío nadie los necesita.
- **Ninguna** — *❌ Incorrecta*
  - El bucle seguiría dando N vueltas: algo tiene que contar y volver atrás.

**Pista:** Despliega el código C (▸) y señala la línea del **for**: sus instrucciones se marcan en la tabla.

**Muéstrame:** El **for** hace tres cosas en cada iteración: i++, comparar i con N, y volver atrás si no ha acabado.

---

## Tarjeta 9 — Predice: la versión V1

*id: `predict-v1` · step*

**¿Cuánto tardará V1, comparado con Base?**

**C9.1** (Recuadro 1/3)

**Base** suma V[i] a sum, y después W[i] a sum.

**C9.2** (Recuadro 2/3)

Otro programa: **V1**.

**C9.3** (Recuadro 3/3)

**V1** suma primero V[i] + W[i], y después el resultado a sum.

Las mismas instrucciones, en otro orden.

**Opciones:**

- Menos → ✓ ¡Bien visto! `{{cyclesPerAlgOp|2}}` ciclos por operación
- Lo mismo → ✗ ¡Sorpresa! `{{cyclesPerAlgOp|2}}` ciclos por operación
- Más → ✗ ¡Sorpresa! `{{cyclesPerAlgOp|2}}` ciclos por operación

**Después de responder:**

La mitad de los 4 ciclos por op. de Base, ejecutando el mismo número de instrucciones.

¿Por qué? Lo sabrás en la parte 4.

---

## Tarjeta 10 — Predice: la versión V2

*id: `predict-v2` · step*

**¿Cuánto tardará V2 por operación, comparado con Base?**

**C10.1** (Recuadro 1/3)

Y otro más: **V2**.

**C10.2** (Recuadro 2/3)

V2 es Base **desenrollado**: cada iteración suma **dos** elementos de cada vector. Hace **2 operaciones algorítmicas**.

**C10.3** (Recuadro 3/3)

El control del bucle se hace solo **una vez cada 2 operaciones**: 11 instrucciones dentro del bucle, y no 14. Es el ahorro anunciado antes: parte de las 3 del control.

**Opciones:**

- Menos → ✗ ¡Sorpresa! `{{cyclesPerAlgOp|2}}` ciclos por operación
- Lo mismo → ✓ ¡Bien visto! `{{cyclesPerAlgOp|2}}` ciclos por operación
- Más → ✗ ¡Sorpresa! `{{cyclesPerAlgOp|2}}` ciclos por operación

**Después de responder:**

Los mismos que los 4 ciclos por op. de Base, ejecutando menos instrucciones: `{{instrPerAlgOp}}` por operación, en lugar de 7.

---

## Pregunta 11 — ¿Una paradoja?

*id: `paradox` · question · multiple*

| Por operación | Instrucciones | Ciclos |
|---|---|---|
| **Base** | 7 | 4 |
| **V1** | 7 | 2 |
| **V2** | 5,5 | 4 |

**¿Qué afirmaciones son ciertas?**

- **El número de instrucciones, por sí solo, no determina el tiempo** — *✅ Correcta*
  - Correcto: el programa V1 es el doble de rápido con las mismas instrucciones, y el programa V2 no es más rápido con menos. Necesitamos un modelo de cómo las ejecuta el procesador.
- **Menos instrucciones siempre se ejecutan más rápido** — *❌ Incorrecta*
  - El programa V2 ejecuta menos instrucciones por elemento que el programa Base, y tarda lo mismo.
- **Cambiar el orden de las sumas no puede cambiar el tiempo** — *❌ Incorrecta*
  - El programa V1 solo cambia ese orden, y es el doble de rápido.
- **La mitad de iteraciones significa la mitad de tiempo** — *❌ Incorrecta*
  - El programa V2 hace la mitad de iteraciones, pero cada una hace el doble de trabajo: el mismo tiempo por elemento.

**Pista:** Compara las versiones de dos en dos: los programas Base y V1 tienen las mismas instrucciones, pero tiempos distintos; el programa V2 tiene menos instrucciones que el programa Base, pero el mismo tiempo.

**Muéstrame:** Base → V1: las mismas 7 instrucciones, 4 → 2 ciclos: solo ha cambiado el orden de las sumas.  
Base → V2: 7 → 5,5 instrucciones y la mitad de iteraciones, y siguen siendo 4 ciclos por elemento.

Entonces: ¿decide el tiempo el número de instrucciones? ¿Puede cambiarlo el orden de las sumas? ¿La mitad de iteraciones da la mitad de tiempo?

---

## Tarjeta 12 — Lo que has aprendido

*id: `recap-1` · step*

> Ahora sabes medir un bucle y descomponer su tiempo, y sabes que contar sus instrucciones no basta: las partes siguientes explican qué fija el tiempo.

**Ciclos por operación**: la constante de Θ(N), la misma para cualquier N; son instrucciones por operación × ciclos por instrucción (1/IPC).

**Instrucciones máquina**: el compilador traduce el código C, y el mismo cálculo admite muchas traducciones; el programador elige con las opciones del compilador o reescribiendo el código.

**Instrucciones no es tiempo**: V1 es el doble de rápido que Base con las mismas instrucciones, y V2 no es más rápido con menos.

**El procesador ejecuta varias instrucciones a la vez**: el paralelismo es clave para determinar el tiempo de ejecución.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1.** ¿Qué ejecuta el procesador?

**2.** ¿Por qué se mide el trabajo computacional en operaciones algorítmicas?

**3.** ¿Qué otra idea te parece fundamental?

**Conclusiones:**

1. El procesador no ejecuta C, sino las **instrucciones máquina** que genera el compilador. El mismo cálculo admite muchas traducciones a instrucciones (en otro orden, desenrollado), y el programador influye en esa traducción con las opciones del compilador o reescribiendo el código.

2. Sirve para medir el rendimiento de un bucle con un número que no depende de N y que es la constante de la complejidad Θ(N): los **ciclos por operación algorítmica**, que se descomponen en **instrucciones por operación** × **ciclos por instrucción** (1/IPC).

3. Vale cualquiera de estas dos. **(a) Contar instrucciones no predice el tiempo**: V1, con las mismas instrucciones, tarda la mitad de tiempo; V2, con menos instrucciones, tarda el mismo tiempo. **(b) Con un IPC mayor que 1**, el procesador ejecuta varias instrucciones a la vez.

---

## Tarjeta 13 — Lo que cuesta una instrucción

*id: `latency` · step*

Ejecutarse es solo una de las **etapas** necesarias para procesar una instrucción. El procesador la busca, la despacha, la ejecuta, escribe su resultado y la retira:

Fetch
1. Dispatch
1. Execute
1. Write
1. Retire

latencia: ciclos en Execute

Las demás etapas tardan **1 ciclo cada una**. Con esto ya puedes calcular cuánto cuesta una iteración.

**C13.1** (Recuadro 1/1)

Cuántos ciclos tarda en ejecutarse cada instrucción: su **latencia**.

En este procesador, una carga (load) de memoria tarda **4**; una suma de floats, **2**; el resto, **1**.

---

## Pregunta 14 — Una instrucción cada vez

*id: `sequential` · question · numbers*

**Una sola instrucción cada vez**: **D** (1 ciclo), **E** (su latencia), **W** (1 ciclo), y después la siguiente.

**Predice: ¿cuántos ciclos tarda una iteración?**

*(Nota)* La etapa Fetch no se simula en RVCAT: se asume que no afecta al tiempo de ejecución.

*(Nota)* La etapa Retire (**R**) no afecta al tiempo de ejecución: se solapa con el dispatch (**D**) de la instrucción siguiente.

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. Base** — Respuesta correcta: 29 ciclos por iteración (tolerancia 0.01)

*Al guardar:* Predicción guardada. A continuación, el timeline la comprobará.

**Pista:** Una instrucción cada vez: cada una tarda D (1 ciclo) + su latencia + W (1 ciclo). Las latencias están en la columna **Latencia** del panel del programa (**perf**).

---

## Tarjeta 15 — Compruébalo: el timeline

*id: `seq-sim` · step*

Tu predicción: `{{answerCheck.sequential.0}}`. El timeline: **29 ciclos**.

> 6 + 4 + 6 + 4 + 3 + 3 + 3 = **29 ciclos**: cada instrucción tarda 1 + su latencia + 1, y no se solapan. ¡Siete veces más que los 4 medidos!

**C15.1** (Recuadro 1/5)

El **Timeline** muestra cada instrucción (filas) ciclo a ciclo (columnas).

**C15.2** (Recuadro 2/5)

A la derecha, el **estado del programa**: el valor de cada variable del programa, en los registros (sum, i, tmp…) y en la memoria (los vectores V y W, con N = 4 elementos).

Una instrucción cambia el estado del programa cuando escribe su resultado (**W**): el valor nuevo aparece en rojo.

Pulsa **Intro** para ir de ciclo en ciclo, o mantenlo pulsado. **Mayús + Intro** retrocede.

**C15.3** (Recuadro 3/5)

Una carga (load), **tmp = V[i]**:

**D** Dispatch (despacho)

**E** Execute (ejecución): 4 ciclos, su latencia

**W** Write (escribe el resultado): tmp recibe V[0] (**estado del programa**, a la derecha)

**R** Retire (retiro)

**C15.4** (Recuadro 4/5)

La instrucción siguiente empieza (**D**) mientras la anterior se retira (**R**): **R** no añade tiempo.

Es una suma de floats: **E** dura 2 ciclos.

**C15.5** (Recuadro 5/5)

Solo cambia **E**: 4, 2 o 1 ciclos.

Ciclos de cada instrucción, sin **R**:

6 + 4 + 6 + 4 + 3 + 3 + 3 **= 29 ciclos**

---

## Pregunta 16 — ¿Y el programa V1?

*id: `q-seq-v1` · question · single*

De una en una, Base tarda 29 ciclos. Medidos: 4 en Base y 2 en V1.

**¿Qué da este modelo para V1?**

- **También da 29: no explica ni los 4 ciclos ni por qué V1 tarda la mitad** — *✅ Correcta*
  - Sí. El procesador tiene que estar ejecutando varias instrucciones a la vez, y de manera distinta en Base y en V1. Eso es lo que mira la parte 3.
- **Da la mitad: V1 es más rápido también en este modelo** — *❌ Incorrecta*
  - Haz la suma: ¿qué instrucciones tiene V1, y cuántos ciclos tarda cada una?
- **También da 29: el procesador real es, simplemente, 7 veces más rápido** — *❌ Incorrecta*
  - Con el mismo factor, Base y V1 tardarían lo mismo. ¿Es así?
- **Da menos de 29: V[i] + W[i] se solapa con la suma a sum** — *❌ Incorrecta*
  - En este modelo nada se solapa: cada instrucción espera a que acabe la anterior.

**Pista:** Compara las instrucciones de los dos programas por tipos: ¿cambia el orden de las sumas cuántas hay, o sus latencias?

**Muéstrame:** V1: 2 × (1 + 4 + 1) + 2 × (1 + 2 + 1) + 3 × (1 + 1 + 1).

---

## Tarjeta 17 — V1, de una en una

*id: `seq-v1` · step*

> V1, de una instrucción en una, también tarda 6 + 6 + 4 + 4 + 3 + 3 + 3 = **29 ciclos**: en este modelo, el orden de las sumas no cambia nada.

Recorre el timeline con **Intro** (un ciclo) o **Av Pág** (una instrucción), y mira el **estado del programa**: **tmp** recibe V[0] + W[0] antes de sumarse a **sum**.

---

## Tarjeta 18 — Lo que has aprendido

*id: `recap-2` · step*

> Ahora sabes qué cuesta una instrucción y cuánto tardaría un bucle si se ejecutara de una en una; y sabes que el procesador no lo hace así.

**Etapas y latencia**: **D** **E** **W** **R**; solo **E** depende de la instrucción, y dura su latencia.

**De una en una** (modelo secuencial): la suma de **D** + **E** + **W** de cada instrucción, 29 ciclos por iteración; **R** se solapa con el **D** siguiente.

**Modelo teórico discrepa de realidad medida**: 29 ciclos para Base y para V1, pero se miden 4 y 2 ciclos; el procesador ejecuta varias instrucciones a la vez. Cómo, lo muestra la parte siguiente.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1.** ¿Qué fases del procesamiento de una instrucción afectan al tiempo?

**2.** ¿Qué modelo de funcionamiento predice un tiempo de 29 ciclos por iteración para Base?

**3.** ¿Qué regla fundamental de la Ingeniería de Rendimiento has aprendido?

**Conclusiones:**

1. Cada instrucción pasa por **etapas** (**D** **E** **W** **R**): las etapas **D** y **W** suman 1 ciclo cada una y la ejecución (**E**) suma una **latencia** que depende de la instrucción: una carga (load) 4 ciclos, una suma de reales 2, el resto 1.

2. El **modelo de ejecución secuencial**: ejecutar cada instrucción de una en una; el tiempo por iteración es una suma, **D** + **E** + **W**, porque **R** no añade tiempo, al solaparse con el dispatch de la siguiente.

3. **Un modelo de funcionamiento se debe validar comparándolo con medidas empíricas**, y el modelo de ejecución secuencial falla: predice 29 ciclos para Base y para V1, mientras que se miden 4 y 2 ciclos. El procesador ejecuta varias instrucciones a la vez, y de forma distinta en Base y en V1: hace falta un modelo más realista.

---

## Tarjeta 19 — Muchas instrucciones a la vez

*id: `overlap` · step*

El programa **Base** en nuestro procesador, con recursos de sobra: cada ciclo entran hasta `{{dispatch}}` instrucciones (**D**), **en el orden del programa**, y hay sitio para ejecutarlas todas (**E**); una próxima lección quitará esta suposición. Un color por iteración.

---

## Tarjeta 20 — Explora el timeline

*id: `explore-tl` · step*

Ahora explora libremente el timeline: señala celdas, fíjalas y muévete por él.

Aparecen dos símbolos nuevos, `·` y `-`: **¿qué significan?**

Pulsa **🔍 Explorar** para dar más espacio al timeline.

**C20.1** (Recuadro 1/3)

**Señala** una celda: la línea de encima del timeline dice qué significa, y se marcan las instrucciones relacionadas con ella.

**C20.2** (Recuadro 2/3)

**Haz clic** para fijarla: la línea conserva su explicación mientras mueves el ratón. **Esc** la suelta.

**C20.3** (Recuadro 3/3)

Experimenta con **Intro**, la **barra espaciadora**, las **flechas** y **Re Pág / Av Pág**.

*Mientras explora:* Cuando acabes de explorar, haz clic en **Continuar**: a continuación, preguntas sobre lo que se ve en el timeline.

---

## Pregunta 21 — ¿Se ejecuta el programa en su orden?

*id: `q-overtake` · question · single*

¿Qué instrucción de la iteración 0 empieza a ejecutarse (su primera celda **E**) **antes que otra más antigua**?

- **[0,4] tmp = W[i], antes que [0,3] sum = sum + tmp** — *✅ Correcta*
  - Sí: la carga (load) empieza en el ciclo 2, y la suma, más antigua, en el 6. El procesador no respeta los turnos: una instrucción se ejecuta **en cuanto sus datos están listos**. Es la **ejecución fuera de orden**.
- **[0,3] sum = sum + tmp, antes que [0,2] tmp = V[i]** — *❌ Incorrecta*
  - Mira su primera celda E: la suma empieza cuando la carga (load) ha acabado.
- **[0,5] sum = sum + tmp, antes que [0,3] sum = sum + tmp** — *❌ Incorrecta*
  - Compara los ciclos de sus celdas E: la segunda suma va después de la primera.
- **Ninguna: las filas empiezan en orden, de arriba abajo** — *❌ Incorrecta*
  - Las celdas **D** están en orden. ¿Y la primera celda **E** de cada fila?

**Pista:** Busca en cada fila la columna de su primera celda E. ¿Está alguna vez a la izquierda de la de la fila de arriba?

**Muéstrame:** Compara las filas [0,3] y [0,4]: la primera tiene · mientras la segunda ya se ejecuta.

---

## Pregunta 22 — ¿Por qué espera una suma?

*id: `q-dot` · question · single*

La fila [0,3] sum = sum + tmp tiene varias celdas con un punto (**·**) antes de su primera celda E. ¿Qué hace la instrucción en esos ciclos?

- **La instrucción espera sus datos de entrada** — *✅ Correcta*
  - Sí: espera por una dependencia de datos. Cuando el resultado que necesita está listo, se ejecuta. Haz clic en un `·`: le llega una flecha de cada instrucción a la que espera.
- **La instrucción espera a ser despachada, porque el procesador está lleno** — *❌ Incorrecta*
  - No: la instrucción ya se ha despachado (mira la celda **D** antes de las celdas con un punto).
- **La instrucción se está ejecutando** — *❌ Incorrecta*
  - No: la ejecución se representa con celdas **E**.
- **La instrucción ha terminado, y espera a que le toque retirarse** — *❌ Incorrecta*
  - No: esa espera se representaría en la celda con un guion (-).

**Pista:** Apunta a una celda con ese símbolo en el timeline: la línea de encima del timeline la explica.

**Muéstrame:** Busca una celda con un punto (·) en la fila de una suma, *sum = sum + tmp*, antes de su primera celda E: ¿qué le falta todavía para ejecutarse?

---

## Pregunta 23 — Dependencias de datos

*id: `q-dep` · question · multiple*

¿Cuáles de estas afirmaciones sobre las **dependencias de datos** del programa Base son ciertas? Selecciona **todas** las ciertas.

- **sum = sum + tmp necesita el resultado de una carga (load, tmp)** — *✅ Correcta*
  - Sí: cada suma espera la carga (load) de V[i] o de W[i].
- **sum = sum + tmp necesita el resultado de la suma anterior, también de la iteración anterior** — *✅ Correcta*
  - Sí: la cadena de dependencias de sum atraviesa las iteraciones.
- **c = i != N necesita el resultado de i = i + 1** — *✅ Correcta*
  - Sí: la comparación usa el nuevo valor de i.
- **Una instrucción empieza a ejecutarse en el ciclo siguiente a la última celda **E** de la **última** instrucción de la que depende** — *✅ Correcta*
  - Sí: no espera a su W. La tarjeta siguiente muestra cómo.
- **Una instrucción solo puede empezar a ejecutarse cuando ha terminado la etapa **W** de la instrucción de la que depende** — *❌ Incorrecta*
  - No: mira el timeline: se ejecuta justo después de la última celda **E** de la instrucción de la que depende.
- **Las cargas necesitan los resultados de las sumas** — *❌ Incorrecta*
  - No: las sumas necesitan las cargas (loads), y no al revés.

**Pista:** Apunta a la primera celda E de *sum = sum + tmp*: las flechas azules muestran de dónde vienen sus entradas. Apunta a la celda W de una carga (load): las flechas verdes muestran quién usa su resultado.

**Muéstrame:** Comprueba cada afirmación con las flechas: ¿qué instrucciones dan su resultado a la suma? ¿y a la comparación *c = i != N*? ¿En qué ciclo empieza una instrucción, comparado con la última celda E de la instrucción que necesita?

---

## Tarjeta 24 — Sin esperar a W: el bypass

*id: `bypass` · step*

> Una instrucción empieza en el ciclo siguiente a la última celda E de la última instrucción de la que depende: el **bypass** le da el resultado.

La etapa **W** escribe el resultado para las instrucciones que llegan más tarde.

**C24.1** (Recuadro 1/3)

Ciclo 5: la última celda **E** de [0,2] *tmp = V[i]*. Al final de este ciclo, su resultado, tmp, está listo.

**C24.2** (Recuadro 2/3)

Ciclo 6: [0,2] escribe tmp (**W**) y, **en el mismo ciclo**, [0,3] *sum = sum + tmp* ya se ejecuta con ese tmp.

**C24.3** (Recuadro 3/3)

¿Cómo? El resultado va de la salida de la ejecución **directamente** a la entrada de la instrucción que lo espera, mientras se escribe. Este atajo es el **bypass**:

[0,2] tmp = V[i]Dispatch
1. Execute
1. Write
1. Retire[0,3] sum += tmpDispatch
1. Execute
1. Write
1. Retire

bypass
1. el mismo ciclo

---

## Pregunta 25 — ¿Dos valores de tmp a la vez?

*id: `q-tmp` · question · single*

**C25.1** (Recuadro 1/2)

Ciclo 7: [1,2] *tmp = V[i]*, de la iteración 1, escribe un tmp **nuevo** (**W**).

**C25.2** (Recuadro 2/2)

Ciclo 8: [0,5] *sum = sum + tmp*, de la iteración 0, empieza a ejecutarse: lee tmp **después** de que se haya escrito el nuevo.

[1,2] escribe **tmp** en el ciclo 7. [0,5], más antigua, lo lee en el ciclo 8.

**¿Por qué [0,5] no suma un valor equivocado?**

- **[0,5] usa otra copia de tmp: la de [0,4]** — *✅ Correcta*
  - Sí: al entrar en el procesador, [0,5] se conectó con [0,4], la productora de su dato. Cada resultado tiene su propio sitio (**renombrado de registros**). Reutilizar un nombre no es una dependencia; necesitar su valor, sí.
- **[1,2] espera a que [0,5] haya leído tmp antes de escribirlo** — *❌ Incorrecta*
  - Mira la fila [1,2]: ¿espera algo después de empezar?
- **[0,5] vuelve a cargar W[i] de memoria** — *❌ Incorrecta*
  - Una suma no accede a memoria: sus datos vienen de otras instrucciones.
- **Sí que suma un número equivocado, y el procesador lo corrige después** — *❌ Incorrecta*
  - Nada se ejecuta dos veces: cada fila tiene sus celdas E una sola vez.

**Pista:** Dos valores distintos, con el mismo nombre en el programa. ¿Tienen que estar en el mismo sitio dentro del procesador?

**Muéstrame:** Apunta a la primera celda E de [0,5]: las flechas azules vienen de [0,3] (sum) y de [0,4] (tmp), no de [1,2].

---

## Pregunta 26 — Terminadas, pero todavía ahí

*id: `q-dash` · question · single*

[0,6] i = i + 1 acaba pronto, y después espera, con celdas con un guion (**-**), hasta su celda **R**.

**¿Retrasa esa espera a alguna otra instrucción?**

- **No: su resultado ya está disponible** — *✅ Correcta*
  - Sí: está disponible desde su última celda E; solo esperan para retirarse en el orden del programa. Fuera de orden dentro del motor de ejecución (**E**), en orden fuera del motor (**D** y **R**). A partir de ahora, las esperas que importan son las celdas con un punto (·).
- **Sí: la iteración siguiente no puede usar i hasta que esta instrucción se retira** — *❌ Incorrecta*
  - Busca las instrucciones que usan el nuevo i, [0,7] y [1,2]: ¿en qué ciclo empiezan? ¿Y cuándo se retira [0,6]?
- **Sí: están esperando sus entradas, como las celdas con un punto (·)** — *❌ Incorrecta*
  - Las celdas con un guion (-) van después de las celdas E: la instrucción ya tenía sus entradas.
- **No: esas instrucciones se han cancelado y no hacen nada útil** — *❌ Incorrecta*
  - Todas acaban con una celda R: son instrucciones útiles.

**Pista:** Haz clic en una celda con un guion (-) y lee su explicación. Después mira las instrucciones que usan el nuevo valor de i: ¿esperan a la celda R de [0,6]?

**Muéstrame:** Mira las columnas de las celdas R: de arriba abajo, nunca retroceden. Una instrucción que ha acabado espera a las más antiguas.

---

## Tarjeta 27 — ¿Por qué despachar y retirar en orden?

*id: `in-order` · step*

> En orden de programa: **D** y **R**. Fuera de orden: **E**, como permite el grafo de las dependencias.

Esta forma de trabajar, invisible en la ISA, forma parte de la microarquitectura del procesador: dos procesadores con la misma ISA pueden tardar tiempos distintos en el mismo programa.

**C27.1** (Recuadro 1/5)

El motor de ejecución **despacha** y **retira** las instrucciones **en orden de programa**, pero las **ejecuta** **fuera de orden**. ¿Por qué?

**C27.2** (Recuadro 2/5)

**Despacho en orden.** Al despachar una instrucción, el procesador la conecta con las instrucciones que producen sus datos de entrada (**renombrado de registros**). Así construye el **grafo de las dependencias** del programa; para una iteración de Base:

[0,2] tmp = V[i][0,4] tmp = W[i][0,3] sum = sum + tmp[0,5] sum = sum + tmp[0,6] i = i + 1[0,7] c = i != N[0,8] if c go to Loop
1. tmp
1. tmp
1. sum
1. sumiteración siguiente
1. i
1. c

**C27.3** (Recuadro 3/5)

Orden de ejecución en la iteración 0: **2 | 4 | 6, 7, 8, 3, 5**

(|: en el mismo ciclo)

Cada instrucción se ejecuta en cuanto sus entradas están listas: en el orden que permite el grafo, no en el orden del programa.

**C27.4** (Recuadro 4/5)

**Retirada en orden**: **2, 3 | 4, 5 | 6 | 7 | 8**

¿Por qué? Una instrucción ejecutada antes de tiempo puede tener que **deshacerse** (por ejemplo, tras un salto mal predicho o una excepción). Su resultado es definitivo solo cuando se retira, en orden de programa: si algo va mal, se descartan las instrucciones posteriores, y el programa se comporta como si se ejecutara secuencialmente.

**C27.5** (Recuadro 5/5)

Para mantener el orden del programa de **D** a **R**, el procesador guarda las instrucciones en una cola, el **ROB** (ReOrder Buffer): cada instrucción ocupa su lugar en el ROB cuando se despacha, y sale del ROB cuando se retira, la más antigua primero. El ROB se explicará más adelante.

Dispatch
1. Execute
1. Write
1. RetireROB[0,8][0,7][0,6][0,5][0,4][0,3][0,2]
1.
1. entran en ordensalen en orden

---

## Pregunta 28 — Tú eres el procesador

*id: `by-hand` · question · numbers*

Las cargas (loads) de la iteración 0 acaban en el ciclo 5; las de la iteración 1, en el 6.

**¿En qué ciclo está la última celda **E** de cada suma?**

Dibuja en papel las filas de las cargas y de las sumas FLOAT, ciclo a ciclo: ayuda.

**1. [0,4] tmp = tmp + tmp2** — Respuesta correcta: 7 ciclo (tolerancia 0.01)
- *Si acierta:* Sí: sus datos están listos tras el ciclo 5: se ejecuta en el 6 y el 7.
- *Si falla:* Necesita las dos cargas (loads) de la iteración 0, y empieza en el ciclo siguiente a su última celda E. ¿Cuánto tarda una suma?

**2. [0,5] sum = sum + tmp** — Respuesta correcta: 9 ciclo (tolerancia 0.01)
- *Si acierta:* Sí: espera a tmp, listo tras el ciclo 7: se ejecuta en el 8 y el 9.
- *Si falla:* Necesita el resultado de [0,4]: no puede empezar a la vez.

**3. [1,5] sum = sum + tmp** — Respuesta correcta: 11 ciclo (tolerancia 0.01)
- *Si acierta:* Sí: su tmp estaba listo tras el ciclo 8, pero el sum anterior solo tras el 9. Espera al último de sus datos: 10 y 11.
- *Si falla:* Necesita **dos** datos: tmp, de [1,4], y el valor anterior de sum. ¿Quién calcula cada uno, cuándo están listos, y cuál es el último?

**Pista:** Una instrucción empieza en el ciclo siguiente a la última celda E de la instrucción que le da la **última** de sus entradas.

**Muéstrame:** Dibújalo en papel, una fila por instrucción: las cargas (loads) de la iteración 1, después [1,4], que las necesita, y [1,5], que necesita a [1,4] y también a [0,5].

---

## Tarjeta 29 — Compáralo con el timeline

*id: `by-hand-check` · step*

Tus tres números eran **`{{answer.by-hand.0}}`**, **`{{answer.by-hand.1}}`** y **`{{answer.by-hand.2}}`**.

Has hecho el trabajo del procesador, para un programa cuyo timeline no habías visto, con una sola regla: **cada instrucción empieza cuando está listo el último de sus datos**.

Con esta regla puedes decir, para cualquier fila de cualquier timeline, cuándo empieza y a quién esperaba.

**C29.1** (Recuadro 1/4)

[0,4] necesita las dos cargas (loads) de la iteración 0. Su última celda **E** está en el ciclo 5: se ejecuta en el 6 y el **7**.

**C29.2** (Recuadro 2/4)

[0,5] necesita el tmp de [0,4], listo tras el ciclo 7: se ejecuta en el 8 y el **9**.

**C29.3** (Recuadro 3/4)

En la iteración 1 las cargas (loads) acaban en el ciclo 6: [1,4] se ejecuta en el 7 y el 8.

**C29.4** (Recuadro 4/4)

[1,5] necesita dos datos: el tmp de [1,4], listo tras el ciclo 8, y la sum de [0,5], lista tras el ciclo 9. Espera al **último**: 10 y **11**.

---

## Pregunta 30 — Repaso: ¿cuándo empieza?

*id: `recap-start` · question · number*

Una instrucción necesita los resultados de dos instrucciones. La última celda **E** de una está en el ciclo 5; la de la otra, en el ciclo 7.

**¿En qué ciclo está su primera celda **E**?**

**Respuesta correcta:** 8 ciclo (tolerancia 0.01)

- *Si acierta:* Sí: espera al último de sus datos, listo tras el ciclo 7, y el bypass le da el resultado en el ciclo 8, sin esperar a la W.
- *Si falla:* Espera al **último** de sus datos. ¿Espera a la W de esa instrucción?

**Pista:** Recuerda [1,5] de V1: necesitaba tmp y sum, y empezó después del último de los dos.

---

## Pregunta 31 — Repaso: ¿qué tmp?

*id: `recap-rename` · question · single*

En Base, [0,2] *tmp = V[i]* y [0,4] *tmp = W[i]* escriben tmp, y [1,2] lo vuelve a escribir en la iteración siguiente.

**¿Qué tmp usa [0,5] *sum = sum + tmp*?**

- **El de [0,4], la última anterior que escribe tmp** — *✅ Correcta*
  - Sí: al despacharla, el **renombrado de registros** la conecta con ese resultado, sea cual sea el orden de ejecución.
- **El último escrito en el tiempo: el de [1,2], cuya W llega antes** — *❌ Incorrecta*
  - No: [1,2] escribe otra copia de tmp. Recuerda los dos valores de tmp a la vez.
- **El de [0,2], la primera que escribe tmp en la iteración** — *❌ Incorrecta*
  - [0,3] usa ese. Después de [0,4], el nombre tmp se refiere al resultado de [0,4].
- **Espera a que todas hayan escrito tmp, para no equivocarse** — *❌ Incorrecta*
  - No: solo espera al resultado que necesita.

**Pista:** Lee el programa en orden: ¿qué instrucción dio a tmp su valor justo antes de [0,5]?

---

## Pregunta 32 — Repaso: ¿qué va en orden?

*id: `recap-order` · question · multiple*

**¿Qué etapas ocurren en orden de programa?** Selecciona **todas**.

- ****D** Dispatch (despacho)** — *✅ Correcta*
  - Sí: en orden de programa, para conectar cada instrucción con las instrucciones que producen sus datos.
- ****E** Execute (ejecución)** — *❌ Incorrecta*
  - No: una instrucción se ejecuta en cuanto sus datos están listos, como permite el grafo de las dependencias.
- ****W** Write (escribe el resultado)** — *❌ Incorrecta*
  - No: W llega justo después de la última E, así que va fuera de orden, como E.
- ****R** Retire (retirada)** — *✅ Correcta*
  - Sí: el resultado es definitivo en orden de programa; el ROB mantiene ese orden.

**Pista:** En el timeline, ¿qué letras nunca retroceden de una fila a la siguiente?

---

## Tarjeta 33 — Lo que has aprendido

*id: `recap-3` · step*

> Ahora puedes decir, para cualquier fila de un timeline, cuándo empieza y a quién espera: lo has hecho para V1 sin ver su timeline.

**Dependencia de datos**: una instrucción empieza después de la última celda E de la última instrucción de la que depende.

**Bypass**: el resultado va de la ejecución a la instrucción que lo espera, sin esperar a la W.

**Renombrado de registros**: cada resultado tiene su propio lugar; reutilizar un nombre no es una dependencia.

**Fuera de orden por dentro, en orden por fuera**: E sigue el grafo de las dependencias; D y R siguen el programa, y las esperas con un guion (-) no retrasan a nadie.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1.** ¿Qué has aprendido sobre el orden de procesamiento de las instrucciones?

**2.** ¿Qué indican los símbolos de espera en las celdas del timeline?

**3.** Nombra (y describe) alguna estrategia en la gestión del procesador para mejorar el rendimiento.

**Conclusiones:**

1. **Las instrucciones se ejecutan (**E**) fuera de orden**: una instrucción puede ejecutarse antes que otras más antiguas, como permite el grafo de las dependencias. Pero el despacho (**D**) y la retirada (**R**) de las instrucciones se hacen **en orden de programa**.

2. Una instrucción **espera a sus entradas** (celdas con un punto, ·) y empieza después de la última celda E de la última instrucción de la que depende, y **espera para retirarse** (celdas con un guion, -) sin retrasar a ninguna otra instrucción.

3. Vale cualquiera de estas dos. **(a) El bypass** proporciona los resultados en el ciclo siguiente, sin esperar a la etapa W. **(b) El renombrado de registros** hace que cada resultado tenga su propio lugar, y que volver a usar un nombre (tmp) no genere una dependencia (falsa).

---

## Tarjeta 34 — Lo que ya sabes hacer

*id: `summary` · step*

**Decir cuándo empieza una instrucción, y a quién espera.** Lo calculaste para V1 antes de ver su timeline: ciclos `{{answer.by-hand.0}}`, `{{answer.by-hand.1}}` y `{{answer.by-hand.2}}`.

**Leer un timeline**: las etapas D, E, W y R de cada instrucción, y sus esperas (celdas con un punto, ·, o con un guion, -).

**Validar un modelo con medidas**: el modelo secuencial predice 29 ciclos por iteración para Base, y se miden 4.

Queda la paradoja: V1 tarda la mitad que Base con las mismas instrucciones. **En la Lección 2**: ¿quién marca el tiempo del bucle?

Antes de leer las conclusiones de la lección, **escribe las tuyas**: las **3 ideas más importantes** que crees haber aprendido en toda la lección, una frase para cada una.

**Conclusiones:**

1. **Contar instrucciones no explica el tiempo**: Base y V1 ejecutan las mismas instrucciones, y V1 tarda la mitad.

2. **Un modelo se valida con medidas**: el modelo secuencial (de una en una) predice 29 ciclos por iteración para Base y V1, y se miden 4 y 2. El procesador ejecuta varias instrucciones a la vez.

3. **Cada instrucción se ejecuta en cuanto tiene sus datos, fuera de orden**, mientras que el dispatch y el retire van en orden de programa. El bypass y el renombrado de registros evitan esperas.

# Català: Lliçó 1. Explicar el rendiment: quan comença cada instrucció?

Per què tres bucles que fan la mateixa feina triguen temps diferents? L'execució fora d'ordre i les **dependències entre instruccions**, en un processador amb recursos de sobres.

Tres parts curtes, uns 35 minuts en total; hi ha targetes opcionals que aprofundeixen més.

*Text de la lliçó `L1-ooo` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 1. Explicar el rendiment: quan comença cada instrucció?

*id: `welcome` · step*

**RVCAT explica per què un bucle triga el temps que triga.** Aquí, tres programes fan exactament la mateixa feina, la suma de dos vectors, i un d'ells triga la meitat. Per què? Aquesta lliçó i la següent ho expliquen.

Aprèn els fonaments de l'enginyeria del rendiment dels computadors, i a fer servir RVCAT, fent les **tres parts** següents en ordre.

**Parts:**

1. Menys instruccions triguen menys?
2. D'una en una: quant costa una iteració?
3. Quan comença cada instrucció?

Final: El que ja saps fer

---

## Targeta 2 — Mesurar el rendiment d'un bucle

*id: `loop` · step*

**4,0 cicles per operació** descriuen el rendiment del bucle, sigui quina sigui la mida del problema, N.

Cada operació és una iteració de **7 instruccions màquina**.

Un processador real (Intel Core i5-12400) també triga 4 cicles per operació algorísmica.

**Per què 4?** Aquesta és la pregunta d'aquesta lliçó.

**C2.1** (Requadre 1/8)

El bucle del programa Base suma tots els elements de dos vectors, **V** i **W**.

Mesurarem el seu temps amb una **mida del problema** de N = 500 elements.

**C2.2** (Requadre 2/8)

Simulem l'execució del bucle.

**C2.3** (Requadre 3/8)

**`{{cycles}}` cicles de rellotge** per a N = 500 **operacions algorísmiques**.

Aquí, una operació algorísmica és sumar V[i] i W[i] a sum.

Quants cicles de rellotge triga una operació algorísmica, de mitjana?

**`{{cyclesPerAlgOp|1}}` cicles de rellotge.**

**C2.4** (Requadre 4/8)

Quants cicles de rellotge trigarà el bucle a fer N = 1.000 operacions?

**`{{cycles}}` cicles**. El doble de feina, el doble de temps: complexitat lineal, Θ(N).

La mètrica **Cycles/Alg Oper**, `{{cyclesPerAlgOp|1}}` cicles per operació, és la constant de Θ(N), i no depèn de la mida del problema.

**C2.5** (Requadre 5/8)

L'execució de N = 1.000 operacions algorísmiques requereix executar **`{{instructions}}` instruccions màquina**: de mitjana, **`{{instrPerAlgOp|0}}` instruccions per operació**.

**C2.6** (Requadre 6/8)

El processador no executa C: el **compilador** el tradueix a **instruccions màquina**.

Acabes de mesurar 7 instruccions per operació. Aquesta línia es converteix en **4**: dues càrregues (loads) de memòria i dues sumes.

**C2.7** (Requadre 7/8)

En total, cada iteració del bucle són **7 instruccions**, una per fila: les 7 instruccions per operació que has mesurat. Les dues instruccions de damunt s'executen una sola vegada: per això se n'executen un total de 7.002 en lloc de 7.000.

**C2.8** (Requadre 8/8)

De mitjana, les `{{instructions}}` instruccions màquina, que codifiquen 1.000 operacions algorísmiques, s'executen a un ritme de **`{{ipc}}` instruccions per cicle (IPC)**.

Què et diu aquest valor (IPC = `{{ipc}}`) sobre el funcionament del processador?

**S'executen múltiples instruccions en paral·lel.**

---

## Targeta 3 — Instruccions màquina i ISA

*id: `isa-what` · step*

> RVCAT no modela una ISA real: simula instruccions abstractes, semblants en totes.

Les targetes opcionals mostren el codi màquina (assemblador) del bucle del programa Base en cada ISA.

**C3.1** (Requadre 1/8)

Una **instrucció màquina** és una operació simple, codificada en binari, que el processador executa directament. Cada fila és una; vegem-les per classes.

**C3.2** (Requadre 2/8)

**Llegir la memòria** (una càrrega, load): tmp = V[i] porta un element de V a un registre del processador.

**C3.3** (Requadre 3/8)

**Operacions aritmètiques**: sumes de reals (sum = sum + tmp) i d'enters (i = i + 1), i valors inicials (sum = 0.0, i = 0).

**C3.4** (Requadre 4/8)

Una **comparació**: c = i != N és certa mentre el bucle no ha acabat.

**C3.5** (Requadre 5/8)

Un **salt** a una altra instrucció: mentre c és certa, el processador torna a Loop.

**C3.6** (Requadre 6/8)

Una **arquitectura del joc d'instruccions (ISA)** especifica les instruccions màquina d'una família de processadors: operacions, operands, registres, adreçament de memòria i format binari. Un programa compilat per a una ISA s'executa en qualsevol processador que la implementi. Les seves instruccions són d'aquestes classes:

| Classe | Exemples |
|---|---|
| Memòria | càrrega (load, llegir), emmagatzematge (escriure) |
| Aritmètiques i lògiques | amb enters, amb reals (coma flotant), vectorials (SIMD: diversos elements alhora) |
| Comparació | i != N, x < y |
| Control | salt condicional, salt, crida i retorn d'una funció |

**C3.7** (Requadre 7/8)

Tres ISA habituals:

|  | x86-64 | ARM (AArch64) | RISC-V |
|---|---|---|---|
| Qui | Intel i AMD | Arm, amb llicències a molts fabricants | oberta i lliure |
| On | PC i servidors | mòbils, ordinadors Apple, servidors | sistemes encastats, recerca, cada cop més processadors |
| Estil | CISC: una instrucció també pot llegir la memòria | RISC: només les càrregues (loads) i els emmagatzematges accedeixen a memòria | RISC |
| Longitud | d'1 a 15 bytes | 4 bytes | 4 bytes (2 si està comprimida) |
| Registres enters | 16 | 31 | 32 (x0 sempre val 0) |

**C3.8** (Requadre 8/8)

**RVCAT no modela una ISA real**: simula instruccions abstractes, semblants en totes. Aquesta columna descriu cadascuna, **Tipus.Oper.Mida**: MEM.LOAD.word és una càrrega d'una paraula. Als programes d'exemple:

| Tipus | Operacions | Mides |
|---|---|---|
| INT (enter) | ARITH, SHIFT | word (4 bytes) |
| FLOAT (real) | ADD, MUL, FMA, CMP, CVT | single (4), double (8) |
| MEM (memòria) | LOAD, STORE, PREFETCH | word (4), long (8) |
| BRANCH | – | – |
| VINT, VFLOAT, VMEM (vectorials, SIMD) | les mateixes, i LOGIC, PERMUTE, SHUFFLE | les mateixes |

*Botons:* Continua · En profunditat: codi x86-64

---

## Targeta 4 — Què pot fer el compilador

*id: `isa-more` · step*

El **compilador** pot transformar el codi perquè s'executi més de pressa, i el programador el controla de dues maneres:

**(A) activant o desactivant estratègies** amb opcions (flags) afegides a l'ordre de compilació,  
p. ex. *-O2* a la de Base (ressaltada, damunt del seu codi C), o *clang -O3 -ffast-math sum.c*;

**(B) reescrivint a mà el codi font**  
per facilitar la feina del compilador.

Les versions **V1** i **V2** que veuràs són exemples de (B).

---

## Targeta 5 — En profunditat: el bucle del programa Base en x86-64

*id: `asm-x86` · step*

Codi màquina (assemblador, en la sintaxi UNIX/AT&T) del bucle, compilat amb *gcc -O2* (pot canviar amb la versió del compilador):

.L3:                                    # RVCAT rows
        addss   (%rdi,%rax), %xmm0      # 2, 3: tmp = V[i]; sum = sum + tmp
        addss   (%rsi,%rax), %xmm0      # 4, 5: tmp = W[i]; sum = sum + tmp
        addq    $4, %rax                # 6: i = i + 1
        cmpq    %rax, %rdx              # 7: c = i != N
        jne     .L3                     # 8: if c go to Loop

x86-64 pot combinar una càrrega (load) i una suma en una sola instrucció (un operand a memòria): 5 instruccions.  
Per dins, el processador les divideix en operacions simples (micro-operacions), com les 7 files de RVCAT.

El compilador avança un desplaçament en bytes en lloc de l'índex i: %rax és la posició de V[i] i W[i]  
en bytes, per això suma 4 (la mida d'un float) per passar a l'element següent, i %rdx conté 4·N.

*Botons:* Continua · En profunditat: codi ARM

---

## Targeta 6 — En profunditat: el bucle del programa Base en ARM (AArch64)

*id: `asm-arm` · step*

Codi màquina (assemblador) del bucle, compilat amb *gcc -O2* (simplificat; pot canviar amb la versió del compilador):

.L3:                                    // RVCAT rows
  ldr    s1, [x0, x3, lsl 2]            // 2: tmp = V[i]
  ldr    s2, [x1, x3, lsl 2]            // 4: tmp = W[i]
  add    x3, x3, 1                      // 6: i = i + 1
  fadd   s0, s0, s1                     // 3: sum = sum + tmp
  cmp    x2, x3                         // 7: c = i != N
  fadd   s0, s0, s2                     // 5: sum = sum + tmp
  bne    .L3                            // 8: if c go to Loop

ARM carrega i calcula en instruccions separades: 7 instruccions, una per cada fila de RVCAT.

*Botons:* Continua · En profunditat: codi RISC-V

---

## Targeta 7 — En profunditat: el bucle del programa Base en RISC-V

*id: `asm-riscv` · step*

Codi màquina (assemblador) del bucle, compilat amb *gcc -O2* (simplificat; pot canviar amb la versió del compilador):

.L3:                                    # RVCAT rows
  flw     fa4, 0(a0)                    # 2: tmp = V[i]
  flw     fa5, 0(a1)                    # 4: tmp = W[i]
  addi    a0, a0, 4                     # 6: next element of V
  addi    a1, a1, 4                     #    next element of W
  fadd.s  fa0, fa0, fa4                 # 3: sum = sum + tmp
  fadd.s  fa0, fa0, fa5                 # 5: sum = sum + tmp
  bne     a0, a2, .L3                   # 7, 8: if not at the end, go back

També 7 instruccions, però diferents: el compilador avança dos punters en lloc de l'índex i,  
i una sola instrucció de salt (bne) compara i salta.

---

## Pregunta 8 — La feina i el control

*id: `q-control` · question · single*

Si el cos del bucle fos buit, **for (…) { }**, quines instruccions de la iteració hi continuarien?

- **i = i + 1, la comparació i el salt** — *✅ Correcta*
  - Sí: 3 de les 7 instruccions només controlen el bucle; la feina la fan les altres 4. Més endavant veuràs una manera d'estalviar-se part d'aquestes 3.
- **Només el salt, que és el que torna al principi** — *❌ Incorrecta*
  - El salt necessita una condició: qui la calcula?
- **Les dues càrregues (loads), que llegeixen les dades de cada iteració** — *❌ Incorrecta*
  - Les càrregues (loads) llegeixen V[i] i W[i], les dades de la suma: amb el cos buit ningú no les necessita.
- **Cap** — *❌ Incorrecta*
  - El bucle continuaria fent N voltes: alguna cosa ha de comptar i tornar enrere.

**Pista:** Desplega el codi C (▸) i assenyala la línia del **for**: les seves instruccions es marquen a la taula.

**Mostra-m'ho:** El **for** fa tres coses a cada iteració: i++, comparar i amb N, i tornar enrere si no ha acabat.

---

## Targeta 9 — Prediu: la versió V1

*id: `predict-v1` · step*

**Quant trigarà V1, comparat amb Base?**

**C9.1** (Requadre 1/3)

**Base** suma V[i] a sum, i després W[i] a sum.

**C9.2** (Requadre 2/3)

Un altre programa: **V1**.

**C9.3** (Requadre 3/3)

**V1** suma primer V[i] + W[i], i després el resultat a sum.

Les mateixes instruccions, en un altre ordre.

**Opcions:**

- Menys → ✓ Ben vist! `{{cyclesPerAlgOp|2}}` cicles per operació
- El mateix → ✗ Sorpresa! `{{cyclesPerAlgOp|2}}` cicles per operació
- Més → ✗ Sorpresa! `{{cyclesPerAlgOp|2}}` cicles per operació

**Després de respondre:**

La meitat dels 4 cicles per op. de Base, executant el mateix nombre d'instruccions.

Per què? Ho sabràs a la part 4.

---

## Targeta 10 — Prediu: la versió V2

*id: `predict-v2` · step*

**Quant trigarà V2 per operació, comparat amb Base?**

**C10.1** (Requadre 1/3)

I un altre més: **V2**.

**C10.2** (Requadre 2/3)

V2 és Base **desenrotllat**: cada iteració suma **dos** elements de cada vector. Fa **2 operacions algorítmiques**.

**C10.3** (Requadre 3/3)

El control del bucle es fa només **una vegada cada 2 operacions**: 11 instruccions dins del bucle, i no 14. És l'estalvi anunciat abans: part de les 3 del control.

**Opcions:**

- Menys → ✗ Sorpresa! `{{cyclesPerAlgOp|2}}` cicles per operació
- El mateix → ✓ Ben vist! `{{cyclesPerAlgOp|2}}` cicles per operació
- Més → ✗ Sorpresa! `{{cyclesPerAlgOp|2}}` cicles per operació

**Després de respondre:**

Els mateixos que els 4 cicles per op. de Base, executant menys instruccions: `{{instrPerAlgOp}}` per operació, en lloc de 7.

---

## Pregunta 11 — Una paradoxa?

*id: `paradox` · question · multiple*

| Per operació | Instruccions | Cicles |
|---|---|---|
| **Base** | 7 | 4 |
| **V1** | 7 | 2 |
| **V2** | 5,5 | 4 |

**Quines afirmacions són certes?**

- **El nombre d'instruccions, per si sol, no determina el temps** — *✅ Correcta*
  - Correcte: el programa V1 és el doble de ràpid amb les mateixes instruccions, i el programa V2 no és més ràpid amb menys. Necessitem un model de com les executa el processador.
- **Menys instruccions sempre s'executen més de pressa** — *❌ Incorrecta*
  - El programa V2 executa menys instruccions per element que el programa Base, i triga el mateix.
- **Canviar l'ordre de les sumes no pot canviar el temps** — *❌ Incorrecta*
  - El programa V1 només canvia aquest ordre, i és el doble de ràpid.
- **La meitat d'iteracions vol dir la meitat de temps** — *❌ Incorrecta*
  - El programa V2 fa la meitat d'iteracions, però cadascuna fa el doble de feina: el mateix temps per element.

**Pista:** Compara les versions de dues en dues: els programes Base i V1 tenen les mateixes instruccions, però temps diferents; el programa V2 té menys instruccions que el programa Base, però el mateix temps.

**Mostra-m'ho:** Base → V1: les mateixes 7 instruccions, 4 → 2 cicles: només ha canviat l'ordre de les sumes.  
Base → V2: 7 → 5,5 instruccions i la meitat d'iteracions, i continuen sent 4 cicles per element.

Aleshores: decideix el temps el nombre d'instruccions? Pot canviar-lo l'ordre de les sumes? La meitat d'iteracions dona la meitat de temps?

---

## Targeta 12 — El que has après

*id: `recap-1` · step*

> Ara saps mesurar un bucle i descompondre'n el temps, i saps que comptar-ne les instruccions no n'hi ha prou: les parts següents expliquen què fixa el temps.

**Cicles per operació**: la constant de Θ(N), la mateixa per a qualsevol N; són instruccions per operació × cicles per instrucció (1/IPC).

**Instruccions màquina**: el compilador tradueix el codi C, i el mateix càlcul admet moltes traduccions; el programador tria amb les opcions del compilador o reescrivint el codi.

**Instruccions no és temps**: V1 és el doble de ràpid que Base amb les mateixes instruccions, i V2 no és més ràpid amb menys.

**El processador executa diverses instruccions alhora**: el paral·lelisme és clau per determinar el temps d'execució.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1.** Què executa el processador?

**2.** Per què es mesura el treball computacional en operacions algorísmiques?

**3.** Quina altra idea et sembla fonamental?

**Conclusions:**

1. El processador no executa C, sinó les **instruccions màquina** que genera el compilador. El mateix càlcul admet moltes traduccions a instruccions (en un altre ordre, desenrotllat), i el programador influeix en aquesta traducció amb les opcions del compilador o reescrivint el codi.

2. Serveix per mesurar el rendiment d'un bucle amb un nombre que no depèn de N i que és la constant de la complexitat Θ(N): els **cicles per operació algorísmica**, que es descomponen en **instruccions per operació** × **cicles per instrucció** (1/IPC).

3. Val qualsevol d'aquestes dues. **(a) Comptar instruccions no prediu el temps**: V1, amb les mateixes instruccions, triga la meitat de temps; V2, amb menys instruccions, triga el mateix temps. **(b) Amb un IPC més gran que 1**, el processador executa diverses instruccions alhora.

---

## Targeta 13 — El que costa una instrucció

*id: `latency` · step*

Executar-se és només una de les **etapes** necessàries per processar una instrucció. El processador la busca, la despatxa, l'executa, n'escriu el resultat i la retira:

Fetch
1. Dispatch
1. Execute
1. Write
1. Retire

latència: cicles a Execute

Les altres etapes triguen **1 cicle cadascuna**. Amb això ja pots calcular quant costa una iteració.

**C13.1** (Requadre 1/1)

Quants cicles triga a executar-se cada instrucció: la seva **latència**.

En aquest processador, una càrrega (load) de memòria en triga **4**; una suma de floats, **2**; la resta, **1**.

---

## Pregunta 14 — Una instrucció cada vegada

*id: `sequential` · question · numbers*

**Una sola instrucció cada vegada**: **D** (1 cicle), **E** (la seva latència), **W** (1 cicle), i després la següent.

**Prediu: quants cicles triga una iteració?**

*(Nota)* L'etapa Fetch no se simula a RVCAT: se suposa que no afecta el temps d'execució.

*(Nota)* L'etapa Retire (**R**) no afecta el temps d'execució: se solapa amb el dispatch (**D**) de la instrucció següent.

*Només predicció (es comprova a la targeta següent)*

**1. Base** — Resposta correcta: 29 cicles per iteració (tolerància 0.01)

*En desar:* Predicció desada. Tot seguit, el timeline la comprovarà.

**Pista:** Una instrucció cada vegada: cadascuna triga D (1 cicle) + la seva latència + W (1 cicle). Les latències són a la columna **Latència** del panell del programa (**perf**).

---

## Targeta 15 — Comprova-ho: el timeline

*id: `seq-sim` · step*

La teva predicció: `{{answerCheck.sequential.0}}`. El timeline: **29 cicles**.

> 6 + 4 + 6 + 4 + 3 + 3 + 3 = **29 cicles**: cada instrucció triga 1 + la seva latència + 1, i no se solapen. Set vegades més que els 4 mesurats!

**C15.1** (Requadre 1/5)

El **Timeline** mostra cada instrucció (files) cicle a cicle (columnes).

**C15.2** (Requadre 2/5)

A la dreta, l'**estat del programa**: el valor de cada variable del programa, als registres (sum, i, tmp…) i a la memòria (els vectors V i W, amb N = 4 elements).

Una instrucció canvia l'estat del programa quan escriu el seu resultat (**W**): el valor nou apareix en vermell.

Prem **Retorn** per anar de cicle en cicle, o mantén-lo premut. **Maj + Retorn** torna enrere.

**C15.3** (Requadre 3/5)

Una càrrega (load), **tmp = V[i]**:

**D** Dispatch (despatx)

**E** Execute (execució): 4 cicles, la seva latència

**W** Write (escriu el resultat): tmp rep V[0] (**estat del programa**, a la dreta)

**R** Retire (retirada)

**C15.4** (Requadre 4/5)

La instrucció següent comença (**D**) mentre l'anterior es retira (**R**): **R** no afegeix temps.

És una suma de floats: **E** dura 2 cicles.

**C15.5** (Requadre 5/5)

Només canvia **E**: 4, 2 o 1 cicles.

Cicles de cada instrucció, sense **R**:

6 + 4 + 6 + 4 + 3 + 3 + 3 **= 29 cicles**

---

## Pregunta 16 — I el programa V1?

*id: `q-seq-v1` · question · single*

D'una en una, Base triga 29 cicles. Mesurats: 4 a Base i 2 a V1.

**Què dona aquest model per a V1?**

- **També dona 29: no explica ni els 4 cicles ni per què V1 triga la meitat** — *✅ Correcta*
  - Sí. El processador ha d'estar executant diverses instruccions alhora, i de manera diferent a Base i a V1. Això és el que mira la part 3.
- **Dona la meitat: V1 és més ràpid també en aquest model** — *❌ Incorrecta*
  - Fes la suma: quines instruccions té V1, i quants cicles triga cadascuna?
- **També dona 29: el processador real és, simplement, 7 vegades més ràpid** — *❌ Incorrecta*
  - Amb el mateix factor, Base i V1 trigarien el mateix. És així?
- **Dona menys de 29: V[i] + W[i] se solapa amb la suma a sum** — *❌ Incorrecta*
  - En aquest model res no se solapa: cada instrucció espera que acabi l'anterior.

**Pista:** Compara les instruccions dels dos programes per tipus: canvia l'ordre de les sumes quantes n'hi ha, o les seves latències?

**Mostra-m'ho:** V1: 2 × (1 + 4 + 1) + 2 × (1 + 2 + 1) + 3 × (1 + 1 + 1).

---

## Targeta 17 — V1, d'una en una

*id: `seq-v1` · step*

> V1, d'una instrucció en una, també triga 6 + 6 + 4 + 4 + 3 + 3 + 3 = **29 cicles**: en aquest model, l'ordre de les sumes no canvia res.

Recorre el timeline amb **Retorn** (un cicle) o **Av Pàg** (una instrucció), i mira l'**estat del programa**: **tmp** rep V[0] + W[0] abans de sumar-se a **sum**.

---

## Targeta 18 — El que has après

*id: `recap-2` · step*

> Ara saps què costa una instrucció i quant trigaria un bucle si s'executés d'una en una; i saps que el processador no ho fa així.

**Etapes i latència**: **D** **E** **W** **R**; només **E** depèn de la instrucció, i dura la seva latència.

**D'una en una** (model seqüencial): la suma de **D** + **E** + **W** de cada instrucció, 29 cicles per iteració; **R** se solapa amb el **D** següent.

**El model teòric discrepa de la realitat mesurada**: 29 cicles per a Base i per a V1, però se'n mesuren 4 i 2 cicles; el processador executa diverses instruccions alhora. Com, ho mostra la part següent.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1.** Quines fases del processament d'una instrucció afecten el temps?

**2.** Quin model de funcionament prediu un temps de 29 cicles per iteració per a Base?

**3.** Quina regla fonamental de l'Enginyeria de Rendiment has après?

**Conclusions:**

1. Cada instrucció passa per **etapes** (**D** **E** **W** **R**): les etapes **D** i **W** sumen 1 cicle cadascuna i l'execució (**E**) suma una **latència** que depèn de la instrucció: una càrrega (load) 4 cicles, una suma de reals 2, la resta 1.

2. El **model d'execució seqüencial**: executar cada instrucció d'una en una; el temps per iteració és una suma, **D** + **E** + **W**, perquè **R** no afegeix temps, en solapar-se amb el dispatch de la següent.

3. **Un model de funcionament s'ha de validar comparant-lo amb mesures empíriques**, i el model d'execució seqüencial falla: prediu 29 cicles per a Base i per a V1, mentre que se'n mesuren 4 i 2. El processador executa diverses instruccions alhora, i de manera diferent a Base i a V1: cal un model més realista.

---

## Targeta 19 — Moltes instruccions alhora

*id: `overlap` · step*

El programa **Base** al nostre processador, amb recursos de sobres: cada cicle entren fins a `{{dispatch}}` instruccions (**D**), **en l'ordre del programa**, i hi ha lloc per executar-les totes (**E**); una propera lliçó traurà aquesta suposició. Un color per iteració.

---

## Targeta 20 — Explora el timeline

*id: `explore-tl` · step*

Ara explora lliurement el timeline: assenyala cel·les, fixa-les i mou-te per ell.

Apareixen dos símbols nous, `·` i `-`: **què signifiquen?**

Prem **🔍 Explora** per donar més espai al timeline.

**C20.1** (Requadre 1/3)

**Assenyala** una cel·la: la línia de damunt del timeline diu què significa, i es marquen les instruccions relacionades amb ella.

**C20.2** (Requadre 2/3)

**Fes clic** per fixar-la: la línia conserva la seva explicació mentre mous el ratolí. **Esc** la deixa anar.

**C20.3** (Requadre 3/3)

Experimenta amb **Retorn**, la **barra d'espai**, les **fletxes** i **Re Pàg / Av Pàg**.

*Mentre explora:* Quan acabis d'explorar, fes clic a **Continua**: tot seguit, preguntes sobre el que es veu al timeline.

---

## Pregunta 21 — S'executa el programa en el seu ordre?

*id: `q-overtake` · question · single*

Quina instrucció de la iteració 0 comença a executar-se (la seva primera cel·la **E**) **abans que una altra de més antiga**?

- **[0,4] tmp = W[i], abans que [0,3] sum = sum + tmp** — *✅ Correcta*
  - Sí: la càrrega (load) comença al cicle 2, i la suma, més antiga, al 6. El processador no respecta els torns: una instrucció s'executa **tan bon punt les seves dades estan llestes**. És l'**execució fora d'ordre**.
- **[0,3] sum = sum + tmp, abans que [0,2] tmp = V[i]** — *❌ Incorrecta*
  - Mira la seva primera cel·la E: la suma comença quan la càrrega (load) ha acabat.
- **[0,5] sum = sum + tmp, abans que [0,3] sum = sum + tmp** — *❌ Incorrecta*
  - Compara els cicles de les seves cel·les E: la segona suma va després de la primera.
- **Cap: les files comencen en ordre, de dalt a baix** — *❌ Incorrecta*
  - Les cel·les **D** estan en ordre. I la primera cel·la **E** de cada fila?

**Pista:** Busca a cada fila la columna de la seva primera cel·la E. És alguna vegada a l'esquerra de la de la fila de damunt?

**Mostra-m'ho:** Compara les files [0,3] i [0,4]: la primera té · mentre la segona ja s'executa.

---

## Pregunta 22 — Per què espera una suma?

*id: `q-dot` · question · single*

La fila [0,3] sum = sum + tmp té diverses cel·les amb un punt (**·**) abans de la seva primera cel·la E. Què fa la instrucció en aquests cicles?

- **La instrucció espera les seves dades d'entrada** — *✅ Correcta*
  - Sí: espera per una dependència de dades. Quan el resultat que necessita és a punt, s'executa. Fes clic en un `·`: li arriba una fletxa de cada instrucció que espera.
- **La instrucció espera que la despatxin, perquè el processador és ple** — *❌ Incorrecta*
  - No: la instrucció ja s'ha despatxat (mira la cel·la **D** abans de les cel·les amb un punt).
- **La instrucció s'està executant** — *❌ Incorrecta*
  - No: l'execució es representa amb cel·les **E**.
- **La instrucció ha acabat, i espera que li toqui retirar-se** — *❌ Incorrecta*
  - No: aquesta espera es representaria a la cel·la amb un guió (-).

**Pista:** Apunta a una cel·la amb aquest símbol al timeline: la línia de sobre del timeline l'explica.

**Mostra-m'ho:** Busca una cel·la amb un punt (·) a la fila d'una suma, *sum = sum + tmp*, abans de la seva primera cel·la E: què li falta encara per executar-se?

---

## Pregunta 23 — Dependències de dades

*id: `q-dep` · question · multiple*

Quines d'aquestes afirmacions sobre les **dependències de dades** del programa Base són certes? Selecciona-les **totes**.

- **sum = sum + tmp necessita el resultat d'una càrrega (load, tmp)** — *✅ Correcta*
  - Sí: cada suma espera la càrrega (load) de V[i] o de W[i].
- **sum = sum + tmp necessita el resultat de la suma anterior, també de la iteració anterior** — *✅ Correcta*
  - Sí: la cadena de dependències de sum travessa les iteracions.
- **c = i != N necessita el resultat de i = i + 1** — *✅ Correcta*
  - Sí: la comparació fa servir el nou valor de i.
- **Una instrucció comença a executar-se en el cicle següent a l'última cel·la **E** de l'**última** instrucció de la qual depèn** — *✅ Correcta*
  - Sí: no espera la seva W. La targeta següent mostra com.
- **Una instrucció només pot començar a executar-se quan ha acabat l'etapa **W** de la instrucció de la qual depèn** — *❌ Incorrecta*
  - No: mira el timeline: s'executa just després de l'última cel·la **E** de la instrucció de la qual depèn.
- **Les càrregues necessiten els resultats de les sumes** — *❌ Incorrecta*
  - No: les sumes necessiten les càrregues (loads), i no a l'inrevés.

**Pista:** Apunta a la primera cel·la E de *sum = sum + tmp*: les fletxes blaves mostren d'on vénen les seves entrades. Apunta a la cel·la W d'una càrrega (load): les fletxes verdes mostren qui en fa servir el resultat.

**Mostra-m'ho:** Comprova cada afirmació amb les fletxes: quines instruccions donen el seu resultat a la suma? i a la comparació *c = i != N*? En quin cicle comença una instrucció, comparat amb l'última cel·la E de la instrucció que necessita?

---

## Targeta 24 — Sense esperar W: el bypass

*id: `bypass` · step*

> Una instrucció comença en el cicle següent a l'última cel·la E de l'última instrucció de la qual depèn: el **bypass** li dona el resultat.

L'etapa **W** escriu el resultat per a les instruccions que arriben més tard.

**C24.1** (Requadre 1/3)

Cicle 5: l'última cel·la **E** de [0,2] *tmp = V[i]*. Al final d'aquest cicle, el seu resultat, tmp, és a punt.

**C24.2** (Requadre 2/3)

Cicle 6: [0,2] escriu tmp (**W**) i, **en el mateix cicle**, [0,3] *sum = sum + tmp* ja s'executa amb aquest tmp.

**C24.3** (Requadre 3/3)

Com? El resultat va de la sortida de l'execució **directament** a l'entrada de la instrucció que l'espera, mentre s'escriu. Aquesta drecera és el **bypass**:

[0,2] tmp = V[i]Dispatch
1. Execute
1. Write
1. Retire[0,3] sum += tmpDispatch
1. Execute
1. Write
1. Retire

bypass
1. el mateix cicle

---

## Pregunta 25 — Dos valors de tmp alhora?

*id: `q-tmp` · question · single*

**C25.1** (Requadre 1/2)

Cicle 7: [1,2] *tmp = V[i]*, de la iteració 1, escriu un tmp **nou** (**W**).

**C25.2** (Requadre 2/2)

Cicle 8: [0,5] *sum = sum + tmp*, de la iteració 0, comença a executar-se: llegeix tmp **després** que s'hagi escrit el nou.

[1,2] escriu **tmp** al cicle 7. [0,5], més antiga, el llegeix al cicle 8.

**Per què [0,5] no suma un valor equivocat?**

- **[0,5] fa servir una altra còpia de tmp: la de [0,4]** — *✅ Correcta*
  - Sí: en entrar al processador, [0,5] es va connectar amb [0,4], la productora de la seva dada. Cada resultat té el seu propi lloc (**reanomenament de registres**). Reutilitzar un nom no és una dependència; necessitar-ne el valor, sí.
- **[1,2] espera que [0,5] hagi llegit tmp abans d'escriure'l** — *❌ Incorrecta*
  - Mira la fila [1,2]: espera res després de començar?
- **[0,5] torna a carregar W[i] de memòria** — *❌ Incorrecta*
  - Una suma no accedeix a memòria: les seves dades venen d'altres instruccions.
- **Sí que suma un número equivocat, i el processador ho corregeix després** — *❌ Incorrecta*
  - Res no s'executa dues vegades: cada fila té les seves cel·les E una sola vegada.

**Pista:** Dos valors diferents, amb el mateix nom al programa. Han de ser al mateix lloc dins del processador?

**Mostra-m'ho:** Apunta a la primera cel·la E de [0,5]: les fletxes blaves venen de [0,3] (sum) i de [0,4] (tmp), no de [1,2].

---

## Pregunta 26 — Acabades, però encara hi són

*id: `q-dash` · question · single*

[0,6] i = i + 1 acaba aviat, i després espera, amb cel·les amb un guió (**-**), fins a la seva cel·la **R**.

**Endarrereix aquesta espera cap altra instrucció?**

- **No: el seu resultat ja està disponible** — *✅ Correcta*
  - Sí: està disponible des de la seva última cel·la E; només esperen per retirar-se en l'ordre del programa. Fora d'ordre dins del motor d'execució (**E**), en ordre fora del motor (**D** i **R**). A partir d'ara, les esperes que importen són les cel·les amb un punt (·).
- **Sí: la iteració següent no pot fer servir i fins que aquesta instrucció es retira** — *❌ Incorrecta*
  - Busca les instruccions que fan servir el nou i, [0,7] i [1,2]: en quin cicle comencen? I quan es retira [0,6]?
- **Sí: estan esperant les seves entrades, com les cel·les amb un punt (·)** — *❌ Incorrecta*
  - Les cel·les amb un guió (-) van després de les cel·les E: la instrucció ja tenia les seves entrades.
- **No: aquestes instruccions s'han cancel·lat i no fan res útil** — *❌ Incorrecta*
  - Totes acaben amb una cel·la R: són instruccions útils.

**Pista:** Fes clic en una cel·la amb un guió (-) i llegeix-ne l'explicació. Després mira les instruccions que fan servir el nou valor de i: esperen la cel·la R de [0,6]?

**Mostra-m'ho:** Mira les columnes de les cel·les R: de dalt a baix, mai no retrocedeixen. Una instrucció que ha acabat espera les més antigues.

---

## Targeta 27 — Per què despatxar i retirar en ordre?

*id: `in-order` · step*

> En ordre de programa: **D** i **R**. Fora d'ordre: **E**, com permet el graf de les dependències.

Aquesta manera de treballar, invisible a la ISA, forma part de la microarquitectura del processador: dos processadors amb la mateixa ISA poden trigar temps diferents en el mateix programa.

**C27.1** (Requadre 1/5)

El motor d'execució **despatxa** i **retira** les instruccions **en ordre de programa**, però les **executa** **fora d'ordre**. Per què?

**C27.2** (Requadre 2/5)

**Despatx en ordre.** En despatxar una instrucció, el processador la connecta amb les instruccions que produeixen les seves dades d'entrada (**reanomenament de registres**). Així construeix el **graf de les dependències** del programa; per a una iteració de Base:

[0,2] tmp = V[i][0,4] tmp = W[i][0,3] sum = sum + tmp[0,5] sum = sum + tmp[0,6] i = i + 1[0,7] c = i != N[0,8] if c go to Loop
1. tmp
1. tmp
1. sum
1. sumiteració següent
1. i
1. c

**C27.3** (Requadre 3/5)

Ordre d'execució a la iteració 0: **2 | 4 | 6, 7, 8, 3, 5**

(|: al mateix cicle)

Cada instrucció s'executa tan bon punt les seves entrades són a punt: en l'ordre que permet el graf, no en l'ordre del programa.

**C27.4** (Requadre 4/5)

**Retirada en ordre**: **2, 3 | 4, 5 | 6 | 7 | 8**

Per què? Una instrucció executada abans d'hora pot haver de **desfer-se** (per exemple, després d'un salt mal predit o una excepció). El seu resultat és definitiu només quan es retira, en ordre de programa: si alguna cosa va malament, es descarten les instruccions posteriors, i el programa es comporta com si s'executés seqüencialment.

**C27.5** (Requadre 5/5)

Per mantenir l'ordre del programa de **D** a **R**, el processador guarda les instruccions en una cua, el **ROB** (ReOrder Buffer): cada instrucció ocupa el seu lloc al ROB quan es despatxa, i surt del ROB quan es retira, la més antiga primer. El ROB s'explicarà més endavant.

Dispatch
1. Execute
1. Write
1. RetireROB[0,8][0,7][0,6][0,5][0,4][0,3][0,2]
1.
1. entren en ordresurten en ordre

---

## Pregunta 28 — Tu ets el processador

*id: `by-hand` · question · numbers*

Les càrregues (loads) de la iteració 0 acaben al cicle 5; les de la iteració 1, al 6.

**En quin cicle hi ha l'última cel·la **E** de cada suma?**

Dibuixa en paper les files de les càrregues i de les sumes FLOAT, cicle a cicle: ajuda.

**1. [0,4] tmp = tmp + tmp2** — Resposta correcta: 7 cicle (tolerància 0.01)
- *Si encerta:* Sí: les seves dades estan llestes després del cicle 5: s'executa al 6 i al 7.
- *Si falla:* Necessita les dues càrregues (loads) de la iteració 0, i comença al cicle següent a la seva última cel·la E. Quant triga una suma?

**2. [0,5] sum = sum + tmp** — Resposta correcta: 9 cicle (tolerància 0.01)
- *Si encerta:* Sí: espera tmp, llest després del cicle 7: s'executa al 8 i al 9.
- *Si falla:* Necessita el resultat de [0,4]: no pot començar alhora.

**3. [1,5] sum = sum + tmp** — Resposta correcta: 11 cicle (tolerància 0.01)
- *Si encerta:* Sí: el seu tmp estava llest després del cicle 8, però el sum anterior només després del 9. Espera l'última de les seves dades: 10 i 11.
- *Si falla:* Necessita **dues** dades: tmp, de [1,4], i el valor anterior de sum. Qui calcula cadascuna, quan estan llestes, i quina és l'última?

**Pista:** Una instrucció comença al cicle següent a l'última cel·la E de la instrucció que li dona l'**última** de les seves entrades.

**Mostra-m'ho:** Dibuixa-ho en paper, una fila per instrucció: les càrregues (loads) de la iteració 1, després [1,4], que les necessita, i [1,5], que necessita [1,4] i també [0,5].

---

## Targeta 29 — Compara-ho amb el timeline

*id: `by-hand-check` · step*

Els teus tres números eren **`{{answer.by-hand.0}}`**, **`{{answer.by-hand.1}}`** i **`{{answer.by-hand.2}}`**.

Has fet la feina del processador, per a un programa el timeline del qual no havies vist, amb una sola regla: **cada instrucció comença quan està llesta l'última de les seves dades**.

Amb aquesta regla pots dir, per a qualsevol fila de qualsevol timeline, quan comença i qui esperava.

**C29.1** (Requadre 1/4)

[0,4] necessita les dues càrregues (loads) de la iteració 0. La seva última cel·la **E** és al cicle 5: s'executa al 6 i al **7**.

**C29.2** (Requadre 2/4)

[0,5] necessita el tmp de [0,4], a punt després del cicle 7: s'executa al 8 i al **9**.

**C29.3** (Requadre 3/4)

A la iteració 1 les càrregues (loads) acaben al cicle 6: [1,4] s'executa al 7 i al 8.

**C29.4** (Requadre 4/4)

[1,5] necessita dues dades: el tmp de [1,4], a punt després del cicle 8, i la sum de [0,5], a punt després del cicle 9. Espera l'**última**: 10 i **11**.

---

## Pregunta 30 — Repàs: quan comença?

*id: `recap-start` · question · number*

Una instrucció necessita els resultats de dues instruccions. L'última cel·la **E** d'una és al cicle 5; la de l'altra, al cicle 7.

**En quin cicle hi ha la seva primera cel·la **E**?**

**Resposta correcta:** 8 cicle (tolerància 0.01)

- *Si encerta:* Sí: espera l'última de les seves dades, a punt després del cicle 7, i el bypass li dona el resultat al cicle 8, sense esperar la W.
- *Si falla:* Espera l'**última** de les seves dades. Espera la W d'aquesta instrucció?

**Pista:** Recorda [1,5] de V1: necessitava tmp i sum, i va començar després de l'última de les dues.

---

## Pregunta 31 — Repàs: quin tmp?

*id: `recap-rename` · question · single*

A Base, [0,2] *tmp = V[i]* i [0,4] *tmp = W[i]* escriuen tmp, i [1,2] el torna a escriure a la iteració següent.

**Quin tmp fa servir [0,5] *sum = sum + tmp*?**

- **El de [0,4], l'última anterior que escriu tmp** — *✅ Correcta*
  - Sí: en despatxar-la, el **reanomenament de registres** la connecta amb aquest resultat, sigui quin sigui l'ordre d'execució.
- **L'últim escrit en el temps: el de [1,2], la W del qual arriba abans** — *❌ Incorrecta*
  - No: [1,2] escriu una altra còpia de tmp. Recorda els dos valors de tmp alhora.
- **El de [0,2], la primera que escriu tmp a la iteració** — *❌ Incorrecta*
  - [0,3] fa servir aquest. Després de [0,4], el nom tmp es refereix al resultat de [0,4].
- **Espera que totes hagin escrit tmp, per no equivocar-se** — *❌ Incorrecta*
  - No: només espera el resultat que necessita.

**Pista:** Llegeix el programa en ordre: quina instrucció va donar a tmp el seu valor just abans de [0,5]?

---

## Pregunta 32 — Repàs: què va en ordre?

*id: `recap-order` · question · multiple*

**Quines etapes passen en ordre de programa?** Selecciona-les **totes**.

- ****D** Dispatch (despatx)** — *✅ Correcta*
  - Sí: en ordre de programa, per connectar cada instrucció amb les instruccions que produeixen les seves dades.
- ****E** Execute (execució)** — *❌ Incorrecta*
  - No: una instrucció s'executa tan bon punt les seves dades són a punt, com permet el graf de les dependències.
- ****W** Write (escriu el resultat)** — *❌ Incorrecta*
  - No: W arriba just després de l'última E, així que va fora d'ordre, com E.
- ****R** Retire (retirada)** — *✅ Correcta*
  - Sí: el resultat és definitiu en ordre de programa; el ROB manté aquest ordre.

**Pista:** Al timeline, quines lletres no retrocedeixen mai d'una fila a la següent?

---

## Targeta 33 — El que has après

*id: `recap-3` · step*

> Ara pots dir, per a qualsevol fila d'un timeline, quan comença i qui espera: ho has fet per a V1 sense veure'n el timeline.

**Dependència de dades**: una instrucció comença després de l'última cel·la E de l'última instrucció de la qual depèn.

**Bypass**: el resultat va de l'execució a la instrucció que l'espera, sense esperar la W.

**Reanomenament de registres**: cada resultat té el seu propi lloc; reutilitzar un nom no és una dependència.

**Fora d'ordre per dins, en ordre per fora**: E segueix el graf de les dependències; D i R segueixen el programa, i les esperes amb un guió (-) no retarden ningú.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1.** Què has après sobre l'ordre de processament de les instruccions?

**2.** Què indiquen els símbols d'espera a les cel·les del timeline?

**3.** Anomena (i descriu) alguna estratègia en la gestió del processador per millorar el rendiment.

**Conclusions:**

1. **Les instruccions s'executen (**E**) fora d'ordre**: una instrucció pot executar-se abans que altres de més antigues, com permet el graf de les dependències. Però el despatx (**D**) i la retirada (**R**) de les instruccions es fan **en ordre de programa**.

2. Una instrucció **espera les seves entrades** (cel·les amb un punt, ·) i comença després de l'última cel·la E de l'última instrucció de la qual depèn, i **espera per retirar-se** (cel·les amb un guió, -) sense retardar cap altra instrucció.

3. Val qualsevol d'aquestes dues. **(a) El bypass** proporciona els resultats al cicle següent, sense esperar l'etapa W. **(b) El reanomenament de registres** fa que cada resultat tingui el seu propi lloc, i que tornar a fer servir un nom (tmp) no generi una dependència (falsa).

---

## Targeta 34 — El que ja saps fer

*id: `summary` · step*

**Dir quan comença una instrucció, i qui espera.** Ho vas calcular per a V1 abans de veure el seu timeline: cicles `{{answer.by-hand.0}}`, `{{answer.by-hand.1}}` i `{{answer.by-hand.2}}`.

**Llegir un timeline**: les etapes D, E, W i R de cada instrucció, i les seves esperes (cel·les amb un punt, ·, o amb un guió, -).

**Validar un model amb mesures**: el model seqüencial prediu 29 cicles per iteració per a Base, i se'n mesuren 4.

Queda la paradoxa: V1 triga la meitat que Base amb les mateixes instruccions. **A la Lliçó 2**: qui marca el temps del bucle?

Abans de llegir les conclusions de la lliçó, **escriu les teves**: les **3 idees més importants** que creus haver après en tota la lliçó, una frase per a cadascuna.

**Conclusions:**

1. **Comptar instruccions no explica el temps**: Base i V1 executen les mateixes instruccions, i V1 triga la meitat.

2. **Un model es valida amb mesures**: el model seqüencial (d'una en una) prediu 29 cicles per iteració per a Base i V1, i se'n mesuren 4 i 2. El processador executa diverses instruccions alhora.

3. **Cada instrucció s'executa tan bon punt té les seves dades, fora d'ordre**, mentre que el dispatch i el retire van en ordre de programa. El bypass i el renombrament de registres eviten esperes.

