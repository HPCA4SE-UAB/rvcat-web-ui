# English: Lesson 3. What if there is no room for all of them?

What limits a loop on a processor with few resources, and what is worth improving? The **execution ports**, the widths of the processor, and a method of **static analysis** that predicts the time without simulating.

Three short parts, about 40 minutes in all. Do Lessons 1 and 2 first.

*Text of the lesson `L3-bounds` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 3. What if there is no room for all of them?

*id: `welcome` · step*

In Lessons 1 and 2 you predicted the time of a loop from its dependences, on a processor with **resources to spare**. Real processors have limited resources. This lesson gives a method to predict, **without simulating**, how long a loop takes, what limits it and what is worth improving.

Do the **three parts** in order: at the end of each one you come back here.

**Parts:**

1. A prediction that fails: what can each resource do?
2. Count instead of simulating
3. A method that gives the minimum time

End: What you can do now

---

## Card 2 — Where we were

*id: `recap` · step*

The four programs of Lessons 1 and 2 do the same: add two vectors. With resources to spare, the **chain of dependences** of *sum* set their time:

|  | Operations per iteration | Chain of dependences (sum) | Cycles per operation |
|---|---|---|---|
| **Base** | 1 | 2 + 2 | 4 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 2 + 2 + 2 + 2 | 4 |
| **V3** | 2 | 2 | **1** |

V3, shown on the left, unrolls the loop like V2 and places the parentheses like V1: `sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`.

We will analyse what happens when the processor changes: the same latencies, but **fewer resources**, like a real one.

---

## Card 3 — Predict: a real processor

*id: `predict-real` · step*

On a new processor, with fewer resources and the same latencies, if one of the four programs takes longer, **which one would it be?**

**Choices:**

- None, the dependences are the same → ✗ Surprise!
- V3, the fastest → ✓ Right!
- Base and V2, the slowest → ✗ Surprise!

**After answering:**

**V3 takes `{{cyclesPerAlgOp}}` cycles per operation, twice as long as before** (1). The others do not change: 4, 2 and 4 cycles per operation. You can check it: choose each program on the left and simulate it.

The chain of dependences of V3 is the same, and the rule studied in Lesson 2 predicts a time of 1 cycle per operation. The rule is not wrong: something is missing.

---

## Question 4 — Loads that do not start

*id: `q-star` · question · single*

**C4.1** (Box 1/1)

The **execution ports**: the units where the instructions execute. An X in the cell means that the port **starts** an instruction in that cycle.

With resources to spare, the 4 loads started at the same time, in cycle 2. Now they start in cycles 2, 3, 4 and 5.

**What are they waiting for (meaning of *)?**

- **For port P1 to be free** — *✅ Right*
  - Yes: their inputs are ready, but all of them go through port P1, the only one that executes loads, and it starts one per cycle. Two causes of a wait, each with its symbol in the cell: a dot (·), the inputs; an asterisk (*), a port.
- **Each load needs the result of the load before it** — *❌ Wrong*
  - If it did, each load would wait for the last E cell of the one before, and the cell would be drawn with a dot (·). Do the loads use each other's results?
- **For the new value of i, which they use to compute their address** — *❌ Wrong*
  - They use the i computed by [-,1], ready since cycle 1.
- **To retire in program order, after the older instructions** — *❌ Wrong*
  - That wait is drawn in the cell with a dash (-), after the execution. These loads have not started yet.

**Hint:** Click a cell with an asterisk (*) and read its explanation. Then look at the row of port P1 in that cycle.

**Show me:** In cycle 2, P1 starts [0,2]; in cycle 3, [0,3]; in cycle 4, [0,4]; in cycle 5, [0,5].

---

## Question 5 — Four loads in one port

*id: `q-port` · question · single*

In cycle 5, four loads are executing (**E** cells), all of them in port P1.

**How can it be?**

- **It is pipelined: it starts one load per cycle** — *✅ Right*
  - Yes: the port is **pipelined**. The four loads are in different stages of the same unit, like cars in a car wash.
- **The port can start four instructions in the same cycle** — *❌ Wrong*
  - No: look at the first **E** cell of each load: they start in different cycles.
- **Each load uses a quarter of the port during those cycles** — *❌ Wrong*
  - No: each load uses the whole port, but only during one cycle in each stage.
- **It is an approximation of the timeline, which draws the four at the same time** — *❌ Wrong*
  - No: the processor really works like this.

**Hint:** A load takes 4 cycles in its port, but the port can start a new instruction every cycle. Think of an assembly line.

**Show me:** Compare the first E cell of [0,2], [0,3], [0,4] and [0,5]: cycles 2, 3, 4 and 5. Each load goes through the stages of the unit one cycle behind the previous one.

---

## Question 6 — The resources of this processor

*id: `q-capacity` · question · numbers*

**C6.1** (Box 1/2)

The execution ports of this processor, and the types of instruction that each one executes:

Port 0 (P0): INT and BRANCH (BR)  
Port 1 (P1): MEM and VMEM  
Port 2 (P2): INT and VINT  
Port 3 (P3): INT, FLOAT (FP) and VFLOAT (VFP)

**C6.2** (Box 2/2)

**Dispatch** and **retire**: how many instructions, of any type, can enter and leave in each cycle.

**How many instructions can it start per cycle, at most?**

**1. Integer operations (INT)** — Right answer: 3 per cycle (tolerance 0.01)
- *If right:* Yes: P0, P2 and P3. P3 also executes the floats.
- *If wrong:* How many ports have the type INT? Some of them also have other types.

**2. Float operations (FLOAT)** — Right answer: 1 per cycle (tolerance 0.01)
- *If right:* Yes: only P3.
- *If wrong:* How many ports have the type FLOAT?

**3. In all, of any type** — Right answer: 4 per cycle (tolerance 0.01)
- *If right:* Yes: the width of dispatch and of retire. Per cycle, L3-CPU can start at most 1 load (P1), 1 FLOAT operation (P3) and 3 INT (P0, P2 and P3; P3, one INT or one FLOAT), and dispatch and retire 4 instructions in all. These are the limits you will use to predict the time of V3 and of the other programs.
- *If wrong:* Look at the width of dispatch: no more instructions can enter in a cycle.

**4. Can 3 INT instructions and a FLOAT one start at the same time?** — Right answer: No (buttons: Yes / No)
- *If right:* No: P3 can start only one INT or one FLOAT instruction per cycle.
- *If wrong:* Which ports execute INT, and which one FLOAT? How many instructions can P3 start per cycle?

**Hint:** Each port starts one instruction per cycle: count the ports that have each type.

**Show me:** INT is in P0, P2 and P3; FLOAT, only in P3. The boxes Dispatch and Retire give the widths.

---

## Question 7 — Who took its place?

*id: `q-who` · question · single*

The addition **[1,6] a = a + b** has many cells with a dot (·), and then one with an asterisk (*) in cycle 11.

**What happened?**

- **It waited for its inputs; then for the port, taken by [0,8]** — *✅ Right*
  - Yes: its last load, [1,3], finished in cycle 10. In cycle 11 port P3 started [0,8] a = a + d, which is older, and [1,6], which can only use P3, had to leave its turn. You can already tell the two causes of any wait.
- **In cycle 11 it was still waiting for its load [1,3] b = W[i]** — *❌ Wrong*
  - In which cycle is the last E cell of [1,3]?
- **The dot symbols (·) represent waits for the inputs of the instruction; the * is because the load [1,5] took the port** — *❌ Wrong*
  - The loads use P1. Which port executes the float additions?
- **It waited for [0,9] sum = sum + a, because the chain of dependences of sum goes first** — *❌ Wrong*
  - [1,6] adds two loaded values: does it need sum?

**Hint:** The cells with a dot (·): which loads give it its inputs, and when does the last one finish? The cell with an asterisk (*): which instruction starts in port P3 in cycle 11?

**Show me:** Click the cell with an asterisk (*) of the row [1,6]: the panel of details names the instruction that uses the port.

**After answering:**

*Box 1/3:* When you **point at** a cell with a dot (·) of [1,6] a = a + b, the instructions that give it its inputs are marked: the loads [1,2] a = V[i] and [1,3] b = W[i]. The last one, [1,3], ends in cycle 10.

*Box 2/3:* When you **point at** the cell with an asterisk (*) in cycle 11, the instruction that uses port P3 in that cycle is marked: [0,8] a = a + d.

*Box 3/3:* The last instruction it depends on, [1,3], ended in cycle 10. In cycle 11, port P3 started [0,8] a = a + d, which is older, and [1,6], which can only use P3, had to give up its turn: the details panel calls it a **port conflict**. Now you can tell the two causes of any wait apart.

---

## Card 8 — What you have learned

*id: `recap-1` · step*

> Now you know that instructions do not only wait for the data of the instructions they depend on: they can also wait for an execution port to be available. And you know how much work each resource can do. Next, we will count how much work each iteration generates, to predict the time without simulating.

**A minimum**: the longest chain of dependences sets a minimum, reached only with resources to spare; if they are short, the critical path of the execution also goes through waits for resources.

**Two types of wait**: a cell with a dot (·) is a wait for input data; with an asterisk (*), for a busy execution port.

**Port conflict**: if several ready instructions can only use the same port, the oldest one starts, and the others wait for their turn.

**Pipelined**: each port starts one instruction per cycle, whatever its latency; in L3-CPU, per cycle, 1 load or store, 1 float operation, 3 integer operations, and 4 instructions in all.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. The rule of Lesson 2.** The longest chain of dependences of V3 is the same, but now it takes twice as long: why does the rule fail?

**2. The waits.** What can the instructions of V3 wait for before they execute, and how do you see it in the timeline?

**3. The ports.** How many instructions can a port start in each cycle, if each one takes several cycles?

**Conclusions:**

1. **The longest chain of dependences gives a minimum, reached only with resources to spare.** With few resources a loop can take longer: V3, with the same chain, goes from 1 to 2 cycles per operation. The rule is not wrong: something is missing.

2. **An instruction waits for one of two causes: its inputs (in the cell, a dot ·) or a busy port (an asterisk *).** Ready instructions compete for the ports: if several can only use the same port, there is a port conflict, and the oldest one starts. So [1,6] waits first for its inputs (·), and then gives P3 up to [0,8], which is older (*).

3. **A pipelined port starts one instruction per cycle, although each one takes several.** The latency says how long one instruction takes; the throughput, how many start per cycle: P1 executes four loads at the same time, each one in a stage. The limits of each processor are read in its configuration: in L3-CPU, per cycle, 1 load or store, 1 float operation, 3 integer operations and 4 instructions in all.

---

## Question 9 — 100 loads

*id: `q-pipe` · question · number*

**100 loads**, with their inputs ready, in port P1. The first one starts in cycle 1.

**In which cycle does the last one finish?**

**Right answer:** 103 cycle (tolerance 0.01)

- *If right:* Yes: the last one starts in cycle 100 and executes in 100, 101, 102 and 103. About 1 cycle for each load, not 4: **the capacity of a port (its throughput) is one instruction per cycle, whatever its latency**.
- *If close:* Almost right: the last one starts in cycle 100 and executes in 100, 101, 102 and 103, so it finishes in 103. About 1 cycle for each load, not 4: **the capacity of a port (its throughput) is one instruction per cycle, whatever its latency**.
- *If wrong:* In which cycle does load number 100 **start**? And how many cycles does it execute, counting that one? (400 would be without overlapping them.)

**Hint:** Do it first with 4 loads, as in the timeline: the first starts in cycle 1; the fourth, in cycle 4.

**Show me:** With 4 loads, the last one executes in cycles 4 to 7. With 100, in cycles 100 to …

---

## Question 10 — How much work does an iteration give them?

*id: `q-count` · question · numbers*

One iteration of V3: count in the program panel, only in the loop, the loads, the float additions and all the instructions.

**How many cycles does each resource need, at least, on average?**

**1. Loads (port P1)** — Right answer: 4 cycles/iter (tolerance 0.01)
- *If right:* Yes: 4 ÷ 1. Although each one takes 4 cycles: the port is pipelined.
- *If wrong:* How many loads, and how many can start per cycle? The latency does not count here.

**2. Additions (port P3)** — Right answer: 4 cycles/iter (tolerance 0.01)
- *If right:* Yes: 4 ÷ 1. The INT instructions can go to P0 and P2, and leave P3 to the additions.
- *If wrong:* The port is pipelined: it starts one addition per cycle, although each one takes 2.
- *If too high:* INT instructions can use P3 too, but not only P3: they can execute in another port. How many need P3, at least?

**3. All (dispatch)** — Right answer: 2.75 cycles/iter (tolerance 0.01)
- *If right:* Yes: 11 ÷ 4. 4 at a time, the 11 instructions need 2.75 cycles per iteration on average.
- *If wrong:* 11 instructions, 4 per cycle. Do not round: the instructions of two iterations can enter in the same cycle.

**Hint:** For each resource: the instructions of one iteration that must use it ÷ how many it can start per cycle.

**Show me:** Loads: 4 ÷ 1. Additions: 4 ÷ 1. All: 11 ÷ 4.

---

## Question 11 — Four numbers, one time

*id: `q-max` · question · single*

An iteration of V3 needs: longest chain of dependences, 2 cycles; loads, 4 cycles; additions, 4 cycles; dispatch, 2.75 cycles.

**How many cycles does each iteration take, at least, on average?**

- **4: the slowest one decides** — *✅ Right*
  - Yes: they work at the same time, on different iterations: while P3 does the additions of an iteration, P1 already starts the loads of the next ones. The slowest one sets the pace: 4 cycles for 2 operations are **2 cycles per operation**, what the simulator measured and the rule of Lesson 2 could not explain.
- **12.75: the sum of all of them, one after the other** — *❌ Wrong*
  - Are you sure that nothing can be done at the same time? FLOAT and INT?
- **2: the longest chain of dependences, as in Lesson 2** — *❌ Wrong*
  - In 2 cycles, how many loads can P1 start? And how many does an iteration have?
- **3.2: the average of the four** — *❌ Wrong*
  - Could an iteration every 3.2 cycles give P1 the 4 cycles that it needs?

**Hint:** Think of a kitchen: one person cooks, another one washes up, at the same time. How often can a meal come out?

**Show me:** Each number says: "I cannot do an iteration in less than this". The time must satisfy all of them.

---

## Question 12 — Why does Base not notice?

*id: `q-base` · question · numbers*

The program **Base** took 4 cycles per iteration with resources to spare, and in L3-CPU it still takes 4. Notice that Base executes only 7 instructions per iteration.

**How many cycles does an iteration need, at least, according to each limit?**

**1. Chain of dependences (sum)** — Right answer: 4 cycles/iter (tolerance 0.01)
- *If right:* Yes: two additions of 2 cycles.
- *If wrong:* Which additions need the previous sum? Add their latencies.

**2. The busiest resource** — Right answer: 2 cycles/iter (tolerance 0.01)
- *If right:* Yes: 2 loads in P1, or 2 additions in P3; dispatch needs less: 7 ÷ 4 = 1.75. The chain of dependences of sum decides, 4 against 2: **the ports are free half of the time**, and that is why Base does not notice that there are few. V1, with 2 and 2, is just at the limit, and does not change either.
- *If wrong:* Compute the three: loads ÷ 1, float additions ÷ 1, and all the instructions ÷ 4. Keep the largest.
- *If too high:* Each resource on its own: do not add loads and additions. And the INT instructions can go to P0 or P2: they do not need P3.

**Hint:** For each resource: the instructions of one iteration that must use it ÷ how many it can start per cycle.

**Show me:** Base has 2 loads, 2 float additions and 3 instructions of control: 7 in all. Both additions read and write sum.

---

## Question 13 — V2, on your own

*id: `q-v2` · question · numbers*

Now **V2**: 11 instructions in each iteration, which does 2 operations.

**Compute its limits per iteration and, with them, its time per operation.**

**1. Chain of dependences (sum)** — Right answer: 8 cycles/iter (tolerance 0.01)
- *If right:* Yes: 4 additions of 2 cycles.
- *If wrong:* How many additions read sum and write sum? Add their latencies.

**2. The busiest resource** — Right answer: 4 cycles/iter (tolerance 0.01)
- *If right:* Yes: 4 loads in P1, or 4 additions in P3.
- *If wrong:* Loads ÷ 1, float additions ÷ 1, all ÷ 4: the largest of the three.
- *If too high:* Each resource on its own: do not add loads and additions. And the INT instructions can go to P0 or P2: they do not need P3.

**3. Time per operation** — Right answer: 4 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: the largest, 8, for 2 operations: 4 cycles per operation, at least. The simulator gives just that: **you have computed the time of a loop on a processor without simulating it**.
- *If wrong:* The largest of the two limits is the time of an **iteration**, which does 2 operations.

**Hint:** The same steps as with Base: the longest chain of dependences, the busiest resource, the largest of both, and divide by the operations.

**Show me:** In the table: 4 rows MEM, 4 rows FLOAT, all of them sum = sum + tmp, and 3 of control.

---

## Card 14 — What you have learned

*id: `recap-3` · step*

> Now you can compute by hand the minimum time of a loop on a processor: the next part turns these steps into a method, and checks it with the simulator.

**Each resource**: the instructions that it **must** execute per iteration divided by how many it can start per cycle.

**Throughput, not latency**: many independent instructions take about one cycle each, and the latency is noticed only once.

**The largest limit**: the longest chain of dependences and the resources work at the same time; the slowest one decides.

**Who rules**: the chain in Base and V2, the ports in V3, all of them at once in V1.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. Each resource.** How do you compute the minimum time that a resource sets on each iteration? Does the latency count?

**2. The largest limit.** With several limits (the longest chain of dependences and each resource), what is the minimum time of an iteration, and why?

**3. Who rules.** Why does the same processor slow down V3, and not Base or V2?

**Conclusions:**

1. **Each resource sets a minimum time per iteration: the instructions that must use the resource divided by how many instructions it can start per cycle.** In V3: loads 4 ÷ 1 = 4, additions 4 ÷ 1 = 4, dispatch 11 ÷ 4 = 2.75. The latency does not count: 100 loads in one port take about 100 cycles, not 400.

2. The minimum time of an iteration is the **largest** of all the limits (the longest chain of dependences and the limit of each resource), not their sum or their mean, because all the resources can work at the same time. In V3, 4 cycles per iteration: 2 per operation.

3. **The largest limit says who rules, and so the same processor slows down some programs and not others.** Base (chain 4, resources 2) and V2 (8 and 4) are limited by the chain of dependences; V3 (2 and 4), by the resources; in V1 (2 and 2) they are equal. With these counts, the minimum time is found without simulating.

---

## Card 15 — The method you have used

*id: `method` · step*

You have already done it, in pieces. In order, with V3 as the example:

1. **The chains of dependences**: find those that go from an iteration to the next one, and add the latencies of each dependence; the longest chain gives the limit. *V3: 2 cycles.*

1. **The resources**: count the instructions that must use each resource, and divide by how many instructions it can start per cycle. *V3: 4, 4 and 2.75.*

1. **The largest** of all is the minimum time of an iteration, and what sets it is the only thing worth improving. *V3: 4 cycles per iteration, which does 2 operations; the ports P1 and P3, not the chain.*

1. **Simulate** to check. *V3: 2.01 cycles per operation.*  
The method gives a minimum.

---

## Card 16 — The panel that does the sums

*id: `bounds` · step*

The panel gets the same numbers as you.  
Use it to check your analysis, or for complex loops.

As a general rule, certain **groups of ports**, such as P0+P2+P3, must also be considered, but in the programs of this lesson they never set a limit. We will analyze them in the next lesson.

**C16.1** (Box 1/3)

This panel does steps 1 to 3, without simulating. Step 1 you know from Lesson 2: a row for each chain of dependences between iterations. Its name: **latency bound**, the minimum that the dependences set. That of sum in V3: **2 cycles**.

**C16.2** (Box 2/3)

Step 2. **Throughput bound**: each row is a resource. They are your numbers: **4** for P1 and for P3, **2.75** for dispatch (and retire, which has the same width).

**C16.3** (Box 3/3)

Step 3: the **minimum time**, the larger of the two bounds (4 cycles per iteration, 2 per operation), and which one limits: the throughput, because of P1 and P3, with their mark max.

---

## Question 17 — Predict: is a faster addition worth it?

*id: `q-fast` · question · numbers*

|  | Operations | Longest chain of dependences | Busiest resource |
|---|---|---|---|
| **Base** | 1 | 4 | 2 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 8 | 4 |
| **V3** | 2 | 2 | 4 |

Chain and resource: cycles per iteration, with an addition of 2 cycles.

**With an addition of 1 cycle, how many cycles per operation?**

*Prediction only (checked in the next card)*

**1. Base** — Right answer: 2 cycles/alg oper (tolerance 0.1)

**2. V1** — Right answer: 2 cycles/alg oper (tolerance 0.1)

**3. V2** — Right answer: 2 cycles/alg oper (tolerance 0.1)

**4. V3** — Right answer: 2 cycles/alg oper (tolerance 0.1)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 18 — Who limits now?

*id: `fast-check` · step*

Your predictions: `{{answerCheck.q-fast.0}}`, `{{answerCheck.q-fast.1}}`, `{{answerCheck.q-fast.2}}`, `{{answerCheck.q-fast.3}}`.

| Addition of 1 cycle | Longest chain of dependences | Busiest resource | Cycles/operation |
|---|---|---|---|
| **Base** | 2 | 2 | 4 → **2** |
| **V1** | 1 | 2 | 2 → **2** |
| **V2** | 4 | 4 | 4 → **2** |
| **V3** | 1 | 4 | 2 → **2** |

**Base and V2 improve:** the chain of dependences of sum limited them. Now the ports limit them too: an even faster addition would not help.

**V1 and V3** gain nothing: the ports already limited them.

**An improvement helps only if it is applied to the limiting factor, and only until another factor becomes the limiting one.**

**C18.1** (Box 1/4)

We simulate Base.

**C18.2** (Box 2/4)

The float addition now takes 1 cycle.

**Base: `{{cyclesPerAlgOp}}`** cycles per operation; before, 4. You said `{{answer.q-fast.0}}`. `{{answerMark.q-fast.0}}`

**C18.3** (Box 3/4)

And now V3.

**C18.4** (Box 4/4)

**V3: `{{cyclesPerAlgOp}}`**, the same as before. You said `{{answer.q-fast.3}}`. `{{answerMark.q-fast.3}}`

Why does one improve and the other not?

---

## Card 19 — What you have learned

*id: `recap-4` · step*

> We have defined a method that gives the minimum time of a loop and identifies what is worth improving.

**The two bounds**: latency bound (circular dependences) and throughput bound (use of resources).

**The method**: chains of dependences, resources, the largest of the minimums, and simulate.

**Improve what limits**, and only until another limit takes over.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. The method.** Which steps give the minimum time of a loop without simulating it?

**2. The two bounds.** What do the latency bound and the throughput bound give, and which of the two is the minimum time?

**3. Improve what limits.** Why does an addition of 1 cycle make Base faster, and not V3?

**Conclusions:**

1. **Four steps**: add up the latencies of each chain of dependences between iterations; divide the instructions of each resource by its capacity; take the largest, which says what limits; and simulate to check it.

2. **The latency bound is the minimum set by the chains of dependences; the throughput bound, the one set by the busiest resource.** The minimum time is the larger of the two, and it says what limits: in V3, the throughput, because of P1 and P3 (4 cycles per iteration). The Static Analysis panel does these sums.

3. **An improvement helps only if it acts on what limits, and only until another limit takes over.** Base was limited by the chain of dependences of sum: it goes from 4 to 2. V3 was already limited by the ports: it stays at 2.

---

## Card 20 — What you can do now

*id: `summary` · step*

**Say what an instruction waits for**: its inputs (cells with a dot, ·) or a port (with an asterisk, *).

**Compute by hand the minimum time of a loop**: the largest of its limits.

**Choose what is worth improving, and predict how much you gain.**

Before the method you said that the program to take longer would be: "**`{{choice.predict-real}}`**".

The method gives a **minimum**. **In Lesson 4**: when a loop takes longer, and which processor you would buy.

Before you read the conclusions of the lesson, **write your own**: the **3 most important ideas** that you think you have learned in the whole lesson, one sentence for each one.

**Conclusions:**

1. **With few resources, the longest chain of dependences is only a minimum**: the critical path of the execution also goes through waits for a busy port (cells with an asterisk, *), not only for inputs (with a dot, ·). That is why V3 goes from 1 to 2 cycles per operation with the same chain.

2. **The minimum time of a loop is the largest of its bounds, and it is computed without simulating**: one for each chain (the sum of its latencies) and one for each resource (its instructions ÷ its capacity). Latency does not count here: the ports are pipelined.

3. **An improvement helps only if it acts on what limits, and only until another limit takes over.** Base was limited by the chain of dependences of sum: it goes from 4 to 2. V3 was already limited by the ports: it stays at 2.

# Castellano: Lección 3. ¿Y si no hay sitio para todas?

¿Qué limita un bucle en un procesador con pocos recursos, y qué vale la pena mejorar? Los **puertos de ejecución**, los anchos del procesador, y un método de **análisis estático** que predice el tiempo sin simular.

Tres partes cortas, unos 40 minutos en total. Haz antes las lecciones 1 y 2.

*Texto de la lección `L3-bounds` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 3. ¿Y si no hay sitio para todas?

*id: `welcome` · step*

En las lecciones 1 y 2 predijiste el tiempo de un bucle por sus dependencias, en un procesador con **recursos de sobra**. Los procesadores reales tienen recursos limitados. Esta lección da un método para predecir, **sin simular**, cuánto tarda un bucle, qué lo limita y qué vale la pena mejorar.

Haz las **tres partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Una predicción que falla: ¿qué puede hacer cada recurso?
2. Contar en vez de simular
3. Un método que da el tiempo mínimo

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — Dónde estábamos

*id: `recap` · step*

Los cuatro programas de las lecciones 1 y 2 hacen lo mismo: sumar dos vectores. Con recursos de sobra, su tiempo lo marcaba la **cadena de dependencias** de *sum*:

|  | Operaciones por iteración | Cadena de dependencias (sum) | Ciclos por operación |
|---|---|---|---|
| **Base** | 1 | 2 + 2 | 4 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 2 + 2 + 2 + 2 | 4 |
| **V3** | 2 | 2 | **1** |

V3, mostrado a la izquierda, desenrolla el bucle como V2 y tiene los paréntesis usados como V1: `sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`.

Analizaremos qué ocurre al cambiar el procesador: las mismas latencias, pero **menos recursos**, como uno real.

---

## Tarjeta 3 — Predice: un procesador real

*id: `predict-real` · step*

En un procesador nuevo, con menos recursos y las mismas latencias, si uno de los cuatro programas tarda más tiempo, **¿cuál sería?**

**Opciones:**

- Ninguno, las dependencias son las mismas → ✗ ¡Sorpresa!
- V3, el más rápido → ✓ ¡Bien visto!
- Base y V2, los más lentos → ✗ ¡Sorpresa!

**Después de responder:**

**V3 tarda `{{cyclesPerAlgOp}}` ciclos por operación, el doble que antes** (1). Los demás no cambian: 4, 2 y 4 ciclos por operación. Puedes comprobarlo: elige cada programa a la izquierda y simúlalo.

La cadena de dependencias de V3 es la misma, y la regla estudiada en la Lección 2 predice un tiempo de 1 ciclo por operación. La regla no está mal: le falta algo.

---

## Pregunta 4 — Cargas que no empiezan

*id: `q-star` · question · single*

**C4.1** (Recuadro 1/1)

Los **puertos de ejecución**: las unidades donde se ejecutan las instrucciones. Una X en la celda indica que el puerto **empieza** una instrucción en ese ciclo.

Con recursos de sobra, las 4 cargas (loads) empezaban simultáneamente en el ciclo 2. Ahora, empiezan en los ciclos 2, 3, 4 y 5.

**¿A qué esperan (significado de *)?**

- **A que el puerto P1 esté libre** — *✅ Correcta*
  - Sí: sus entradas están listas, pero todas pasan por el puerto P1, el único que ejecuta cargas (loads), y empieza una por ciclo. Dos causas de una espera, cada una con su símbolo en la celda: un punto (·), las entradas; un asterisco (*), un puerto.
- **A que la carga anterior les dé su resultado** — *❌ Incorrecta*
  - Si fuera así, cada carga (load) esperaría a la última celda E de la anterior, y la celda se representaría con un punto (·). ¿Usan las cargas los resultados de las otras?
- **Al nuevo valor de i, que usan para calcular su dirección** — *❌ Incorrecta*
  - Usan el i que calcula [-,1], listo desde el ciclo 1.
- **A poder retirarse en el orden del programa, tras las más antiguas** — *❌ Incorrecta*
  - Esa espera se representa en la celda con un guion (-), después de la ejecución. Estas cargas (loads) aún no han empezado.

**Pista:** Haz clic en una celda con un asterisco (*) y lee su explicación. Después mira la fila del puerto P1 en ese ciclo.

**Muéstrame:** En el ciclo 2, P1 empieza [0,2]; en el 3, [0,3]; en el 4, [0,4]; en el 5, [0,5].

---

## Pregunta 5 — Cuatro cargas en un puerto

*id: `q-port` · question · single*

En el ciclo 5 se están ejecutando (celdas **E**) cuatro cargas (loads), todas en el puerto P1.

**¿Cómo puede ser?**

- **Está segmentado: empieza una carga por ciclo** — *✅ Correcta*
  - Sí: el puerto está **segmentado**. Las cuatro cargas (loads) están en etapas distintas de la misma unidad, como coches en un túnel de lavado.
- **El puerto puede empezar cuatro instrucciones en el mismo ciclo** — *❌ Incorrecta*
  - No: mira la primera celda **E** de cada carga (load): empiezan en ciclos distintos.
- **Cada carga usa la cuarta parte del puerto durante esos ciclos** — *❌ Incorrecta*
  - No: cada carga (load) usa todo el puerto, pero solo durante un ciclo en cada etapa.
- **Es una aproximación del timeline, que dibuja las cuatro a la vez** — *❌ Incorrecta*
  - No: el procesador funciona realmente así.

**Pista:** Un load tarda 4 ciclos en su puerto, pero el puerto puede empezar una instrucción nueva cada ciclo. Piensa en una cadena de montaje.

**Muéstrame:** Compara la primera celda E de [0,2], [0,3], [0,4] y [0,5]: ciclos 2, 3, 4 y 5. Cada carga (load) avanza por las etapas de la unidad un ciclo detrás de la anterior.

---

## Pregunta 6 — Los recursos de este procesador

*id: `q-capacity` · question · numbers*

**C6.1** (Recuadro 1/2)

Los puertos de ejecución de este procesador, y los tipos de instrucción que ejecuta cada uno:

Puerto 0 (P0): INT y BRANCH (BR)  
Puerto 1 (P1): MEM y VMEM  
Puerto 2 (P2): INT y VINT  
Puerto 3 (P3): INT, FLOAT (FP) y VFLOAT (VFP)

**C6.2** (Recuadro 2/2)

**Dispatch** y **retire**: cuántas instrucciones, de cualquier tipo, pueden entrar y salir en cada ciclo.

**¿Cuántas instrucciones puede empezar por ciclo, como máximo?**

**1. Operaciones de enteros (INT)** — Respuesta correcta: 3 por ciclo (tolerancia 0.01)
- *Si acierta:* Sí: P0, P2 y P3. P3 también ejecuta los floats.
- *Si falla:* ¿Cuántos puertos tienen el tipo INT? Algunos tienen también otros tipos.

**2. Operaciones de floats (FLOAT)** — Respuesta correcta: 1 por ciclo (tolerancia 0.01)
- *Si acierta:* Sí: solo P3.
- *Si falla:* ¿Cuántos puertos tienen el tipo FLOAT?

**3. En total, de cualquier tipo** — Respuesta correcta: 4 por ciclo (tolerancia 0.01)
- *Si acierta:* Sí: el ancho de dispatch y de retire. Por ciclo, L3-CPU puede empezar como máximo 1 carga (load, P1), 1 operación FLOAT (P3) y 3 INT (P0, P2 y P3; P3, una INT o una FLOAT), y despachar y retirar 4 instrucciones en total. Son los límites que usarás para predecir el tiempo de V3 y de los demás programas.
- *Si falla:* Mira el ancho de dispatch: en un ciclo no pueden entrar más instrucciones.

**4. ¿Pueden empezar a la vez 3 instrucciones INT y una FLOAT?** — Respuesta correcta: No (botones: Sí / No)
- *Si acierta:* No: P3 solo puede empezar una instrucción INT o una FLOAT por ciclo.
- *Si falla:* ¿Qué puertos ejecutan INT, y cuál FLOAT? ¿Cuántas instrucciones puede empezar P3 por ciclo?

**Pista:** Cada puerto empieza una instrucción por ciclo: cuenta los puertos que tienen cada tipo.

**Muéstrame:** INT está en P0, P2 y P3; FLOAT, solo en P3. Las cajas Dispatch y Retire dan los anchos.

---

## Pregunta 7 — ¿Quién le quitó el sitio?

*id: `q-who` · question · single*

La suma **[1,6] a = a + b** tiene muchas celdas con un punto (·), y después una con un asterisco (*) en el ciclo 11.

**¿Qué ha pasado?**

- **Esperó a sus entradas; luego, al puerto, que ocupó [0,8]** — *✅ Correcta*
  - Sí: su última carga (load), [1,3], acabó en el ciclo 10. En el ciclo 11 el puerto P3 empezó [0,8] a = a + d, más antigua, y [1,6], que solo puede usar P3, tuvo que ceder el turno. Ya sabes distinguir las dos causas de cualquier espera.
- **En el ciclo 11 todavía esperaba a su carga (load) [1,3] b = W[i]** — *❌ Incorrecta*
  - ¿En qué ciclo está la última celda E de [1,3]?
- **Los símbolos de punto (·) representan esperas a las entradas de la instrucción; el * es porque la carga [1,5] le ocupó el puerto** — *❌ Incorrecta*
  - Las cargas (loads) usan P1. ¿Qué puerto ejecuta las sumas de floats?
- **Esperaba a [0,9] sum = sum + a, porque la cadena de dependencias de sum va primero** — *❌ Incorrecta*
  - [1,6] suma dos valores cargados: ¿necesita sum?

**Pista:** Las celdas con un punto (·): ¿qué cargas (loads) le dan sus entradas, y cuándo acaba la última? La celda con un asterisco (*): ¿qué instrucción empieza en el puerto P3 en el ciclo 11?

**Muéstrame:** Haz clic en la celda con un asterisco (*) de la fila [1,6]: el panel de detalles nombra la instrucción que usa el puerto.

**Después de responder:**

*Recuadro 1/3:* Al **señalar** una celda con un punto (·) de [1,6] a = a + b, se marcan las instrucciones que le dan sus entradas: las cargas (loads) [1,2] a = V[i] y [1,3] b = W[i]. La última, [1,3], acaba en el ciclo 10.

*Recuadro 2/3:* Al **señalar** la celda con un asterisco (*) del ciclo 11, se marca la instrucción que usa el puerto P3 en ese ciclo: [0,8] a = a + d.

*Recuadro 3/3:* La última instrucción de la que depende, [1,3], acabó en el ciclo 10. En el ciclo 11, el puerto P3 empezó [0,8] a = a + d, más antigua, y [1,6], que solo puede usar P3, tuvo que ceder el turno: el panel de detalles lo llama **conflicto de puerto**. Ya sabes distinguir las dos causas de cualquier espera.

---

## Tarjeta 8 — Lo que has aprendido

*id: `recap-1` · step*

> Ya sabes que las instrucciones no solo esperan los datos de las instrucciones de las que dependen: también pueden esperar a que haya un puerto de ejecución disponible. Y sabes cuánto trabajo puede hacer cada recurso. A continuación, contaremos cuánto trabajo genera cada iteración, para predecir el tiempo sin simular.

**Un mínimo**: la cadena de dependencias más larga determina un mínimo, que solo se alcanza con recursos de sobra; si faltan, el camino crítico de la ejecución también pasa por esperas a recursos.

**Dos tipos de espera**: una celda con un punto (·) es una espera por datos de entrada; con un asterisco (*), por un puerto de ejecución ocupado.

**Conflicto de puerto**: si varias instrucciones listas solo pueden usar el mismo puerto, empieza la más antigua, y las demás esperan su turno.

**Segmentado**: cada puerto empieza una instrucción por ciclo, sea cual sea su latencia; en L3-CPU, por ciclo, 1 carga o almacenamiento, 1 operación de floats, 3 de enteros, y 4 instrucciones en total.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. La regla de la Lección 2.** La cadena de dependencias más larga de V3 es la misma, pero ahora tarda el doble: ¿por qué falla la regla?

**2. Las esperas.** ¿A qué pueden esperar las instrucciones de V3 antes de ejecutarse, y cómo lo ves en el timeline?

**3. Los puertos.** ¿Cuántas instrucciones puede empezar un puerto en cada ciclo, si cada una tarda varios ciclos?

**Conclusiones:**

1. **La cadena de dependencias más larga da un mínimo, que solo se alcanza con recursos de sobra.** Con pocos recursos, un bucle puede tardar más: V3, con la misma cadena, pasa de 1 a 2 ciclos por operación. La regla no está mal: le falta algo.

2. **Una instrucción espera por una de dos causas: sus entradas (en la celda, un punto ·) o un puerto ocupado (un asterisco *).** Las instrucciones listas compiten por los puertos: si varias solo pueden usar el mismo puerto, hay un conflicto de puerto, y empieza la más antigua. Así, [1,6] espera primero a sus entradas (·), y después cede P3 a [0,8], más antigua (*).

3. **Un puerto segmentado empieza una instrucción por ciclo, aunque cada una tarde varios.** La latencia dice cuánto tarda una instrucción; el throughput, cuántas empiezan por ciclo: P1 ejecuta cuatro cargas (loads) a la vez, cada una en una etapa. Los límites de cada procesador se leen en su configuración: en L3-CPU, por ciclo, 1 carga o almacenamiento, 1 operación de floats, 3 de enteros y 4 instrucciones en total.

---

## Pregunta 9 — 100 cargas

*id: `q-pipe` · question · number*

**100 cargas (loads)**, con sus entradas listas, en el puerto P1. La primera empieza en el ciclo 1.

**¿En qué ciclo acaba la última?**

**Respuesta correcta:** 103 ciclo (tolerancia 0.01)

- *Si acierta:* Sí: la última empieza en el ciclo 100 y se ejecuta en el 100, 101, 102 y 103. Alrededor de 1 ciclo por carga (load), no 4: **la capacidad de un puerto (su throughput) es de una instrucción por ciclo, sea cual sea su latencia**.
- *Si se acerca:* Casi correcto: la última empieza en el ciclo 100 y se ejecuta en el 100, 101, 102 y 103, así que acaba en el 103. Alrededor de 1 ciclo por carga (load), no 4: **la capacidad de un puerto (su throughput) es de una instrucción por ciclo, sea cual sea su latencia**.
- *Si falla:* ¿En qué ciclo **empieza** la carga (load) número 100? ¿Y cuántos ciclos se ejecuta, contando ese? (400 sería sin solaparlas.)

**Pista:** Hazlo primero con 4 cargas (loads), como en el timeline: la primera empieza en el ciclo 1; la cuarta, en el 4.

**Muéstrame:** Con 4 cargas (loads), la última se ejecuta en los ciclos 4 a 7. Con 100, en los ciclos 100 a …

---

## Pregunta 10 — ¿Cuánto trabajo les da una iteración?

*id: `q-count` · question · numbers*

Una iteración de V3: cuenta en el panel del programa, solo en el bucle, las cargas (loads), las sumas de floats y todas las instrucciones.

**¿Cuántos ciclos necesita cada recurso, como mínimo, de media?**

**1. Cargas (puerto P1)** — Respuesta correcta: 4 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 4 ÷ 1. Aunque cada una tarde 4 ciclos: el puerto está segmentado.
- *Si falla:* ¿Cuántas cargas (loads), y cuántas pueden empezar por ciclo? La latencia no cuenta aquí.

**2. Sumas (puerto P3)** — Respuesta correcta: 4 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 4 ÷ 1. Las INT pueden ir a P0 y P2, y dejan P3 para las sumas.
- *Si falla:* El puerto está segmentado: empieza una suma por ciclo, aunque cada una tarde 2.
- *Si se pasa:* Las instrucciones INT también pueden usar P3, pero no solo P3: pueden ejecutarse en otro puerto. ¿Cuántas necesitan P3, como mínimo?

**3. Todas (dispatch)** — Respuesta correcta: 2.75 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 11 ÷ 4. De 4 en 4, las 11 instrucciones requieren en promedio 2,75 ciclos por iteración.
- *Si falla:* 11 instrucciones, 4 por ciclo. No redondees: en un mismo ciclo pueden entrar instrucciones de dos iteraciones.

**Pista:** Para cada recurso: las instrucciones de una iteración que tienen que usarlo ÷ cuántas puede empezar por ciclo.

**Muéstrame:** Cargas (loads): 4 ÷ 1. Sumas: 4 ÷ 1. Todas: 11 ÷ 4.

---

## Pregunta 11 — Cuatro números, un tiempo

*id: `q-max` · question · single*

Una iteración de V3 necesita: cadena de dependencias más larga, 2 ciclos; cargas (loads), 4 ciclos; sumas, 4 ciclos; dispatch, 2,75 ciclos.

**¿Cuántos ciclos tarda cada iteración, como mínimo, de media?**

- **4: decide el más lento** — *✅ Correcta*
  - Sí: trabajan a la vez, en iteraciones distintas: mientras P3 hace las sumas de una iteración, P1 ya empieza las cargas (loads) de las siguientes. Marca el ritmo el más lento: 4 ciclos para 2 operaciones son **2 ciclos por operación**, lo que midió el simulador y no podía explicar la regla de la Lección 2.
- **12,75: la suma de todos, uno detrás de otro** — *❌ Incorrecta*
  - ¿Seguro que nada se puede hacer a la vez? ¿FLOAT y INT?
- **2: la cadena de dependencias más larga, como en la Lección 2** — *❌ Incorrecta*
  - En 2 ciclos, ¿cuántas cargas (loads) puede empezar P1? ¿Y cuántas tiene una iteración?
- **3,2: la media de los cuatro** — *❌ Incorrecta*
  - Con una iteración cada 3,2 ciclos, ¿tendría P1 los 4 ciclos que necesita?

**Pista:** Piensa en una cocina: una persona cocina y otra friega, a la vez. ¿Cada cuánto puede salir un menú?

**Muéstrame:** Cada número dice: «no puedo hacer una iteración en menos de esto». El tiempo tiene que cumplirlos todos.

---

## Pregunta 12 — ¿Por qué Base no lo nota?

*id: `q-base` · question · numbers*

El programa **Base** tardaba 4 ciclos por iteración con recursos de sobra, y en L3-CPU sigue tardando 4. Fíjate en que Base ejecuta solamente 7 instrucciones por iteración.

**¿Cuántos ciclos necesita una iteración, como mínimo, según cada límite?**

**1. Cadena de dependencias (sum)** — Respuesta correcta: 4 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: dos sumas de 2 ciclos.
- *Si falla:* ¿Qué sumas necesitan el sum anterior? Suma sus latencias.

**2. El recurso más ocupado** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 2 cargas (loads) en P1, o 2 sumas en P3; el dispatch necesita menos: 7 ÷ 4 = 1,75. Decide la cadena de dependencias de sum, 4 frente a 2: **los puertos están libres la mitad del tiempo**, y por eso Base no nota que hay pocos. V1, con 2 y 2, está justo en el límite, y tampoco cambia.
- *Si falla:* Calcula los tres: cargas (loads) ÷ 1, sumas de floats ÷ 1, y todas las instrucciones ÷ 4. Quédate con el mayor.
- *Si se pasa:* Cada recurso por separado: no sumes cargas (loads) y sumas. Y las instrucciones INT pueden ir a P0 o P2: no necesitan P3.

**Pista:** Para cada recurso: las instrucciones de una iteración que tienen que usarlo ÷ cuántas puede empezar por ciclo.

**Muéstrame:** Base tiene 2 cargas (loads), 2 sumas de floats y 3 instrucciones de control: 7 en total. Las dos sumas leen y escriben sum.

---

## Pregunta 13 — V2, por tu cuenta

*id: `q-v2` · question · numbers*

Ahora **V2**: 11 instrucciones en cada iteración, que hace 2 operaciones.

**Calcula sus límites por iteración y, con ellos, su tiempo por operación.**

**1. Cadena de dependencias (sum)** — Respuesta correcta: 8 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 4 sumas de 2 ciclos.
- *Si falla:* ¿Cuántas sumas leen sum y escriben sum? Suma sus latencias.

**2. El recurso más ocupado** — Respuesta correcta: 4 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 4 cargas (loads) en P1, o 4 sumas en P3.
- *Si falla:* Cargas (loads) ÷ 1, sumas de floats ÷ 1, todas ÷ 4: el mayor de los tres.
- *Si se pasa:* Cada recurso por separado: no sumes cargas (loads) y sumas. Y las instrucciones INT pueden ir a P0 o P2: no necesitan P3.

**3. Tiempo por operación** — Respuesta correcta: 4 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: el mayor, 8, para 2 operaciones: 4 ciclos por operación, como mínimo. El simulador da justo eso: **has calculado el tiempo de un bucle en un procesador sin simularlo**.
- *Si falla:* El mayor de los dos límites es el tiempo de una **iteración**, que hace 2 operaciones.

**Pista:** Los mismos pasos que con Base: la cadena de dependencias más larga, el recurso más ocupado, el mayor de los dos, y dividir por las operaciones.

**Muéstrame:** En la tabla: 4 filas MEM, 4 filas FLOAT, todas sum = sum + tmp, y 3 de control.

---

## Tarjeta 14 — Lo que has aprendido

*id: `recap-3` · step*

> Ahora sabes calcular a mano el tiempo mínimo de un bucle en un procesador: la parte siguiente convierte estos pasos en un método, y lo comprueba con el simulador.

**Cada recurso**: las instrucciones que **debe** ejecutar por iteración dividido por cuántas puede empezar por ciclo.

**Throughput, no latencia**: muchas instrucciones independientes tardan alrededor de un ciclo cada una, y la latencia solo se nota una vez.

**El límite mayor**: la cadena de dependencias más larga y los recursos trabajan a la vez; decide el más lento.

**Quién manda**: la cadena en Base y V2, los puertos en V3, todos a la vez en V1.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Cada recurso.** ¿Cómo se calcula el tiempo mínimo que impone un recurso a cada iteración? ¿Cuenta la latencia?

**2. El límite mayor.** Con varios límites (la cadena de dependencias más larga y cada recurso), ¿cuál es el tiempo mínimo de una iteración, y por qué?

**3. Quién manda.** ¿Por qué el mismo procesador frena a V3, y no a Base ni a V2?

**Conclusiones:**

1. **Cada recurso impone un tiempo mínimo por iteración: las instrucciones que tienen que usar el recurso dividido por cuántas instrucciones puede empezar por ciclo.** En V3: cargas (loads) 4 ÷ 1 = 4, sumas 4 ÷ 1 = 4, dispatch 11 ÷ 4 = 2,75. La latencia no cuenta: 100 cargas en un puerto tardan unos 100 ciclos, no 400.

2. El tiempo mínimo de una iteración es el **mayor** de todos los límites (la cadena de dependencias más larga y el límite de cada recurso), no su suma ni su media, porque todos los recursos pueden trabajar a la vez. En V3, 4 ciclos por iteración: 2 por operación.

3. **El límite mayor dice quién manda, y por eso el mismo procesador frena unos programas y otros no.** A Base (cadena 4, recursos 2) y a V2 (8 y 4) los limita la cadena de dependencias; a V3 (2 y 4), los recursos; en V1 (2 y 2) coinciden. Con estas cuentas, el tiempo mínimo se obtiene sin simular.

---

## Tarjeta 15 — El método que has usado

*id: `method` · step*

Ya lo has hecho, por partes. En orden, con V3 como ejemplo:

1. **Las cadenas de dependencias**: busca las que pasan de una iteración a la siguiente, y suma las latencias de cada dependencia; la cadena más larga da el límite. *V3: 2 ciclos.*

1. **Los recursos**: cuenta las instrucciones que tienen que usar cada recurso, y divide por cuántas instrucciones puede empezar por ciclo. *V3: 4, 4 y 2,75.*

1. **El mayor** de todos es el tiempo mínimo de una iteración, y su responsable es lo único que tiene sentido mejorar. *V3: 4 ciclos por iteración, que hace 2 operaciones; los puertos P1 y P3, no la cadena.*

1. **Simula** para comprobarlo. *V3: 2,01 ciclos por operación.*  
El método da un mínimo.

---

## Tarjeta 16 — El panel que hace las cuentas

*id: `bounds` · step*

El panel obtiene los mismos números que tú.  
Sirve para comprobar tu análisis, o para bucles complejos.

Como regla general, se deben considerar también ciertos **grupos de puertos**, como P0+P2+P3, pero en los programas de esta lección nunca suponen un límite. Lo analizaremos en la próxima lección.

**C16.1** (Recuadro 1/3)

Este panel hace los pasos 1 a 3, sin simular. El paso 1 ya lo conoces de la Lección 2: una fila por cadena de dependencias entre iteraciones. Su nombre: **cota de latencia**, el mínimo que fijan las dependencias. La de sum en V3: **2 ciclos**.

**C16.2** (Recuadro 2/3)

Paso 2. **Cota de throughput**: cada fila es un recurso. Son tus números: **4** para P1 y para P3, **2,75** para dispatch (y retire, que tiene el mismo ancho).

**C16.3** (Recuadro 3/3)

Paso 3: el **tiempo mínimo**, la mayor de las dos cotas (4 ciclos por iteración, 2 por operación), y cuál limita: el throughput, por P1 y P3, con su marca max.

---

## Pregunta 17 — Predice: ¿vale la pena una suma más rápida?

*id: `q-fast` · question · numbers*

|  | Operaciones | Cadena de dependencias más larga | Recurso más ocupado |
|---|---|---|---|
| **Base** | 1 | 4 | 2 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 8 | 4 |
| **V3** | 2 | 2 | 4 |

Cadena y recurso: ciclos por iteración, con una suma de 2 ciclos.

**Con una suma de 1 ciclo, ¿cuántos ciclos por operación?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. Base** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

**2. V1** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

**3. V2** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

**4. V3** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 18 — ¿Quién limita ahora?

*id: `fast-check` · step*

Tus predicciones: `{{answerCheck.q-fast.0}}`, `{{answerCheck.q-fast.1}}`, `{{answerCheck.q-fast.2}}`, `{{answerCheck.q-fast.3}}`.

| Suma de 1 ciclo | Cadena de dependencias más larga | Recurso más ocupado | Ciclos/operación |
|---|---|---|---|
| **Base** | 2 | 2 | 4 → **2** |
| **V1** | 1 | 2 | 2 → **2** |
| **V2** | 4 | 4 | 4 → **2** |
| **V3** | 1 | 4 | 2 → **2** |

**Base y V2 mejoran:** los limitaba la cadena de dependencias de sum. Ahora también los limitan los puertos: una suma aún más rápida ya no ayudaría.

**V1 y V3** no ganan nada: ya los limitaban los puertos.

**Una mejora solo ayuda si se aplica al factor limitante, y solo hasta que otro factor pasa a ser limitante.**

**C18.1** (Recuadro 1/4)

Simulamos Base.

**C18.2** (Recuadro 2/4)

La suma de floats tarda ahora 1 ciclo.

**Base: `{{cyclesPerAlgOp}}`** ciclos por operación; antes, 4. Dijiste `{{answer.q-fast.0}}`. `{{answerMark.q-fast.0}}`

**C18.3** (Recuadro 3/4)

Y ahora V3.

**C18.4** (Recuadro 4/4)

**V3: `{{cyclesPerAlgOp}}`**, lo mismo que antes. Dijiste `{{answer.q-fast.3}}`. `{{answerMark.q-fast.3}}`

¿Por qué uno mejora y el otro no?

---

## Tarjeta 19 — Lo que has aprendido

*id: `recap-4` · step*

> Hemos definido un método que da el tiempo mínimo de un bucle e identifica qué tiene sentido mejorar.

**Las dos cotas**: cota de latencia (dependencias circulares) y cota de throughput (uso de recursos).

**El método**: cadenas de dependencias, recursos, el mayor de los mínimos, y simular.

**Mejora aquello que limita**, y solo hasta que otro límite pase a mandar.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. El método.** ¿Qué pasos dan el tiempo mínimo de un bucle sin simularlo?

**2. Las dos cotas.** ¿Qué dan la cota de latencia y la cota de throughput, y cuál de las dos es el tiempo mínimo?

**3. Mejorar lo que limita.** ¿Por qué una suma de 1 ciclo hace más rápido Base, y no V3?

**Conclusiones:**

1. **Cuatro pasos**: suma las latencias de cada cadena de dependencias entre iteraciones; divide las instrucciones de cada recurso por su capacidad; quédate con el mayor, que dice qué limita; y simula para comprobarlo.

2. **La cota de latencia es el mínimo que fijan las cadenas de dependencias; la de throughput, el que fija el recurso más ocupado.** El tiempo mínimo es la mayor de las dos, y dice qué limita: en V3, el throughput, por P1 y P3 (4 ciclos por iteración). El panel de análisis estático hace estas cuentas.

3. **Una mejora solo ayuda si actúa sobre lo que limita, y solo hasta que otro límite pasa a mandar.** A Base la limitaba la cadena de dependencias de sum: pasa de 4 a 2. A V3 ya la limitaban los puertos: se queda en 2.

---

## Tarjeta 20 — Lo que ya sabes hacer

*id: `summary` · step*

**Decir a qué espera una instrucción**: a sus entradas (celdas con un punto, ·) o a un puerto (con un asterisco, *).

**Calcular a mano el tiempo mínimo de un bucle**: el mayor de sus límites.

**Elegir qué vale la pena mejorar, y predecir cuánto se gana.**

Antes del método dijiste que el programa que tardaría más sería: «**`{{choice.predict-real}}`**».

El método da un **mínimo**. **En la Lección 4**: cuándo un bucle tarda más, y qué procesador comprarías.

Antes de leer las conclusiones de la lección, **escribe las tuyas**: las **3 ideas más importantes** que crees haber aprendido en toda la lección, una frase para cada una.

**Conclusiones:**

1. **Con pocos recursos, la cadena de dependencias más larga es solo un mínimo**: el camino crítico de la ejecución también pasa por esperas a un puerto ocupado (celdas con un asterisco, *), no solo a entradas (con un punto, ·). Por eso V3 pasa de 1 a 2 ciclos por operación con la misma cadena.

2. **El tiempo mínimo de un bucle es el mayor de sus límites, y se calcula sin simular**: uno por cada cadena (la suma de sus latencias) y uno por cada recurso (sus instrucciones ÷ su capacidad). En los recursos la latencia no cuenta, porque los puertos están segmentados.

3. **Una mejora solo ayuda si actúa sobre lo que limita, y solo hasta que otro límite pasa a mandar.** A Base la limitaba la cadena de dependencias de sum: pasa de 4 a 2. A V3 ya la limitaban los puertos: se queda en 2.

# Català: Lliçó 3. I si no hi ha lloc per a totes?

Què limita un bucle en un processador amb pocs recursos, i què val la pena millorar? Els **ports d'execució**, les amplades del processador, i un mètode d'**anàlisi estàtica** que prediu el temps sense simular.

Tres parts curtes, uns 40 minuts en total. Fes abans les lliçons 1 i 2.

*Text de la lliçó `L3-bounds` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 3. I si no hi ha lloc per a totes?

*id: `welcome` · step*

A les lliçons 1 i 2 vas predir el temps d'un bucle per les seves dependències, en un processador amb **recursos de sobres**. Els processadors reals tenen recursos limitats. Aquesta lliçó dona un mètode per predir, **sense simular**, quant triga un bucle, què el limita i què val la pena millorar.

Fes les **tres parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Una predicció que falla: què pot fer cada recurs?
2. Comptar en lloc de simular
3. Un mètode que dona el temps mínim

Final: El que ja saps fer

---

## Targeta 2 — On érem

*id: `recap` · step*

Els quatre programes de les lliçons 1 i 2 fan el mateix: sumar dos vectors. Amb recursos de sobres, el seu temps el marcava la **cadena de dependències** de *sum*:

|  | Operacions per iteració | Cadena de dependències (sum) | Cicles per operació |
|---|---|---|---|
| **Base** | 1 | 2 + 2 | 4 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 2 + 2 + 2 + 2 | 4 |
| **V3** | 2 | 2 | **1** |

V3, mostrat a l'esquerra, desenrotlla el bucle com V2 i té els parèntesis posats com V1: `sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`.

Analitzarem què passa en canviar el processador: les mateixes latències, però **menys recursos**, com un de real.

---

## Targeta 3 — Prediu: un processador real

*id: `predict-real` · step*

En un processador nou, amb menys recursos i les mateixes latències, si un dels quatre programes triga més temps, **quin seria?**

**Opcions:**

- Cap, les dependències són les mateixes → ✗ Sorpresa!
- V3, el més ràpid → ✓ Ben vist!
- Base i V2, els més lents → ✗ Sorpresa!

**Després de respondre:**

**V3 triga `{{cyclesPerAlgOp}}` cicles per operació, el doble que abans** (1). Els altres no canvien: 4, 2 i 4 cicles per operació. Pots comprovar-ho: tria cada programa a l'esquerra i simula'l.

La cadena de dependències de V3 és la mateixa, i la regla estudiada a la Lliçó 2 prediu un temps d'1 cicle per operació. La regla no està malament: li falta alguna cosa.

---

## Pregunta 4 — Càrregues que no comencen

*id: `q-star` · question · single*

**C4.1** (Requadre 1/1)

Els **ports d'execució**: les unitats on s'executen les instruccions. Una X a la cel·la indica que el port **comença** una instrucció en aquest cicle.

Amb recursos de sobres, les 4 càrregues (loads) començaven simultàniament al cicle 2. Ara comencen als cicles 2, 3, 4 i 5.

**Què esperen (significat de *)?**

- **Que el port P1 estigui lliure** — *✅ Correcta*
  - Sí: les seves entrades estan a punt, però totes passen pel port P1, l'únic que executa càrregues (loads), i en comença una per cicle. Dues causes d'una espera, cadascuna amb el seu símbol a la cel·la: un punt (·), les entrades; un asterisc (*), un port.
- **Que la càrrega anterior els doni el seu resultat** — *❌ Incorrecta*
  - Si fos així, cada càrrega (load) esperaria l'última cel·la E de l'anterior, i la cel·la es representaria amb un punt (·). Fan servir les càrregues els resultats de les altres?
- **El nou valor de i, que fan servir per calcular la seva adreça** — *❌ Incorrecta*
  - Fan servir el i que calcula [-,1], llest des del cicle 1.
- **Poder retirar-se en l'ordre del programa, després de les més antigues** — *❌ Incorrecta*
  - Aquesta espera es representa a la cel·la amb un guió (-), després de l'execució. Aquestes càrregues (loads) encara no han començat.

**Pista:** Fes clic en una cel·la amb un asterisc (*) i llegeix-ne l'explicació. Després mira la fila del port P1 en aquest cicle.

**Mostra-m'ho:** Al cicle 2, P1 comença [0,2]; al 3, [0,3]; al 4, [0,4]; al 5, [0,5].

---

## Pregunta 5 — Quatre càrregues en un port

*id: `q-port` · question · single*

Al cicle 5 s'estan executant (cel·les **E**) quatre càrregues (loads), totes al port P1.

**Com pot ser?**

- **És segmentat: comença una càrrega per cicle** — *✅ Correcta*
  - Sí: el port és **segmentat**. Les quatre càrregues (loads) són en etapes diferents de la mateixa unitat, com cotxes en un túnel de rentat.
- **El port pot començar quatre instruccions en el mateix cicle** — *❌ Incorrecta*
  - No: mira la primera cel·la **E** de cada càrrega (load): comencen en cicles diferents.
- **Cada càrrega fa servir la quarta part del port durant aquests cicles** — *❌ Incorrecta*
  - No: cada càrrega (load) fa servir tot el port, però només durant un cicle en cada etapa.
- **És una aproximació del timeline, que dibuixa les quatre alhora** — *❌ Incorrecta*
  - No: el processador funciona realment així.

**Pista:** Un load triga 4 cicles al seu port, però el port pot començar una instrucció nova cada cicle. Pensa en una cadena de muntatge.

**Mostra-m'ho:** Compara la primera cel·la E de [0,2], [0,3], [0,4] i [0,5]: cicles 2, 3, 4 i 5. Cada càrrega (load) avança per les etapes de la unitat un cicle darrere de l'anterior.

---

## Pregunta 6 — Els recursos d'aquest processador

*id: `q-capacity` · question · numbers*

**C6.1** (Requadre 1/2)

Els ports d'execució d'aquest processador, i els tipus d'instrucció que executa cadascun:

Port 0 (P0): INT i BRANCH (BR)  
Port 1 (P1): MEM i VMEM  
Port 2 (P2): INT i VINT  
Port 3 (P3): INT, FLOAT (FP) i VFLOAT (VFP)

**C6.2** (Requadre 2/2)

**Dispatch** i **retire**: quantes instruccions, de qualsevol tipus, poden entrar i sortir a cada cicle.

**Quantes instruccions pot començar per cicle, com a màxim?**

**1. Operacions d'enters (INT)** — Resposta correcta: 3 per cicle (tolerància 0.01)
- *Si encerta:* Sí: P0, P2 i P3. P3 també executa els floats.
- *Si falla:* Quants ports tenen el tipus INT? Alguns tenen també altres tipus.

**2. Operacions de floats (FLOAT)** — Resposta correcta: 1 per cicle (tolerància 0.01)
- *Si encerta:* Sí: només P3.
- *Si falla:* Quants ports tenen el tipus FLOAT?

**3. En total, de qualsevol tipus** — Resposta correcta: 4 per cicle (tolerància 0.01)
- *Si encerta:* Sí: l'amplada de dispatch i de retire. Per cicle, L3-CPU pot començar com a màxim 1 càrrega (load, P1), 1 operació FLOAT (P3) i 3 INT (P0, P2 i P3; P3, una INT o una FLOAT), i despatxar i retirar 4 instruccions en total. Són els límits que faràs servir per predir el temps de V3 i dels altres programes.
- *Si falla:* Mira l'amplada de dispatch: en un cicle no poden entrar més instruccions.

**4. Poden començar alhora 3 instruccions INT i una FLOAT?** — Resposta correcta: No (botons: Sí / No)
- *Si encerta:* No: P3 només pot començar una instrucció INT o una FLOAT per cicle.
- *Si falla:* Quins ports executen INT, i quin FLOAT? Quantes instruccions pot començar P3 per cicle?

**Pista:** Cada port comença una instrucció per cicle: compta els ports que tenen cada tipus.

**Mostra-m'ho:** INT és a P0, P2 i P3; FLOAT, només a P3. Les caixes Dispatch i Retire donen les amplades.

---

## Pregunta 7 — Qui li va prendre el lloc?

*id: `q-who` · question · single*

La suma **[1,6] a = a + b** té moltes cel·les amb un punt (·), i després una amb un asterisc (*) al cicle 11.

**Què ha passat?**

- **Va esperar les seves entrades; després, el port, que va ocupar [0,8]** — *✅ Correcta*
  - Sí: la seva última càrrega (load), [1,3], va acabar al cicle 10. Al cicle 11 el port P3 va començar [0,8] a = a + d, més antiga, i [1,6], que només pot fer servir P3, va haver de cedir el torn. Ja saps distingir les dues causes de qualsevol espera.
- **Al cicle 11 encara esperava la seva càrrega (load) [1,3] b = W[i]** — *❌ Incorrecta*
  - En quin cicle hi ha l'última cel·la E de [1,3]?
- **Els símbols de punt (·) representen esperes a les entrades de la instrucció; el * és perquè la càrrega [1,5] li va ocupar el port** — *❌ Incorrecta*
  - Les càrregues (loads) fan servir P1. Quin port executa les sumes de floats?
- **Esperava [0,9] sum = sum + a, perquè la cadena de dependències de sum va primer** — *❌ Incorrecta*
  - [1,6] suma dos valors carregats: necessita sum?

**Pista:** Les cel·les amb un punt (·): quines càrregues (loads) li donen les entrades, i quan acaba l'última? La cel·la amb un asterisc (*): quina instrucció comença al port P3 al cicle 11?

**Mostra-m'ho:** Fes clic a la cel·la amb un asterisc (*) de la fila [1,6]: el panell de detalls anomena la instrucció que fa servir el port.

**Després de respondre:**

*Requadre 1/3:* En **assenyalar** una cel·la amb un punt (·) de [1,6] a = a + b, es marquen les instruccions que li donen les entrades: les càrregues (loads) [1,2] a = V[i] i [1,3] b = W[i]. L'última, [1,3], acaba al cicle 10.

*Requadre 2/3:* En **assenyalar** la cel·la amb un asterisc (*) del cicle 11, es marca la instrucció que fa servir el port P3 en aquest cicle: [0,8] a = a + d.

*Requadre 3/3:* L'última instrucció de la qual depèn, [1,3], va acabar al cicle 10. Al cicle 11, el port P3 va començar [0,8] a = a + d, més antiga, i [1,6], que només pot fer servir P3, va haver de cedir el torn: el panell de detalls en diu **conflicte de port**. Ja saps distingir les dues causes de qualsevol espera.

---

## Targeta 8 — El que has après

*id: `recap-1` · step*

> Ja saps que les instruccions no només esperen les dades de les instruccions de les quals depenen: també poden esperar que hi hagi un port d'execució disponible. I saps quanta feina pot fer cada recurs. A continuació, comptarem quanta feina genera cada iteració, per predir el temps sense simular.

**Un mínim**: la cadena de dependències més llarga determina un mínim, que només s'assoleix amb recursos de sobres; si en falten, el camí crític de l'execució també passa per esperes a recursos.

**Dos tipus d'espera**: una cel·la amb un punt (·) és una espera per dades d'entrada; amb un asterisc (*), per un port d'execució ocupat.

**Conflicte de port**: si diverses instruccions a punt només poden fer servir el mateix port, comença la més antiga, i les altres esperen el seu torn.

**Segmentat**: cada port comença una instrucció per cicle, amb qualsevol latència; a L3-CPU, per cicle, 1 càrrega o emmagatzematge, 1 operació de floats, 3 d'enters, i 4 instruccions en total.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. La regla de la Lliçó 2.** La cadena de dependències més llarga de V3 és la mateixa, però ara triga el doble: per què falla la regla?

**2. Les esperes.** A què poden esperar les instruccions de V3 abans d'executar-se, i com ho veus al timeline?

**3. Els ports.** Quantes instruccions pot començar un port a cada cicle, si cadascuna triga uns quants cicles?

**Conclusions:**

1. **La cadena de dependències més llarga dona un mínim, que només s'assoleix amb recursos de sobres.** Amb pocs recursos, un bucle pot trigar més que la seva cadena: V3, amb la mateixa cadena, passa d'1 a 2 cicles per operació. La regla no està malament: li falta alguna cosa.

2. **Una instrucció espera per una de dues causes: les seves entrades (a la cel·la, un punt ·) o un port ocupat (un asterisc *).** Les instruccions a punt competeixen pels ports: si diverses només poden fer servir el mateix port, hi ha un conflicte de port, i comença la més antiga. Així, [1,6] espera primer les seves entrades (·), i després cedeix P3 a [0,8], més antiga (*).

3. **Un port segmentat comença una instrucció per cicle, encara que cadascuna en trigui uns quants.** La latència diu quant triga una instrucció; el throughput, quantes en comencen per cicle: P1 executa quatre càrregues (loads) alhora, cadascuna en una etapa. Els límits de cada processador es llegeixen a la seva configuració: a L3-CPU, per cicle, 1 càrrega o emmagatzematge, 1 operació de floats, 3 d'enters i 4 instruccions en total.

---

## Pregunta 9 — 100 càrregues

*id: `q-pipe` · question · number*

**100 càrregues (loads)**, amb les entrades a punt, al port P1. La primera comença al cicle 1.

**En quin cicle acaba l'última?**

**Resposta correcta:** 103 cicle (tolerància 0.01)

- *Si encerta:* Sí: l'última comença al cicle 100 i s'executa al 100, 101, 102 i 103. Al voltant d'1 cicle per càrrega (load), no 4: **la capacitat d'un port (el seu throughput) és d'una instrucció per cicle, sigui quina sigui la seva latència**.
- *Si s'hi acosta:* Gairebé correcte: l'última comença al cicle 100 i s'executa al 100, 101, 102 i 103, així que acaba al 103. Al voltant d'1 cicle per càrrega (load), no 4: **la capacitat d'un port (el seu throughput) és d'una instrucció per cicle, sigui quina sigui la seva latència**.
- *Si falla:* En quin cicle **comença** la càrrega (load) número 100? I quants cicles s'executa, comptant aquest? (400 seria sense solapar-les.)

**Pista:** Fes-ho primer amb 4 càrregues (loads), com al timeline: la primera comença al cicle 1; la quarta, al 4.

**Mostra-m'ho:** Amb 4 càrregues (loads), l'última s'executa als cicles 4 a 7. Amb 100, als cicles 100 a …

---

## Pregunta 10 — Quanta feina els dona una iteració?

*id: `q-count` · question · numbers*

Una iteració de V3: compta al panell del programa, només al bucle, les càrregues (loads), les sumes de floats i totes les instruccions.

**Quants cicles necessita cada recurs, com a mínim, de mitjana?**

**1. Càrregues (port P1)** — Resposta correcta: 4 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 4 ÷ 1. Encara que cadascuna trigui 4 cicles: el port és segmentat.
- *Si falla:* Quantes càrregues (loads), i quantes en poden començar per cicle? La latència no compta aquí.

**2. Sumes (port P3)** — Resposta correcta: 4 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 4 ÷ 1. Les INT poden anar a P0 i P2, i deixen P3 per a les sumes.
- *Si falla:* El port és segmentat: comença una suma per cicle, encara que cadascuna trigui 2.
- *Si es passa:* Les instruccions INT també poden fer servir P3, però no només P3: es poden executar en un altre port. Quantes necessiten P3, com a mínim?

**3. Totes (dispatch)** — Resposta correcta: 2.75 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 11 ÷ 4. De 4 en 4, les 11 instruccions requereixen de mitjana 2,75 cicles per iteració.
- *Si falla:* 11 instruccions, 4 per cicle. No arrodoneixis: en un mateix cicle poden entrar instruccions de dues iteracions.

**Pista:** Per a cada recurs: les instruccions d'una iteració que l'han de fer servir ÷ quantes en pot començar per cicle.

**Mostra-m'ho:** Càrregues (loads): 4 ÷ 1. Sumes: 4 ÷ 1. Totes: 11 ÷ 4.

---

## Pregunta 11 — Quatre números, un temps

*id: `q-max` · question · single*

Una iteració de V3 necessita: cadena de dependències més llarga, 2 cicles; càrregues (loads), 4 cicles; sumes, 4 cicles; dispatch, 2,75 cicles.

**Quants cicles triga cada iteració, com a mínim, de mitjana?**

- **4: decideix el més lent** — *✅ Correcta*
  - Sí: treballen alhora, en iteracions diferents: mentre P3 fa les sumes d'una iteració, P1 ja comença les càrregues (loads) de les següents. Marca el ritme el més lent: 4 cicles per a 2 operacions són **2 cicles per operació**, el que va mesurar el simulador i no podia explicar la regla de la Lliçó 2.
- **12,75: la suma de tots, l'un darrere l'altre** — *❌ Incorrecta*
  - Segur que no es pot fer res alhora? FLOAT i INT?
- **2: la cadena de dependències més llarga, com a la Lliçó 2** — *❌ Incorrecta*
  - En 2 cicles, quantes càrregues (loads) pot començar P1? I quantes en té una iteració?
- **3,2: la mitjana dels quatre** — *❌ Incorrecta*
  - Amb una iteració cada 3,2 cicles, tindria P1 els 4 cicles que necessita?

**Pista:** Pensa en una cuina: una persona cuina i una altra renta els plats, alhora. Cada quant pot sortir un menú?

**Mostra-m'ho:** Cada número diu: «no puc fer una iteració en menys d'això». El temps els ha de complir tots.

---

## Pregunta 12 — Per què Base no ho nota?

*id: `q-base` · question · numbers*

El programa **Base** trigava 4 cicles per iteració amb recursos de sobres, i a L3-CPU continua trigant 4. Fixa't que Base executa només 7 instruccions per iteració.

**Quants cicles necessita una iteració, com a mínim, segons cada límit?**

**1. Cadena de dependències (sum)** — Resposta correcta: 4 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: dues sumes de 2 cicles.
- *Si falla:* Quines sumes necessiten el sum anterior? Suma les seves latències.

**2. El recurs més ocupat** — Resposta correcta: 2 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 2 càrregues (loads) a P1, o 2 sumes a P3; el dispatch necessita menys: 7 ÷ 4 = 1,75. Decideix la cadena de dependències de sum, 4 davant de 2: **els ports estan lliures la meitat del temps**, i per això Base no nota que n'hi ha pocs. V1, amb 2 i 2, és just al límit, i tampoc no canvia.
- *Si falla:* Calcula els tres: càrregues (loads) ÷ 1, sumes de floats ÷ 1, i totes les instruccions ÷ 4. Queda't amb el més gran.
- *Si es passa:* Cada recurs per separat: no sumis càrregues (loads) i sumes. I les instruccions INT poden anar a P0 o P2: no necessiten P3.

**Pista:** Per a cada recurs: les instruccions d'una iteració que l'han de fer servir ÷ quantes en pot començar per cicle.

**Mostra-m'ho:** Base té 2 càrregues (loads), 2 sumes de floats i 3 instruccions de control: 7 en total. Totes dues sumes llegeixen i escriuen sum.

---

## Pregunta 13 — V2, pel teu compte

*id: `q-v2` · question · numbers*

Ara **V2**: 11 instruccions a cada iteració, que fa 2 operacions.

**Calcula els seus límits per iteració i, amb ells, el seu temps per operació.**

**1. Cadena de dependències (sum)** — Resposta correcta: 8 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 4 sumes de 2 cicles.
- *Si falla:* Quantes sumes llegeixen sum i escriuen sum? Suma les seves latències.

**2. El recurs més ocupat** — Resposta correcta: 4 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 4 càrregues (loads) a P1, o 4 sumes a P3.
- *Si falla:* Càrregues (loads) ÷ 1, sumes de floats ÷ 1, totes ÷ 4: el més gran dels tres.
- *Si es passa:* Cada recurs per separat: no sumis càrregues (loads) i sumes. I les instruccions INT poden anar a P0 o P2: no necessiten P3.

**3. Temps per operació** — Resposta correcta: 4 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: el més gran, 8, per a 2 operacions: 4 cicles per operació, com a mínim. El simulador dona just això: **has calculat el temps d'un bucle en un processador sense simular-lo**.
- *Si falla:* El més gran dels dos límits és el temps d'una **iteració**, que fa 2 operacions.

**Pista:** Els mateixos passos que amb Base: la cadena de dependències més llarga, el recurs més ocupat, el més gran dels dos, i dividir per les operacions.

**Mostra-m'ho:** A la taula: 4 files MEM, 4 files FLOAT, totes sum = sum + tmp, i 3 de control.

---

## Targeta 14 — El que has après

*id: `recap-3` · step*

> Ara saps calcular a mà el temps mínim d'un bucle en un processador: la part següent converteix aquests passos en un mètode, i el comprova amb el simulador.

**Cada recurs**: les instruccions que **ha** d'executar per iteració dividit per quantes en pot començar per cicle.

**Throughput, no latència**: moltes instruccions independents triguen al voltant d'un cicle cadascuna, i la latència només es nota una vegada.

**El límit més gran**: la cadena de dependències més llarga i els recursos treballen alhora; decideix el més lent.

**Qui mana**: la cadena a Base i V2, els ports a V3, tots alhora a V1.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Cada recurs.** Com es calcula el temps mínim que imposa un recurs a cada iteració? Compta la latència?

**2. El límit més gran.** Amb diversos límits (la cadena de dependències més llarga i cada recurs), quin és el temps mínim d'una iteració, i per què?

**3. Qui mana.** Per què el mateix processador frena V3, i no Base ni V2?

**Conclusions:**

1. **Cada recurs imposa un temps mínim per iteració: les instruccions que han de fer servir el recurs dividit per quantes instruccions pot començar per cicle.** A V3: càrregues (loads) 4 ÷ 1 = 4, sumes 4 ÷ 1 = 4, dispatch 11 ÷ 4 = 2,75. La latència no compta: 100 càrregues en un port triguen uns 100 cicles, no 400.

2. El temps mínim d'una iteració és el **més gran** de tots els límits (la cadena de dependències més llarga i el límit de cada recurs), no la seva suma ni la seva mitjana, perquè tots els recursos poden treballar alhora. A V3, 4 cicles per iteració: 2 per operació.

3. **El límit més gran diu qui mana, i per això el mateix processador frena uns programes i uns altres no.** Base (cadena 4, recursos 2) i V2 (8 i 4) els limita la cadena de dependències; V3 (2 i 4), els recursos; a V1 (2 i 2) coincideixen. Amb aquests comptes, el temps mínim s'obté sense simular.

---

## Targeta 15 — El mètode que has fet servir

*id: `method` · step*

Ja ho has fet, per parts. En ordre, amb V3 com a exemple:

1. **Les cadenes de dependències**: busca les que passen d'una iteració a la següent, i suma les latències de cada dependència; la cadena més llarga dona el límit. *V3: 2 cicles.*

1. **Els recursos**: compta les instruccions que han de fer servir cada recurs, i divideix per quantes instruccions pot començar per cicle. *V3: 4, 4 i 2,75.*

1. **El més gran** de tots és el temps mínim d'una iteració, i el seu responsable és l'únic que té sentit millorar. *V3: 4 cicles per iteració, que fa 2 operacions; els ports P1 i P3, no la cadena.*

1. **Simula** per comprovar-ho. *V3: 2,01 cicles per operació.*  
El mètode dona un mínim.

---

## Targeta 16 — El panell que fa els comptes

*id: `bounds` · step*

El panell obté els mateixos números que tu.  
Serveix per comprovar la teva anàlisi, o per a bucles complexos.

Com a regla general, també s'han de considerar certs **grups de ports**, com P0+P2+P3, però en els programes d'aquesta lliçó mai no suposen un límit. Ho analitzarem a la propera lliçó.

**C16.1** (Requadre 1/3)

Aquest panell fa els passos 1 a 3, sense simular. El pas 1 ja el coneixes de la Lliçó 2: una fila per cadena de dependències entre iteracions. El seu nom: **cota de latència**, el mínim que fixen les dependències. La de sum a V3: **2 cicles**.

**C16.2** (Requadre 2/3)

Pas 2. **Cota de throughput**: cada fila és un recurs. Són els teus números: **4** per a P1 i per a P3, **2,75** per a dispatch (i retire, que té la mateixa amplada).

**C16.3** (Requadre 3/3)

Pas 3: el **temps mínim**, la més gran de les dues cotes (4 cicles per iteració, 2 per operació), i quina limita: el throughput, per P1 i P3, amb la seva marca max.

---

## Pregunta 17 — Prediu: val la pena una suma més ràpida?

*id: `q-fast` · question · numbers*

|  | Operacions | Cadena de dependències més llarga | Recurs més ocupat |
|---|---|---|---|
| **Base** | 1 | 4 | 2 |
| **V1** | 1 | 2 | 2 |
| **V2** | 2 | 8 | 4 |
| **V3** | 2 | 2 | 4 |

Cadena i recurs: cicles per iteració, amb una suma de 2 cicles.

**Amb una suma d'1 cicle, quants cicles per operació?**

*Només predicció (es comprova a la targeta següent)*

**1. Base** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

**2. V1** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

**3. V2** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

**4. V3** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

*En desar:* Predicció desada. Tot seguit, el simulador la comprovarà.

---

## Targeta 18 — Qui limita ara?

*id: `fast-check` · step*

Les teves prediccions: `{{answerCheck.q-fast.0}}`, `{{answerCheck.q-fast.1}}`, `{{answerCheck.q-fast.2}}`, `{{answerCheck.q-fast.3}}`.

| Suma d'1 cicle | Cadena de dependències més llarga | Recurs més ocupat | Cicles/operació |
|---|---|---|---|
| **Base** | 2 | 2 | 4 → **2** |
| **V1** | 1 | 2 | 2 → **2** |
| **V2** | 4 | 4 | 4 → **2** |
| **V3** | 1 | 4 | 2 → **2** |

**Base i V2 milloren:** els limitava la cadena de dependències de sum. Ara també els limiten els ports: una suma encara més ràpida ja no ajudaria.

**V1 i V3** no guanyen res: ja els limitaven els ports.

**Una millora només ajuda si s'aplica al factor limitant, i només fins que un altre factor passa a ser limitant.**

**C18.1** (Requadre 1/4)

Simulem Base.

**C18.2** (Requadre 2/4)

La suma de floats triga ara 1 cicle.

**Base: `{{cyclesPerAlgOp}}`** cicles per operació; abans, 4. Vas dir `{{answer.q-fast.0}}`. `{{answerMark.q-fast.0}}`

**C18.3** (Requadre 3/4)

I ara V3.

**C18.4** (Requadre 4/4)

**V3: `{{cyclesPerAlgOp}}`**, el mateix que abans. Vas dir `{{answer.q-fast.3}}`. `{{answerMark.q-fast.3}}`

Per què un millora i l'altre no?

---

## Targeta 19 — El que has après

*id: `recap-4` · step*

> Hem definit un mètode que dona el temps mínim d'un bucle i identifica què té sentit millorar.

**Les dues cotes**: cota de latència (dependències circulars) i cota de throughput (ús de recursos).

**El mètode**: cadenes de dependències, recursos, el més gran dels mínims, i simular.

**Millora allò que limita**, i només fins que un altre límit passi a manar.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. El mètode.** Quins passos donen el temps mínim d'un bucle sense simular-lo?

**2. Les dues cotes.** Què donen la cota de latència i la cota de throughput, i quina de les dues és el temps mínim?

**3. Millorar el que limita.** Per què una suma d'1 cicle fa més ràpid Base, i no V3?

**Conclusions:**

1. **Quatre passos**: suma les latències de cada cadena de dependències entre iteracions; divideix les instruccions de cada recurs per la seva capacitat; queda't amb el més gran, que diu què limita; i simula per comprovar-ho.

2. **La cota de latència és el mínim que fixen les cadenes de dependències; la de throughput, el que fixa el recurs més ocupat.** El temps mínim és la més gran de les dues, i diu què limita: a V3, el throughput, per P1 i P3 (4 cicles per iteració). El panell d'anàlisi estàtica fa aquests comptes.

3. **Una millora només ajuda si actua sobre el que limita, i només fins que un altre límit passa a manar.** Base estava limitat per la cadena de dependències de sum: passa de 4 a 2. V3 ja estava limitat pels ports: es queda en 2.

---

## Targeta 20 — El que ja saps fer

*id: `summary` · step*

**Dir què espera una instrucció**: les seves entrades (cel·les amb un punt, ·) o un port (amb un asterisc, *).

**Calcular a mà el temps mínim d'un bucle**: el més gran dels seus límits.

**Triar què val la pena millorar, i predir quant s'hi guanya.**

Abans del mètode vas dir que el programa que trigaria més seria: «**`{{choice.predict-real}}`**».

El mètode dona un **mínim**. **A la Lliçó 4**: quan un bucle triga més, i quin processador compraries.

Abans de llegir les conclusions de la lliçó, **escriu les teves**: les **3 idees més importants** que creus haver après en tota la lliçó, una frase per a cadascuna.

**Conclusions:**

1. **Amb pocs recursos, la cadena de dependències més llarga és només un mínim**: el camí crític de l'execució també passa per esperes a un port ocupat (cel·les amb un asterisc, *), no només a entrades (amb un punt, ·). Per això V3 passa d'1 a 2 cicles per operació amb la mateixa cadena.

2. **El temps mínim d'un bucle és el més gran dels seus límits, i es calcula sense simular**: un per cada cadena (la suma de les seves latències) i un per cada recurs (les seves instruccions ÷ la seva capacitat). En els recursos la latència no compta, perquè els ports són segmentats.

3. **Una millora només ajuda si actua sobre el que limita, i només fins que un altre límit passa a manar.** Base estava limitat per la cadena de dependències de sum: passa de 4 a 2. V3 ja estava limitat pels ports: es queda en 2.

