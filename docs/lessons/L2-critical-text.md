# English: Lesson 2. Who sets the time of the loop?

What sets the time of a loop? The **critical path** of the execution and the longest chain of dependences, on a processor with resources to spare.

Three short parts, about 30 minutes in all. At the end you will predict the time of a new loop without simulating it. Do Lesson 1 first.

*Text of the lesson `L2-critical` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 2. Who sets the time of the loop?

*id: `welcome` · step*

In Lesson 1 you saw when each instruction starts. In this one, what sets the time of the whole loop; and you solve the paradox of V2, which runs fewer instructions and does not take less.

Do the **three parts** in order: at the end of each one you come back here.

**Parts:**

1. Backwards from the end: the critical path
2. The chain that sets the time
3. Your turn: a loop that you have not seen

End: What you can do now

---

## Card 2 — Where we were

*id: `where` · step*

In Lesson 1 you saw that the processor runs each instruction as soon as it has its data, out of order (while it waits, cells with a dot, ·), and so it overlaps many instructions and iterations.

A paradox is left: per operation, Base and V1 run 7 instructions, and V2 5.5; but V1 takes 2 cycles per operation, and Base and V2, 4.

This lesson solves it: what sets the time of a loop?

---

## Question 3 — An iteration, and the loop

*id: `q-pace` · question · numbers*

**(a)** How long does iteration 0 take, from its first **E** cell to the last **E** cell of [0,5]?

**(b)** How many cycles does iteration 1 add: how much later than iteration 0 does it end?

**1. (a) Iteration 0** — Right answer: 8 cycles (tolerance 0.01)
- *If right:* Yes: from cycle 2 to cycle 9 (the blue line): a load (4) and two additions (2 + 2).
- *If wrong:* The loads start in cycle 2. In which cycle is the last E cell of [0,5]? Count both ends.

**2. (b) Iteration 1 adds** — Right answer: 4 cycles (tolerance 0.01)
- *If right:* Yes: iteration 1 executes during 11 cycles (the green line), but 7 of them are the same as those of iteration 0 (in orange): it only adds **4** (the red line), the 4 cycles measured in Lesson 1. The time of the loop is the **distance** between iterations, not the length of one.
- *If wrong:* Iteration 1 ends with the last E cell of [1,5]. Compare it with that of [0,5].

**Hint:** The header of the timeline gives the cycle of each column. Point at a cell to read it.

**Show me:** The last E cell of [0,5] and of [1,5] are in cycles 9 and 13.

---

## Question 4 — What is different in V1?

*id: `q-pace-v1` · question · single*

In Base, iteration 0 takes 8 cycles, and there is one iteration every 4.

**Why does V1 take half the time?**

- **The iterations follow each other every 2 cycles** — *✅ Right*
  - Yes: the iterations are not shorter: they **overlap more**. Iteration 1 executes during 9 cycles (the green line), 7 of them at the same time as iteration 0 (in orange): it only adds **2** (the red line). What stops those of Base from doing the same?
- **Iteration 0 lasts half, 4 cycles, because it has fewer waits** — *❌ Wrong*
  - Measure it: from the first E cell of its loads to the last E cell of [0,5].
- **The loads of V1 start earlier, and the addition does not wait for them** — *❌ Wrong*
  - Those of iteration 0 start in cycle 2 in both programs.
- **V1 executes fewer instructions in each iteration** — *❌ Wrong*
  - Count the rows of an iteration: 7, as in Base.

**Hint:** Take the same two measures as in the previous card: the length of iteration 0, and the distance between iterations.

**Show me:** The last E cell of [0,5] and of [1,5] are in cycles 9 and 11.

---

## Question 5 — From the end, backwards

*id: `q-back` · question · single*

Start at the addition **[2,5]** and go back, each time to the one that gave its **last** data.

**Which path do you get?**

- **[2,5] ← [2,3] ← [1,5] ← [1,3]: always the previous addition** — *✅ Right*
  - Yes: an unbroken chain of dependences, of additions to *sum*, two in each iteration, that crosses from one iteration to the next. Their **E** cells are in red in the timeline.
- **[2,5] ← [2,4] ← [1,6]: the load, which is the slowest** — *❌ Wrong*
  - The load is slow, but it started long before: in which cycle does it finish, and in which one does [2,3]?
- **[2,5] ← [1,5] ← [0,5]: the same addition of the previous iteration** — *❌ Wrong*
  - There is another addition to sum between them: who wrote the sum that [2,5] reads?
- **[2,5] ← [2,3] ← [2,2] ← [1,6]: an addition, a load and the index** — *❌ Wrong*
  - The first step is right. The addition [2,3] has two data: its load and the previous sum. Which one was ready last?

**Hint:** The blue arrows of the first E cell show the two inputs of an addition. Look for the one that finishes just in the cycle before.

**Show me:** [2,5] starts in cycle 16. The load [2,4] finished in cycle 7; the addition [2,3], in cycle 15.

---

## Question 6 — Backwards, with the keyboard

*id: `walk-sum` · question · numbers*

Click the last **E** cell of **[2,5]**, the last *sum = sum + tmp*, to pin it. Then press **Shift+Enter** again and again: the cursor goes back cell by cell and, from the first **E** cell, to the **W** cell of the instruction that gave the last input, until the beginning.

**How many additions *sum = sum + tmp* are on the way, [2,5] included? And how many other instructions?**

**1. (a) Additions** — Right answer: 6  (tolerance 0.01)
- *If right:* Yes: [2,5], [2,3], [1,5], [1,3], [0,5] and [0,3]: two in each iteration.
- *If wrong:* Count the rows sum = sum + tmp that the cursor visits, from [2,5] to iteration 0.

**2. (b) Other instructions** — Right answer: 2  (tolerance 0.01)
- *If right:* Yes: the load [0,2] and i = 0, at the beginning. All the rest of the way is additions.
- *If wrong:* Look at the beginning of the way, after [0,3]: which instructions does the cursor visit?

**Hint:** If the cursor does not move, click the cell again: the keys act on the pinned cell.

---

## Question 7 — Another way back

*id: `walk-load` · question · single*

Now do the same from the last **E** cell of **[2,4]** *tmp = W[i]*, the last load of the timeline.

**Which instruction appears most times on this way?**

- **i = i + 1** — *✅ Right*
  - Yes: [2,4] needs the i of [1,6], which needs that of [0,6]: another chain of dependences, of i, that also crosses the iterations, but with 1 cycle per iteration, against the 4 of the chain of sum.
- **tmp = W[i]** — *❌ Wrong*
  - There is only one: [2,4]. Which instruction gives it its i?
- **sum = sum + tmp** — *❌ Wrong*
  - A load does not read sum: which data does it need?
- **i = 0** — *❌ Wrong*
  - It appears once, at the beginning. Which instructions does the cursor visit before it?

**Hint:** A load needs only the index i: who writes i?

---

## Card 8 — The critical path

*id: `critical` · step*

The timeline marks in red what you have just done: from the last instruction, backwards, who each one was waiting for. It is the **critical path** of the real execution of the program, and its additions are those of your chain of dependences (the longest path).

Everything outside the red path had finished before anybody needed it.

---

## Card 9 — What you have learned

*id: `recap-crit` · step*

> Now you can find the critical path of a loop: backwards from the end.

**Pace, not duration**: the iterations overlap; what counts is how many cycles each new iteration adds.

**The critical path**: backwards from the end, to the instruction that gave the last data; its additions are those of the chain of dependences of sum.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. Pace, not duration.** Why does the time that an iteration lasts not give the time of the loop?

**2. The critical path.** How is it found in a timeline, and what does it have to do with the chain of dependences of sum?

**Conclusions:**

1. **The time of the loop is set by the pace at which the iterations follow one another**, not by how long each one lasts, because they overlap. In Base an iteration lasts 8 cycles, but each new one adds only 4; in V1, 2.

2. **The critical path is found backwards from the end**, always to the instruction that gave the last data. In Base it goes through the additions *sum = sum + tmp*: 2 + 2 cycles per iteration, the chain of dependences of sum.

---

## Card 10 — Predict: much slower loads

*id: `slow-loads` · step*

An iteration of Base takes 4 cycles. Now each **load** will take **20 cycles instead of 4**.

**How long will an iteration take?**

**Choices:**

- Almost the same: 4 cycles → ✓ Right!
- About 5 times more: 20 cycles → ✗ Surprise!
- About 36 cycles: 4 + 2 × 16 → ✗ Surprise!

**After answering:**

**`{{cyclesPerAlgOp}}` cycles**: loads 5 times slower, and the loop does not notice. Only the first iteration waits for them; the rest are loaded in advance, while the chain of dependences of sum goes on.

**After answering:**

*Box 1/4:* The table of the program now shows, with a bar in each instruction, its part of the critical path (the percentage, in its tooltip): the loads, the slowest ones, have practically 0 %; the two additions, 50 % each.

*Box 2/4:* Why? In the timeline, the critical path is in red. The first load, [0,2], is on it: the first addition waits for its 20 cycles.

*Box 3/4:* The other loads execute **at the same time** as the first one: when the additions need their data, they finished long ago. They are not on the critical path.

*Box 4/4:* From then on, the critical path follows the chain of dependences of sum.

**2 + 2 cycles per iteration**: the same 4 cycles as with loads of 4 cycles.

---

## Card 11 — Predict: a faster addition

*id: `fast-add` · step*

The loads take 4 cycles again. Each **float addition** will take **1 cycle instead of 2**.

**How long will an iteration take?**

**Choices:**

- The same: 4 cycles → ✗ Surprise!
- 3 cycles → ✗ Surprise!
- 2 cycles → ✓ Right!

**After answering:**

**`{{cyclesPerAlgOp}}` cycles, half**: the longest chain of dependences has 2 additions in each iteration, and both are now 1 cycle faster.

Saving 1 cycle in the chain is worth more than 16 outside it. **First find the longest chain of dependences; then decide what to improve.**

---

## Question 12 — Back to the paradox

*id: `q-chain` · question · numbers*

|  | C code | Instructions | Cycles |
|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5.5 | 4 |

**How many additions does the chain of dependences of *sum* have, per operation?**

(An iteration of V2 does 2 operations.)

**1. Base** — Right answer: 2 additions (tolerance 0.01)
- *If right:* Yes: V[i] and W[i] are added to sum one after the other.
- *If wrong:* C adds from left to right: (sum + V[i]) + W[i]. How many of these additions need the previous sum?

**2. V1** — Right answer: 1 additions (tolerance 0.01)
- *If right:* Yes: V[i] + W[i] does not need sum: it is computed in advance, outside the chain of dependences of sum.
- *If wrong:* It has two additions, but does V[i] + W[i] need the previous sum?

**3. V2** — Right answer: 2 additions (tolerance 0.01)
- *If right:* Yes: 4 additions in the chain of dependences of sum in each iteration, and 2 operations: 4 ÷ 2 = 2, as in Base.
- *If wrong:* Count the additions of an iteration that need the previous sum, and divide by its 2 operations.

**Hint:** An addition is in the chain of dependences of sum if it needs the sum of the previous addition. The parentheses say what is added first.

**Show me:** In the Program panel, the additions of the chain of dependences are the instructions that read *sum* and write *sum*. Select each program and count them.

---

## Card 13 — The paradox, solved

*id: `solved` · step*

|  | C code | Instructions | Cycles | Additions in the chain of dependences (sum) |
|---|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 | **2** |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 | **1** |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5.5 | 4 | **2** |

**The new column, times the 2 cycles of an addition, gives exactly the time**: 2 × 2, 1 × 2, 2 × 2. The instructions do not.

In Lesson 1 you saw that V1 takes less than Base, and V2 the same. Now you know why:

1. V1 takes an addition **out** of the chain of dependences of sum;

1. V2 saves instructions, but all of them from outside the chain.

---

## Question 14 — Another chain of dependences

*id: `q-other-chain` · question · single*

Base has another chain of dependences: **i = i + 1**, 1 cycle per iteration.

**Why does it not appear in the time of the loop?**

- **It is shorter than the chain of sum, and advances at the same time** — *✅ Right*
  - Yes: if there are several chains of dependences, the longest one decides.
- **It does appear: the 4 cycles are 1 of i and 3 of the additions** — *❌ Wrong*
  - The chain of dependences of sum has two additions of 2 cycles: it is enough for the 4.
- **It is not a real dependence: renaming removes it** — *❌ Wrong*
  - Renaming removes the reuse of a name. Here the new i needs the **value** of the previous one.
- **Integer instructions take no time: their latency does not count** — *❌ Wrong*
  - They take 1 cycle: look at the column Latency.

**Hint:** Do the additions to sum wait for i = i + 1? Do the two chains of dependences go on one after the other, or at the same time?

**Show me:** Look in the timeline at the rows i = i + 1 of the two iterations: they advance 1 cycle per iteration, far ahead of the additions.

---

## Card 15 — The chains of dependences, without simulating

*id: `chains-panel` · step*

Each row is a chain of dependences between iterations: that of sum, **4 cycles**, and that of i, **1 cycle**. The mark **max** shows the longest one: the one that sets the time.

A click on a row shows its chain; a second click, the whole graph again.

**C15.1** (Box 1/5)

This panel finds, **without simulating**, the chains of dependences that go from one iteration to the next. One row for each chain: that of sum and that of i.

**C15.2** (Box 2/5)

The chain of dependences of sum: instructions **3 → 5**, the two additions. 2 + 2 = **4 cycles** per iteration, the time of Base.

**C15.3** (Box 3/5)

A click on the row draws its chain of dependences.

**C15.4** (Box 4/5)

The **dependence graph**: a box for each iteration, and the chain of dependences in red, from one iteration to the next. In the program panel, each instruction of the chain marks the sum that it reads (red) and the one that it writes (blue).

**C15.5** (Box 5/5)

Now you: click the row of **i** and look at its chain of dependences in the graph.

---

## Card 16 — The options of the dependence graph

*id: `bounds-more` · step*

**Latencies** shows the latency of each instruction and of each chain of dependences; **Non-cyclic nodes**, the instructions out of the cyclic chains of dependences. With 2 iterations, only the chains of sum and of i join one iteration to the next.

**C16.1** (Box 1/8)

**Dependence graph** opens the graph of Base, with 1 iteration.

**C16.2** (Box 2/8)

Only the instructions of the chains of dependences between iterations are shown: that of sum and that of i. The arrow at the left brings the value of the previous iteration, and the one at the right takes the result to the next one.

**C16.3** (Box 3/8)

Now, **Latencies**.

**C16.4** (Box 4/8)

Each instruction shows its latency in brackets: (2) in sum = sum + tmp. At the right, the latency of each chain of dependences, the sum of the latencies of its instructions: that of sum, 2 + 2 = 4 cycles per iteration.

**C16.5** (Box 5/8)

Now, **Non-cyclic nodes**.

**C16.6** (Box 6/8)

The loads, the comparison and the branch appear: they are out of the cyclic chains of dependences.

**C16.7** (Box 7/8)

Now, **2 iterations**.

**C16.8** (Box 8/8)

From one iteration to the next only the arrows of sum and of i cross. The loads of the second iteration only wait for i, which is ready soon: they can start before the first iteration ends.

---

## Card 17 — The rule

*id: `rule` · step*

**Cycles per operation = latency of the longest chain of dependences between iterations DIVIDED BY operations per iteration**

| Base: | (2 + 2) ÷ 1 | = 4 cycles |
|---|---|---|
| V1: | 2 ÷ 1 | = 2 cycles |
| V2: | (2 + 2 + 2 + 2) ÷ 2 | = 4 cycles |

You can now explain the time of these three loops without simulating them. The next part checks it with one that you have not seen.

---

## Card 18 — What you have learned

*id: `recap-4` · step*

> Now you can explain the time of a loop without simulating it: find the longest chain of dependences that crosses the iterations, and add up its latencies.

**The critical path**: backwards from the end, to the instruction that gave the last data; with several chains, the longest decides, and what is off that chain costs no time.

**Improve the performance**: by shortening the chain of dependences, as V1 does by taking one addition out of it, while V2 saves instructions off the chain and does not improve.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. Several chains.** What happens when there are several chains of dependences, or slow instructions off the longest one?

**2. Improve the performance.** How is the performance of a loop improved, and why does V1 take half the time of Base and V2 does not?

**Conclusions:**

1. **The pace of the iterations is set by the critical path of the execution; with resources to spare, it follows the longest chain of dependences that goes from one iteration to the next.** It is found by going backwards from the end, to whoever gave the last data. With several chains, the longest decides (the one of sum, not the one of i). What is off it costs nothing, even if it is slow: with loads of 20 cycles, the loop still takes 4.

2. **To speed up a loop, the chain must be shortened**: cycles per operation = latency of the chain ÷ operations per iteration. This explains the paradox: V1 takes one addition out of the chain and takes half the time; V2 saves instructions, but all of them off the chain, and takes the same time.

---

## Question 19 — A new loop: V3

*id: `v3-predict` · question · numbers*

V3 does 2 operations in each iteration:

`sum = sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`

**How many cycles per operation will it take?**

*Prediction only (checked in the next card)*

**1. V3** — Right answer: 1 cycles/alg oper (tolerance 0.1)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 20 — V3, simulated

*id: `v3-check` · step*

Your prediction: `{{answerCheck.v3-predict.0}}` cycles per operation. The simulator: **`{{cyclesPerAlgOp}}`**.

Each iteration has four additions, but only the last one, sum = sum + a, needs the previous sum: **2 cycles of the chain of dependences ÷ 2 operations = 1**.

1. If you said 4, you counted the four additions, as in V2: three of them do not need sum.

1. If you said 2, you forgot that each iteration does 2 operations.

The unrolling of V2, alone, gained nothing; the brackets of V1 gained half. Both ideas together: **a quarter of the time of Base**.

Check it in the **Static Analysis** panel: the chain of sum, 2 cycles.

---

## Question 21 — And if we go on?

*id: `q-limit` · question · single*

With 100 operations per iteration, and 1 addition in the longest chain of dependences, the rule gives **0.02 cycles per operation**.

**What would the processor need?**

- **To start 100 loads every cycle** — *✅ Right*
  - Yes: 200 loads every 2 cycles. No processor has so much execution capacity: our "resources to spare" was an assumption, and here it breaks. What happens then? It is the question of **Lesson 3**.
- **A faster float addition, of 1 cycle instead of 2** — *❌ Wrong*
  - The 0.02 is already with the addition of 2 cycles: the chain of dependences is not the problem.
- **Faster loads, so that the addition does not wait** — *❌ Wrong*
  - You saw that with loads of 20 cycles the loop took the same time.
- **Nothing: the rule always holds** — *❌ Wrong*
  - It holds if no instruction waits for a free place. How many loads would execute every 2 cycles?

**Hint:** An iteration of 100 operations should take 2 cycles. How many loads does it have?

**Show me:** Each operation loads V[i] and W[i]: 200 loads in each iteration, every 2 cycles.

---

## Card 22 — What you can do now

*id: `summary` · step*

1. **Find the chain of dependences that sets the time of a loop**, and tell what is worth improving: a faster addition halves the time of Base; loads 5 times slower do not change it.

1. **Predict the time of a loop from its dependences.** For V3, new for you, you said `{{answerCheck.v3-predict.0}}`; the simulator, 1.01.

All with resources to spare. **In Lesson 3**: what happens when there is not room for all of them?

Before you read the conclusions of the lesson, **write your own**: the **3 most important ideas** that you think you have learned in the whole lesson, one sentence for each one.

**Conclusions:**

1. **Counting instructions does not explain the time**: the processor executes each instruction as soon as it has its data, out of order, and so it overlaps many instructions and many iterations. In Base, an iteration lasts 8 cycles, but each new one adds only 4.

2. **The time is set by the critical path of the execution; with resources to spare, it follows the longest chain of dependences that goes from one iteration to the next.** Cycles per operation = latency of the chain ÷ operations per iteration. What is off the chain costs nothing, even if it is slow.

3. **To speed up a loop, its chain must be shortened, not its instructions removed**: V1 shortens it and takes half the time; V2 removes other instructions and takes the same; V3 joins the two ideas and takes a quarter. And the rule holds only with resources to spare: with many operations per iteration, the resources limit.

# Castellano: Lección 2. ¿Quién marca el tiempo del bucle?

¿Qué marca el tiempo de un bucle? El **camino crítico** de la ejecución y la cadena de dependencias más larga, en un procesador con recursos de sobra.

Tres partes cortas, unos 30 minutos en total. Al final predecirás el tiempo de un bucle nuevo sin simularlo. Haz antes la Lección 1.

*Texto de la lección `L2-critical` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 2. ¿Quién marca el tiempo del bucle?

*id: `welcome` · step*

En la Lección 1 viste cuándo empieza cada instrucción. En esta, qué marca el tiempo de todo el bucle; y resuelves la paradoja de V2, que ejecuta menos instrucciones y no tarda menos.

Haz las **tres partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Hacia atrás: el camino crítico
2. La cadena que marca el tiempo
3. Tu turno: un bucle que no has visto

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — Dónde estábamos

*id: `where` · step*

En la Lección 1 viste que el procesador ejecuta cada instrucción en cuanto tiene sus datos, fuera de orden (mientras espera, celdas con un punto, ·), y que así solapa muchas instrucciones e iteraciones.

Queda una paradoja: por operación, Base y V1 ejecutan 7 instrucciones, y V2 5,5; pero V1 tarda 2 ciclos por operación, y Base y V2, 4.

Esta lección la resuelve: ¿qué marca el tiempo de un bucle?

---

## Pregunta 3 — Una iteración, y el bucle

*id: `q-pace` · question · numbers*

**(a)** ¿Cuánto dura la iteración 0, desde su primera celda **E** hasta la última celda **E** de [0,5]?

**(b)** ¿Cuántos ciclos añade la iteración 1: cuánto más tarde que la iteración 0 acaba?

**1. (a) Iteración 0** — Respuesta correcta: 8 ciclos (tolerancia 0.01)
- *Si acierta:* Sí: del ciclo 2 al ciclo 9 (la línea azul): una carga (load, 4) y dos sumas (2 + 2).
- *Si falla:* Las cargas (loads) empiezan en el ciclo 2. ¿En qué ciclo está la última celda E de [0,5]? Cuenta los dos extremos.

**2. (b) La iteración 1 añade** — Respuesta correcta: 4 ciclos (tolerancia 0.01)
- *Si acierta:* Sí: la iteración 1 se ejecuta durante 11 ciclos (la línea verde), pero 7 de ellos son los mismos que los de la iteración 0 (en naranja): solo añade **4** (la línea roja), los 4 ciclos medidos en la Lección 1. El tiempo del bucle es la **distancia** entre iteraciones, no la duración de una.
- *Si falla:* La iteración 1 acaba con la última celda E de [1,5]. Compárala con la de [0,5].

**Pista:** La cabecera del timeline da el ciclo de cada columna. Apunta a una celda para leerlo.

**Muéstrame:** La última celda E de [0,5] y la de [1,5] están en los ciclos 9 y 13.

---

## Pregunta 4 — ¿Qué es distinto en V1?

*id: `q-pace-v1` · question · single*

En Base, la iteración 0 dura 8 ciclos, y hay una iteración cada 4.

**¿Por qué V1 tarda la mitad?**

- **Las iteraciones se siguen cada 2 ciclos** — *✅ Correcta*
  - Sí: las iteraciones no son más cortas: **se solapan más**. La iteración 1 se ejecuta durante 9 ciclos (la línea verde), 7 de ellos a la vez que la iteración 0 (en naranja): solo añade **2** (la línea roja). ¿Qué impide que las de Base hagan lo mismo?
- **La iteración 0 dura la mitad, 4 ciclos, porque tiene menos esperas** — *❌ Incorrecta*
  - Mídela: de la primera celda E de sus cargas (loads) a la última celda E de [0,5].
- **Las cargas (loads) de V1 empiezan antes, y la suma no las espera** — *❌ Incorrecta*
  - Las de la iteración 0 empiezan en el ciclo 2 en los dos programas.
- **V1 ejecuta menos instrucciones en cada iteración** — *❌ Incorrecta*
  - Cuenta las filas de una iteración: 7, como en Base.

**Pista:** Toma las mismas dos medidas que en la tarjeta anterior: la duración de la iteración 0 y la distancia entre iteraciones.

**Muéstrame:** La última celda E de [0,5] y la de [1,5] están en los ciclos 9 y 11.

---

## Pregunta 5 — Desde el final, hacia atrás

*id: `q-back` · question · single*

Parte de la suma **[2,5]** y ve hacia atrás, siempre a quien le dio su **último** dato.

**¿Qué camino sale?**

- **[2,5] ← [2,3] ← [1,5] ← [1,3]: siempre la suma anterior** — *✅ Correcta*
  - Sí: una cadena de dependencias ininterrumpida, de sumas a *sum*, dos en cada iteración, que pasa de una iteración a la siguiente. Sus celdas **E** están en rojo en el timeline.
- **[2,5] ← [2,4] ← [1,6]: la carga (load), que es la más lenta** — *❌ Incorrecta*
  - La carga (load) es lenta, pero empezó mucho antes: ¿en qué ciclo acaba, y en cuál acaba [2,3]?
- **[2,5] ← [1,5] ← [0,5]: la misma suma de la iteración anterior** — *❌ Incorrecta*
  - Entre ellas hay otra suma a sum: ¿quién escribió el sum que lee [2,5]?
- **[2,5] ← [2,3] ← [2,2] ← [1,6]: una suma, una carga y el índice** — *❌ Incorrecta*
  - El primer paso es correcto. La suma [2,3] tiene dos datos: su carga (load) y el sum anterior. ¿Cuál estuvo listo el último?

**Pista:** Las flechas azules de la primera celda E muestran las dos entradas de una suma. Busca la que acaba justo en el ciclo anterior.

**Muéstrame:** [2,5] empieza en el ciclo 16. La carga (load) [2,4] acabó en el ciclo 7; la suma [2,3], en el 15.

---

## Pregunta 6 — Hacia atrás, con el teclado

*id: `walk-sum` · question · numbers*

Haz clic en la última celda **E** de **[2,5]**, la última *sum = sum + tmp*, para fijarla. Después pulsa **Mayús+Intro** una y otra vez: el cursor retrocede celda a celda y, desde la primera celda **E**, va a la celda **W** de la instrucción que dio la última entrada, hasta el principio.

**¿Cuántas sumas *sum = sum + tmp* hay en el camino, [2,5] incluida? ¿Y cuántas instrucciones de otro tipo?**

**1. (a) Sumas** — Respuesta correcta: 6  (tolerancia 0.01)
- *Si acierta:* Sí: [2,5], [2,3], [1,5], [1,3], [0,5] y [0,3]: dos en cada iteración.
- *Si falla:* Cuenta las filas sum = sum + tmp que visita el cursor, de [2,5] a la iteración 0.

**2. (b) Otras instrucciones** — Respuesta correcta: 2  (tolerancia 0.01)
- *Si acierta:* Sí: la carga (load) [0,2] e i = 0, al principio. Todo el resto del camino son sumas.
- *Si falla:* Mira el principio del camino, después de [0,3]: ¿qué instrucciones visita el cursor?

**Pista:** Si el cursor no se mueve, vuelve a hacer clic en la celda: las teclas actúan sobre la celda fijada.

---

## Pregunta 7 — Otro camino hacia atrás

*id: `walk-load` · question · single*

Ahora haz lo mismo desde la última celda **E** de **[2,4]** *tmp = W[i]*, la última carga (load) del timeline.

**¿Qué instrucción aparece más veces en este camino?**

- **i = i + 1** — *✅ Correcta*
  - Sí: [2,4] necesita el i de [1,6], que necesita el de [0,6]: otra cadena de dependencias, la de i, que también cruza las iteraciones, pero con 1 ciclo por iteración, frente a los 4 de la cadena de sum.
- **tmp = W[i]** — *❌ Incorrecta*
  - Solo hay una: [2,4]. ¿Qué instrucción le da su i?
- **sum = sum + tmp** — *❌ Incorrecta*
  - Una carga (load) no lee sum: ¿qué dato necesita?
- **i = 0** — *❌ Incorrecta*
  - Aparece una vez, al principio. ¿Qué instrucciones visita el cursor antes?

**Pista:** Una carga (load) solo necesita el índice i: ¿quién escribe i?

---

## Tarjeta 8 — El camino crítico

*id: `critical` · step*

El timeline marca en rojo lo que acabas de hacer: desde la última instrucción, hacia atrás, a quién esperaba cada una. Es el **camino crítico** de la ejecución real del programa, y sus sumas son las de tu cadena de dependencias (el camino más largo).

Todo lo que está fuera del camino rojo había acabado antes de que alguien lo necesitara.

---

## Tarjeta 9 — Lo que has aprendido

*id: `recap-crit` · step*

> Ahora sabes encontrar el camino crítico de un bucle: hacia atrás desde el final.

**Ritmo, no duración**: las iteraciones se solapan; lo que cuenta es cuántos ciclos añade cada nueva iteración.

**El camino crítico**: hacia atrás desde el final, a la instrucción que dio el último dato; sus sumas son las de la cadena de dependencias de sum.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Ritmo, no duración.** ¿Por qué lo que dura una iteración no da el tiempo del bucle?

**2. El camino crítico.** ¿Cómo se encuentra en un timeline, y qué tiene que ver con la cadena de dependencias de sum?

**Conclusiones:**

1. **El tiempo del bucle lo marca el ritmo con que se siguen las iteraciones**, no lo que dura cada una, porque se solapan. En Base una iteración dura 8 ciclos, pero cada nueva solo añade 4; en V1, 2.

2. **El camino crítico se encuentra hacia atrás desde el final**, siempre a la instrucción que dio el último dato. En Base pasa por las sumas *sum = sum + tmp*: 2 + 2 ciclos por iteración, la cadena de dependencias de sum.

---

## Tarjeta 10 — Predice: unas cargas mucho más lentas

*id: `slow-loads` · step*

Una iteración de Base tarda 4 ciclos. Ahora cada **carga (load)** tardará **20 ciclos en lugar de 4**.

**¿Cuánto tardará una iteración?**

**Opciones:**

- Casi lo mismo: 4 ciclos → ✓ ¡Bien visto!
- Unas 5 veces más: 20 ciclos → ✗ ¡Sorpresa!
- Unos 36 ciclos: 4 + 2 × 16 → ✗ ¡Sorpresa!

**Después de responder:**

**`{{cyclesPerAlgOp}}` ciclos**: cargas (loads) 5 veces más lentas, y el bucle ni lo nota. Solo la primera iteración las espera; las demás se cargan por adelantado, mientras avanza la cadena de dependencias de sum.

**Después de responder:**

*Recuadro 1/4:* La tabla del programa muestra ahora, con una barra en cada instrucción, su parte del camino crítico (el porcentaje, en su tooltip): las cargas (loads), las más lentas, tienen prácticamente un 0 %; las dos sumas, un 50 % cada una.

*Recuadro 2/4:* ¿Por qué? En el timeline, el camino crítico está en rojo. La primera carga (load), [0,2], está en él: la primera suma espera sus 20 ciclos.

*Recuadro 3/4:* Las otras cargas (loads) se ejecutan **a la vez** que la primera: cuando las sumas necesitan sus datos, hace tiempo que acabaron. No están en el camino crítico.

*Recuadro 4/4:* A partir de ahí, el camino crítico sigue la cadena de dependencias de sum.

**2 + 2 ciclos por iteración**: los mismos 4 ciclos que con cargas (loads) de 4 ciclos.

---

## Tarjeta 11 — Predice: una suma más rápida

*id: `fast-add` · step*

Las cargas (loads) vuelven a tardar 4 ciclos. Cada **suma de floats** tardará **1 ciclo en lugar de 2**.

**¿Cuánto tardará una iteración?**

**Opciones:**

- Lo mismo: 4 ciclos → ✗ ¡Sorpresa!
- 3 ciclos → ✗ ¡Sorpresa!
- 2 ciclos → ✓ ¡Bien visto!

**Después de responder:**

**`{{cyclesPerAlgOp}}` ciclos, la mitad**: la cadena de dependencias más larga tiene 2 sumas en cada iteración, y las dos son ahora 1 ciclo más rápidas.

Ahorrar 1 ciclo en la cadena vale más que 16 fuera de ella. **Primero encuentra la cadena de dependencias más larga; después decide qué mejorar.**

---

## Pregunta 12 — De vuelta a la paradoja

*id: `q-chain` · question · numbers*

|  | Código C | Instrucciones | Ciclos |
|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5,5 | 4 |

**¿Cuántas sumas tiene la cadena de dependencias de *sum*, por operación?**

(Una iteración de V2 hace 2 operaciones.)

**1. Base** — Respuesta correcta: 2 sumas (tolerancia 0.01)
- *Si acierta:* Sí: V[i] y W[i] se suman a sum una detrás de otra.
- *Si falla:* C suma de izquierda a derecha: (sum + V[i]) + W[i]. ¿Cuántas de esas sumas necesitan el sum anterior?

**2. V1** — Respuesta correcta: 1 sumas (tolerancia 0.01)
- *Si acierta:* Sí: V[i] + W[i] no necesita sum: se calcula por adelantado, fuera de la cadena de dependencias de sum.
- *Si falla:* Tiene dos sumas, pero ¿necesita V[i] + W[i] el sum anterior?

**3. V2** — Respuesta correcta: 2 sumas (tolerancia 0.01)
- *Si acierta:* Sí: 4 sumas en la cadena de dependencias de sum en cada iteración, y 2 operaciones: 4 ÷ 2 = 2, como en Base.
- *Si falla:* Cuenta las sumas de una iteración que necesitan el sum anterior, y divide por sus 2 operaciones.

**Pista:** Una suma está en la cadena de dependencias de sum si necesita el sum de la suma anterior. Los paréntesis dicen qué se suma primero.

**Muéstrame:** En el panel Programa, las sumas de la cadena de dependencias son las instrucciones que leen *sum* y escriben *sum*. Selecciona cada programa y cuéntalas.

---

## Tarjeta 13 — La paradoja, resuelta

*id: `solved` · step*

|  | Código C | Instrucciones | Ciclos | Sumas en la cadena de dependencias (sum) |
|---|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 | **2** |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 | **1** |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5,5 | 4 | **2** |

**La columna nueva, por los 2 ciclos de una suma, da exactamente el tiempo**: 2 × 2, 1 × 2, 2 × 2. Las instrucciones, no.

En la Lección 1 viste que V1 tarda menos que Base, y V2 lo mismo. Ahora sabes por qué:

1. V1 **saca** una suma de la cadena de dependencias de sum;

1. V2 ahorra instrucciones, pero todas de fuera de la cadena.

---

## Pregunta 14 — Otra cadena de dependencias

*id: `q-other-chain` · question · single*

Base tiene otra cadena de dependencias: **i = i + 1**, 1 ciclo por iteración.

**¿Por qué no aparece en el tiempo del bucle?**

- **Es más corta que la de sum, y avanza a la vez** — *✅ Correcta*
  - Sí: si hay varias cadenas de dependencias, decide la más larga.
- **Sí aparece: los 4 ciclos son 1 de i y 3 de las sumas** — *❌ Incorrecta*
  - La cadena de dependencias de sum tiene dos sumas de 2 ciclos: ya da los 4.
- **No es una dependencia de verdad: el renombrado la elimina** — *❌ Incorrecta*
  - El renombrado elimina la reutilización de un nombre. Aquí el nuevo i necesita el **valor** del anterior.
- **Las instrucciones enteras no tardan nada: su latencia no cuenta** — *❌ Incorrecta*
  - Tardan 1 ciclo: mira la columna Latencia.

**Pista:** ¿Esperan las sumas a sum a i = i + 1? ¿Avanzan las dos cadenas de dependencias una detrás de otra, o a la vez?

**Muéstrame:** Mira en el timeline las filas i = i + 1 de las dos iteraciones: avanzan 1 ciclo por iteración, muy por delante de las sumas.

---

## Tarjeta 15 — Las cadenas de dependencias, sin simular

*id: `chains-panel` · step*

Cada fila es una cadena de dependencias entre iteraciones: la de sum, **4 ciclos**, y la de i, **1 ciclo**. La marca **max** señala la más larga: la que marca el tiempo.

Un clic en una fila muestra su cadena; un segundo clic, otra vez todo el grafo.

**C15.1** (Recuadro 1/5)

Este panel busca, **sin simular**, las cadenas de dependencias que pasan de una iteración a la siguiente. Una fila por cadena: la de sum y la de i.

**C15.2** (Recuadro 2/5)

La cadena de dependencias de sum: instrucciones **3 → 5**, las dos sumas. 2 + 2 = **4 ciclos** por iteración, el tiempo de Base.

**C15.3** (Recuadro 3/5)

Un clic en la fila dibuja su cadena de dependencias.

**C15.4** (Recuadro 4/5)

El **grafo de dependencias**: una caja por iteración, y la cadena de dependencias en rojo, de una iteración a la siguiente. En el panel del programa, cada instrucción de la cadena marca el sum que lee (rojo) y el que escribe (azul).

**C15.5** (Recuadro 5/5)

Ahora tú: haz clic en la fila de **i** y mira su cadena de dependencias en el grafo.

---

## Tarjeta 16 — Las opciones del grafo de dependencias

*id: `bounds-more` · step*

**Latencias** muestra la latencia de cada instrucción y de cada cadena de dependencias; **Nodos no cíclicos**, las instrucciones fuera de las cadenas cíclicas de dependencias. Con 2 iteraciones, solo las cadenas de sum y de i unen una iteración con la siguiente.

**C16.1** (Recuadro 1/8)

**Grafo de dependencias** abre el grafo de Base, con 1 iteración.

**C16.2** (Recuadro 2/8)

Solo aparecen las instrucciones de las cadenas de dependencias entre iteraciones: la de sum y la de i. La flecha de la izquierda trae el valor de la iteración anterior, y la de la derecha lleva el resultado a la siguiente.

**C16.3** (Recuadro 3/8)

Ahora, **Latencias**.

**C16.4** (Recuadro 4/8)

Cada instrucción muestra su latencia entre paréntesis: (2) en sum = sum + tmp. A la derecha, la latencia de cada cadena de dependencias, la suma de las latencias de sus instrucciones: la de sum, 2 + 2 = 4 ciclos por iteración.

**C16.5** (Recuadro 5/8)

Ahora, **Nodos no cíclicos**.

**C16.6** (Recuadro 6/8)

Aparecen las cargas (loads), la comparación y el salto: están fuera de las cadenas cíclicas de dependencias.

**C16.7** (Recuadro 7/8)

Ahora, **2 iteraciones**.

**C16.8** (Recuadro 8/8)

De una iteración a la siguiente solo cruzan las flechas de sum y de i. Las cargas (loads) de la segunda iteración solo esperan a i, que está listo pronto: pueden empezar antes de que acabe la primera iteración.

---

## Tarjeta 17 — La regla

*id: `rule` · step*

**Ciclos por operación = latencia de la cadena de dependencias más larga entre iteraciones DIVIDIDO POR operaciones por iteración**

| Base: | (2 + 2) ÷ 1 | = 4 ciclos |
|---|---|---|
| V1: | 2 ÷ 1 | = 2 ciclos |
| V2: | (2 + 2 + 2 + 2) ÷ 2 | = 4 ciclos |

Ya sabes explicar el tiempo de estos tres bucles sin simularlos. La parte siguiente lo comprueba con uno que no has visto.

---

## Tarjeta 18 — Lo que has aprendido

*id: `recap-4` · step*

> Ahora sabes explicar el tiempo de un bucle sin simularlo: busca la cadena de dependencias más larga que cruza las iteraciones y suma sus latencias.

**El camino crítico**: hacia atrás desde el final, a la instrucción que dio el último dato; si hay varias cadenas, decide la más larga, y lo que está fuera de esta cadena no cuesta tiempo.

**Mejorar el rendimiento**: acortando la cadena de dependencias, como hace V1 sacando fuera una suma, mientras que V2 ahorra instrucciones de fuera de la cadena y no mejora.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Varias cadenas.** ¿Qué pasa si hay varias cadenas de dependencias, o instrucciones lentas fuera de la más larga?

**2. Mejorar el rendimiento.** ¿Cómo se mejora el rendimiento de un bucle, y por qué V1 tarda la mitad que Base y V2 no?

**Conclusiones:**

1. **El ritmo de las iteraciones lo marca el camino crítico de la ejecución; con recursos de sobra, sigue la cadena de dependencias más larga que pasa de una iteración a la siguiente.** Se encuentra yendo hacia atrás desde el final, a quien dio el último dato. Si hay varias cadenas, decide la más larga (la de sum, no la de i). Lo que está fuera no cuesta nada, aunque sea lento: con cargas (loads) de 20 ciclos, el bucle sigue en 4.

2. **Para acelerar un bucle hay que acortar la cadena**: ciclos por operación = latencia de la cadena ÷ operaciones por iteración. Esto explica la paradoja: V1 saca una suma de la cadena y tarda la mitad; V2 ahorra instrucciones, pero todas de fuera de la cadena, y tarda lo mismo.

---

## Pregunta 19 — Un bucle nuevo: V3

*id: `v3-predict` · question · numbers*

V3 hace 2 operaciones en cada iteración:

`sum = sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`

**¿Cuántos ciclos por operación tardará?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. V3** — Respuesta correcta: 1 ciclos/oper. alg. (tolerancia 0.1)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 20 — V3, simulado

*id: `v3-check` · step*

Tu predicción: `{{answerCheck.v3-predict.0}}` ciclos por operación. El simulador: **`{{cyclesPerAlgOp}}`**.

Cada iteración tiene cuatro sumas, pero solo la última, sum = sum + a, necesita el sum anterior: **2 ciclos de la cadena de dependencias ÷ 2 operaciones = 1**.

1. Si dijiste 4, contaste las cuatro sumas, como en V2: tres de ellas no necesitan sum.

1. Si dijiste 2, olvidaste que cada iteración hace 2 operaciones.

El desenrollado de V2, solo, no ganaba nada; los paréntesis de V1 ganaban la mitad. Las dos ideas juntas: **la cuarta parte del tiempo de Base**.

Compruébalo en el panel de **Análisis estático**: la cadena de sum, 2 ciclos.

---

## Pregunta 21 — ¿Y si seguimos?

*id: `q-limit` · question · single*

Con 100 operaciones por iteración, y 1 suma en la cadena de dependencias más larga, la regla da **0,02 ciclos por operación**.

**¿Qué necesitaría el procesador?**

- **Empezar 100 cargas (loads) en cada ciclo** — *✅ Correcta*
  - Sí: 200 cargas (loads) cada 2 ciclos. Ningún procesador tiene tanta capacidad de ejecución: los «recursos de sobra» eran una suposición, y aquí se rompe. ¿Qué pasa entonces? Es la pregunta de la **Lección 3**.
- **Una suma de floats más rápida, de 1 ciclo en vez de 2** — *❌ Incorrecta*
  - El 0,02 ya es con la suma de 2 ciclos: la cadena de dependencias no es el problema.
- **Unas cargas más rápidas, para que la suma no espere** — *❌ Incorrecta*
  - Ya viste que con cargas (loads) de 20 ciclos el bucle tardaba lo mismo.
- **Nada: la regla se cumple siempre** — *❌ Incorrecta*
  - Se cumple si ninguna instrucción espera a que haya sitio. ¿Cuántas cargas (loads) habría que ejecutar cada 2 ciclos?

**Pista:** Una iteración de 100 operaciones debería tardar 2 ciclos. ¿Cuántas cargas (loads) tiene?

**Muéstrame:** Cada operación carga V[i] y W[i]: 200 cargas (loads) en cada iteración, cada 2 ciclos.

---

## Tarjeta 22 — Lo que ya sabes hacer

*id: `summary` · step*

1. **Encontrar la cadena de dependencias que marca el tiempo de un bucle**, y decir qué vale la pena mejorar: una suma más rápida reduce a la mitad el tiempo de Base; unas cargas (loads) 5 veces más lentas no lo cambian.

1. **Predecir el tiempo de un bucle por sus dependencias.** Para V3, nuevo para ti, dijiste `{{answerCheck.v3-predict.0}}`; el simulador, 1,01.

Todo, con recursos de sobra. **En la Lección 3**: ¿qué pasa cuando no hay sitio para todas?

Antes de leer las conclusiones de la lección, **escribe las tuyas**: las **3 ideas más importantes** que crees haber aprendido en toda la lección, una frase para cada una.

**Conclusiones:**

1. **Contar instrucciones no explica el tiempo**: el procesador ejecuta cada instrucción en cuanto tiene sus datos, fuera de orden, y así solapa muchas instrucciones e iteraciones. En Base, una iteración dura 8 ciclos, pero cada nueva solo añade 4.

2. **El tiempo lo marca el camino crítico de la ejecución; con recursos de sobra, sigue la cadena de dependencias más larga que pasa de una iteración a la siguiente.** Ciclos por operación = latencia de la cadena ÷ operaciones por iteración. Lo que está fuera no cuesta nada, aunque sea lento.

3. **Para acelerar un bucle hay que acortar su cadena, no quitarle instrucciones**: V1 la acorta y tarda la mitad; V2 quita otras instrucciones y tarda lo mismo; V3 junta las dos ideas y tarda la cuarta parte. Y la regla solo vale con recursos de sobra: con muchas operaciones por iteración, limitan los recursos.

# Català: Lliçó 2. Qui marca el temps del bucle?

Què marca el temps d'un bucle? El **camí crític** de l'execució i la cadena de dependències més llarga, en un processador amb recursos de sobres.

Tres parts curtes, uns 30 minuts en total. Al final prediràs el temps d'un bucle nou sense simular-lo. Fes abans la Lliçó 1.

*Text de la lliçó `L2-critical` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 2. Qui marca el temps del bucle?

*id: `welcome` · step*

A la Lliçó 1 vas veure quan comença cada instrucció. En aquesta, què marca el temps de tot el bucle; i resols la paradoxa de V2, que executa menys instruccions i no triga menys.

Fes les **tres parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Cap enrere: el camí crític
2. La cadena que marca el temps
3. El teu torn: un bucle que no has vist

Final: El que ja saps fer

---

## Targeta 2 — On érem

*id: `where` · step*

A la Lliçó 1 vas veure que el processador executa cada instrucció tan bon punt té les seves dades, fora d'ordre (mentre espera, cel·les amb un punt, ·), i que així solapa moltes instruccions i iteracions.

Queda una paradoxa: per operació, Base i V1 executen 7 instruccions, i V2 5,5; però V1 triga 2 cicles per operació, i Base i V2, 4.

Aquesta lliçó la resol: què marca el temps d'un bucle?

---

## Pregunta 3 — Una iteració, i el bucle

*id: `q-pace` · question · numbers*

**(a)** Quant dura la iteració 0, des de la seva primera cel·la **E** fins a l'última cel·la **E** de [0,5]?

**(b)** Quants cicles afegeix la iteració 1: quant més tard que la iteració 0 acaba?

**1. (a) Iteració 0** — Resposta correcta: 8 cicles (tolerància 0.01)
- *Si encerta:* Sí: del cicle 2 al cicle 9 (la línia blava): una càrrega (load, 4) i dues sumes (2 + 2).
- *Si falla:* Les càrregues (loads) comencen al cicle 2. En quin cicle hi ha l'última cel·la E de [0,5]? Compta tots dos extrems.

**2. (b) La iteració 1 afegeix** — Resposta correcta: 4 cicles (tolerància 0.01)
- *Si encerta:* Sí: la iteració 1 s'executa durant 11 cicles (la línia verda), però 7 d'ells són els mateixos que els de la iteració 0 (en taronja): només n'afegeix **4** (la línia vermella), els 4 cicles mesurats a la Lliçó 1. El temps del bucle és la **distància** entre iteracions, no la durada d'una.
- *Si falla:* La iteració 1 acaba amb l'última cel·la E de [1,5]. Compara-la amb la de [0,5].

**Pista:** La capçalera del timeline dona el cicle de cada columna. Apunta a una cel·la per llegir-lo.

**Mostra-m'ho:** L'última cel·la E de [0,5] i la de [1,5] són als cicles 9 i 13.

---

## Pregunta 4 — Què és diferent a V1?

*id: `q-pace-v1` · question · single*

A Base, la iteració 0 dura 8 cicles, i hi ha una iteració cada 4.

**Per què V1 triga la meitat?**

- **Les iteracions se segueixen cada 2 cicles** — *✅ Correcta*
  - Sí: les iteracions no són més curtes: **se solapen més**. La iteració 1 s'executa durant 9 cicles (la línia verda), 7 d'ells alhora que la iteració 0 (en taronja): només n'afegeix **2** (la línia vermella). Què impedeix que les de Base facin el mateix?
- **La iteració 0 dura la meitat, 4 cicles, perquè té menys esperes** — *❌ Incorrecta*
  - Mesura-la: de la primera cel·la E de les seves càrregues (loads) a l'última cel·la E de [0,5].
- **Les càrregues (loads) de V1 comencen abans, i la suma no les espera** — *❌ Incorrecta*
  - Les de la iteració 0 comencen al cicle 2 a tots dos programes.
- **V1 executa menys instruccions a cada iteració** — *❌ Incorrecta*
  - Compta les files d'una iteració: 7, com a Base.

**Pista:** Pren les mateixes dues mesures que a la targeta anterior: la durada de la iteració 0 i la distància entre iteracions.

**Mostra-m'ho:** L'última cel·la E de [0,5] i la de [1,5] són als cicles 9 i 11.

---

## Pregunta 5 — Des del final, cap enrere

*id: `q-back` · question · single*

Parteix de la suma **[2,5]** i ves cap enrere, sempre a qui li va donar l'**última** dada.

**Quin camí surt?**

- **[2,5] ← [2,3] ← [1,5] ← [1,3]: sempre la suma anterior** — *✅ Correcta*
  - Sí: una cadena de dependències ininterrompuda, de sumes a *sum*, dues a cada iteració, que passa d'una iteració a la següent. Les seves cel·les **E** són en vermell al timeline.
- **[2,5] ← [2,4] ← [1,6]: la càrrega (load), que és la més lenta** — *❌ Incorrecta*
  - La càrrega (load) és lenta, però va començar molt abans: en quin cicle acaba, i en quin acaba [2,3]?
- **[2,5] ← [1,5] ← [0,5]: la mateixa suma de la iteració anterior** — *❌ Incorrecta*
  - Entre elles hi ha una altra suma a sum: qui va escriure el sum que llegeix [2,5]?
- **[2,5] ← [2,3] ← [2,2] ← [1,6]: una suma, una càrrega i l'índex** — *❌ Incorrecta*
  - El primer pas és correcte. La suma [2,3] té dues dades: la seva càrrega (load) i el sum anterior. Quina va estar llesta l'última?

**Pista:** Les fletxes blaves de la primera cel·la E mostren les dues entrades d'una suma. Busca la que acaba just al cicle anterior.

**Mostra-m'ho:** [2,5] comença al cicle 16. La càrrega (load) [2,4] va acabar al cicle 7; la suma [2,3], al 15.

---

## Pregunta 6 — Cap enrere, amb el teclat

*id: `walk-sum` · question · numbers*

Fes clic a l'última cel·la **E** de **[2,5]**, l'última *sum = sum + tmp*, per fixar-la. Després prem **Maj+Retorn** un cop i un altre: el cursor retrocedeix cel·la a cel·la i, des de la primera cel·la **E**, va a la cel·la **W** de la instrucció que va donar l'última entrada, fins al principi.

**Quantes sumes *sum = sum + tmp* hi ha al camí, [2,5] inclosa? I quantes instruccions d'un altre tipus?**

**1. (a) Sumes** — Resposta correcta: 6  (tolerància 0.01)
- *Si encerta:* Sí: [2,5], [2,3], [1,5], [1,3], [0,5] i [0,3]: dues a cada iteració.
- *Si falla:* Compta les files sum = sum + tmp que visita el cursor, de [2,5] a la iteració 0.

**2. (b) Altres instruccions** — Resposta correcta: 2  (tolerància 0.01)
- *Si encerta:* Sí: la càrrega (load) [0,2] i i = 0, al principi. Tota la resta del camí són sumes.
- *Si falla:* Mira el principi del camí, després de [0,3]: quines instruccions visita el cursor?

**Pista:** Si el cursor no es mou, torna a fer clic a la cel·la: les tecles actuen sobre la cel·la fixada.

---

## Pregunta 7 — Un altre camí enrere

*id: `walk-load` · question · single*

Ara fes el mateix des de l'última cel·la **E** de **[2,4]** *tmp = W[i]*, l'última càrrega (load) del timeline.

**Quina instrucció apareix més vegades en aquest camí?**

- **i = i + 1** — *✅ Correcta*
  - Sí: [2,4] necessita la i de [1,6], que necessita la de [0,6]: una altra cadena de dependències, la de i, que també travessa les iteracions, però amb 1 cicle per iteració, davant dels 4 de la cadena de sum.
- **tmp = W[i]** — *❌ Incorrecta*
  - Només n'hi ha una: [2,4]. Quina instrucció li dona la seva i?
- **sum = sum + tmp** — *❌ Incorrecta*
  - Una càrrega (load) no llegeix sum: quina dada necessita?
- **i = 0** — *❌ Incorrecta*
  - Apareix un cop, al principi. Quines instruccions visita el cursor abans?

**Pista:** Una càrrega (load) només necessita l'índex i: qui escriu i?

---

## Targeta 8 — El camí crític

*id: `critical` · step*

El timeline marca en vermell el que acabes de fer: des de l'última instrucció, cap enrere, qui esperava cadascuna. És el **camí crític** de l'execució real del programa, i les seves sumes són les de la teva cadena de dependències (el camí més llarg).

Tot el que és fora del camí vermell havia acabat abans que ningú ho necessités.

---

## Targeta 9 — El que has après

*id: `recap-crit` · step*

> Ara saps trobar el camí crític d'un bucle: cap enrere des del final.

**Ritme, no durada**: les iteracions se solapen; el que compta és quants cicles afegeix cada nova iteració.

**El camí crític**: cap enrere des del final, a la instrucció que va donar l'última dada; les seves sumes són les de la cadena de dependències de sum.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Ritme, no durada.** Per què el que dura una iteració no dona el temps del bucle?

**2. El camí crític.** Com es troba en un timeline, i què hi té a veure la cadena de dependències de sum?

**Conclusions:**

1. **El temps del bucle el marca el ritme amb què se segueixen les iteracions**, no el que dura cadascuna, perquè se solapen. A Base una iteració dura 8 cicles, però cada nova només n'afegeix 4; a V1, 2.

2. **El camí crític es troba cap enrere des del final**, sempre a la instrucció que va donar l'última dada. A Base passa per les sumes *sum = sum + tmp*: 2 + 2 cicles per iteració, la cadena de dependències de sum.

---

## Targeta 10 — Prediu: unes càrregues molt més lentes

*id: `slow-loads` · step*

Una iteració de Base triga 4 cicles. Ara cada **càrrega (load)** trigarà **20 cicles en lloc de 4**.

**Quant trigarà una iteració?**

**Opcions:**

- Gairebé el mateix: 4 cicles → ✓ Ben vist!
- Unes 5 vegades més: 20 cicles → ✗ Sorpresa!
- Uns 36 cicles: 4 + 2 × 16 → ✗ Sorpresa!

**Després de respondre:**

**`{{cyclesPerAlgOp}}` cicles**: càrregues (loads) 5 vegades més lentes, i el bucle ni se n'adona. Només la primera iteració les espera; les altres es carreguen per endavant, mentre avança la cadena de dependències de sum.

**Després de respondre:**

*Requadre 1/4:* La taula del programa mostra ara, amb una barra a cada instrucció, la seva part del camí crític (el percentatge, al seu tooltip): les càrregues (loads), les més lentes, tenen pràcticament un 0 %; les dues sumes, un 50 % cadascuna.

*Requadre 2/4:* Per què? Al timeline, el camí crític és en vermell. La primera càrrega (load), [0,2], hi és: la primera suma espera els seus 20 cicles.

*Requadre 3/4:* Les altres càrregues (loads) s'executen **alhora** que la primera: quan les sumes necessiten les seves dades, fa temps que van acabar. No són al camí crític.

*Requadre 4/4:* A partir d'aquí, el camí crític segueix la cadena de dependències de sum.

**2 + 2 cicles per iteració**: els mateixos 4 cicles que amb càrregues (loads) de 4 cicles.

---

## Targeta 11 — Prediu: una suma més ràpida

*id: `fast-add` · step*

Les càrregues (loads) tornen a trigar 4 cicles. Cada **suma de floats** trigarà **1 cicle en lloc de 2**.

**Quant trigarà una iteració?**

**Opcions:**

- El mateix: 4 cicles → ✗ Sorpresa!
- 3 cicles → ✗ Sorpresa!
- 2 cicles → ✓ Ben vist!

**Després de respondre:**

**`{{cyclesPerAlgOp}}` cicles, la meitat**: la cadena de dependències més llarga té 2 sumes a cada iteració, i totes dues són ara 1 cicle més ràpides.

Estalviar 1 cicle a la cadena val més que 16 fora d'ella. **Primer troba la cadena de dependències més llarga; després decideix què cal millorar.**

---

## Pregunta 12 — De tornada a la paradoxa

*id: `q-chain` · question · numbers*

|  | Codi C | Instruccions | Cicles |
|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5,5 | 4 |

**Quantes sumes té la cadena de dependències de *sum*, per operació?**

(Una iteració de V2 fa 2 operacions.)

**1. Base** — Resposta correcta: 2 sumes (tolerància 0.01)
- *Si encerta:* Sí: V[i] i W[i] se sumen a sum una darrere l'altra.
- *Si falla:* C suma d'esquerra a dreta: (sum + V[i]) + W[i]. Quantes d'aquestes sumes necessiten el sum anterior?

**2. V1** — Resposta correcta: 1 sumes (tolerància 0.01)
- *Si encerta:* Sí: V[i] + W[i] no necessita sum: es calcula per endavant, fora de la cadena de dependències de sum.
- *Si falla:* Té dues sumes, però V[i] + W[i] necessita el sum anterior?

**3. V2** — Resposta correcta: 2 sumes (tolerància 0.01)
- *Si encerta:* Sí: 4 sumes a la cadena de dependències de sum a cada iteració, i 2 operacions: 4 ÷ 2 = 2, com a Base.
- *Si falla:* Compta les sumes d'una iteració que necessiten el sum anterior, i divideix per les seves 2 operacions.

**Pista:** Una suma és a la cadena de dependències de sum si necessita el sum de la suma anterior. Els parèntesis diuen què se suma primer.

**Mostra-m'ho:** Al panell Programa, les sumes de la cadena de dependències són les instruccions que llegeixen *sum* i escriuen *sum*. Selecciona cada programa i compta-les.

---

## Targeta 13 — La paradoxa, resolta

*id: `solved` · step*

|  | Codi C | Instruccions | Cicles | Sumes a la cadena de dependències (sum) |
|---|---|---|---|---|
| **Base** | sum = sum + V[i] + W[i] | 7 | 4 | **2** |
| **V1** | sum = sum + (V[i] + W[i]) | 7 | 2 | **1** |
| **V2** | sum = sum + V[i] + W[i] + V[i+1] + W[i+1] | 5,5 | 4 | **2** |

**La columna nova, pels 2 cicles d'una suma, dona exactament el temps**: 2 × 2, 1 × 2, 2 × 2. Les instruccions, no.

A la Lliçó 1 vas veure que V1 triga menys que Base, i V2 el mateix. Ara saps per què:

1. V1 **treu** una suma de la cadena de dependències de sum;

1. V2 estalvia instruccions, però totes de fora de la cadena.

---

## Pregunta 14 — Una altra cadena de dependències

*id: `q-other-chain` · question · single*

Base té una altra cadena de dependències: **i = i + 1**, 1 cicle per iteració.

**Per què no apareix en el temps del bucle?**

- **És més curta que la de sum, i avança alhora** — *✅ Correcta*
  - Sí: si hi ha diverses cadenes de dependències, decideix la més llarga.
- **Sí que hi apareix: els 4 cicles són 1 de i i 3 de les sumes** — *❌ Incorrecta*
  - La cadena de dependències de sum té dues sumes de 2 cicles: ja dona els 4.
- **No és una dependència de veritat: el reanomenament l'elimina** — *❌ Incorrecta*
  - El reanomenament elimina la reutilització d'un nom. Aquí el nou i necessita el **valor** de l'anterior.
- **Les instruccions enteres no triguen gens: la seva latència no compta** — *❌ Incorrecta*
  - Triguen 1 cicle: mira la columna Latència.

**Pista:** Esperen les sumes a sum a i = i + 1? Avancen les dues cadenes de dependències una darrere l'altra, o alhora?

**Mostra-m'ho:** Mira al timeline les files i = i + 1 de les dues iteracions: avancen 1 cicle per iteració, molt per davant de les sumes.

---

## Targeta 15 — Les cadenes de dependències, sense simular

*id: `chains-panel` · step*

Cada fila és una cadena de dependències entre iteracions: la de sum, **4 cicles**, i la d'i, **1 cicle**. La marca **max** assenyala la més llarga: la que marca el temps.

Un clic en una fila mostra la seva cadena; un segon clic, un altre cop tot el graf.

**C15.1** (Requadre 1/5)

Aquest panell busca, **sense simular**, les cadenes de dependències que passen d'una iteració a la següent. Una fila per cadena: la de sum i la d'i.

**C15.2** (Requadre 2/5)

La cadena de dependències de sum: instruccions **3 → 5**, les dues sumes. 2 + 2 = **4 cicles** per iteració, el temps de Base.

**C15.3** (Requadre 3/5)

Un clic a la fila dibuixa la seva cadena de dependències.

**C15.4** (Requadre 4/5)

El **graf de dependències**: una caixa per iteració, i la cadena de dependències en vermell, d'una iteració a la següent. Al panell del programa, cada instrucció de la cadena marca el sum que llegeix (vermell) i el que escriu (blau).

**C15.5** (Requadre 5/5)

Ara tu: fes clic a la fila d'**i** i mira la seva cadena de dependències al graf.

---

## Targeta 16 — Les opcions del graf de dependències

*id: `bounds-more` · step*

**Latències** mostra la latència de cada instrucció i de cada cadena de dependències; **Nodes no cíclics**, les instruccions fora de les cadenes cícliques de dependències. Amb 2 iteracions, només les cadenes de sum i d'i uneixen una iteració amb la següent.

**C16.1** (Requadre 1/8)

**Graf de dependències** obre el graf de Base, amb 1 iteració.

**C16.2** (Requadre 2/8)

Només hi surten les instruccions de les cadenes de dependències entre iteracions: la de sum i la d'i. La fletxa de l'esquerra porta el valor de la iteració anterior, i la de la dreta porta el resultat a la següent.

**C16.3** (Requadre 3/8)

Ara, **Latències**.

**C16.4** (Requadre 4/8)

Cada instrucció mostra la seva latència entre parèntesis: (2) a sum = sum + tmp. A la dreta, la latència de cada cadena de dependències, la suma de les latències de les seves instruccions: la de sum, 2 + 2 = 4 cicles per iteració.

**C16.5** (Requadre 5/8)

Ara, **Nodes no cíclics**.

**C16.6** (Requadre 6/8)

Hi surten les càrregues (loads), la comparació i el salt: són fora de les cadenes cícliques de dependències.

**C16.7** (Requadre 7/8)

Ara, **2 iteracions**.

**C16.8** (Requadre 8/8)

D'una iteració a la següent només hi creuen les fletxes de sum i d'i. Les càrregues (loads) de la segona iteració només esperen i, que és a punt aviat: poden començar abans que acabi la primera iteració.

---

## Targeta 17 — La regla

*id: `rule` · step*

**Cicles per operació = latència de la cadena de dependències més llarga entre iteracions DIVIDIT PER operacions per iteració**

| Base: | (2 + 2) ÷ 1 | = 4 cicles |
|---|---|---|
| V1: | 2 ÷ 1 | = 2 cicles |
| V2: | (2 + 2 + 2 + 2) ÷ 2 | = 4 cicles |

Ja saps explicar el temps d'aquests tres bucles sense simular-los. La part següent ho comprova amb un que no has vist.

---

## Targeta 18 — El que has après

*id: `recap-4` · step*

> Ara saps explicar el temps d'un bucle sense simular-lo: busca la cadena de dependències més llarga que creua les iteracions i suma'n les latències.

**El camí crític**: cap enrere des del final, a la instrucció que va donar l'última dada; si hi ha diverses cadenes, decideix la més llarga, i el que és fora d'aquesta cadena no costa temps.

**Millorar el rendiment**: escurçant la cadena de dependències, com fa V1 traient-ne una suma, mentre que V2 estalvia instruccions de fora de la cadena i no millora.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Diverses cadenes.** Què passa si hi ha diverses cadenes de dependències, o instruccions lentes fora de la més llarga?

**2. Millorar el rendiment.** Com es millora el rendiment d'un bucle, i per què V1 triga la meitat que Base i V2 no?

**Conclusions:**

1. **El ritme de les iteracions el marca el camí crític de l'execució; amb recursos de sobres, segueix la cadena de dependències més llarga que passa d'una iteració a la següent.** Es troba anant cap enrere des del final, a qui va donar l'última dada. Si hi ha diverses cadenes, decideix la més llarga (la de sum, no la d'i). El que és fora no costa res, encara que sigui lent: amb càrregues (loads) de 20 cicles, el bucle continua en 4.

2. **Per accelerar un bucle cal escurçar la cadena**: cicles per operació = latència de la cadena ÷ operacions per iteració. Això explica la paradoxa: V1 treu una suma de la cadena i triga la meitat; V2 estalvia instruccions, però totes de fora de la cadena, i triga el mateix.

---

## Pregunta 19 — Un bucle nou: V3

*id: `v3-predict` · question · numbers*

V3 fa 2 operacions a cada iteració:

`sum = sum + ((V[i] + W[i]) + (V[i+1] + W[i+1]))`

**Quants cicles per operació trigarà?**

*Només predicció (es comprova a la targeta següent)*

**1. V3** — Resposta correcta: 1 cicles/oper. alg. (tolerància 0.1)

*En desar:* Predicció desada. Tot seguit, el simulador la comprovarà.

---

## Targeta 20 — V3, simulat

*id: `v3-check` · step*

La teva predicció: `{{answerCheck.v3-predict.0}}` cicles per operació. El simulador: **`{{cyclesPerAlgOp}}`**.

Cada iteració té quatre sumes, però només l'última, sum = sum + a, necessita el sum anterior: **2 cicles de la cadena de dependències ÷ 2 operacions = 1**.

1. Si vas dir 4, vas comptar les quatre sumes, com a V2: tres d'elles no necessiten sum.

1. Si vas dir 2, vas oblidar que cada iteració fa 2 operacions.

El desenrotllament de V2, sol, no guanyava res; els parèntesis de V1 guanyaven la meitat. Les dues idees juntes: **la quarta part del temps de Base**.

Comprova-ho al panell d'**Anàlisi estàtica**: la cadena de sum, 2 cicles.

---

## Pregunta 21 — I si continuem?

*id: `q-limit` · question · single*

Amb 100 operacions per iteració, i 1 suma a la cadena de dependències més llarga, la regla dona **0,02 cicles per operació**.

**Què necessitaria el processador?**

- **Començar 100 càrregues (loads) a cada cicle** — *✅ Correcta*
  - Sí: 200 càrregues (loads) cada 2 cicles. Cap processador no té tanta capacitat d'execució: els «recursos de sobres» eren una suposició, i aquí es trenca. Què passa llavors? És la pregunta de la **Lliçó 3**.
- **Una suma de floats més ràpida, d'1 cicle en lloc de 2** — *❌ Incorrecta*
  - El 0,02 ja és amb la suma de 2 cicles: la cadena de dependències no és el problema.
- **Unes càrregues més ràpides, perquè la suma no esperi** — *❌ Incorrecta*
  - Ja vas veure que amb càrregues (loads) de 20 cicles el bucle trigava el mateix.
- **Res: la regla es compleix sempre** — *❌ Incorrecta*
  - Es compleix si cap instrucció no espera que hi hagi lloc. Quantes càrregues (loads) caldria executar cada 2 cicles?

**Pista:** Una iteració de 100 operacions hauria de trigar 2 cicles. Quantes càrregues (loads) té?

**Mostra-m'ho:** Cada operació carrega V[i] i W[i]: 200 càrregues (loads) a cada iteració, cada 2 cicles.

---

## Targeta 22 — El que ja saps fer

*id: `summary` · step*

1. **Trobar la cadena de dependències que marca el temps d'un bucle**, i dir què val la pena millorar: una suma més ràpida redueix a la meitat el temps de Base; unes càrregues (loads) 5 vegades més lentes no el canvien.

1. **Predir el temps d'un bucle per les seves dependències.** Per a V3, nou per a tu, vas dir `{{answerCheck.v3-predict.0}}`; el simulador, 1,01.

Tot, amb recursos de sobres. **A la Lliçó 3**: què passa quan no hi ha lloc per a totes?

Abans de llegir les conclusions de la lliçó, **escriu les teves**: les **3 idees més importants** que creus haver après en tota la lliçó, una frase per a cadascuna.

**Conclusions:**

1. **Comptar instruccions no explica el temps**: el processador executa cada instrucció tan bon punt té les seves dades, fora d'ordre, i així solapa moltes instruccions i moltes iteracions. A Base, una iteració dura 8 cicles, però cada nova només n'afegeix 4.

2. **El temps el marca el camí crític de l'execució; amb recursos de sobres, segueix la cadena de dependències més llarga que passa d'una iteració a la següent.** Cicles per operació = latència de la cadena ÷ operacions per iteració. El que és fora no costa res, encara que sigui lent.

3. **Per accelerar un bucle cal escurçar-ne la cadena, no treure-li instruccions**: V1 l'escurça i triga la meitat; V2 treu altres instruccions i triga el mateix; V3 ajunta les dues idees i triga la quarta part. I la regla només val amb recursos de sobres: amb moltes operacions per iteració, limiten els recursos.

