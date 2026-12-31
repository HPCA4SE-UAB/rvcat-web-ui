# English: Lesson 6. What if the path depends on the data?

A loop with an if: how the processor guesses the branches, what a wrong guess costs, and how a SIMD mask removes the branch.

Four short parts, about 50 minutes in all. Do Lessons 1 to 5 first.

*Text of the lesson `L6-branches` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 6. What if the path depends on the data?

*id: `welcome` · step*

In Lessons 1 to 5 every iteration ran the same instructions. With an **if**, the path depends on the data, and the processor must guess the path of the execution before it knows the result of the if. In this lesson you find out what a wrong guess costs, and how to avoid it.

Do the **four parts** in order: at the end of each one you come back here.

**Parts:**

1. The path depends on the data
2. What a misprediction costs
3. Remove the branch: a mask
4. Your turn: an if with an else

End: What you can do now

---

## Card 2 — A loop with an if

*id: `cm-program` · step*

Two conditional branches: instruction 4 (the if) and instruction 8 (the for). Taken: T; not taken: N.

**C2.1** (Box 1/4)

CondMove-sorted copies to C the elements of A smaller than B[i].

**C2.2** (Box 2/4)

The processor sees the **if** like this: it loads a and b, compares them, and **instruction 4** decides the path. If a ≥ b, it goes to Next, over the store.

**C2.3** (Box 3/4)

And the **for**: **instruction 8** goes back to Loop while i ≠ N.

**C2.4** (Box 4/4)

Two **conditional branches**. A branch that goes to its label is **taken**: **T**. If it does not jump, it goes on with the next instruction: **not taken**, **N**.

---

## Question 3 — From the data to the trace

*id: `q-trace` · question · single*

The **trace** of a branch: its results, in order. With N = 16, every B[i] is 0.5, and A has these values, in order:

**0.20 0.21 0.23 0.27 0.33 0.33 0.37 0.40 0.46 0.49 0.54 0.56 0.68 0.72 0.84 0.86**

**What is the trace of instruction 4?**

- ***N**N**N**N**N**N**N**N**N**N***TTTTTT**** — *✅ Right*
  - Yes: the 10 values smaller than 0.5 do not take the branch (N), and are copied; the other 6 jump (T) over the store.
- ****TTTTTTTTTT***N**N**N**N**N**N*** — *❌ Wrong*
  - The other way round: the branch is taken when a ≥ b, when the element is not copied.
- ***N**N**N**N**N**N**N**N**N***TTTTTTT**** — *❌ Wrong*
  - Almost: count again the values smaller than 0.5.
- ****TTTTTTTTTTTTTTT***N*** — *❌ Wrong*
  - That is the trace of instruction 8, the branch of the loop.

**Hint:** The first value, 0.20: is a ≥ b? Then, does the branch go to Next?

---

## Card 4 — The traces, in the simulator

*id: `trace-check` · step*

Instruction 4: *N**N**N**N**N**N**N**N**N**N***TTTTTT**. Instruction 8: **TTTTTTTTTTTTTTT***N*.

The trace comes from the data: the branch of the if follows the values of A; that of the loop, i.

**C4.1** (Box 1/4)

We simulate CondMove-sorted (N = 16).

**C4.2** (Box 2/4)

The functional execution: A, with its 16 values in order, and B, all 0.5: these values decide the path.

**C4.3** (Box 3/4)

New: the **trace** of instruction 4, one box for each execution. A dark box is taken; a light one, not taken.

**C4.4** (Box 4/4)

And that of instruction 8: always taken, except when it leaves the loop, in execution 16.

---

## Question 5 — The same data, in random order

*id: `q-order` · question · single*

CondMove-random: the same 16 values of A, in random order; B is still 0.5:

**0.46 0.56 0.27 0.54 0.49 0.68 0.84 0.33 0.86 0.40 0.21 0.23 0.37 0.33 0.72 0.20**

**What changes in the trace of instruction 4?**

- **The same 10 N and 6 T, mixed** — *✅ Right*
  - Yes: each value gives the same result as before, but in another order: *N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*.
- **Nothing: the values are the same, so the trace is the same** — *❌ Wrong*
  - The trace is in the order of the executions. What does the second value, 0.56, give now?
- **Half T and half N, because the order of the values is random** — *❌ Wrong*
  - How many of the 16 values are smaller than 0.5? Does that number depend on the order?

**Hint:** Write T or N under each value: T when the value is 0.5 or more.

---

## Card 6 — The processor guesses

*id: `predictor` · step*

A counter from 0 to 3 for each branch: 2 or 3 predicts T; then +1 with T, −1 with N, between 0 and 3. It starts at 1 (forward) or 3 (back).

**C6.1** (Box 1/6)

We simulate CondMove-random (N = 16).

**C6.2** (Box 2/6)

The trace of CondMove-random: the same 10 N and 6 T, mixed.

**C6.3** (Box 3/6)

Instruction 4 needs t, and t needs a and b: two loads of 4 cycles. Until then, which instruction comes after the branch? The processor does not wait: it **predicts** the result, and goes on.

**C6.4** (Box 4/6)

Each branch has a **counter from 0 to 3**. With 2 or 3 it predicts T; with 0 or 1, N. Then the counter goes up 1 with T, and down 1 with N, without going below 0 or above 3.

It starts at 3 in a branch that goes back (8), because a loop usually repeats; at 1 in one that goes forward (4).

**C6.5** (Box 5/6)

**1st execution.** The counter is at 1: it predicts N. The result is N: **right**. The counter goes down to 0.

**C6.6** (Box 6/6)

**2nd execution.** At 0 it predicts N, but the result is T: a **misprediction**. The counter goes up to 1.

---

## Question 7 — Be the predictor

*id: `q-misses` · question · numbers*

**How many of the 16 executions of each trace are mispredicted?**

**1. Instruction 8  
**TTTTTTTTTTTTTTT***N*** — Right answer: 1 of 16 (tolerance 0)
- *If right:* Yes: only the last one, at the end of the loop.
- *If wrong:* It starts at 3. When does it go below 2?

**2. Instruction 4, data in order  
*N**N**N**N**N**N**N**N**N**N***TTTTTT**** — Right answer: 2 of 16 (tolerance 0)
- *If right:* Yes: the first two T. The counter, at 0 after the N, needs two mistakes to reach 2.
- *If wrong:* After the 10 N, where is the counter? How many T does it need to reach 2?

**3. Instruction 4, data in random order  
*N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*** — Right answer: 8 of 16 (tolerance 0)
- *If right:* Yes: half of them. With data in random order, the counter hardly helps.
- *If wrong:* Write the counter before each execution: it starts at 1, and stays between 0 and 3.

**Hint:** Random order: you have seen the first two executions, with the counter at 1 and 0, and one misprediction.

**Show me:** The counter before each execution of instruction 4:

In order: 1 0 0 0 0 0 0 0 0 0 0 1 2 3 3 3.  
Random order: 1 0 1 0 1 0 1 2 1 2 1 0 0 0 0 1.

---

## Card 8 — Where it goes wrong

*id: `misses` · step*

In order: 2 mispredictions of instruction 4; in random order: 8. **The counter fails when the result changes**: what matters is how many times it changes, not how many T there are.

**C8.1** (Box 1/4)

An **orange mark** under a box is a misprediction. With the data in random order, 8 of 16: each time the result changes, the counter still predicts the one before.

Point at a box to see the counter before that execution.

**C8.2** (Box 2/4)

We simulate CondMove-sorted (N = 16).

**C8.3** (Box 3/4)

With the data in order, 2: the first two T, after the change from N to T.

**C8.4** (Box 4/4)

And the branch of the loop, only at the end. What matters is **how often the result changes**.

---

## Card 9 — What you have learned

*id: `recap-1` · step*

> Now you can write the trace of a branch, and count its mispredictions as the processor does.

**The trace** comes from the data, in the order of the executions.

**The counter** fails when the result changes: a few times with the data in order, half of them in random order.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. The trace.** Where does the trace of the branch of an if come from?

**2. The prediction.** Why does the processor predict a branch, and how does the counter do it?

**3. The order.** Why does the counter fail more with the data in random order?

**Conclusions:**

1. **From the data**: each element gives a result, T or N, and the trace keeps them in the order of the executions.

2. **So as not to wait** for the loads and the comparison: it goes on by the predicted path. The counter predicts T with 2 or 3, and moves toward each result, between 0 and 3.

3. **The result changes often**, and at each change the counter still predicts the result before: 8 of 16, against 2 when the data are in order.

---

## Question 10 — And the time?

*id: `q-time` · question · single*

With N = 1,000, both programs run the same 7,508 instructions. In order, 3 mispredictions; in random order, 489.

**How long will CondMove-random take, compared with CondMove-sorted?**

- **Several times more** — *✅ Right*
  - Yes: the processor does not know that it was wrong until the branch executes, and then it starts again by the right path. Let us see how much.
- **The same: the same instructions, with the same values** — *❌ Wrong*
  - After a misprediction, can instructions keep entering?
- **A bit more: each misprediction costs the cycle of the branch** — *❌ Wrong*
  - Until when does the processor not know that it was wrong? Look at what the branch waits for.

**Hint:** Until the branch executes, the processor does not know if it chose well. The branch waits for the loads and the comparison: more than 5 cycles. And how long does one operation take?

---

## Card 11 — The same instructions, another time

*id: `time-check` · step*

CondMove-sorted, 2.54 cycles per operation; CondMove-random, 8.08: **the same instructions, 3 times more time**.

**C11.1** (Box 1/5)

We simulate CondMove-sorted (N = 1,000).

**C11.2** (Box 2/5)

**CondMove-sorted: `{{cyclesPerAlgOp}}`** cycles per operation.

**C11.3** (Box 3/5)

We simulate CondMove-random (N = 1,000).

**C11.4** (Box 4/5)

**CondMove-random: `{{cyclesPerAlgOp}}`** cycles per operation.

**C11.5** (Box 5/5)

New in the results: the **mispredicted branches**. 488 of instruction 4, and 1 when leaving the loop.

---

## Card 12 — A misprediction in the timeline

*id: `timeline` · step*

The first two iterations of CondMove-random. In the second iteration, instruction 4 is mispredicted: it is the 2nd execution of the trace.

**Resolution**, first red cells: the branch waits for the loads and the comparison, and executes in cycle 10.

**Penalty**, the red cells below: 5 cycles more, until the right instructions enter, in cycle 16.

> Between cycle 3 and cycle 16 no instruction enters: that is the loss.

---

## Question 13 — The price of a mistake

*id: `q-cost` · question · numbers*

CondMove-sorted: 2,540 cycles, 3 mispredictions. CondMove-random: 8,076 cycles, 489.

**How many cycles does each misprediction cost?**

**1. Cost** — Right answer: 11.4 cycles (tolerance 0.4)
- *If right:* Yes: (8,076 − 2,540) ÷ (489 − 3) = 11.4 cycles. In the timeline, 13 cycles without instructions entering, minus the 2.5 that the iteration would take anyway.
- *If wrong:* The cycles that CondMove-random takes more come from its mispredictions more.

**Hint:** Divide the difference of cycles by the difference of mispredictions.

---

## Card 14 — The time of a loop with an if

*id: `rule` · step*

> time ≈ minimum + mispredictions per operation × cost of one

**The minimum**, with the method of Lesson 3: P1, 2 loads and half a store per iteration (the if skips it half of the times), 2.5 cycles.

**The cost**: about 11 cycles, measured. It depends on how long the branch waits for its data (the resolution), plus the penalty, 5 in L6-CPU.

CondMove-random: 2.5 + 0.489 × 11.4 = 8.1 cycles per operation.  
CondMove-sorted: 2.5 + 0.003 × 11.4 = 2.54.

---

## Question 15 — CondMove-90: predict its time

*id: `q-90` · question · numbers*

CondMove-90: B[i] = 0.9, so 9 of every 10 elements are copied. Its branches are mispredicted 96 times in 1,000 operations.

**How long will it take?**

**1. The minimum** — Right answer: 2.9 cycles/alg oper (tolerance 0.02)
- *If right:* Yes: P1, 2 loads and 0.9 stores per iteration.
- *If wrong:* Which instructions go to P1, and how often does the store run now?

**2. The time** — Right answer: 4.0 cycles/alg oper (tolerance 0.15)
- *If right:* Yes: 2.9 + 0.096 × 11.4 = 4.0 cycles per operation.
- *If wrong:* The minimum, plus the mispredictions per operation times the cost of one.

**Hint:** The rule of the card before. How many mispredictions are there per operation?

---

## Card 16 — The rule, checked

*id: `check-90` · step*

Your prediction: `{{answerCheck.q-90.1}}`. Fewer changes of the result, fewer mispredictions: 4.05 cycles per operation, against 8.08.

**C16.1** (Box 1/3)

We simulate CondMove-90 (N = 1,000).

**C16.2** (Box 2/3)

**CondMove-90: `{{cyclesPerAlgOp}}`** cycles per operation.

**C16.3** (Box 3/3)

96 mispredicted branches: 95 of the if and 1 when leaving the loop.

---

## Card 17 — What you have learned

*id: `recap-2` · step*

> Now you can estimate what the mispredictions of a loop cost.

**The cost of one**: the resolution plus the penalty, about 11 cycles in CondMove.

**The time**: the minimum + mispredictions per operation × that cost.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. The cost.** What does a misprediction cost, and where do those cycles come from?

**2. The time.** How do you estimate the time of a loop with an if?

**3. The data.** Why does CondMove-random take longer than CondMove-90, if they do the same work?

**Conclusions:**

1. **About 11 cycles in CondMove-random**. While the branch waits for the loads and the comparison (the resolution), and during the penalty, 5 cycles, **no instruction enters**.

2. **The minimum**, with the method of Lesson 3, **plus the mispredictions per operation × the cost of one**: 2.9 + 0.096 × 11.4 = 4.0 for CondMove-90.

3. **Its result changes more times**: 489 mispredictions against 96, and each one costs the same.

---

## Card 18 — An if without a branch

*id: `simd-mask` · step*

CondMove-SIMD: a comparison gives a mask, and the masked store writes only the lanes with the mask true. No branch of the if.

**C18.1** (Box 1/4)

CondMove-SIMD: the same loop, 4 elements at a time, as in Lesson 5. And without the branch of the if.

**C18.2** (Box 2/4)

The SIMD comparison gives a **mask**: in each lane, true if a < b (the element is copied), and false if not.

**C18.3** (Box 3/4)

The **masked store** writes in C only the lanes where the mask is true. It runs in every iteration.

**C18.4** (Box 4/4)

Only one branch is left: that of the loop, almost always predicted right. The path no longer depends on the data.

---

## Question 19 — CondMove-SIMD: predict its time

*id: `q-simd` · question · numbers*

Apply the method of Lesson 5. **How many cycles per operation will CondMove-SIMD take?**

**1. CondMove-SIMD** — Right answer: 0.75 cycles/alg oper (tolerance 0.01)
- *If right:* Yes: P1, with 3 VMEM instructions per iteration (2 loads and the masked store): 3 ÷ 4 = 0.75. Without the branch of the if, there are no mispredictions to add: the time is the minimum.
- *If wrong:* The busiest resource per iteration, ÷ the 4 operations of one iteration. Is the store executed always now?
- *If too high:* Each iteration does 4 operations: have you divided by 4?

**Hint:** Look at the ports in the table of the program: which port do more instructions use per iteration?

---

## Card 20 — CondMove-SIMD, in the simulator

*id: `simd-check` · step*

**0.76 cycles per operation**: 10 times less time than CondMove-random (8.08), and 3 times less than CondMove-sorted (2.54).

**The order of the data no longer matters**: there is no branch of the if to guess.

*(Nota)* A real compiler often adds a branch that avoids the store when the mask is all false. With scalars, a conditional move (cmov) also removes the branch.

**C20.1** (Box 1/5)

We simulate CondMove-SIMD (N = 1,000).

**C20.2** (Box 2/5)

**CondMove-SIMD: `{{cyclesPerAlgOp}}`** cycles per operation. You said `{{answer.q-simd.0}}`.

**C20.3** (Box 3/5)

Does it compute the same? We compare its results with those of CondMove-random.

**C20.4** (Box 4/5)

**The same results**: the 1,000 elements of C.

**C20.5** (Box 5/5)

And only one misprediction: the end of the loop.

---

## Card 21 — What you have learned

*id: `recap-3` · step*

> Now you can remove the branch of an if with a mask.

**The mask** chooses the lanes: the path does not depend on the data.

**The time**: the method of Lesson 5, whatever the order of the data.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. The mask.** How does CondMove-SIMD do the if without a branch?

**2. The time.** Why does CondMove-SIMD take 0.76 cycles per operation, with the data in any order?

**3. The price.** What does CondMove-SIMD do that the scalar program did not do?

**Conclusions:**

1. **A comparison gives a mask**, true or false in each lane, and **the masked store** writes only the lanes with the mask true. Both run in every iteration.

2. **P1 limits**, with 3 VMEM instructions per iteration, and each one does 4 operations: 3 ÷ 4 = 0.75. **No branch depends on the data**, so there are no mispredictions to pay.

3. **It always runs the store**, also when no lane is copied: that is why it is not 4 times faster than CondMove-sorted, but 3.

---

## Question 22 — An if with an else

*id: `q-ifelse` · question · numbers*

IF-else adds each element of A to lo or to hi; A is in random order. Minimum: 2.5 cycles per operation; its branches are mispredicted 473 times in 1,000 operations; each one costs about 10 cycles (the branch waits for only one load).

IF-simd: 8 lanes, no branch of the if.

**How many cycles per operation will each one take?**

*Prediction only (checked in the next card)*

**1. IF-else** — Right answer: 7.23 cycles/alg oper (tolerance 0.3)

**2. IF-simd** — Right answer: 0.625 cycles/alg oper (tolerance 0.05)

*When saved:* Prediction saved. Next, the simulator will check it.

**Hint:** The rules of parts 2 and 3: the minimum + mispredictions per operation × cost; and the busiest resource ÷ the lanes.

---

## Card 23 — The simulator checks it

*id: `ifelse-check` · step*

Your predictions: `{{answerCheck.q-ifelse.0}}` and `{{answerCheck.q-ifelse.1}}`.

**IF-else**: 2.5 + 0.473 × 10 = 7.2 cycles per operation.

**IF-simd**: P2, 5 instructions per iteration ÷ 8 lanes = 0.625; 11 times less time, without mispredictions.

**C23.1** (Box 1/6)

We simulate IF-else (N = 1,000).

**C23.2** (Box 2/6)

**IF-else: `{{cyclesPerAlgOp}}`** cycles per operation.

**C23.3** (Box 3/6)

We simulate IF-simd (N = 1,000).

**C23.4** (Box 4/6)

**IF-simd: `{{cyclesPerAlgOp}}`** cycles per operation.

**C23.5** (Box 5/6)

Does it compute the same? We compare its results with those of IF-else.

**C23.6** (Box 6/6)

**The same lo and hi**: integers, so the order of the additions does not change them.

---

## Card 24 — What you can do now

*id: `summary` · step*

**Write the trace of a branch** from the data, and count its mispredictions with a counter from 0 to 3 (of 2 bits).

**Estimate the time**: the minimum + mispredictions per operation × the cost of one.

**Remove the branch of an if** with a mask, and predict its time.

For IF-else and IF-simd you said `{{answerCheck.q-ifelse.0}}` and `{{answerCheck.q-ifelse.1}}`; the simulator, 7.23 and 0.65.

Real processors use the history of the branches to predict them, but no predictor guesses random data.

Before you read the conclusions of the lesson, **write your own**: the **3 most important ideas** that you think you have learned in the whole lesson, one sentence for each one.

**Conclusions:**

1. **The processor predicts each branch so as not to wait**, and a counter from 0 to 3 (of 2 bits) fails when the result changes: often with data in random order, almost never with data in order.

2. **Each misprediction costs the resolution plus the penalty**, about 11 cycles in CondMove-random: the same instructions take 2.54 or 8.08 cycles per operation.

3. **A mask removes the branch of an if**: SIMD comparisons and masked stores, without mispredictions. CondMove-SIMD: 0.76 cycles per operation, with the data in any order.

# Castellano: Lección 6. ¿Y si el camino depende de los datos?

Un bucle con un if: cómo adivina el procesador los saltos, cuánto cuesta equivocarse, y cómo una máscara SIMD quita el salto.

Cuatro partes cortas, unos 50 minutos en total. Haz antes las lecciones 1 a 5.

*Texto de la lección `L6-branches` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 6. ¿Y si el camino depende de los datos?

*id: `welcome` · step*

En las lecciones 1 a 5 cada iteración ejecutaba las mismas instrucciones. Con un **if**, el camino depende de los datos, y el procesador tiene que adivinar el camino de la ejecución antes de conocer el resultado del if. En esta lección descubres cuánto cuesta equivocarse, y cómo evitarlo.

Haz las **cuatro partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. El camino depende de los datos
2. Lo que cuesta equivocarse
3. Quitar el salto: una máscara
4. Tu turno: un if con else

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — Un bucle con un if

*id: `cm-program` · step*

Dos saltos condicionales: la instrucción 4 (el if) y la 8 (el for). Tomado: T; no tomado: N.

**C2.1** (Recuadro 1/4)

CondMove-sorted copia en C los elementos de A menores que B[i].

**C2.2** (Recuadro 2/4)

El procesador ve el **if** así: carga (load) a y b, los compara, y la **instrucción 4** decide el camino. Si a ≥ b, va a Next, por encima del almacenamiento (store).

**C2.3** (Recuadro 3/4)

Y el **for**: la **instrucción 8** vuelve a Loop mientras i ≠ N.

**C2.4** (Recuadro 4/4)

Dos **saltos condicionales**. Un salto que va a su etiqueta es **tomado**: **T**. Si no salta, continúa en la instrucción siguiente: **no tomado**, **N**.

---

## Pregunta 3 — De los datos a la traza

*id: `q-trace` · question · single*

La **traza** de un salto: sus resultados, en orden. Con N = 16, todos los B[i] valen 0,5, y A tiene estos valores, en orden:

**0,20 0,21 0,23 0,27 0,33 0,33 0,37 0,40 0,46 0,49 0,54 0,56 0,68 0,72 0,84 0,86**

**¿Cuál es la traza de la instrucción 4?**

- ***N**N**N**N**N**N**N**N**N**N***TTTTTT**** — *✅ Correcta*
  - Sí: los 10 valores menores que 0,5 no toman el salto (N), y se copian; los otros 6 saltan (T) por encima del almacenamiento (store).
- ****TTTTTTTTTT***N**N**N**N**N**N*** — *❌ Incorrecta*
  - Al revés: el salto se toma cuando a ≥ b, cuando el elemento no se copia.
- ***N**N**N**N**N**N**N**N**N***TTTTTTT**** — *❌ Incorrecta*
  - Casi: cuenta otra vez los valores menores que 0,5.
- ****TTTTTTTTTTTTTTT***N*** — *❌ Incorrecta*
  - Esa es la traza de la instrucción 8, el salto del bucle.

**Pista:** El primer valor, 0,20: ¿es a ≥ b? Entonces, ¿el salto va a Next?

---

## Tarjeta 4 — Las trazas, en el simulador

*id: `trace-check` · step*

Instrucción 4: *N**N**N**N**N**N**N**N**N**N***TTTTTT**. Instrucción 8: **TTTTTTTTTTTTTTT***N*.

La traza sale de los datos: el salto del if sigue a los valores de A; el del bucle, a i.

**C4.1** (Recuadro 1/4)

Simulamos CondMove-sorted (N = 16).

**C4.2** (Recuadro 2/4)

La ejecución funcional: A, con sus 16 valores en orden, y B, todo 0,5: estos valores deciden el camino.

**C4.3** (Recuadro 3/4)

Nuevo: la **traza** de la instrucción 4, una casilla por ejecución. Una casilla oscura es tomado; una clara, no tomado.

**C4.4** (Recuadro 4/4)

Y la de la instrucción 8: siempre tomado, excepto al salir del bucle, en la ejecución 16.

---

## Pregunta 5 — Los mismos datos, desordenados

*id: `q-order` · question · single*

CondMove-random: los mismos 16 valores de A, en orden aleatorio; B sigue siendo 0,5:

**0,46 0,56 0,27 0,54 0,49 0,68 0,84 0,33 0,86 0,40 0,21 0,23 0,37 0,33 0,72 0,20**

**¿Qué cambia en la traza de la instrucción 4?**

- **Las mismas 10 N y 6 T, mezcladas** — *✅ Correcta*
  - Sí: cada valor da el mismo resultado que antes, pero en otro orden: *N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*.
- **Nada: los valores son los mismos, así que la traza es la misma** — *❌ Incorrecta*
  - La traza va en el orden de las ejecuciones. ¿Qué da ahora el segundo valor, 0,56?
- **Mitad T y mitad N, porque el orden de los valores es aleatorio** — *❌ Incorrecta*
  - ¿Cuántos de los 16 valores son menores que 0,5? ¿Depende ese número del orden?

**Pista:** Escribe T o N debajo de cada valor: T cuando el valor es 0,5 o más.

---

## Tarjeta 6 — El procesador adivina

*id: `predictor` · step*

Un contador de 0 a 3 por salto: 2 o 3 predice T; después +1 con T, −1 con N, entre 0 y 3. Empieza en 1 (hacia delante) o 3 (hacia atrás).

**C6.1** (Recuadro 1/6)

Simulamos CondMove-random (N = 16).

**C6.2** (Recuadro 2/6)

La traza de CondMove-random: las mismas 10 N y 6 T, mezcladas.

**C6.3** (Recuadro 3/6)

La instrucción 4 necesita t, y t necesita a y b: dos cargas (load) de 4 ciclos. Hasta entonces, ¿qué instrucción va después del salto? El procesador no espera: **predice** el resultado, y sigue.

**C6.4** (Recuadro 4/6)

Cada salto tiene un **contador de 0 a 3**. Con 2 o 3 predice T; con 0 o 1, N. Después el contador sube 1 con T, y baja 1 con N, sin bajar de 0 ni pasar de 3.

Empieza en 3 en un salto hacia atrás (8), porque un bucle suele repetirse; en 1 en uno hacia delante (4).

**C6.5** (Recuadro 5/6)

**1.ª ejecución.** El contador está a 1: predice N. El resultado es N: **acierta**. El contador baja a 0.

**C6.6** (Recuadro 6/6)

**2.ª ejecución.** A 0 predice N, pero el resultado es T: una **predicción errónea**. El contador sube a 1.

---

## Pregunta 7 — Haz de predictor

*id: `q-misses` · question · numbers*

**¿Cuántas de las 16 ejecuciones de cada traza se predicen mal?**

**1. Instrucción 8  
**TTTTTTTTTTTTTTT***N*** — Respuesta correcta: 1 de 16 (tolerancia 0)
- *Si acierta:* Sí: solo la última, al acabar el bucle.
- *Si falla:* Empieza en 3. ¿Cuándo baja de 2?

**2. Instrucción 4, datos en orden  
*N**N**N**N**N**N**N**N**N**N***TTTTTT**** — Respuesta correcta: 2 de 16 (tolerancia 0)
- *Si acierta:* Sí: las dos primeras T. El contador, a 0 después de las N, necesita dos errores para llegar a 2.
- *Si falla:* Después de las 10 N, ¿dónde está el contador? ¿Cuántas T necesita para llegar a 2?

**3. Instrucción 4, datos desordenados  
*N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*** — Respuesta correcta: 8 de 16 (tolerancia 0)
- *Si acierta:* Sí: la mitad. Con datos desordenados, el contador apenas ayuda.
- *Si falla:* Escribe el contador antes de cada ejecución: empieza en 1, y se queda entre 0 y 3.

**Pista:** Desordenados: ya has visto las dos primeras ejecuciones, con el contador a 1 y a 0, y una predicción errónea.

**Muéstrame:** El contador antes de cada ejecución de la instrucción 4:

En orden: 1 0 0 0 0 0 0 0 0 0 0 1 2 3 3 3.  
Desordenados: 1 0 1 0 1 0 1 2 1 2 1 0 0 0 0 1.

---

## Tarjeta 8 — Dónde se equivoca

*id: `misses` · step*

En orden: 2 predicciones erróneas de la instrucción 4; desordenados: 8. **El contador falla cuando el resultado cambia**: importa cuántas veces cambia, no cuántas T hay.

**C8.1** (Recuadro 1/4)

Una **marca naranja** debajo de una casilla es una predicción errónea. Con los datos desordenados, 8 de 16: cada vez que el resultado cambia, el contador todavía predice el anterior.

Señala una casilla para ver el contador antes de esa ejecución.

**C8.2** (Recuadro 2/4)

Simulamos CondMove-sorted (N = 16).

**C8.3** (Recuadro 3/4)

Con los datos en orden, 2: las dos primeras T, después del cambio de N a T.

**C8.4** (Recuadro 4/4)

Y el salto del bucle, solo al final. Lo que importa es **cuántas veces cambia el resultado**.

---

## Tarjeta 9 — Lo que has aprendido

*id: `recap-1` · step*

> Ahora sabes escribir la traza de un salto, y contar sus predicciones erróneas como el procesador.

**La traza** sale de los datos, en el orden de las ejecuciones.

**El contador** falla cuando el resultado cambia: pocas veces con los datos en orden, la mitad desordenados.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. La traza.** ¿De dónde sale la traza del salto de un if?

**2. La predicción.** ¿Por qué predice el procesador un salto, y cómo lo hace el contador?

**3. El orden.** ¿Por qué falla más el contador con los datos desordenados?

**Conclusiones:**

1. **De los datos**: cada elemento da un resultado, T o N, y la traza los guarda en el orden de las ejecuciones.

2. **Para no esperar** a las cargas (load) y la comparación: sigue por el camino predicho. El contador predice T con 2 o 3, y se mueve hacia cada resultado, entre 0 y 3.

3. **El resultado cambia a menudo**, y en cada cambio el contador todavía predice el anterior: 8 de 16, frente a 2 con los datos en orden.

---

## Pregunta 10 — ¿Y el tiempo?

*id: `q-time` · question · single*

Con N = 1.000, los dos programas ejecutan las mismas 7.508 instrucciones. En orden, 3 predicciones erróneas; desordenados, 489.

**¿Cuánto tardará CondMove-random, comparado con CondMove-sorted?**

- **Varias veces más** — *✅ Correcta*
  - Sí: el procesador no sabe que se equivocó hasta que el salto se ejecuta, y entonces empieza otra vez por el camino bueno. Veamos cuánto.
- **Lo mismo: las mismas instrucciones, con los mismos valores** — *❌ Incorrecta*
  - Después de una predicción errónea, ¿pueden seguir entrando instrucciones?
- **Un poco más: cada predicción errónea cuesta el ciclo del salto** — *❌ Incorrecta*
  - ¿Hasta cuándo no sabe el procesador que se equivocó? Mira a qué espera el salto.

**Pista:** Hasta que el salto se ejecuta, el procesador no sabe si eligió bien. El salto espera a las cargas (load) y a la comparación: más de 5 ciclos. ¿Y cuánto tarda una operación?

---

## Tarjeta 11 — Las mismas instrucciones, otro tiempo

*id: `time-check` · step*

CondMove-sorted, 2,54 ciclos por operación; CondMove-random, 8,08: **las mismas instrucciones, 3 veces más tiempo**.

**C11.1** (Recuadro 1/5)

Simulamos CondMove-sorted (N = 1.000).

**C11.2** (Recuadro 2/5)

**CondMove-sorted: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C11.3** (Recuadro 3/5)

Simulamos CondMove-random (N = 1.000).

**C11.4** (Recuadro 4/5)

**CondMove-random: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C11.5** (Recuadro 5/5)

Nuevo en los resultados: los **saltos mal predichos**. 488 de la instrucción 4, y 1 al salir del bucle.

---

## Tarjeta 12 — Una predicción errónea en el timeline

*id: `timeline` · step*

Las dos primeras iteraciones de CondMove-random. En la segunda iteración, la instrucción 4 se predice mal: es la 2.ª ejecución de la traza.

**Resolución**, las primeras celdas rojas: el salto espera a las cargas (load) y a la comparación, y se ejecuta en el ciclo 10.

**Penalización**, las celdas rojas de debajo: 5 ciclos más, hasta que entran las instrucciones buenas, en el ciclo 16.

> Entre el ciclo 3 y el 16 no entra ninguna instrucción: esa es la pérdida.

---

## Pregunta 13 — El precio de equivocarse

*id: `q-cost` · question · numbers*

CondMove-sorted: 2.540 ciclos, 3 predicciones erróneas. CondMove-random: 8.076 ciclos, 489.

**¿Cuántos ciclos cuesta cada predicción errónea?**

**1. Coste** — Respuesta correcta: 11.4 ciclos (tolerancia 0.4)
- *Si acierta:* Sí: (8.076 − 2.540) ÷ (489 − 3) = 11,4 ciclos. En el timeline, 13 ciclos sin entrar instrucciones, menos los 2,5 que la iteración tardaría de todos modos.
- *Si falla:* Los ciclos de más de CondMove-random vienen de sus predicciones erróneas de más.

**Pista:** Divide la diferencia de ciclos por la diferencia de predicciones erróneas.

---

## Tarjeta 14 — El tiempo de un bucle con un if

*id: `rule` · step*

> tiempo ≈ mínimo + predicciones erróneas por operación × coste de una

**El mínimo**, con el método de la Lección 3: P1, 2 cargas (load) y medio almacenamiento (store) por iteración (el if lo salta la mitad de las veces), 2,5 ciclos.

**El coste**: unos 11 ciclos, medidos. Depende de cuánto espera el salto a sus datos (la resolución), más la penalización, 5 en L6-CPU.

CondMove-random: 2,5 + 0,489 × 11,4 = 8,1 ciclos por operación.  
CondMove-sorted: 2,5 + 0,003 × 11,4 = 2,54.

---

## Pregunta 15 — CondMove-90: predice su tiempo

*id: `q-90` · question · numbers*

CondMove-90: B[i] = 0,9, así que se copian 9 de cada 10 elementos. Sus saltos se predicen mal 96 veces en 1.000 operaciones.

**¿Cuánto tardará?**

**1. El mínimo** — Respuesta correcta: 2.9 ciclos/oper. alg. (tolerancia 0.02)
- *Si acierta:* Sí: P1, 2 cargas (load) y 0,9 almacenamientos (store) por iteración.
- *Si falla:* ¿Qué instrucciones van a P1, y cuántas veces se ejecuta ahora el almacenamiento?

**2. El tiempo** — Respuesta correcta: 4.0 ciclos/oper. alg. (tolerancia 0.15)
- *Si acierta:* Sí: 2,9 + 0,096 × 11,4 = 4,0 ciclos por operación.
- *Si falla:* El mínimo, más las predicciones erróneas por operación por el coste de una.

**Pista:** La regla de la tarjeta anterior. ¿Cuántas predicciones erróneas hay por operación?

---

## Tarjeta 16 — La regla, comprobada

*id: `check-90` · step*

Tu predicción: `{{answerCheck.q-90.1}}`. Menos cambios del resultado, menos predicciones erróneas: 4,05 ciclos por operación, frente a 8,08.

**C16.1** (Recuadro 1/3)

Simulamos CondMove-90 (N = 1.000).

**C16.2** (Recuadro 2/3)

**CondMove-90: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C16.3** (Recuadro 3/3)

96 saltos mal predichos: 95 del if y 1 al salir del bucle.

---

## Tarjeta 17 — Lo que has aprendido

*id: `recap-2` · step*

> Ahora sabes estimar cuánto cuestan las predicciones erróneas de un bucle.

**El coste de una**: la resolución más la penalización, unos 11 ciclos en CondMove.

**El tiempo**: el mínimo + predicciones erróneas por operación × ese coste.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. El coste.** ¿Cuánto cuesta una predicción errónea, y de dónde salen esos ciclos?

**2. El tiempo.** ¿Cómo estimas el tiempo de un bucle con un if?

**3. Los datos.** ¿Por qué tarda más CondMove-random que CondMove-90, si hacen el mismo trabajo?

**Conclusiones:**

1. **Unos 11 ciclos en CondMove-random**. Mientras el salto espera a las cargas (load) y a la comparación (la resolución), y durante la penalización, 5 ciclos, **no entra ninguna instrucción**.

2. **El mínimo**, con el método de la Lección 3, **más las predicciones erróneas por operación × el coste de una**: 2,9 + 0,096 × 11,4 = 4,0 para CondMove-90.

3. **Su resultado cambia más veces**: 489 predicciones erróneas frente a 96, y cada una cuesta lo mismo.

---

## Tarjeta 18 — Un if sin salto

*id: `simd-mask` · step*

CondMove-SIMD: una comparación da una máscara, y el almacenamiento con máscara escribe solo los carriles con la máscara cierta. Sin salto del if.

**C18.1** (Recuadro 1/4)

CondMove-SIMD: el mismo bucle, de 4 en 4, como en la Lección 5. Y sin el salto del if.

**C18.2** (Recuadro 2/4)

La comparación SIMD da una **máscara**: en cada carril, cierto si a < b (el elemento se copia), y falso si no.

**C18.3** (Recuadro 3/4)

El **almacenamiento con máscara** (masked store) escribe en C solo los carriles donde la máscara es cierta. Se ejecuta en todas las iteraciones.

**C18.4** (Recuadro 4/4)

Solo queda un salto: el del bucle, que casi siempre se predice bien. El camino ya no depende de los datos.

---

## Pregunta 19 — CondMove-SIMD: predice su tiempo

*id: `q-simd` · question · numbers*

Aplica el método de la Lección 5. **¿Cuántos ciclos por operación tardará CondMove-SIMD?**

**1. CondMove-SIMD** — Respuesta correcta: 0.75 ciclos/oper. alg. (tolerancia 0.01)
- *Si acierta:* Sí: P1, con 3 instrucciones VMEM por iteración (2 cargas (load) y el almacenamiento con máscara (masked store)): 3 ÷ 4 = 0,75. Sin salto del if, no hay predicciones erróneas que sumar: el tiempo es el mínimo.
- *Si falla:* El recurso más ocupado por iteración, ÷ las 4 operaciones de una iteración. ¿Se ejecuta ahora siempre el almacenamiento?
- *Si se pasa:* Cada iteración hace 4 operaciones: ¿has dividido por 4?

**Pista:** Mira los puertos de la tabla del programa: ¿qué puerto usan más instrucciones por iteración?

---

## Tarjeta 20 — CondMove-SIMD, en el simulador

*id: `simd-check` · step*

**0,76 ciclos por operación**: 10 veces menos tiempo que CondMove-random (8,08), y 3 veces menos que CondMove-sorted (2,54).

**El orden de los datos ya no importa**: no hay salto del if que adivinar.

*(Nota)* Un compilador real suele añadir un salto que evita el almacenamiento (store) cuando la máscara es toda falsa. Con escalares, un movimiento condicional (cmov) también quita el salto.

**C20.1** (Recuadro 1/5)

Simulamos CondMove-SIMD (N = 1.000).

**C20.2** (Recuadro 2/5)

**CondMove-SIMD: `{{cyclesPerAlgOp}}`** ciclos por operación. Dijiste `{{answer.q-simd.0}}`.

**C20.3** (Recuadro 3/5)

¿Calcula lo mismo? Comparamos sus resultados con los de CondMove-random.

**C20.4** (Recuadro 4/5)

**Los mismos resultados**: los 1.000 elementos de C.

**C20.5** (Recuadro 5/5)

Y una sola predicción errónea: el final del bucle.

---

## Tarjeta 21 — Lo que has aprendido

*id: `recap-3` · step*

> Ahora sabes quitar el salto de un if con una máscara.

**La máscara** elige los carriles: el camino no depende de los datos.

**El tiempo**: el método de la Lección 5, sea cual sea el orden de los datos.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. La máscara.** ¿Cómo hace CondMove-SIMD el if sin un salto?

**2. El tiempo.** ¿Por qué tarda CondMove-SIMD 0,76 ciclos por operación, con los datos en cualquier orden?

**3. El precio.** ¿Qué hace CondMove-SIMD que el programa escalar no hacía?

**Conclusiones:**

1. **Una comparación da una máscara**, cierta o falsa en cada carril, y **el almacenamiento con máscara** (masked store) escribe solo los carriles con la máscara cierta. Los dos se ejecutan en todas las iteraciones.

2. **Limita P1**, con 3 instrucciones VMEM por iteración, y cada una hace 4 operaciones: 3 ÷ 4 = 0,75. **Ningún salto depende de los datos**, así que no hay predicciones erróneas que pagar.

3. **Ejecuta siempre el almacenamiento (store)**, también cuando ningún carril se copia: por eso no es 4 veces más rápido que CondMove-sorted, sino 3.

---

## Pregunta 22 — Un if con else

*id: `q-ifelse` · question · numbers*

IF-else suma cada elemento de A a lo o a hi; A está desordenado. Mínimo: 2,5 ciclos por operación; sus saltos se predicen mal 473 veces en 1.000 operaciones; cada una cuesta unos 10 ciclos (el salto espera a una sola carga (load)).

IF-simd: 8 carriles, sin salto del if.

**¿Cuántos ciclos por operación tardará cada uno?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. IF-else** — Respuesta correcta: 7.23 ciclos/oper. alg. (tolerancia 0.3)

**2. IF-simd** — Respuesta correcta: 0.625 ciclos/oper. alg. (tolerancia 0.05)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

**Pista:** Las reglas de las partes 2 y 3: el mínimo + predicciones erróneas por operación × coste; y el recurso más ocupado ÷ los carriles.

---

## Tarjeta 23 — El simulador lo comprueba

*id: `ifelse-check` · step*

Tus predicciones: `{{answerCheck.q-ifelse.0}}` y `{{answerCheck.q-ifelse.1}}`.

**IF-else**: 2,5 + 0,473 × 10 = 7,2 ciclos por operación.

**IF-simd**: P2, 5 instrucciones por iteración ÷ 8 carriles = 0,625; 11 veces menos tiempo, sin predicciones erróneas.

**C23.1** (Recuadro 1/6)

Simulamos IF-else (N = 1.000).

**C23.2** (Recuadro 2/6)

**IF-else: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C23.3** (Recuadro 3/6)

Simulamos IF-simd (N = 1.000).

**C23.4** (Recuadro 4/6)

**IF-simd: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C23.5** (Recuadro 5/6)

¿Calcula lo mismo? Comparamos sus resultados con los de IF-else.

**C23.6** (Recuadro 6/6)

**Los mismos lo y hi**: son enteros, así que el orden de las sumas no los cambia.

---

## Tarjeta 24 — Lo que ya sabes hacer

*id: `summary` · step*

**Escribir la traza de un salto** a partir de los datos, y contar sus predicciones erróneas con un contador de 0 a 3 (de 2 bits).

**Estimar el tiempo**: el mínimo + predicciones erróneas por operación × el coste de una.

**Quitar el salto de un if** con una máscara, y predecir su tiempo.

Para IF-else e IF-simd dijiste `{{answerCheck.q-ifelse.0}}` y `{{answerCheck.q-ifelse.1}}`; el simulador, 7,23 y 0,65.

Los procesadores reales usan la historia de los saltos para predecirlos, pero ningún predictor adivina datos aleatorios.

Antes de leer las conclusiones de la lección, **escribe las tuyas**: las **3 ideas más importantes** que crees haber aprendido en toda la lección, una frase para cada una.

**Conclusiones:**

1. **El procesador predice cada salto para no esperar**, y un contador de 0 a 3 (de 2 bits) falla cuando el resultado cambia: a menudo con los datos desordenados, casi nunca con los datos en orden.

2. **Cada predicción errónea cuesta la resolución más la penalización**, unos 11 ciclos en CondMove-random: las mismas instrucciones tardan 2,54 u 8,08 ciclos por operación.

3. **Una máscara quita el salto de un if**: comparaciones SIMD y almacenamientos con máscara (masked store), sin predicciones erróneas. CondMove-SIMD: 0,76 ciclos por operación, con los datos en cualquier orden.

# Català: Lliçó 6. I si el camí depèn de les dades?

Un bucle amb un if: com endevina el processador els salts, quant costa equivocar-se, i com una màscara SIMD treu el salt.

Quatre parts curtes, uns 50 minuts en total. Fes abans les lliçons 1 a 5.

*Text de la lliçó `L6-branches` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 6. I si el camí depèn de les dades?

*id: `welcome` · step*

A les lliçons 1 a 5 cada iteració executava les mateixes instruccions. Amb un **if**, el camí depèn de les dades, i el processador ha d'endevinar el camí de l'execució abans de conèixer el resultat de l'if. En aquesta lliçó descobreixes quant costa equivocar-se, i com evitar-ho.

Fes les **quatre parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. El camí depèn de les dades
2. El que costa equivocar-se
3. Treure el salt: una màscara
4. El teu torn: un if amb else

Final: El que ja saps fer

---

## Targeta 2 — Un bucle amb un if

*id: `cm-program` · step*

Dos salts condicionals: la instrucció 4 (l'if) i la 8 (el for). Pres: T; no pres: N.

**C2.1** (Requadre 1/4)

CondMove-sorted copia a C els elements de A més petits que B[i].

**C2.2** (Requadre 2/4)

El processador veu l'**if** així: carrega (load) a i b, els compara, i la **instrucció 4** decideix el camí. Si a ≥ b, va a Next, per sobre de l'emmagatzematge (store).

**C2.3** (Requadre 3/4)

I el **for**: la **instrucció 8** torna a Loop mentre i ≠ N.

**C2.4** (Requadre 4/4)

Dos **salts condicionals**. Un salt que va a la seva etiqueta és **pres**: **T**. Si no salta, continua a la instrucció següent: **no pres**, **N**.

---

## Pregunta 3 — De les dades a la traça

*id: `q-trace` · question · single*

La **traça** d'un salt: els seus resultats, en ordre. Amb N = 16, tots els B[i] valen 0,5, i A té aquests valors, en ordre:

**0,20 0,21 0,23 0,27 0,33 0,33 0,37 0,40 0,46 0,49 0,54 0,56 0,68 0,72 0,84 0,86**

**Quina és la traça de la instrucció 4?**

- ***N**N**N**N**N**N**N**N**N**N***TTTTTT**** — *✅ Correcta*
  - Sí: els 10 valors més petits que 0,5 no prenen el salt (N), i es copien; els altres 6 salten (T) per sobre de l'emmagatzematge (store).
- ****TTTTTTTTTT***N**N**N**N**N**N*** — *❌ Incorrecta*
  - Al revés: el salt es pren quan a ≥ b, quan l'element no es copia.
- ***N**N**N**N**N**N**N**N**N***TTTTTTT**** — *❌ Incorrecta*
  - Gairebé: compta un altre cop els valors més petits que 0,5.
- ****TTTTTTTTTTTTTTT***N*** — *❌ Incorrecta*
  - Aquesta és la traça de la instrucció 8, el salt del bucle.

**Pista:** El primer valor, 0,20: és a ≥ b? Aleshores, el salt va a Next?

---

## Targeta 4 — Les traces, al simulador

*id: `trace-check` · step*

Instrucció 4: *N**N**N**N**N**N**N**N**N**N***TTTTTT**. Instrucció 8: **TTTTTTTTTTTTTTT***N*.

La traça surt de les dades: el salt de l'if segueix els valors de A; el del bucle, i.

**C4.1** (Requadre 1/4)

Simulem CondMove-sorted (N = 16).

**C4.2** (Requadre 2/4)

L'execució funcional: A, amb els seus 16 valors en ordre, i B, tot 0,5: aquests valors decideixen el camí.

**C4.3** (Requadre 3/4)

Nou: la **traça** de la instrucció 4, una casella per execució. Una casella fosca és pres; una de clara, no pres.

**C4.4** (Requadre 4/4)

I la de la instrucció 8: sempre pres, excepte en sortir del bucle, a l'execució 16.

---

## Pregunta 5 — Les mateixes dades, desordenades

*id: `q-order` · question · single*

CondMove-random: els mateixos 16 valors de A, en ordre aleatori; B continua sent 0,5:

**0,46 0,56 0,27 0,54 0,49 0,68 0,84 0,33 0,86 0,40 0,21 0,23 0,37 0,33 0,72 0,20**

**Què canvia a la traça de la instrucció 4?**

- **Les mateixes 10 N i 6 T, barrejades** — *✅ Correcta*
  - Sí: cada valor dona el mateix resultat que abans, però en un altre ordre: *N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*.
- **Res: els valors són els mateixos, així que la traça és la mateixa** — *❌ Incorrecta*
  - La traça va en l'ordre de les execucions. Què dona ara el segon valor, 0,56?
- **Meitat T i meitat N, perquè l'ordre dels valors és aleatori** — *❌ Incorrecta*
  - Quants dels 16 valors són més petits que 0,5? Depèn aquest nombre de l'ordre?

**Pista:** Escriu T o N sota cada valor: T quan el valor és 0,5 o més.

---

## Targeta 6 — El processador endevina

*id: `predictor` · step*

Un comptador de 0 a 3 per salt: 2 o 3 prediu T; després +1 amb T, −1 amb N, entre 0 i 3. Comença a 1 (cap endavant) o 3 (cap enrere).

**C6.1** (Requadre 1/6)

Simulem CondMove-random (N = 16).

**C6.2** (Requadre 2/6)

La traça de CondMove-random: les mateixes 10 N i 6 T, barrejades.

**C6.3** (Requadre 3/6)

La instrucció 4 necessita t, i t necessita a i b: dues càrregues (load) de 4 cicles. Fins aleshores, quina instrucció va després del salt? El processador no espera: **prediu** el resultat, i continua.

**C6.4** (Requadre 4/6)

Cada salt té un **comptador de 0 a 3**. Amb 2 o 3 prediu T; amb 0 o 1, N. Després el comptador puja 1 amb T, i baixa 1 amb N, sense baixar de 0 ni passar de 3.

Comença a 3 en un salt cap enrere (8), perquè un bucle sol repetir-se; a 1 en un cap endavant (4).

**C6.5** (Requadre 5/6)

**1a execució.** El comptador és a 1: prediu N. El resultat és N: **encerta**. El comptador baixa a 0.

**C6.6** (Requadre 6/6)

**2a execució.** A 0 prediu N, però el resultat és T: una **predicció errònia**. El comptador puja a 1.

---

## Pregunta 7 — Fes de predictor

*id: `q-misses` · question · numbers*

**Quantes de les 16 execucions de cada traça es prediuen malament?**

**1. Instrucció 8  
**TTTTTTTTTTTTTTT***N*** — Resposta correcta: 1 de 16 (tolerància 0)
- *Si encerta:* Sí: només l'última, en acabar el bucle.
- *Si falla:* Comença a 3. Quan baixa de 2?

**2. Instrucció 4, dades en ordre  
*N**N**N**N**N**N**N**N**N**N***TTTTTT**** — Resposta correcta: 2 de 16 (tolerància 0)
- *Si encerta:* Sí: les dues primeres T. El comptador, a 0 després de les N, necessita dos errors per arribar a 2.
- *Si falla:* Després de les 10 N, on és el comptador? Quantes T necessita per arribar a 2?

**3. Instrucció 4, dades desordenades  
*N***T***N***T***N***TT***N***T***N**N**N**N**N***T***N*** — Resposta correcta: 8 de 16 (tolerància 0)
- *Si encerta:* Sí: la meitat. Amb dades desordenades, el comptador gairebé no ajuda.
- *Si falla:* Escriu el comptador abans de cada execució: comença a 1, i es queda entre 0 i 3.

**Pista:** Desordenades: ja has vist les dues primeres execucions, amb el comptador a 1 i a 0, i una predicció errònia.

**Mostra-m'ho:** El comptador abans de cada execució de la instrucció 4:

En ordre: 1 0 0 0 0 0 0 0 0 0 0 1 2 3 3 3.  
Desordenades: 1 0 1 0 1 0 1 2 1 2 1 0 0 0 0 1.

---

## Targeta 8 — On s'equivoca

*id: `misses` · step*

En ordre: 2 prediccions errònies de la instrucció 4; desordenades: 8. **El comptador falla quan el resultat canvia**: importa quantes vegades canvia, no quantes T hi ha.

**C8.1** (Requadre 1/4)

Una **marca taronja** sota una casella és una predicció errònia. Amb les dades desordenades, 8 de 16: cada vegada que el resultat canvia, el comptador encara prediu l'anterior.

Assenyala una casella per veure el comptador abans d'aquella execució.

**C8.2** (Requadre 2/4)

Simulem CondMove-sorted (N = 16).

**C8.3** (Requadre 3/4)

Amb les dades en ordre, 2: les dues primeres T, després del canvi de N a T.

**C8.4** (Requadre 4/4)

I el salt del bucle, només al final. El que importa és **quantes vegades canvia el resultat**.

---

## Targeta 9 — El que has après

*id: `recap-1` · step*

> Ara saps escriure la traça d'un salt, i comptar-ne les prediccions errònies com el processador.

**La traça** surt de les dades, en l'ordre de les execucions.

**El comptador** falla quan el resultat canvia: poques vegades amb les dades en ordre, la meitat desordenades.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. La traça.** D'on surt la traça del salt d'un if?

**2. La predicció.** Per què prediu el processador un salt, i com ho fa el comptador?

**3. L'ordre.** Per què falla més el comptador amb les dades desordenades?

**Conclusions:**

1. **De les dades**: cada element dona un resultat, T o N, i la traça els guarda en l'ordre de les execucions.

2. **Per no esperar** les càrregues (load) i la comparació: continua pel camí predit. El comptador prediu T amb 2 o 3, i es mou cap a cada resultat, entre 0 i 3.

3. **El resultat canvia sovint**, i a cada canvi el comptador encara prediu l'anterior: 8 de 16, davant de 2 amb les dades en ordre.

---

## Pregunta 10 — I el temps?

*id: `q-time` · question · single*

Amb N = 1.000, els dos programes executen les mateixes 7.508 instruccions. En ordre, 3 prediccions errònies; desordenades, 489.

**Quant trigarà CondMove-random, comparat amb CondMove-sorted?**

- **Diverses vegades més** — *✅ Correcta*
  - Sí: el processador no sap que es va equivocar fins que el salt s'executa, i aleshores torna a començar pel camí bo. Vegem quant.
- **El mateix: les mateixes instruccions, amb els mateixos valors** — *❌ Incorrecta*
  - Després d'una predicció errònia, poden continuar entrant instruccions?
- **Una mica més: cada predicció errònia costa el cicle del salt** — *❌ Incorrecta*
  - Fins quan no sap el processador que es va equivocar? Mira què espera el salt.

**Pista:** Fins que el salt s'executa, el processador no sap si va triar bé. El salt espera les càrregues (load) i la comparació: més de 5 cicles. I quant triga una operació?

---

## Targeta 11 — Les mateixes instruccions, un altre temps

*id: `time-check` · step*

CondMove-sorted, 2,54 cicles per operació; CondMove-random, 8,08: **les mateixes instruccions, 3 vegades més temps**.

**C11.1** (Requadre 1/5)

Simulem CondMove-sorted (N = 1.000).

**C11.2** (Requadre 2/5)

**CondMove-sorted: `{{cyclesPerAlgOp}}`** cicles per operació.

**C11.3** (Requadre 3/5)

Simulem CondMove-random (N = 1.000).

**C11.4** (Requadre 4/5)

**CondMove-random: `{{cyclesPerAlgOp}}`** cicles per operació.

**C11.5** (Requadre 5/5)

Nou als resultats: els **salts mal predits**. 488 de la instrucció 4, i 1 en sortir del bucle.

---

## Targeta 12 — Una predicció errònia al timeline

*id: `timeline` · step*

Les dues primeres iteracions de CondMove-random. A la segona iteració, la instrucció 4 es prediu malament: és la 2a execució de la traça.

**Resolució**, les primeres cel·les vermelles: el salt espera les càrregues (load) i la comparació, i s'executa al cicle 10.

**Penalització**, les cel·les vermelles de sota: 5 cicles més, fins que entren les instruccions bones, al cicle 16.

> Entre el cicle 3 i el 16 no entra cap instrucció: aquesta és la pèrdua.

---

## Pregunta 13 — El preu d'equivocar-se

*id: `q-cost` · question · numbers*

CondMove-sorted: 2.540 cicles, 3 prediccions errònies. CondMove-random: 8.076 cicles, 489.

**Quants cicles costa cada predicció errònia?**

**1. Cost** — Resposta correcta: 11.4 cicles (tolerància 0.4)
- *Si encerta:* Sí: (8.076 − 2.540) ÷ (489 − 3) = 11,4 cicles. Al timeline, 13 cicles sense entrar instruccions, menys els 2,5 que la iteració trigaria igualment.
- *Si falla:* Els cicles de més de CondMove-random vénen de les seves prediccions errònies de més.

**Pista:** Divideix la diferència de cicles per la diferència de prediccions errònies.

---

## Targeta 14 — El temps d'un bucle amb un if

*id: `rule` · step*

> temps ≈ mínim + prediccions errònies per operació × cost d'una

**El mínim**, amb el mètode de la Lliçó 3: P1, 2 càrregues (load) i mig emmagatzematge (store) per iteració (l'if el salta la meitat de les vegades), 2,5 cicles.

**El cost**: uns 11 cicles, mesurats. Depèn de quant espera el salt les seves dades (la resolució), més la penalització, 5 a L6-CPU.

CondMove-random: 2,5 + 0,489 × 11,4 = 8,1 cicles per operació.  
CondMove-sorted: 2,5 + 0,003 × 11,4 = 2,54.

---

## Pregunta 15 — CondMove-90: prediu-ne el temps

*id: `q-90` · question · numbers*

CondMove-90: B[i] = 0,9, així que es copien 9 de cada 10 elements. Els seus salts es prediuen malament 96 vegades en 1.000 operacions.

**Quant trigarà?**

**1. El mínim** — Resposta correcta: 2.9 cicles/oper. alg. (tolerància 0.02)
- *Si encerta:* Sí: P1, 2 càrregues (load) i 0,9 emmagatzematges (store) per iteració.
- *Si falla:* Quines instruccions van a P1, i quantes vegades s'executa ara l'emmagatzematge?

**2. El temps** — Resposta correcta: 4.0 cicles/oper. alg. (tolerància 0.15)
- *Si encerta:* Sí: 2,9 + 0,096 × 11,4 = 4,0 cicles per operació.
- *Si falla:* El mínim, més les prediccions errònies per operació pel cost d'una.

**Pista:** La regla de la targeta anterior. Quantes prediccions errònies hi ha per operació?

---

## Targeta 16 — La regla, comprovada

*id: `check-90` · step*

La teva predicció: `{{answerCheck.q-90.1}}`. Menys canvis del resultat, menys prediccions errònies: 4,05 cicles per operació, davant de 8,08.

**C16.1** (Requadre 1/3)

Simulem CondMove-90 (N = 1.000).

**C16.2** (Requadre 2/3)

**CondMove-90: `{{cyclesPerAlgOp}}`** cicles per operació.

**C16.3** (Requadre 3/3)

96 salts mal predits: 95 de l'if i 1 en sortir del bucle.

---

## Targeta 17 — El que has après

*id: `recap-2` · step*

> Ara saps estimar quant costen les prediccions errònies d'un bucle.

**El cost d'una**: la resolució més la penalització, uns 11 cicles a CondMove.

**El temps**: el mínim + prediccions errònies per operació × aquest cost.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. El cost.** Quant costa una predicció errònia, i d'on surten aquests cicles?

**2. El temps.** Com estimes el temps d'un bucle amb un if?

**3. Les dades.** Per què triga més CondMove-random que CondMove-90, si fan la mateixa feina?

**Conclusions:**

1. **Uns 11 cicles a CondMove-random**. Mentre el salt espera les càrregues (load) i la comparació (la resolució), i durant la penalització, 5 cicles, **no entra cap instrucció**.

2. **El mínim**, amb el mètode de la Lliçó 3, **més les prediccions errònies per operació × el cost d'una**: 2,9 + 0,096 × 11,4 = 4,0 per a CondMove-90.

3. **El seu resultat canvia més vegades**: 489 prediccions errònies davant de 96, i cadascuna costa el mateix.

---

## Targeta 18 — Un if sense salt

*id: `simd-mask` · step*

CondMove-SIMD: una comparació dona una màscara, i l'emmagatzematge amb màscara escriu només els carrils amb la màscara certa. Sense salt de l'if.

**C18.1** (Requadre 1/4)

CondMove-SIMD: el mateix bucle, de 4 en 4, com a la Lliçó 5. I sense el salt de l'if.

**C18.2** (Requadre 2/4)

La comparació SIMD dona una **màscara**: a cada carril, cert si a < b (l'element es copia), i fals si no.

**C18.3** (Requadre 3/4)

L'**emmagatzematge amb màscara** (masked store) escriu a C només els carrils on la màscara és certa. S'executa a totes les iteracions.

**C18.4** (Requadre 4/4)

Només queda un salt: el del bucle, que gairebé sempre es prediu bé. El camí ja no depèn de les dades.

---

## Pregunta 19 — CondMove-SIMD: prediu-ne el temps

*id: `q-simd` · question · numbers*

Aplica el mètode de la Lliçó 5. **Quants cicles per operació trigarà CondMove-SIMD?**

**1. CondMove-SIMD** — Resposta correcta: 0.75 cicles/oper. alg. (tolerància 0.01)
- *Si encerta:* Sí: P1, amb 3 instruccions VMEM per iteració (2 càrregues (load) i l'emmagatzematge amb màscara (masked store)): 3 ÷ 4 = 0,75. Sense salt de l'if, no hi ha prediccions errònies per sumar: el temps és el mínim.
- *Si falla:* El recurs més ocupat per iteració, ÷ les 4 operacions d'una iteració. S'executa ara sempre l'emmagatzematge?
- *Si es passa:* Cada iteració fa 4 operacions: has dividit per 4?

**Pista:** Mira els ports de la taula del programa: quin port fan servir més instruccions per iteració?

---

## Targeta 20 — CondMove-SIMD, al simulador

*id: `simd-check` · step*

**0,76 cicles per operació**: 10 vegades menys temps que CondMove-random (8,08), i 3 vegades menys que CondMove-sorted (2,54).

**L'ordre de les dades ja no importa**: no hi ha salt de l'if per endevinar.

*(Nota)* Un compilador real sol afegir un salt que evita l'emmagatzematge (store) quan la màscara és tota falsa. Amb escalars, un moviment condicional (cmov) també treu el salt.

**C20.1** (Requadre 1/5)

Simulem CondMove-SIMD (N = 1.000).

**C20.2** (Requadre 2/5)

**CondMove-SIMD: `{{cyclesPerAlgOp}}`** cicles per operació. Vas dir `{{answer.q-simd.0}}`.

**C20.3** (Requadre 3/5)

Calcula el mateix? Comparem els seus resultats amb els de CondMove-random.

**C20.4** (Requadre 4/5)

**Els mateixos resultats**: els 1.000 elements de C.

**C20.5** (Requadre 5/5)

I una sola predicció errònia: el final del bucle.

---

## Targeta 21 — El que has après

*id: `recap-3` · step*

> Ara saps treure el salt d'un if amb una màscara.

**La màscara** tria els carrils: el camí no depèn de les dades.

**El temps**: el mètode de la Lliçó 5, sigui quin sigui l'ordre de les dades.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. La màscara.** Com fa CondMove-SIMD l'if sense un salt?

**2. El temps.** Per què triga CondMove-SIMD 0,76 cicles per operació, amb les dades en qualsevol ordre?

**3. El preu.** Què fa CondMove-SIMD que el programa escalar no feia?

**Conclusions:**

1. **Una comparació dona una màscara**, certa o falsa a cada carril, i **l'emmagatzematge amb màscara** (masked store) escriu només els carrils amb la màscara certa. Tots dos s'executen a totes les iteracions.

2. **Limita P1**, amb 3 instruccions VMEM per iteració, i cadascuna fa 4 operacions: 3 ÷ 4 = 0,75. **Cap salt no depèn de les dades**, així que no hi ha prediccions errònies per pagar.

3. **Executa sempre l'emmagatzematge (store)**, també quan cap carril no es copia: per això no és 4 vegades més ràpid que CondMove-sorted, sinó 3.

---

## Pregunta 22 — Un if amb else

*id: `q-ifelse` · question · numbers*

IF-else suma cada element de A a lo o a hi; A està desordenat. Mínim: 2,5 cicles per operació; els seus salts es prediuen malament 473 vegades en 1.000 operacions; cadascuna costa uns 10 cicles (el salt espera una sola càrrega (load)).

IF-simd: 8 carrils, sense salt de l'if.

**Quants cicles per operació trigarà cadascun?**

*Només predicció (es comprova a la targeta següent)*

**1. IF-else** — Resposta correcta: 7.23 cicles/oper. alg. (tolerància 0.3)

**2. IF-simd** — Resposta correcta: 0.625 cicles/oper. alg. (tolerància 0.05)

*En desar:* Predicció desada. A continuació, el simulador la comprovarà.

**Pista:** Les regles de les parts 2 i 3: el mínim + prediccions errònies per operació × cost; i el recurs més ocupat ÷ els carrils.

---

## Targeta 23 — El simulador ho comprova

*id: `ifelse-check` · step*

Les teves prediccions: `{{answerCheck.q-ifelse.0}}` i `{{answerCheck.q-ifelse.1}}`.

**IF-else**: 2,5 + 0,473 × 10 = 7,2 cicles per operació.

**IF-simd**: P2, 5 instruccions per iteració ÷ 8 carrils = 0,625; 11 vegades menys temps, sense prediccions errònies.

**C23.1** (Requadre 1/6)

Simulem IF-else (N = 1.000).

**C23.2** (Requadre 2/6)

**IF-else: `{{cyclesPerAlgOp}}`** cicles per operació.

**C23.3** (Requadre 3/6)

Simulem IF-simd (N = 1.000).

**C23.4** (Requadre 4/6)

**IF-simd: `{{cyclesPerAlgOp}}`** cicles per operació.

**C23.5** (Requadre 5/6)

Calcula el mateix? Comparem els seus resultats amb els de IF-else.

**C23.6** (Requadre 6/6)

**Els mateixos lo i hi**: són enters, així que l'ordre de les sumes no els canvia.

---

## Targeta 24 — El que ja saps fer

*id: `summary` · step*

**Escriure la traça d'un salt** a partir de les dades, i comptar-ne les prediccions errònies amb un comptador de 0 a 3 (de 2 bits).

**Estimar el temps**: el mínim + prediccions errònies per operació × el cost d'una.

**Treure el salt d'un if** amb una màscara, i predir-ne el temps.

Per a IF-else i IF-simd vas dir `{{answerCheck.q-ifelse.0}}` i `{{answerCheck.q-ifelse.1}}`; el simulador, 7,23 i 0,65.

Els processadors reals fan servir la història dels salts per predir-los, però cap predictor no endevina dades aleatòries.

Abans de llegir les conclusions de la lliçó, **escriu les teves**: les **3 idees més importants** que creus haver après en tota la lliçó, una frase per a cadascuna.

**Conclusions:**

1. **El processador prediu cada salt per no esperar**, i un comptador de 0 a 3 (de 2 bits) falla quan el resultat canvia: sovint amb les dades desordenades, gairebé mai amb les dades en ordre.

2. **Cada predicció errònia costa la resolució més la penalització**, uns 11 cicles a CondMove-random: les mateixes instruccions triguen 2,54 o 8,08 cicles per operació.

3. **Una màscara treu el salt d'un if**: comparacions SIMD i emmagatzematges amb màscara (masked store), sense prediccions errònies. CondMove-SIMD: 0,76 cicles per operació, amb les dades en qualsevol ordre.

