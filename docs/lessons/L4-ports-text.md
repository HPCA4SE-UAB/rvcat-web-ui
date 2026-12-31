# English: Lesson 4. Shared ports, and which processor you would buy

When does a loop take longer than its minimum time? **Shared ports** and port conflicts; and the method of Lesson 3 to choose a processor.

Two short parts, about 30 minutes in all. Do Lesson 3 first.

*Text of the lesson `L4-ports` (v1). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 4. Shared ports, and which processor you would buy

*id: `welcome` · step*

In Lesson 3 you learned a method that gives the minimum time of a loop without simulating. In this lesson you see when a loop takes longer than that minimum, and you use the method to choose a processor.

Do the **two parts** in order: at the end of each one you come back here.

**Parts:**

1. Shared ports: when counting is not enough
2. Your turn: which processor would you buy?

End: What you can do now

---

## Card 2 — Where we were

*id: `where` · step*

The method of Lesson 3 gives, without simulating, the minimum time of a loop: the largest of its bounds.

**Latency bound**: the longest chain of dependences (the sum of its latencies).

**Throughput bound**: the busiest resource (its instructions ÷ its capacity).

Does a loop always reach its minimum?

---

## Question 3 — PREFIX: compute its minimum

*id: `q-prefix` · question · numbers*

A new loop, **PREFIX**: it computes, for each i, Y[i] = k * (X[i] + X[i-1] + … + X[0]). It goes through X and Y with two pointers, p and q. Each iteration of the loop does one algorithmic operation (9 instructions).

**Compute the limits per iteration: look at the processor and program characteristics.**

**1. Chain of dependences (s)** — Right answer: 2 cycles/iter (tolerance 0.01)
- *If right:* Yes: 1 addition of 2 cycles. The multiplication reads s, but does not write it: it is not in the chain.
- *If wrong:* How many instructions read s and write s? Add their latencies.
- *If too high:* The multiplication reads s, but does not write it: is it in the chain of dependences of s?

**2. P1: loads and stores** — Right answer: 2 cycles/iter (tolerance 0.01)
- *If right:* Yes: the load and the store, 2 ÷ 1.
- *If wrong:* How many MEM instructions are there? P1 starts one per cycle.

**3. P3: floats** — Right answer: 2 cycles/iter (tolerance 0.01)
- *If right:* Yes: the addition and the multiplication, 2 ÷ 1.
- *If wrong:* Only the FLOAT instructions must use P3: how many are there?

**4. Dispatch: all of them** — Right answer: 2.25 cycles/iter (tolerance 0.01)
- *If right:* Yes: 9 instructions ÷ 4 = 2.25, the largest of your four limits.
- *If wrong:* All the instructions of the loop go through dispatch: how many, and how many per cycle?

**Hint:** The same steps as with V2: the longest chain of dependences, and each resource: its instructions ÷ its capacity.

**Show me:** In the table: 2 MEM rows, a load and a store; 2 FLOAT rows, an addition and a multiplication; 4 INT rows and the branch.

---

## Question 4 — PREFIX: one more row

*id: `q-group` · question · single*

**C4.1** (Box 1/2)

The Static Analysis panel has your numbers: 2.25 for dispatch and retire, 2 for P1 and for P3.

**C4.2** (Box 2/2)

But the minimum is **2.33** cycles per iteration, not 2.25: it comes from the row **P0+P2+P3**, with its mark max.

**Which instructions does the row P0+P2+P3 count?**

- **Those that can only use P0, P2 or P3** — *✅ Right*
  - Yes: 4 INT (P0, P2 or P3), the branch (only P0) and 2 floats (only P3). The 7 share 3 ports: 7 ÷ 3 = 2.33 cycles per iteration, although no port alone goes over 2.
- **The 4 INT instructions, which can go to any of the three ports** — *❌ Wrong*
  - 4 ÷ 3 = 1.33, not 2.33. Which other instructions can only go to those ports?
- **The 9 of the loop, spread over the ports that are not for memory** — *❌ Wrong*
  - 9 ÷ 3 = 3, not 2.33. Can the load and the store use P0, P2 or P3?
- **The 2 floats and the 4 INT, which share P3 in this processor** — *❌ Wrong*
  - 6 ÷ 3 = 2, not 2.33. Is an instruction missing that can only use one of the three?

**Hint:** Which ports can each type of instruction use: INT, FLOAT and the branch?

**Show me:** Hover over each number of the row P0+P2+P3: it is an instruction of the loop.

---

## Question 5 — PREFIX: why does it take longer?

*id: `q-prefix-why` · question · single*

**C5.1** (Box 1/3)

We simulate PREFIX on L3-CPU.

**C5.2** (Box 2/3)

**PREFIX: `{{cyclesPerAlgOp}}`** cycles per operation, not the 2.33 of the minimum.

Something prevents reaching the minimum. Let us look at the timeline.

**C5.3** (Box 3/3)

Look at two rows: [0,6] y = k * s, which reads s, and [1,5] s = s + x, the next addition of the chain of dependences of s.

The addition **[1,5]** has a cell with an asterisk (*) in cycle 8.

**What has happened?**

- **It waited for the port P3, taken by [0,6] y = k * s** — *✅ Right*
  - Yes: [0,5] ended in cycle 7, and in cycle 8 [0,6] and [1,5] already had their input s. Both need P3, and [0,6], older, goes first. The addition of the chain waits one cycle, and it happens in every iteration: the chain of dependences of s takes 3 cycles per iteration, not 2.
- **In cycle 8 it was still waiting for its load [1,4] x = X[p], which reads from memory** — *❌ Wrong*
  - In which cycle is the last E cell of [1,4]?
- **It waited for [0,5] s = s + x, because on this processor an addition of floats takes 3 cycles** — *❌ Wrong*
  - Count the E cells of [0,5]: in which cycle does it end?
- **It waited for a free port of the group P0+P2+P3, full with its 7 instructions** — *❌ Wrong*
  - An addition of floats can only use P3: which instruction takes P3 in cycle 8?

**Hint:** Which instruction gives s to [1,5], and when does it end? Which instruction starts in the port P3 in cycle 8?

**Show me:** Click the cell with an asterisk (*) of the row [1,5]: the details panel names the instruction that uses the port.

**After answering:**

*Box 1/1:* The details panel confirms it: a **port conflict** with [0,6], older. An instruction that is not in the chain of dependences of s makes the chain longer.

---

## Card 6 — The bound gives a minimum

*id: `prefix-min` · step*

The bound of PREFIX gives 2.33 cycles per iteration, and it takes 3. The bound is not wrong: it gives the **minimum time**, and it does not see in which order the instructions get ready.

**A port conflict can make the chain of dependences longer**: the multiplication reads the result of the addition, and gets ready in the same cycle as the next addition of the chain. The multiplication is older, and takes P3.

**The critical path goes through the chain of dependences of s and through the wait for P3**: 3 cycles per iteration, more than the 2.33 of the group of ports.

When the simulator gives more than the minimum, the timeline says why: look for the cells with an asterisk (*) in the longest chain of dependences.

**C6.1** (Box 1/1)

The **critical path** of the execution, from the end back to the start: it goes through the additions of s and through the multiplication, which takes P3 while the next addition waits (`*`).

---

## Question 7 — PREFIX with another port for floats

*id: `q-prefix-float` · question · numbers*

The processor L4-FLOAT is L3-CPU with one more port, P4, only for floats.

**What are the bounds of PREFIX on L4-FLOAT?**

**1. Latency bound** — Right answer: 2 cycles/iter (tolerance 0.05)
- *If right:* Yes: the chain of s does not change, 2 cycles per iteration.
- *If wrong:* When a port is added, does the chain of dependences change? Or the latencies?

**2. Throughput bound** — Right answer: 2.25 cycles/iter (tolerance 0.05)
- *If right:* Yes: the group becomes P0+P2+P3+P4, 7 ÷ 4 = 1.75; now dispatch limits, 9 ÷ 4 = 2.25.
- *If wrong:* Count every resource, also dispatch and retire: 9 instructions.
- *If too high:* With P4, how many ports has the group? And do the addition and the multiplication still compete for P3?

**Hint:** Latency: when a port is added, does the chain of dependences change, or the latencies? Throughput: each resource, also the groups with P4.

**Show me:** The diagram of the processor shows P4 and its types of instruction.

**After answering:**

*Box 1/2:* With P4, the Static Analysis panel has new rows: P4, P3+P4 and P0+P2+P3+P4. The largest group goes down to 7 ÷ 4 = 1.75.

*Box 2/2:* Now dispatch and retire give the throughput bound: 9 ÷ 4 = **2.25** cycles per iteration, more than the chain of s (2).

---

## Card 8 — Without the conflict

*id: `prefix-float-check` · step*

**The conflict disappears**: the multiplication and the addition of the chain of dependences of s no longer compete for one port, and the addition does not wait.

**Now dispatch limits**: 9 instructions ÷ 4 = 2.25 cycles per iteration. With P4, the group of ports goes down to 7 ÷ 4 = 1.75.

**C8.1** (Box 1/5)

We simulate PREFIX on L4-FLOAT.

**C8.2** (Box 2/5)

**PREFIX: `{{cyclesPerAlgOp}}`** cycles per operation; on L3-CPU, 3.01. The bounds gave 2.25.

**C8.3** (Box 3/5)

The Processor panel shows the use of each resource: **dispatch**, at 100%, is the limit (and retire, of the same width).

**C8.4** (Box 4/5)

The ports do not limit: P0 is at 100% only because it takes INT instructions that could also go to P2 or P3, which have free cycles.

**C8.5** (Box 5/5)

The instructions of the loop have almost no bar: their percentages of the critical path add up to less than 1%, not 100%. The time does not come from a chain of dependences.

---

## Card 9 — What you have learned

*id: `recap-prefix` · step*

> Now you can count the ports that are shared, and explain why a loop takes longer than its minimum.

**Groups of ports**: instructions that can only use the group ÷ its ports.

**Port conflicts**: they can make the chain of dependences longer.

**More than the minimum**: the asterisks (*) of the timeline say who took the port.

Before you read the conclusions of this part, **answer briefly**, in your own words, these questions:

**1. Groups of ports.** When does a group of ports limit, and how is its bound computed?

**2. More than the minimum.** Why does PREFIX take 3 cycles and not 2.33, and which change of the processor fixes it?

**Conclusions:**

1. **A group of ports limits when several types of instructions share its ports.** Its bound: the instructions that can only use those ports ÷ the number of ports. In PREFIX, 7 instructions in P0, P2 and P3: 2.33 cycles per iteration, more than any port alone (2) and than dispatch (2.25).

2. **A port conflict can make the longest chain of dependences longer, and the bounds do not see it.** The multiplication, older, takes P3 in the cycle in which the next addition of the chain of s is ready: the addition waits 1 cycle in every iteration, 3 cycles and not 2. In the timeline, look for the asterisks (*) in the chain, and who takes the port. With a second port for floats (L4-FLOAT), the conflict disappears, and PREFIX goes down to 2.26, limited by dispatch.

---

## Card 10 — Predict: a better processor for V3

*id: `buy` · step*

When V3 runs on L3-CPU (cycles per iteration):

longest chain of dependences: 2 cycles;  
P1, loads: 4 cycles;  
P3, FLOAT additions: 4 cycles;  
dispatch: 2.75 cycles.

**What is the least you must buy to speed it up?**

**Choices:**

- Another port for loads → ✗ It is still the same
- Another port for floats → ✗ It is still the same
- Both ports → ✓ Both are needed

**After answering:**

With your purchase V3 takes **`{{cyclesPerAlgOp}}`** cycles per operation (2 operations per iteration).

**Another port for loads**: the additions still need 4 cycles per iteration: **2.01** per operation, as before.

**Another port for floats**: the loads still need 4 cycles per iteration: **2.01**, as before.

**Both ports**: **1.39** per operation, 2.78 per iteration.

The Processor panel shows it: the resource that limits is at 100%. When two resources limit equally, improving only one is a waste of money.

---

## Question 11 — Why 1.39, and not 1?

*id: `q-next` · question · single*

With 2 ports for loads and 2 for floats, V3 takes 1.39 cycles per operation: 2.78 per iteration.

**Who limits now?**

- **Dispatch** — *✅ Right*
  - Yes: 11 ÷ 4 = 2.75 cycles per iteration. It was already there, behind the ports. With dispatch and retire of 6 instructions, V3 takes **1.01**: the time of Lesson 2, with far fewer resources than there.
- **The chain of dependences of sum** — *❌ Wrong*
  - It needs 2 cycles per iteration, and the iteration takes 2.78.
- **The ports for loads** — *❌ Wrong*
  - There are 4 loads, and now 2 can start per cycle: how many cycles is that?
- **The ports for floats** — *❌ Wrong*
  - There are 4 additions, and now 2 can start per cycle: how many cycles is that?

**Hint:** Repeat step 2 of the method with the new capacities, and look for the one that gives about 2.78.

**Show me:** Longest chain of dependences: 2. Loads: 4 ÷ 2. Additions: 4 ÷ 2. Dispatch: 11 ÷ 4.

---

## Question 12 — A loop that you have not seen

*id: `scale-predict` · question · numbers*

Analyse with the method the program **SCALE**, `Y[i] = a * X[i]`, on L3-CPU, the processor of the beginning.

**How many cycles per operation will it take?**

*Prediction only (checked in the next card)*

**1. SCALE** — Right answer: 2 cycles/alg oper (tolerance 0.1)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 13 — SCALE, simulated

*id: `scale-sim` · step*

Your prediction: `{{answerCheck.scale-predict.0}}`. The simulator: **`{{cyclesPerAlgOp}}`** cycles per operation.

longest chain of dependences: that of i, 1 cycle;  
port P1: the load **and the store**, 2 cycles: **it decides**;  
port P3: the multiplication, 1 cycle;  
ports P0+P2+P3: the multiplication, the 2 INT instructions and the branch, 4 ÷ 3 = 1.33 cycles;  
dispatch: 6 ÷ 4 = 1.5 cycles.

If you said 1, you counted only the chain. If you said 1.5, you forgot that the store also uses P1: without it, dispatch would rule.

**C13.1** (Box 1/3)

We simulate SCALE on L3-CPU.

**C13.2** (Box 2/3)

**SCALE: `{{cyclesPerAlgOp}}`** cycles per operation.

**C13.3** (Box 3/3)

**P1**, at 100%, is the limit. P0 is near 100% only because it takes INT instructions that could also go to P2.

---

## Question 14 — One purchase for SCALE

*id: `scale-buy` · question · single*

You can buy **only one thing** to make SCALE faster. **Which one?**

- **Another memory port** — *✅ Right*
  - Yes: P1 is the only one that limits. But how much will you gain?
- **A faster multiplication** — *❌ Wrong*
  - Is the multiplication in a chain of dependences between iterations?
- **Another port for floats** — *❌ Wrong*
  - There is one multiplication per iteration: P3 is free half of the time.
- **Wider dispatch and retire** — *❌ Wrong*
  - It needs 1.5 cycles per iteration: it is not the one that limits. Not yet.

**Hint:** Step 3 of the method: whose is the largest number?

**Show me:** Longest chain of dependences: 1; P1: 2; P3: 1; dispatch: 1.5.

---

## Question 15 — Predict: how much will you gain?

*id: `scale-new` · question · numbers*

L4-MEM, on the left, is L3-CPU with **two ports** for loads and stores. **How many cycles per operation will SCALE take?**

*Prediction only (checked in the next card)*

**1. SCALE** — Right answer: 1.5 cycles/alg oper (tolerance 0.05)

*When saved:* Prediction saved. Next, the simulator will check it.

---

## Card 16 — The new bottleneck

*id: `scale-check` · step*

The loads and stores need now 2 ÷ 2 = 1 cycle, like the chain of dependences of i. But **dispatch** still needs 6 ÷ 4 = **1.5**, and takes over. If you expected 1, half, you forgot the limit that came behind.

> Improve only what limits, and look at the limit that comes behind.

**C16.1** (Box 1/4)

We simulate SCALE on L4-MEM.

**C16.2** (Box 2/4)

**SCALE: `{{cyclesPerAlgOp}}`** cycles per operation; on L3-CPU, 2.01. You said `{{answerCheck.scale-new.0}}`.

**C16.3** (Box 3/4)

In the Static Analysis panel, the mark max is now on Dispatch and Retire: 6 ÷ 4 = 1.5. The two memory ports, P1+P4, need 1.

**C16.4** (Box 4/4)

And in the Processor panel, **dispatch** is at 99%. P0 and P2 too, but their INT instructions could also go to P3, which has free cycles.

---

## Card 17 — What you can do now

*id: `summary` · step*

**Count the shared ports, and tell why a loop takes longer than its minimum** (PREFIX: a port conflict on its chain).

**Choose what is worth improving, and predict how much you gain.**

The method gives a **minimum**. If a loop takes longer, something prevents reaching it: port conflicts, data that are not in the cache, mispredicted branches. **In Lesson 5**: instructions that do several operations at once.

# Castellano: Lección 4. Puertos compartidos, y qué procesador comprarías

¿Cuándo tarda un bucle más que su tiempo mínimo? Los **puertos compartidos** y los conflictos de puerto; y el método de la Lección 3 para elegir un procesador.

Dos partes cortas, unos 30 minutos en total. Haz antes la Lección 3.

*Texto de la lección `L4-ports` (v1). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 4. Puertos compartidos, y qué procesador comprarías

*id: `welcome` · step*

En la Lección 3 aprendiste un método que da el tiempo mínimo de un bucle sin simular. En esta lección ves cuándo un bucle tarda más que ese mínimo, y usas el método para elegir un procesador.

Haz las **dos partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Puertos compartidos: cuando contar no basta
2. Tu turno: ¿qué procesador comprarías?

Final: Lo que ya sabes hacer

---

## Tarjeta 2 — Dónde estábamos

*id: `where` · step*

El método de la Lección 3 da, sin simular, el tiempo mínimo de un bucle: la mayor de sus cotas.

**Cota de latencia**: la cadena de dependencias más larga (la suma de sus latencias).

**Cota de throughput**: el recurso más ocupado (sus instrucciones ÷ su capacidad).

¿Alcanza siempre un bucle su mínimo?

---

## Pregunta 3 — PREFIX: calcula su mínimo

*id: `q-prefix` · question · numbers*

Un bucle nuevo, **PREFIX**: calcula, para cada i, Y[i] = k * (X[i] + X[i-1] + … + X[0]). Recorre X e Y con dos punteros, p y q. Cada iteración del bucle realiza una operación algorítmica (9 instrucciones).

**Calcula los límites por iteración: fíjate en las características del procesador y del programa.**

**1. Cadena de dependencias (s)** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 1 suma de 2 ciclos. La multiplicación lee s, pero no la escribe: no está en la cadena.
- *Si falla:* ¿Cuántas instrucciones leen s y escriben s? Suma sus latencias.
- *Si se pasa:* La multiplicación lee s, pero no la escribe: ¿está en la cadena de dependencias de s?

**2. P1: cargas (loads) y almacenamientos** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: la carga (load) y el almacenamiento, 2 ÷ 1.
- *Si falla:* ¿Cuántas instrucciones MEM hay? P1 empieza una por ciclo.

**3. P3: floats** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: la suma y la multiplicación, 2 ÷ 1.
- *Si falla:* Solo las instrucciones FLOAT tienen que usar P3: ¿cuántas hay?

**4. Dispatch: todas** — Respuesta correcta: 2.25 ciclos/iter (tolerancia 0.01)
- *Si acierta:* Sí: 9 instrucciones ÷ 4 = 2,25, el mayor de tus cuatro límites.
- *Si falla:* Todas las instrucciones del bucle pasan por dispatch: ¿cuántas son, y cuántas por ciclo?

**Pista:** Los mismos pasos que con V2: la cadena de dependencias más larga, y cada recurso: sus instrucciones ÷ su capacidad.

**Muéstrame:** En la tabla: 2 filas MEM, una carga (load) y un almacenamiento; 2 filas FLOAT, una suma y una multiplicación; 4 filas INT y el salto.

---

## Pregunta 4 — PREFIX: una fila más

*id: `q-group` · question · single*

**C4.1** (Recuadro 1/2)

El panel de análisis estático tiene tus números: 2,25 para dispatch y retire, 2 para P1 y para P3.

**C4.2** (Recuadro 2/2)

Pero el mínimo es **2,33** ciclos por iteración, no 2,25: lo da la fila **P0+P2+P3**, con su marca max.

**¿Qué instrucciones cuenta la fila P0+P2+P3?**

- **Las que solo pueden usar P0, P2 o P3** — *✅ Correcta*
  - Sí: 4 INT (P0, P2 o P3), el salto (solo P0) y 2 de floats (solo P3). Las 7 comparten 3 puertos: 7 ÷ 3 = 2,33 ciclos por iteración, aunque ningún puerto por separado pase de 2.
- **Las 4 instrucciones INT, que pueden ir a cualquiera de los tres puertos** — *❌ Incorrecta*
  - 4 ÷ 3 = 1,33, no 2,33. ¿Qué otras instrucciones solo pueden ir a esos puertos?
- **Las 9 del bucle, repartidas entre los puertos que no son de memoria** — *❌ Incorrecta*
  - 9 ÷ 3 = 3, no 2,33. ¿Pueden la carga (load) y el almacenamiento usar P0, P2 o P3?
- **Las 2 de floats y las 4 INT, que comparten P3 en este procesador** — *❌ Incorrecta*
  - 6 ÷ 3 = 2, no 2,33. ¿Falta alguna instrucción que solo pueda usar uno de los tres?

**Pista:** ¿Qué puertos puede usar cada tipo de instrucción: INT, FLOAT y el salto?

**Muéstrame:** Pasa el ratón por cada número de la fila P0+P2+P3: es una instrucción del bucle.

---

## Pregunta 5 — PREFIX: ¿por qué tarda más?

*id: `q-prefix-why` · question · single*

**C5.1** (Recuadro 1/3)

Simulamos PREFIX en L3-CPU.

**C5.2** (Recuadro 2/3)

**PREFIX: `{{cyclesPerAlgOp}}`** ciclos por operación, no los 2,33 del mínimo.

Algo impide alcanzar el mínimo. Veamos el timeline.

**C5.3** (Recuadro 3/3)

Fíjate en dos filas: [0,6] y = k * s, que lee s, y [1,5] s = s + x, la suma siguiente de la cadena de dependencias de s.

La suma **[1,5]** tiene una celda con un asterisco (*) en el ciclo 8.

**¿Qué ha pasado?**

- **Esperó al puerto P3, que ocupó [0,6] y = k * s** — *✅ Correcta*
  - Sí: [0,5] acabó en el ciclo 7, y en el ciclo 8 [0,6] y [1,5] ya tenían su entrada s. Las dos necesitan P3, y va primero [0,6], más antigua. La suma de la cadena espera un ciclo, y pasa en cada iteración: la cadena de dependencias de s tarda 3 ciclos por iteración, no 2.
- **En el ciclo 8 todavía esperaba a su carga (load) [1,4] x = X[p], que lee de memoria** — *❌ Incorrecta*
  - ¿En qué ciclo está la última celda E de [1,4]?
- **Esperaba a [0,5] s = s + x, porque en este procesador una suma de floats tarda 3 ciclos** — *❌ Incorrecta*
  - Cuenta las celdas E de [0,5]: ¿en qué ciclo acaba?
- **Esperó a un puerto libre del grupo P0+P2+P3, lleno con sus 7 instrucciones** — *❌ Incorrecta*
  - Una suma de floats solo puede usar P3: ¿qué instrucción ocupa P3 en el ciclo 8?

**Pista:** ¿Qué instrucción le da s a [1,5], y cuándo acaba? ¿Qué instrucción empieza en el puerto P3 en el ciclo 8?

**Muéstrame:** Haz clic en la celda con un asterisco (*) de la fila [1,5]: el panel de detalles nombra la instrucción que usa el puerto.

**Después de responder:**

*Recuadro 1/1:* El panel de detalles lo confirma: un **conflicto de puerto** con [0,6], más antigua. Una instrucción que no está en la cadena de dependencias de s alarga la cadena.

---

## Tarjeta 6 — La cota da un mínimo

*id: `prefix-min` · step*

La cota de PREFIX da 2,33 ciclos por iteración, y tarda 3. La cota no se equivoca: da el **tiempo mínimo**, y no ve en qué orden quedan listas las instrucciones.

**Un conflicto de puerto puede alargar la cadena de dependencias**: la multiplicación lee el resultado de la suma, y queda lista en el mismo ciclo que la suma siguiente de la cadena. La multiplicación es más antigua, y ocupa P3.

**El camino crítico pasa por la cadena de dependencias de s y por la espera de P3**: 3 ciclos por iteración, más que los 2,33 del grupo de puertos.

Cuando el simulador da más que el mínimo, el timeline dice por qué: busca las celdas con un asterisco (*) en la cadena de dependencias más larga.

**C6.1** (Recuadro 1/1)

El **camino crítico** de la ejecución, desde el final hacia el principio: pasa por las sumas de s y por la multiplicación, que ocupa P3 mientras la suma siguiente espera (`*`).

---

## Pregunta 7 — PREFIX con otro puerto de floats

*id: `q-prefix-float` · question · numbers*

El procesador L4-FLOAT es L3-CPU con un puerto más, P4, solo para floats.

**¿Qué cotas tiene PREFIX en L4-FLOAT?**

**1. Cota de latencia** — Respuesta correcta: 2 ciclos/iter (tolerancia 0.05)
- *Si acierta:* Sí: la cadena de s no cambia, 2 ciclos por iteración.
- *Si falla:* Al añadir un puerto, ¿cambia la cadena de dependencias? ¿O las latencias?

**2. Cota de throughput** — Respuesta correcta: 2.25 ciclos/iter (tolerancia 0.05)
- *Si acierta:* Sí: el grupo pasa a P0+P2+P3+P4, 7 ÷ 4 = 1,75; ahora limita dispatch, 9 ÷ 4 = 2,25.
- *Si falla:* Cuenta todos los recursos, también dispatch y retire: 9 instrucciones.
- *Si se pasa:* Con P4, ¿cuántos puertos tiene el grupo? ¿Y aún compiten la suma y la multiplicación por P3?

**Pista:** Latencia: al añadir un puerto, ¿cambia la cadena de dependencias, o cambian las latencias? Throughput: cada recurso, también los grupos con P4.

**Muéstrame:** El diagrama del procesador muestra P4 y sus tipos de instrucción.

**Después de responder:**

*Recuadro 1/2:* Con P4, el panel de análisis estático tiene filas nuevas: P4, P3+P4 y P0+P2+P3+P4. El grupo mayor baja a 7 ÷ 4 = 1,75.

*Recuadro 2/2:* Ahora dispatch y retire dan la cota de throughput: 9 ÷ 4 = **2,25** ciclos por iteración, más que la cadena de s (2).

---

## Tarjeta 8 — Sin el conflicto

*id: `prefix-float-check` · step*

**El conflicto desaparece**: la multiplicación y la suma de la cadena de dependencias de s ya no compiten por un solo puerto, y la suma no espera.

**Ahora limita dispatch**: 9 instrucciones ÷ 4 = 2,25 ciclos por iteración. Con P4, el grupo de puertos baja a 7 ÷ 4 = 1,75.

**C8.1** (Recuadro 1/5)

Simulamos PREFIX en L4-FLOAT.

**C8.2** (Recuadro 2/5)

**PREFIX: `{{cyclesPerAlgOp}}`** ciclos por operación; en L3-CPU, 3,01. Las cotas daban 2,25.

**C8.3** (Recuadro 3/5)

El panel del procesador muestra el uso de cada recurso: **dispatch**, al 100%, es el límite (y retire, del mismo ancho).

**C8.4** (Recuadro 4/5)

Los puertos no limitan: P0 está al 100% solo porque recibe instrucciones INT que también podrían ir a P2 o P3, que tienen ciclos libres.

**C8.5** (Recuadro 5/5)

Las instrucciones del bucle casi no tienen barra: sus porcentajes del camino crítico suman menos del 1%, no el 100%. El tiempo no viene de una cadena de dependencias.

---

## Tarjeta 9 — Lo que has aprendido

*id: `recap-prefix` · step*

> Ahora sabes contar los puertos compartidos, y explicar por qué un bucle tarda más que su mínimo.

**Grupos de puertos**: instrucciones que solo pueden usar el grupo ÷ sus puertos.

**Conflictos de puerto**: pueden alargar la cadena de dependencias.

**Más que el mínimo**: los asteriscos (*) del timeline dicen quién ocupó el puerto.

Antes de leer las conclusiones de esta parte, **responde brevemente**, con tus palabras, a estas preguntas:

**1. Grupos de puertos.** ¿Cuándo limita un grupo de puertos, y cómo se calcula su cota?

**2. Más que el mínimo.** ¿Por qué PREFIX tarda 3 ciclos y no 2,33, y qué cambio del procesador lo arregla?

**Conclusiones:**

1. **Un grupo de puertos limita cuando varios tipos de instrucciones comparten sus puertos.** Su cota: las instrucciones que solo pueden usar esos puertos ÷ el número de puertos. En PREFIX, 7 instrucciones en P0, P2 y P3: 2,33 ciclos por iteración, más que cualquier puerto por separado (2) y que dispatch (2,25).

2. **Un conflicto de puerto puede alargar la cadena de dependencias más larga, y las cotas no lo ven.** La multiplicación, más antigua, ocupa P3 en el ciclo en que la suma siguiente de la cadena de s está lista: la suma espera 1 ciclo en cada iteración, 3 ciclos y no 2. En el timeline, busca los asteriscos (*) en la cadena, y quién ocupa el puerto. Con un segundo puerto de floats (L4-FLOAT), el conflicto desaparece, y PREFIX baja a 2,26, limitado por dispatch.

---

## Tarjeta 10 — Predice: un procesador mejor para V3

*id: `buy` · step*

Al ejecutar V3 en L3-CPU (ciclos por iteración):

cadena de dependencias más larga: 2 ciclos;  
P1, cargas (loads): 4 ciclos;  
P3, sumas FLOAT: 4 ciclos;  
dispatch: 2,75 ciclos.

**¿Qué es lo mínimo que hay que comprar para acelerarlo?**

**Opciones:**

- Otro puerto para cargas (loads) → ✗ Sigue igual
- Otro puerto para floats → ✗ Sigue igual
- Los dos puertos → ✓ Hacen falta los dos

**Después de responder:**

Con tu compra V3 tarda **`{{cyclesPerAlgOp}}`** ciclos por operación (2 operaciones por iteración).

**Otro puerto para cargas (loads)**: las sumas siguen necesitando 4 ciclos por iteración: **2,01** por operación, como antes.

**Otro puerto para floats**: las cargas siguen necesitando 4 ciclos por iteración: **2,01**, como antes.

**Los dos puertos**: **1,39** por operación, 2,78 por iteración.

El panel del procesador lo muestra: el recurso que limita está al 100%. Cuando dos recursos limitan por igual, mejorar solo uno es tirar el dinero.

---

## Pregunta 11 — ¿Por qué 1,39 y no 1?

*id: `q-next` · question · single*

Con 2 puertos para cargas (loads) y 2 para floats, V3 tarda 1,39 ciclos por operación: 2,78 por iteración.

**¿Quién limita ahora?**

- **El dispatch** — *✅ Correcta*
  - Sí: 11 ÷ 4 = 2,75 ciclos por iteración. Ya estaba ahí, detrás de los puertos. Con dispatch y retire de 6 instrucciones, V3 tarda **1,01**: el tiempo de la Lección 2, con muchos menos recursos que allí.
- **La cadena de dependencias de sum** — *❌ Incorrecta*
  - Necesita 2 ciclos por iteración, y la iteración tarda 2,78.
- **Los puertos de cargas** — *❌ Incorrecta*
  - Hay 4 cargas (loads), y ahora pueden empezar 2 por ciclo: ¿cuántos ciclos son?
- **Los puertos de floats** — *❌ Incorrecta*
  - Hay 4 sumas, y ahora pueden empezar 2 por ciclo: ¿cuántos ciclos son?

**Pista:** Repite el paso 2 del método con las capacidades nuevas, y busca el que da alrededor de 2,78.

**Muéstrame:** Cadena de dependencias más larga: 2. Cargas (loads): 4 ÷ 2. Sumas: 4 ÷ 2. Dispatch: 11 ÷ 4.

---

## Pregunta 12 — Un bucle que no has visto

*id: `scale-predict` · question · numbers*

Analiza con el método el programa **SCALE**, `Y[i] = a * X[i]`, en L3-CPU, el procesador del principio.

**¿Cuántos ciclos por operación tardará?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. SCALE** — Respuesta correcta: 2 ciclos/oper. alg. (tolerancia 0.1)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 13 — SCALE, simulado

*id: `scale-sim` · step*

Tu predicción: `{{answerCheck.scale-predict.0}}`. El simulador: **`{{cyclesPerAlgOp}}`** ciclos por operación.

cadena de dependencias más larga: la de i, 1 ciclo;  
puerto P1: la carga (load) **y el almacenamiento**, 2 ciclos: **es el que decide**;  
puerto P3: la multiplicación, 1 ciclo;  
puertos P0+P2+P3: la multiplicación, las 2 instrucciones INT y el salto, 4 ÷ 3 = 1,33 ciclos;  
dispatch: 6 ÷ 4 = 1,5 ciclos.

Si dijiste 1, contaste solo la cadena. Si dijiste 1,5, olvidaste que el almacenamiento también usa P1: sin él, mandaría el dispatch.

**C13.1** (Recuadro 1/3)

Simulamos SCALE en L3-CPU.

**C13.2** (Recuadro 2/3)

**SCALE: `{{cyclesPerAlgOp}}`** ciclos por operación.

**C13.3** (Recuadro 3/3)

**P1**, al 100%, es el límite. P0 está cerca del 100% solo porque recibe instrucciones INT que también podrían ir a P2.

---

## Pregunta 14 — Una compra para SCALE

*id: `scale-buy` · question · single*

Puedes comprar **una sola cosa** para que SCALE sea más rápido. **¿Cuál?**

- **Otro puerto de memoria** — *✅ Correcta*
  - Sí: P1 es el único que limita. Pero ¿cuánto ganarás?
- **Una multiplicación más rápida** — *❌ Incorrecta*
  - ¿Está la multiplicación en una cadena de dependencias entre iteraciones?
- **Otro puerto para floats** — *❌ Incorrecta*
  - Hay una multiplicación por iteración: P3 está libre la mitad del tiempo.
- **Más ancho de dispatch y de retire** — *❌ Incorrecta*
  - Necesita 1,5 ciclos por iteración: no es el que limita. Todavía no.

**Pista:** Paso 3 del método: ¿de quién es el número mayor?

**Muéstrame:** Cadena de dependencias más larga: 1; P1: 2; P3: 1; dispatch: 1,5.

---

## Pregunta 15 — Predice: ¿cuánto ganarás?

*id: `scale-new` · question · numbers*

L4-MEM, a la izquierda, es L3-CPU con **dos puertos** para cargas (loads) y almacenamientos. **¿Cuántos ciclos por operación tardará SCALE?**

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. SCALE** — Respuesta correcta: 1.5 ciclos/oper. alg. (tolerancia 0.05)

*Al guardar:* Predicción guardada. A continuación, el simulador la comprobará.

---

## Tarjeta 16 — El nuevo cuello de botella

*id: `scale-check` · step*

Las cargas (loads) y los almacenamientos necesitan ahora 2 ÷ 2 = 1 ciclo, como la cadena de dependencias de i. Pero el **dispatch** sigue necesitando 6 ÷ 4 = **1,5**, y pasa a mandar. Si esperabas 1, la mitad, olvidaste el límite que venía detrás.

> Mejora solo lo que limita, y mira qué límite viene detrás.

**C16.1** (Recuadro 1/4)

Simulamos SCALE en L4-MEM.

**C16.2** (Recuadro 2/4)

**SCALE: `{{cyclesPerAlgOp}}`** ciclos por operación; en L3-CPU, 2,01. Dijiste `{{answerCheck.scale-new.0}}`.

**C16.3** (Recuadro 3/4)

En el panel de análisis estático, la marca max está ahora en Dispatch y Retire: 6 ÷ 4 = 1,5. Los dos puertos de memoria, P1+P4, necesitan 1.

**C16.4** (Recuadro 4/4)

Y en el panel del procesador, **dispatch** está al 99%. P0 y P2 también, pero sus instrucciones INT también podrían ir a P3, que tiene ciclos libres.

---

## Tarjeta 17 — Lo que ya sabes hacer

*id: `summary` · step*

**Contar los puertos compartidos, y explicar por qué un bucle tarda más que su mínimo** (PREFIX: un conflicto de puerto en su cadena).

**Elegir qué vale la pena mejorar, y predecir cuánto se gana.**

El método da un **mínimo**. Si un bucle tarda más, algo impide alcanzarlo: conflictos de puerto, datos que no están en la cache, saltos mal predichos. **En la Lección 5**: instrucciones que hacen varias operaciones a la vez.

# Català: Lliçó 4. Ports compartits, i quin processador compraries

Quan triga un bucle més que el seu temps mínim? Els **ports compartits** i els conflictes de port; i el mètode de la Lliçó 3 per triar un processador.

Dues parts curtes, uns 30 minuts en total. Fes abans la Lliçó 3.

*Text de la lliçó `L4-ports` (v1). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 4. Ports compartits, i quin processador compraries

*id: `welcome` · step*

A la Lliçó 3 vas aprendre un mètode que dona el temps mínim d'un bucle sense simular. En aquesta lliçó veus quan un bucle triga més que aquest mínim, i fas servir el mètode per triar un processador.

Fes les **dues parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Ports compartits: quan comptar no n'hi ha prou
2. El teu torn: quin processador compraries?

Final: El que ja saps fer

---

## Targeta 2 — On érem

*id: `where` · step*

El mètode de la Lliçó 3 dona, sense simular, el temps mínim d'un bucle: la més gran de les seves cotes.

**Cota de latència**: la cadena de dependències més llarga (la suma de les seves latències).

**Cota de throughput**: el recurs més ocupat (les seves instruccions ÷ la seva capacitat).

Arriba sempre un bucle al seu mínim?

---

## Pregunta 3 — PREFIX: calcula'n el mínim

*id: `q-prefix` · question · numbers*

Un bucle nou, **PREFIX**: calcula, per a cada i, Y[i] = k * (X[i] + X[i-1] + … + X[0]). Recorre X i Y amb dos punters, p i q. Cada iteració del bucle fa una operació algorísmica (9 instruccions).

**Calcula els límits per iteració: fixa't en les característiques del processador i del programa.**

**1. Cadena de dependències (s)** — Resposta correcta: 2 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 1 suma de 2 cicles. La multiplicació llegeix s, però no l'escriu: no és a la cadena.
- *Si falla:* Quantes instruccions llegeixen s i escriuen s? Suma les seves latències.
- *Si es passa:* La multiplicació llegeix s, però no l'escriu: és a la cadena de dependències de s?

**2. P1: càrregues (loads) i emmagatzematges** — Resposta correcta: 2 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: la càrrega (load) i l'emmagatzematge, 2 ÷ 1.
- *Si falla:* Quantes instruccions MEM hi ha? P1 en comença una per cicle.

**3. P3: floats** — Resposta correcta: 2 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: la suma i la multiplicació, 2 ÷ 1.
- *Si falla:* Només les instruccions FLOAT han de fer servir P3: quantes n'hi ha?

**4. Dispatch: totes** — Resposta correcta: 2.25 cicles/iter (tolerància 0.01)
- *Si encerta:* Sí: 9 instruccions ÷ 4 = 2,25, el més gran dels teus quatre límits.
- *Si falla:* Totes les instruccions del bucle passen per dispatch: quantes són, i quantes per cicle?

**Pista:** Els mateixos passos que amb V2: la cadena de dependències més llarga, i cada recurs: les seves instruccions ÷ la seva capacitat.

**Mostra-m'ho:** A la taula: 2 files MEM, una càrrega (load) i un emmagatzematge; 2 files FLOAT, una suma i una multiplicació; 4 files INT i el salt.

---

## Pregunta 4 — PREFIX: una fila més

*id: `q-group` · question · single*

**C4.1** (Requadre 1/2)

El panell d'anàlisi estàtica té els teus números: 2,25 per a dispatch i retire, 2 per a P1 i per a P3.

**C4.2** (Requadre 2/2)

Però el mínim és **2,33** cicles per iteració, no 2,25: el dona la fila **P0+P2+P3**, amb la seva marca max.

**Quines instruccions compta la fila P0+P2+P3?**

- **Les que només poden fer servir P0, P2 o P3** — *✅ Correcta*
  - Sí: 4 INT (P0, P2 o P3), el salt (només P0) i 2 de floats (només P3). Les 7 comparteixen 3 ports: 7 ÷ 3 = 2,33 cicles per iteració, encara que cap port per separat passi de 2.
- **Les 4 instruccions INT, que poden anar a qualsevol dels tres ports** — *❌ Incorrecta*
  - 4 ÷ 3 = 1,33, no 2,33. Quines altres instruccions només poden anar a aquests ports?
- **Les 9 del bucle, repartides entre els ports que no són de memòria** — *❌ Incorrecta*
  - 9 ÷ 3 = 3, no 2,33. Poden la càrrega (load) i l'emmagatzematge fer servir P0, P2 o P3?
- **Les 2 de floats i les 4 INT, que comparteixen P3 en aquest processador** — *❌ Incorrecta*
  - 6 ÷ 3 = 2, no 2,33. Falta alguna instrucció que només pugui fer servir un dels tres?

**Pista:** Quins ports pot fer servir cada tipus d'instrucció: INT, FLOAT i el salt?

**Mostra-m'ho:** Passa el ratolí per cada número de la fila P0+P2+P3: és una instrucció del bucle.

---

## Pregunta 5 — PREFIX: per què triga més?

*id: `q-prefix-why` · question · single*

**C5.1** (Requadre 1/3)

Simulem PREFIX a L3-CPU.

**C5.2** (Requadre 2/3)

**PREFIX: `{{cyclesPerAlgOp}}`** cicles per operació, no els 2,33 del mínim.

Alguna cosa impedeix arribar al mínim. Mirem el timeline.

**C5.3** (Requadre 3/3)

Fixa't en dues files: [0,6] y = k * s, que llegeix s, i [1,5] s = s + x, la suma següent de la cadena de dependències de s.

La suma **[1,5]** té una cel·la amb un asterisc (*) al cicle 8.

**Què ha passat?**

- **Va esperar el port P3, que va ocupar [0,6] y = k * s** — *✅ Correcta*
  - Sí: [0,5] va acabar al cicle 7, i al cicle 8 [0,6] i [1,5] ja tenien la seva entrada s. Les dues necessiten P3, i va primer [0,6], més antiga. La suma de la cadena espera un cicle, i passa a cada iteració: la cadena de dependències de s triga 3 cicles per iteració, no 2.
- **Al cicle 8 encara esperava la seva càrrega (load) [1,4] x = X[p], que llegeix de memòria** — *❌ Incorrecta*
  - En quin cicle és l'última cel·la E de [1,4]?
- **Esperava [0,5] s = s + x, perquè en aquest processador una suma de floats triga 3 cicles** — *❌ Incorrecta*
  - Compta les cel·les E de [0,5]: en quin cicle acaba?
- **Va esperar un port lliure del grup P0+P2+P3, ple amb les seves 7 instruccions** — *❌ Incorrecta*
  - Una suma de floats només pot fer servir P3: quina instrucció ocupa P3 al cicle 8?

**Pista:** Quina instrucció dona s a [1,5], i quan acaba? Quina instrucció comença al port P3 al cicle 8?

**Mostra-m'ho:** Fes clic a la cel·la amb un asterisc (*) de la fila [1,5]: el panell de detalls anomena la instrucció que fa servir el port.

**Després de respondre:**

*Requadre 1/1:* El panell de detalls ho confirma: un **conflicte de port** amb [0,6], més antiga. Una instrucció que no és a la cadena de dependències de s allarga la cadena.

---

## Targeta 6 — La cota dona un mínim

*id: `prefix-min` · step*

La cota de PREFIX dona 2,33 cicles per iteració, i triga 3. La cota no s'equivoca: dona el **temps mínim**, i no veu en quin ordre queden a punt les instruccions.

**Un conflicte de port pot allargar la cadena de dependències**: la multiplicació llegeix el resultat de la suma, i queda a punt al mateix cicle que la suma següent de la cadena. La multiplicació és més antiga, i ocupa P3.

**El camí crític passa per la cadena de dependències de s i per l'espera de P3**: 3 cicles per iteració, més que els 2,33 del grup de ports.

Quan el simulador dona més que el mínim, el timeline diu per què: busca les cel·les amb un asterisc (*) a la cadena de dependències més llarga.

**C6.1** (Requadre 1/1)

El **camí crític** de l'execució, des del final cap al principi: passa per les sumes de s i per la multiplicació, que ocupa P3 mentre la suma següent espera (`*`).

---

## Pregunta 7 — PREFIX amb un altre port de floats

*id: `q-prefix-float` · question · numbers*

El processador L4-FLOAT és L3-CPU amb un port més, P4, només per a floats.

**Quines cotes té PREFIX a L4-FLOAT?**

**1. Cota de latència** — Resposta correcta: 2 cicles/iter (tolerància 0.05)
- *Si encerta:* Sí: la cadena de s no canvia, 2 cicles per iteració.
- *Si falla:* En afegir un port, canvia la cadena de dependències? O les latències?

**2. Cota de throughput** — Resposta correcta: 2.25 cicles/iter (tolerància 0.05)
- *Si encerta:* Sí: el grup passa a P0+P2+P3+P4, 7 ÷ 4 = 1,75; ara limita dispatch, 9 ÷ 4 = 2,25.
- *Si falla:* Compta tots els recursos, també dispatch i retire: 9 instruccions.
- *Si es passa:* Amb P4, quants ports té el grup? I encara competeixen la suma i la multiplicació per P3?

**Pista:** Latència: en afegir un port, canvia la cadena de dependències, o canvien les latències? Throughput: cada recurs, també els grups amb P4.

**Mostra-m'ho:** El diagrama del processador mostra P4 i els seus tipus d'instrucció.

**Després de respondre:**

*Requadre 1/2:* Amb P4, el panell d'anàlisi estàtica té files noves: P4, P3+P4 i P0+P2+P3+P4. El grup més gran baixa a 7 ÷ 4 = 1,75.

*Requadre 2/2:* Ara dispatch i retire donen la cota de throughput: 9 ÷ 4 = **2,25** cicles per iteració, més que la cadena de s (2).

---

## Targeta 8 — Sense el conflicte

*id: `prefix-float-check` · step*

**El conflicte desapareix**: la multiplicació i la suma de la cadena de dependències de s ja no competeixen per un sol port, i la suma no espera.

**Ara limita dispatch**: 9 instruccions ÷ 4 = 2,25 cicles per iteració. Amb P4, el grup de ports baixa a 7 ÷ 4 = 1,75.

**C8.1** (Requadre 1/5)

Simulem PREFIX a L4-FLOAT.

**C8.2** (Requadre 2/5)

**PREFIX: `{{cyclesPerAlgOp}}`** cicles per operació; a L3-CPU, 3,01. Les cotes donaven 2,25.

**C8.3** (Requadre 3/5)

El panell del processador mostra l'ús de cada recurs: **dispatch**, al 100%, és el límit (i retire, de la mateixa amplada).

**C8.4** (Requadre 4/5)

Els ports no limiten: P0 és al 100% només perquè rep instruccions INT que també podrien anar a P2 o P3, que tenen cicles lliures.

**C8.5** (Requadre 5/5)

Les instruccions del bucle gairebé no tenen barra: els seus percentatges del camí crític sumen menys de l'1%, no el 100%. El temps no ve d'una cadena de dependències.

---

## Targeta 9 — El que has après

*id: `recap-prefix` · step*

> Ara saps comptar els ports compartits, i explicar per què un bucle triga més que el seu mínim.

**Grups de ports**: instruccions que només poden fer servir el grup ÷ els seus ports.

**Conflictes de port**: poden allargar la cadena de dependències.

**Més que el mínim**: els asteriscs (*) del timeline diuen qui va ocupar el port.

Abans de llegir les conclusions d'aquesta part, **respon breument**, amb les teves paraules, aquestes preguntes:

**1. Grups de ports.** Quan limita un grup de ports, i com es calcula la seva cota?

**2. Més que el mínim.** Per què PREFIX triga 3 cicles i no 2,33, i quin canvi del processador ho arregla?

**Conclusions:**

1. **Un grup de ports limita quan diversos tipus d'instruccions comparteixen els seus ports.** La seva cota: les instruccions que només poden fer servir aquests ports ÷ el nombre de ports. A PREFIX, 7 instruccions a P0, P2 i P3: 2,33 cicles per iteració, més que qualsevol port per separat (2) i que dispatch (2,25).

2. **Un conflicte de port pot allargar la cadena de dependències més llarga, i les cotes no ho veuen.** La multiplicació, més antiga, ocupa P3 al cicle en què la suma següent de la cadena de s és a punt: la suma espera 1 cicle a cada iteració, 3 cicles i no 2. Al timeline, busca els asteriscs (*) a la cadena, i qui ocupa el port. Amb un segon port de floats (L4-FLOAT), el conflicte desapareix, i PREFIX baixa a 2,26, limitat per dispatch.

---

## Targeta 10 — Prediu: un processador millor per a V3

*id: `buy` · step*

En executar V3 a L3-CPU (cicles per iteració):

cadena de dependències més llarga: 2 cicles;  
P1, càrregues (loads): 4 cicles;  
P3, sumes FLOAT: 4 cicles;  
dispatch: 2,75 cicles.

**Què és el mínim que cal comprar per accelerar-lo?**

**Opcions:**

- Un altre port per a càrregues (loads) → ✗ Continua igual
- Un altre port per a floats → ✗ Continua igual
- Tots dos ports → ✓ Calen tots dos

**Després de respondre:**

Amb la teva compra V3 triga **`{{cyclesPerAlgOp}}`** cicles per operació (2 operacions per iteració).

**Un altre port per a càrregues (loads)**: les sumes continuen necessitant 4 cicles per iteració: **2,01** per operació, com abans.

**Un altre port per a floats**: les càrregues continuen necessitant 4 cicles per iteració: **2,01**, com abans.

**Els dos ports**: **1,39** per operació, 2,78 per iteració.

El panell del processador ho mostra: el recurs que limita és al 100%. Quan dos recursos limiten per igual, millorar-ne només un és llençar els diners.

---

## Pregunta 11 — Per què 1,39 i no 1?

*id: `q-next` · question · single*

Amb 2 ports per a càrregues (loads) i 2 per a floats, V3 triga 1,39 cicles per operació: 2,78 per iteració.

**Qui limita ara?**

- **El dispatch** — *✅ Correcta*
  - Sí: 11 ÷ 4 = 2,75 cicles per iteració. Ja hi era, darrere dels ports. Amb dispatch i retire de 6 instruccions, V3 triga **1,01**: el temps de la Lliçó 2, amb molts menys recursos que allà.
- **La cadena de dependències de sum** — *❌ Incorrecta*
  - Necessita 2 cicles per iteració, i la iteració triga 2,78.
- **Els ports de càrregues** — *❌ Incorrecta*
  - Hi ha 4 càrregues (loads), i ara en poden començar 2 per cicle: quants cicles són?
- **Els ports de floats** — *❌ Incorrecta*
  - Hi ha 4 sumes, i ara en poden començar 2 per cicle: quants cicles són?

**Pista:** Repeteix el pas 2 del mètode amb les capacitats noves, i busca el que dona al voltant de 2,78.

**Mostra-m'ho:** Cadena de dependències més llarga: 2. Càrregues (loads): 4 ÷ 2. Sumes: 4 ÷ 2. Dispatch: 11 ÷ 4.

---

## Pregunta 12 — Un bucle que no has vist

*id: `scale-predict` · question · numbers*

Analitza amb el mètode el programa **SCALE**, `Y[i] = a * X[i]`, a L3-CPU, el processador del principi.

**Quants cicles per operació trigarà?**

*Només predicció (es comprova a la targeta següent)*

**1. SCALE** — Resposta correcta: 2 cicles/oper. alg. (tolerància 0.1)

*En desar:* Predicció desada. Tot seguit, el simulador la comprovarà.

---

## Targeta 13 — SCALE, simulat

*id: `scale-sim` · step*

La teva predicció: `{{answerCheck.scale-predict.0}}`. El simulador: **`{{cyclesPerAlgOp}}`** cicles per operació.

cadena de dependències més llarga: la de i, 1 cicle;  
port P1: la càrrega (load) **i l'emmagatzematge**, 2 cicles: **és el que decideix**;  
port P3: la multiplicació, 1 cicle;  
ports P0+P2+P3: la multiplicació, les 2 instruccions INT i el salt, 4 ÷ 3 = 1,33 cicles;  
dispatch: 6 ÷ 4 = 1,5 cicles.

Si vas dir 1, vas comptar només la cadena. Si vas dir 1,5, vas oblidar que l'emmagatzematge també fa servir P1: sense ell, manaria el dispatch.

**C13.1** (Requadre 1/3)

Simulem SCALE a L3-CPU.

**C13.2** (Requadre 2/3)

**SCALE: `{{cyclesPerAlgOp}}`** cicles per operació.

**C13.3** (Requadre 3/3)

**P1**, al 100%, és el límit. P0 és a prop del 100% només perquè rep instruccions INT que també podrien anar a P2.

---

## Pregunta 14 — Una compra per a SCALE

*id: `scale-buy` · question · single*

Pots comprar **una sola cosa** perquè SCALE sigui més ràpid. **Quina?**

- **Un altre port de memòria** — *✅ Correcta*
  - Sí: P1 és l'únic que limita. Però quant guanyaràs?
- **Una multiplicació més ràpida** — *❌ Incorrecta*
  - És la multiplicació en una cadena de dependències entre iteracions?
- **Un altre port per a floats** — *❌ Incorrecta*
  - Hi ha una multiplicació per iteració: P3 està lliure la meitat del temps.
- **Més amplada de dispatch i de retire** — *❌ Incorrecta*
  - Necessita 1,5 cicles per iteració: no és el que limita. Encara no.

**Pista:** Pas 3 del mètode: de qui és el número més gran?

**Mostra-m'ho:** Cadena de dependències més llarga: 1; P1: 2; P3: 1; dispatch: 1,5.

---

## Pregunta 15 — Prediu: quant hi guanyaràs?

*id: `scale-new` · question · numbers*

L4-MEM, a l'esquerra, és L3-CPU amb **dos ports** per a càrregues (loads) i emmagatzematges. **Quants cicles per operació trigarà SCALE?**

*Només predicció (es comprova a la targeta següent)*

**1. SCALE** — Resposta correcta: 1.5 cicles/oper. alg. (tolerància 0.05)

*En desar:* Predicció desada. Tot seguit, el simulador la comprovarà.

---

## Targeta 16 — El nou coll d'ampolla

*id: `scale-check` · step*

Les càrregues (loads) i els emmagatzematges necessiten ara 2 ÷ 2 = 1 cicle, com la cadena de dependències de i. Però el **dispatch** continua necessitant 6 ÷ 4 = **1,5**, i passa a manar. Si esperaves 1, la meitat, vas oblidar el límit que venia darrere.

> Millora només el que limita, i mira quin límit ve darrere.

**C16.1** (Requadre 1/4)

Simulem SCALE a L4-MEM.

**C16.2** (Requadre 2/4)

**SCALE: `{{cyclesPerAlgOp}}`** cicles per operació; a L3-CPU, 2,01. Vas dir `{{answerCheck.scale-new.0}}`.

**C16.3** (Requadre 3/4)

Al panell d'anàlisi estàtica, la marca max és ara a Dispatch i Retire: 6 ÷ 4 = 1,5. Els dos ports de memòria, P1+P4, necessiten 1.

**C16.4** (Requadre 4/4)

I al panell del processador, **dispatch** és al 99%. P0 i P2 també, però les seves instruccions INT també podrien anar a P3, que té cicles lliures.

---

## Targeta 17 — El que ja saps fer

*id: `summary` · step*

**Comptar els ports compartits, i explicar per què un bucle triga més que el seu mínim** (PREFIX: un conflicte de port a la seva cadena).

**Triar què val la pena millorar, i predir quant s'hi guanya.**

El mètode dona un **mínim**. Si un bucle triga més, alguna cosa impedeix arribar-hi: conflictes de port, dades que no són a la cache, salts mal predits. **A la Lliçó 5**: instruccions que fan diverses operacions alhora.

