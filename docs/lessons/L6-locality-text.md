# English: Lesson 6. When does the cache miss?

The accesses of five programs to the cache, one by one and without time: cold and capacity misses, spatial and temporal locality, strides, and a matrix stored by rows or by columns.

*Text of the lesson `L6-locality` (v22). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — Lesson 6. When does the cache miss?

*id: `welcome` · step*

In Lessons 1 to 5, every load took the same time: the processors had no cache. A **cache** keeps copies of recently used blocks of memory. An access **hits** (cache hit) if its block is in the cache, and **misses** (cache miss) if it must be brought from main memory, which is slow.

Do the **three parts** in order: at the end of each one you come back here.

**Parts:**

1. Initial example: consecutive reads of two vectors
2. Accesses in the opposite direction and with jumps
3. Accesses to a matrix, by rows and by columns

End: Summary of the lesson

---

## Card 2 — The Cache panel

*id: `tour` · step*

Go through the trace of Base (V[i] + W[i], N = 64). Before each step, guess: will the next access hit or miss? What will change in the cache?

Guess also the total number of misses, and the final state of the cache.

**C2.1** (Box 1/12)

The program Base, which you know from Lesson 1: it adds the elements of two **vectors** (arrays) of floats, V and W.

**C2.2** (Box 2/12)

Each iteration reads V[i] and W[i] from the memory (two loads), in the order i = 0, 1, 2… up to N − 1 = 63.

**C2.3** (Box 3/12)

In the Processor panel, the box **Memory** describes the cache of the processor.

**C2.4** (Box 4/12)

A click on it: its lines and the size of its blocks. **Configure the cache…** changes them; in this lesson, the cards change them when needed.

**C2.5** (Box 5/12)

A new panel, **Cache**. The header describes the cache: **4 lines**, each one holds a block of **32 bytes**.

It simulates which accesses hit and miss, **without time**: the instructions run one after another, and only their loads and stores count.

**C2.6** (Box 6/12)

The **memory map**: the elements of V and W.

A mark │ separates the blocks, each holds **8 floats** (4 bytes each).

**C2.7** (Box 7/12)

The **cache**: its 4 lines, empty at the start (—).

**C2.8** (Box 8/12)

▶ runs the first access, V[0]. Its block has never been in the cache: a **cold miss**.

In green, the block B0 (V[0] to V[7]): it has been brought from the memory. Framed, V[0], the element that the program asked for.

**C2.9** (Box 9/12)

The line L0 holds now a copy of the block: its tag is **B0**.

**C2.10** (Box 10/12)

The **table of accesses**, a row per access: the instruction, the element, its address and its block, the result and the line.

**C2.11** (Box 11/12)

The line above the map explains each access.

**C2.12** (Box 12/12)

◀ goes back; ◀F F▶ jump from miss to miss; ⏮ ⏭ go to the start and to the end; ▶▶ plays the trace.

*While exploring:* Click ⓘ in each part of the panel for more details.

---

## Question 3 — All the misses of Base

*id: `q-base` · question · numbers*

Base with N = 64 makes 128 accesses: 64 to V and 64 to W. How many **misses** are there? What is the **miss rate** (misses / accesses)?

**1. Misses** — Right answer: 16 misses (tolerance 0)
- *If right:* Right: 8 blocks of V and 8 of W, one miss each: the first element of each block.
- *If wrong:* How many blocks of 8 floats does V take? And W?

**2. Miss rate** — Right answer: 12.5 % (tolerance 0.1)
- *If right:* Right: 1 of every 8 accesses (16 / 128): the other 7 elements of the block hit. This is **spatial locality**: the next elements are in the block already brought.
- *If wrong:* The rate is the misses ÷ the 128 accesses.

**Hint:** How many floats does a block hold? Each vector has 64 elements: how many blocks is that?

**Show me:** The marked numbers are the totals of the whole program.

**After answering:**

*Box 1/1:* The button **Σ** shows the totals of the whole program.

16 misses, all cold: a miss rate of 12.5 %.

---

## Question 4 — What kind of misses?

*id: `q-base-kind` · question · single*

All the misses of Base are **cold misses**. Why are there no capacity misses, with a cache of only 4 lines?

- **Each block stops being used before it leaves the cache** — *✅ Right*
  - Yes: each block is used in the cache while the loop accesses its elements, and never again: 2 lines are enough for no capacity misses, one for V and one for W.
- **The 16 blocks of V and W fit in the 4 lines of the cache** — *❌ Wrong*
  - No: 16 blocks do not fit in 4 lines; look at the map: most blocks are red, evicted.
- **The cache brings the next block before the program needs it** — *❌ Wrong*
  - No: here there is no prefetching; each block is brought by its first access, a cold miss.

**Hint:** When a block of V leaves the cache, does the program read it again later?

**Show me:** The map at the end: the evicted blocks (red) are never accessed again.

---

## Question 5 — Prediction: a cache of one line

*id: `q-one-line` · question · numbers*

The cache is changed to **1 line** of 32 bytes. Of the 128 accesses of the program Base, how many miss now?

*Prediction only (checked in the next card)*

**1. Misses** — Right answer: 128 misses (tolerance 0)

*When saved:* Prediction saved. Next, the Cache panel will check it.

**Hint:** With one line, what is in the cache when W[0] is accessed? And when V[1] is accessed?

---

## Card 6 — One line: the trace

*id: `one-line-check` · step*

Your prediction: `{{answerCheck.q-one-line.0}}`. **128 misses**: all the accesses.

V[i] and W[i] alternate, and each one evicts the block of the other: 16 cold misses and 112 capacity misses.

**C6.1** (Box 1/4)

▶ runs the first access, V[0].

V[0] misses (cold): its block B0 goes into the only line, L0.

**C6.2** (Box 2/4)

▶ again: W[0].

W[0] misses too: its block B8 goes into L0, and evicts B0.

**C6.3** (Box 3/4)

The next accesses, quickly. Look at the counters of hits and misses.

**C6.4** (Box 4/4)

**Σ**: the totals of the whole program.

---

## Question 7 — Using the data again

*id: `q-rep` · question · numbers*

**C7.1** (Box 1/3)

Base-twice puts the loop of Base inside an **outer loop** of 2 iterations: r = 0 and r = 1.

In machine code, r = 0 before it, and 3 instructions at its end.

**C7.2** (Box 2/3)

The **inner loop** is the loop of Base, from Loop to *if c go to Loop*.

Outer: i = 0 starts it again in each iteration of r.

**C7.3** (Box 3/3)

The column It. gives r and i: access 128, It. 0.63, ends the first pass. The next one, It. 1.0, starts the second pass.

With the cache of 4 lines, how many **capacity misses** are there? What is the **smallest number of lines** with which the second pass only hits?

**1. Capacity misses (4 lines)** — Right answer: 16 misses (tolerance 0)
- *If right:* Right: the second pass misses in all its 16 blocks again: they were evicted.
- *If wrong:* When the second pass starts, which blocks are left in the 4 lines?

**2. Smallest number of lines** — Right answer: 16 lines (tolerance 0)
- *If right:* Right: 16 lines hold the 16 blocks of V and W (**temporal locality**: data used again soon).
- *If wrong:* How many different blocks does one pass use? All of them must still be in the cache when the second pass starts.

**Hint:** How many different blocks does one pass use? The second pass only hits if all of them are still in the cache.

**Show me:** The lesson has changed the cache to 16 lines: look at the capacity misses.

**After answering:**

*Box 1/4:* With 4 lines, only the last 4 blocks of the first pass are left: V[0] and W[0] miss again.

*Box 2/4:* **16 capacity misses**: the second pass misses once in each of the 16 blocks.

*Box 3/4:* 15 lines: 16 capacity misses again. V[0] evicts B8, the block that W[0] needs next, and so on: LRU always evicts the next block.

*Box 4/4:* 16 lines hold the 16 blocks of V and W: **0 capacity misses**, the second pass only hits.

---

## Question 8 — Review: blocks of 64 bytes

*id: `recap-1` · question · numbers*

**C8.1** (Box 1/2)

The lesson has changed the cache: now its blocks are of **64 bytes**, 16 floats. It still has 4 lines.

**C8.2** (Box 2/2)

▶: V[0] misses, and its block B0 brings **16 elements** into L0, from V[0] to V[15].

With blocks of **64 bytes** and 4 lines, what is the **miss rate**? How many lines, at least, make the second pass only hit?

**1. Miss rate** — Right answer: 6.25 % (tolerance 0.1)
- *If right:* Right: 16 misses in 256 accesses, 1 in 16: each block holds 16 floats.
- *If wrong:* With blocks of 8 floats it was 1 miss in 8 accesses. And with 16?

**2. Smallest number of lines** — Right answer: 8 lines (tolerance 0)
- *If right:* Right: 8 lines: V and W now take 4 blocks each.
- *If wrong:* How many blocks of 16 floats do V and W take?

**Hint:** A block of 64 bytes holds 16 floats: how many blocks do V and W take?

**Show me:** The totals of the whole program.

**After answering:**

*Box 1/3:* 16 misses in 256 accesses: **6.25 %**, half of the 12.5 % with blocks of 32 bytes. Each miss brings 16 floats.

*Box 2/3:* 7 lines: still 8 capacity misses. V and W take 8 blocks: one does not fit.

*Box 3/3:* 8 lines hold the 8 blocks: **0 capacity misses**. Only the 8 cold misses are left: 3.1 %.

---

## Card 9 — Conclusions

*id: `conclusions-base` · step*

> One miss per block: the first access (cold); the other elements of the block hit (**spatial locality**).

**Data used again** hit only if all that is used in between fits in the cache (**temporal locality**); if not, capacity misses.

**With LRU, one line too few is as bad as 4**: with 15 lines, each block is evicted just before it is used again.

**Larger blocks, fewer misses**: half with 64 bytes. The cache still must hold V and W: 16 lines × 32 B = 8 lines × 64 B.

---

## Card 10 — Backward and forward

*id: `rev-intro` · step*

REVCOPY copies V into W in reverse order, **W[i] = V[N-1-i]**: it reads V backward, from V[63] to V[0], and writes W forward.

A store that misses also brings its block, and writes into it: the block becomes **modified**. Go through the accesses, at least up to access 34: **which elements of V miss?**

*While exploring:* Go through the accesses with ▶, or with F▶ from miss to miss.

---

## Question 11 — Misses backward

*id: `q-rev` · question · numbers*

Which element of V misses **second**, after V[63]? How many misses are there in total? How many blocks are **written** to memory?

**1. Second miss of V** — Right answer: 55 element (tolerance 0)
- *If right:* Right: V[55], the last element of the block V[48–55]. Backward, a block misses in its last element, and its other 7 elements hit.
- *If wrong:* V[63] is the last element of its block. Which element is the last one of the previous block?

**2. Misses** — Right answer: 16 misses (tolerance 0)
- *If right:* Right: 16, as forward: the direction does not change the number of misses.
- *If wrong:* Does the number of blocks of V and W change when they are read backward?

**3. Blocks written back** — Right answer: 6 blocks (tolerance 0)
- *If right:* Right: 6 of the 8 blocks of W leave the cache modified; the last 2 are still in the cache at the end.
- *If wrong:* How many modified blocks of W are still in the cache at the end?

**Hint:** A block holds 8 floats: V[56–63], V[48–55]... Going backward, which element of each block is accessed first?

**Show me:** The access marked is the second miss of V.

---

## Question 12 — Jumping through a vector

*id: `q-stride` · question · numbers*

STRIDE3 adds one element of every three: V[0], V[3], V[6]… (a **stride** of 3). What is its **miss rate**? And with a stride of 8: V[0], V[8], V[16]…?

**1. Stride 3** — Right answer: 37.5 % (tolerance 0.2)
- *If right:* Right: 24 misses of 64 accesses, 3 of every 8: a block of 8 floats serves only about 8/3 accesses.
- *If wrong:* How many accesses fall, on average, in a block of 8 floats?

**2. Stride 8** — Right answer: 100 % (tolerance 0.2)
- *If right:* Right: with a stride of 8 or more, each access is in a different block: every access misses, and the cache brings 8 floats to use only one.
- *If wrong:* With a stride of 8, how many accesses fall into each block?

**Hint:** Count the accesses that fall into one block of 8 floats with a stride of 3, and with a stride of 8.

**Show me:** The marked numbers are the totals of the whole program.

---

## Question 13 — Review: blocks of 64 bytes

*id: `recap-2` · question · numbers*

With blocks of **64 bytes** (16 floats), what is the miss rate of STRIDE3? From what stride on do all the accesses miss?

**1. Stride 3** — Right answer: 18.75 % (tolerance 0.2)
- *If right:* Right: 12 misses in 64 accesses, 3 in 16: each block serves about 16/3 accesses.
- *If wrong:* With blocks of 8 floats, 3 in 8 accesses missed. And with 16?

**2. Stride** — Right answer: 16 elements (tolerance 0)
- *If right:* Right: a stride of 16 or more: each access falls in a different block.
- *If wrong:* How many floats does a block hold now?

**Hint:** Count the accesses that fall in a block of 16 floats with a stride of 3.

**Show me:** The totals of the whole program.

---

## Card 14 — Conclusions

*id: `conclusions-rev` · step*

> The direction does not matter; the stride does: the larger the stride, the fewer elements of each block are used, and with a stride as large as the block every access misses.

**A store** brings its block like a load; the modified block is written to memory when it leaves the cache.

---

## Question 15 — A matrix times a vector

*id: `q-mv-rows` · question · numbers*

**C15.1** (Box 1/3)

MV-rows computes Y = A·X, with A of 8×8 floats. The inner loop (j) goes through a **row of A** and X, and computes Y[i].

**C15.2** (Box 2/3)

In the table of accesses, the column **It.** gives the iteration i of the outer loop and j of the inner one: **2.5** is i = 2, j = 5.

**C15.3** (Box 3/3)

A is stored **by rows**: a row is 8 contiguous floats, just one block. In the map, each row of A is a row of the drawing.

How many **misses** are there in the accesses to A, to X and to Y? How many blocks are **written** to main memory?

**1. Misses of A** — Right answer: 8 misses (tolerance 0)
- *If right:* Right: 8, one per row: each row is one block, used completely and then never again.
- *If wrong:* Is any block of A used in two iterations of the outer loop?

**2. Misses of X** — Right answer: 1 misses (tolerance 0)
- *If right:* Right: 1. X has 8 floats, one block: it misses once, and it is used again in every iteration of the outer loop, so it stays in the cache.
- *If wrong:* X has 8 floats: how many blocks? Does it leave the cache?

**3. Misses of Y** — Right answer: 1 misses (tolerance 0)
- *If right:* Right: 1. Y has 8 floats, one block: the first STORE misses and brings it; the next 7 hit.
- *If wrong:* Y has 8 floats: how many blocks?

**4. Blocks written back to MM** — Right answer: 0 blocks (tolerance 0)
- *If right:* Right: none. B9, the block of Y, becomes modified (M), but it does not leave the cache during the program.
- *If wrong:* A block is written to memory only when it leaves the cache modified.

**Hint:** How many blocks does A have? Is any block of A used in two different iterations of the outer loop?

**Show me:** The marked numbers are the totals of the whole program.

---

## Question 16 — The same matrix, by columns

*id: `q-mv-cols` · question · numbers*

MV-cols does the same computation, but A is stored **by columns**: the inner loop jumps 8 elements in each access (a stride of 8). In the map, each row of the drawing is a column of A.

With 4 lines, how many **cold** misses and how many **capacity** misses are there?

**1. Cold misses** — Right answer: 10 misses (tolerance 0)
- *If right:* Right: the same 10 blocks as by rows: the data are the same.
- *If wrong:* Do the blocks used by the program change when A is stored by columns?

**2. Capacity misses** — Right answer: 63 misses (tolerance 0)
- *If right:* Right: 63. 56 of A: from the 2nd iteration on, all its accesses miss; its 8 blocks do not fit in 4 lines. And 7 of Y: its block is evicted in each iteration.
- *If wrong:* The 2nd iteration of the outer loop reads the 8 blocks of A again: are they still in the cache?

**Hint:** The second iteration of the outer loop reads A[1], A[9], A[17]...: the same 8 blocks as the first one. Are they still in the cache?

**Show me:** The marked numbers are the totals of the whole program.

---

## Question 17 — How many lines?

*id: `q-mv-lines` · question · numbers*

The lesson has changed the cache to **9 lines**. How many **capacity misses** does MV-cols have now? What is the **smallest number of lines** without capacity misses?

**1. Capacity misses (9 lines)** — Right answer: 63 misses (tolerance 0)
- *If right:* Right: still 63, as with 4 lines.
- *If wrong:* With LRU, which block is evicted when just one line is missing?

**2. Smallest number of lines** — Right answer: 10 lines (tolerance 0)
- *If right:* Right: 10 lines: the 8 blocks of A (the 8 columns), the block of X and the block of Y. With one line less, LRU always evicts the block that will be needed soonest: all or nothing.
- *If wrong:* Count the blocks that one iteration of the outer loop uses: those of A, of X and of Y.

**Hint:** Count the blocks that one iteration of the outer loop uses. They must all stay in the cache until the next iteration.

**Show me:** The lesson has changed the cache to 10 lines: look at the capacity misses.

---

## Question 18 — Review: blocks of 64 bytes

*id: `recap-3` · question · numbers*

With blocks of **64 bytes** (16 floats: two columns of A) and 6 lines, how many cold misses are there in A? How many capacity misses does MV-cols have?

**1. Cold misses of A** — Right answer: 4 misses (tolerance 0)
- *If right:* Right: A has 64 floats, 4 blocks of 16.
- *If wrong:* A has 8×8 floats: how many blocks of 16?

**2. Capacity misses** — Right answer: 0 misses (tolerance 0)
- *If right:* Right: none: an iteration uses the 4 blocks of A, and those of X and Y: they fit in 6 lines.
- *If wrong:* How many blocks does an iteration of the outer loop use? Do they fit in 6 lines?

**Hint:** Two columns of A fit in a block: how many blocks does A take?

**Show me:** The totals of the whole program.

---

## Card 19 — Conclusions

*id: `conclusions-cols` · step*

> The same matrix: by rows, 10 misses; by columns, 73, unless the cache keeps all the blocks used by one iteration of the outer loop.

**With LRU, all or nothing**: with one line less than needed, each block is evicted just before it is used again.

---

## Card 20 — What you can do now

*id: `summary` · step*

**Count the cold misses**: one per block, with contiguous data, forward or backward.

**Predict the miss rate with a stride**: it grows with the stride, up to 100 % with a stride as large as the block.

**Say whether there are capacity misses**: data used again hit only if all that is used in between fits in the cache.

*(Nota)* Real processors have blocks of 64 bytes, and caches of hundreds or thousands of lines, in several levels.

# Castellano: Lección 6. ¿Cuándo falla la cache?

Los accesos de cinco programas a la cache, uno a uno y sin tiempo: fallos en frío y de capacidad, localidad espacial y temporal, strides, y una matriz guardada por filas o por columnas.

*Texto de la lección `L6-locality` (v22). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — Lección 6. ¿Cuándo falla la cache?

*id: `welcome` · step*

En las lecciones 1 a 5, cada carga (load) tardaba siempre lo mismo: los procesadores no tenían cache. Una **cache** guarda copias de bloques de memoria usados hace poco. Un acceso **acierta** (cache hit) si su bloque está en la cache, y **falla** (cache miss) si hay que traerlo de la memoria principal, que es lenta.

Haz las **tres partes** en orden: al final de cada una vuelves aquí.

**Partes:**

1. Ejemplo inicial: lecturas consecutivas de dos vectores
2. Accesos en sentido contrario y con saltos
3. Accesos a una matriz, por filas y por columnas

Final: Resumen de la lección

---

## Tarjeta 2 — El panel Cache

*id: `tour` · step*

Recorre la traza de Base (V[i] + W[i], N = 64). Antes de cada paso, adivina: ¿el siguiente acceso acertará o fallará? ¿Qué cambiará en la cache?

Adivina también cuántos fallos habrá en total, y cómo quedará la cache al final.

**C2.1** (Recuadro 1/12)

El programa Base, que conoces de la lección 1: suma los elementos de dos **vectores** (arrays) de floats, V y W.

**C2.2** (Recuadro 2/12)

Cada iteración lee V[i] y W[i] de la memoria (dos cargas, load), en el orden i = 0, 1, 2… hasta N − 1 = 63.

**C2.3** (Recuadro 3/12)

En el panel del procesador, la caja **Memoria** describe la cache del procesador.

**C2.4** (Recuadro 4/12)

Un clic en ella: sus líneas y el tamaño de sus bloques. **Configurar la cache…** los cambia; en esta lección, los cambian las tarjetas cuando hace falta.

**C2.5** (Recuadro 5/12)

Un panel nuevo, **Cache**. La cabecera describe la cache: **4 líneas**, en cada una cabe un bloque de **32 bytes**.

Simula qué accesos aciertan y fallan, **sin tiempo**: las instrucciones se ejecutan una tras otra, y solo cuentan sus cargas y almacenamientos (store).

**C2.6** (Recuadro 6/12)

El **mapa de memoria**: los elementos de V y W.

Una marca │ separa los bloques; en cada uno caben **8 floats** (de 4 bytes).

**C2.7** (Recuadro 7/12)

La **cache**: sus 4 líneas, vacías al principio (—).

**C2.8** (Recuadro 8/12)

▶ ejecuta el primer acceso, V[0]. Su bloque nunca ha estado en la cache: un **fallo en frío** (cold miss).

En verde, el bloque B0 (V[0] a V[7]): se ha traído de la memoria. Enmarcado, V[0], el dato que ha pedido el programa.

**C2.9** (Recuadro 9/12)

La línea L0 guarda ahora una copia del bloque: su etiqueta (tag) es **B0**.

**C2.10** (Recuadro 10/12)

La **tabla de accesos**, una fila por acceso: la instrucción, el elemento, su dirección y su bloque, el resultado y la línea.

**C2.11** (Recuadro 11/12)

La línea encima del mapa explica cada acceso.

**C2.12** (Recuadro 12/12)

◀ retrocede; ◀F F▶ saltan de fallo en fallo; ⏮ ⏭ van al principio y al final; ▶▶ reproduce la traza.

*Mientras explora:* Pulsa ⓘ en cada parte del panel para más detalles.

---

## Pregunta 3 — Todos los fallos de Base

*id: `q-base` · question · numbers*

Base con N = 64 hace 128 accesos: 64 a V y 64 a W. ¿Cuántos **fallos** hay? ¿Cuál es la **tasa de fallos** (fallos / accesos)?

**1. Fallos** — Respuesta correcta: 16 fallos (tolerancia 0)
- *Si acierta:* Correcto: 8 bloques de V y 8 de W, un fallo cada uno: el primer elemento de cada bloque.
- *Si falla:* ¿Cuántos bloques de 8 floats ocupa V? ¿Y W?

**2. Tasa de fallos** — Respuesta correcta: 12.5 % (tolerancia 0.1)
- *Si acierta:* Correcto: 1 de cada 8 accesos (16 / 128): los otros 7 elementos del bloque aciertan. Es la **localidad espacial**: los elementos siguientes están en el bloque ya traído.
- *Si falla:* La tasa es los fallos ÷ los 128 accesos.

**Pista:** ¿Cuántos floats guarda un bloque? Cada vector tiene 64 elementos: ¿cuántos bloques son?

**Muéstrame:** Los números marcados son los totales de todo el programa.

**Después de responder:**

*Recuadro 1/1:* El botón **Σ** muestra los totales de todo el programa.

16 fallos, todos en frío: una tasa de fallos del 12,5 %.

---

## Pregunta 4 — ¿Qué tipo de fallos?

*id: `q-base-kind` · question · single*

Todos los fallos de Base son **fallos en frío**. ¿Por qué no hay fallos de capacidad, con una cache de solo 4 líneas?

- **Cada bloque deja de usarse antes de salir de la cache** — *✅ Correcta*
  - Sí: cada bloque se usa en cache mientras el bucle accede a sus elementos, y nunca más: bastan 2 líneas para que no haya fallos de capacidad, una para V y otra para W.
- **Los 16 bloques de V y W caben en las 4 líneas de la cache** — *❌ Incorrecta*
  - No: 16 bloques no caben en 4 líneas; mira el mapa: la mayoría de los bloques están en rojo, expulsados.
- **La cache trae el bloque siguiente antes de que el programa lo necesite** — *❌ Incorrecta*
  - No: aquí no hay prefetching; cada bloque lo trae su primer acceso, un fallo en frío.

**Pista:** Cuando un bloque de V sale de la cache, ¿lo vuelve a leer el programa más tarde?

**Muéstrame:** El mapa al final: los bloques expulsados (rojo) no se vuelven a acceder.

---

## Pregunta 5 — Predicción: una cache de una línea

*id: `q-one-line` · question · numbers*

Se cambia la cache a **1 línea** de 32 bytes. De los 128 accesos que realiza el programa Base, ¿cuántos fallan ahora?

*Solo predicción (se comprueba en la tarjeta siguiente)*

**1. Fallos** — Respuesta correcta: 128 fallos (tolerancia 0)

*Al guardar:* Predicción guardada. A continuación, el panel Cache la comprobará.

**Pista:** Con una línea, ¿qué hay en la cache cuando se accede a W[0]? ¿Y cuando se accede a V[1]?

---

## Tarjeta 6 — Una línea: la traza

*id: `one-line-check` · step*

Tu predicción: `{{answerCheck.q-one-line.0}}`. **128 fallos**: todos los accesos.

V[i] y W[i] se alternan, y cada uno expulsa el bloque del otro: 16 fallos en frío y 112 de capacidad.

**C6.1** (Recuadro 1/4)

▶ ejecuta el primer acceso, V[0].

V[0] falla (en frío): su bloque B0 entra en la única línea, L0.

**C6.2** (Recuadro 2/4)

▶ otra vez: W[0].

W[0] también falla: su bloque B8 entra en L0, y expulsa B0.

**C6.3** (Recuadro 3/4)

Los accesos siguientes, rápido. Mira los contadores de aciertos y fallos.

**C6.4** (Recuadro 4/4)

**Σ**: los totales de todo el programa.

---

## Pregunta 7 — Volver a usar los datos

*id: `q-rep` · question · numbers*

**C7.1** (Recuadro 1/3)

Base-twice pone el bucle de Base dentro de un **bucle externo** de 2 iteraciones: r = 0 y r = 1.

En código máquina, r = 0 antes, y 3 instrucciones al final.

**C7.2** (Recuadro 2/3)

El **bucle interno** es el bucle de Base, de Loop a *if c go to Loop*.

Outer: i = 0 lo vuelve a empezar en cada iteración de r.

**C7.3** (Recuadro 3/3)

La columna It. da r e i: el acceso 128, It. 0.63, acaba el primer recorrido. El siguiente, It. 1.0, empieza el segundo.

Con la cache de 4 líneas, ¿cuántos **fallos de capacidad** hay? ¿Cuál es el **número mínimo de líneas** con el que el segundo recorrido solo acierta?

**1. Fallos de capacidad (4 líneas)** — Respuesta correcta: 16 fallos (tolerancia 0)
- *Si acierta:* Correcto: el segundo recorrido vuelve a fallar en sus 16 bloques: fueron expulsados.
- *Si falla:* Cuando empieza el segundo recorrido, ¿qué bloques quedan en las 4 líneas?

**2. Número mínimo de líneas** — Respuesta correcta: 16 líneas (tolerancia 0)
- *Si acierta:* Correcto: 16 líneas guardan los 16 bloques de V y W (**localidad temporal**: datos que se vuelven a usar pronto).
- *Si falla:* ¿Cuántos bloques distintos usa un recorrido? Todos deben seguir en la cache cuando empieza el segundo recorrido.

**Pista:** ¿Cuántos bloques distintos usa un recorrido? El segundo recorrido solo acierta si todos siguen en la cache.

**Muéstrame:** La lección ha cambiado la cache a 16 líneas: mira los fallos de capacidad.

**Después de responder:**

*Recuadro 1/4:* Con 4 líneas, solo quedan los 4 últimos bloques del primer recorrido: V[0] y W[0] vuelven a fallar.

*Recuadro 2/4:* **16 fallos de capacidad**: el segundo recorrido falla una vez en cada uno de los 16 bloques.

*Recuadro 3/4:* 15 líneas: otra vez 16 fallos de capacidad. V[0] expulsa B8, el bloque que W[0] necesita a continuación, y así todos: LRU siempre expulsa el bloque siguiente.

*Recuadro 4/4:* 16 líneas guardan los 16 bloques de V y W: **0 fallos de capacidad**, el segundo recorrido solo acierta.

---

## Pregunta 8 — Repaso: bloques de 64 bytes

*id: `recap-1` · question · numbers*

**C8.1** (Recuadro 1/2)

La lección ha cambiado la cache: ahora sus bloques son de **64 bytes**, 16 floats. Sigue teniendo 4 líneas.

**C8.2** (Recuadro 2/2)

▶: V[0] falla, y su bloque B0 trae **16 elementos** a L0, de V[0] a V[15].

Con bloques de **64 bytes** y 4 líneas, ¿cuál es la **tasa de fallos**? ¿Cuántas líneas, como mínimo, hacen que el segundo recorrido solo acierte?

**1. Tasa de fallos** — Respuesta correcta: 6.25 % (tolerancia 0.1)
- *Si acierta:* Correcto: 16 fallos en 256 accesos, 1 de cada 16: cada bloque guarda 16 floats.
- *Si falla:* Con bloques de 8 floats era 1 fallo de cada 8 accesos. ¿Y con 16?

**2. Número mínimo de líneas** — Respuesta correcta: 8 líneas (tolerancia 0)
- *Si acierta:* Correcto: 8 líneas: V y W ocupan ahora 4 bloques cada uno.
- *Si falla:* ¿Cuántos bloques de 16 floats ocupan V y W?

**Pista:** Un bloque de 64 bytes guarda 16 floats: ¿cuántos bloques ocupan V y W?

**Muéstrame:** Los totales de todo el programa.

**Después de responder:**

*Recuadro 1/3:* 16 fallos en 256 accesos: **6,25 %**, la mitad del 12,5 % con bloques de 32 bytes. Cada fallo trae 16 floats.

*Recuadro 2/3:* 7 líneas: todavía 8 fallos de capacidad. V y W ocupan 8 bloques: uno no cabe.

*Recuadro 3/3:* 8 líneas guardan los 8 bloques: **0 fallos de capacidad**. Solo quedan los 8 fallos en frío: 3,1 %.

---

## Tarjeta 9 — Conclusiones

*id: `conclusions-base` · step*

> Un fallo por bloque: el primer acceso (en frío); los demás elementos del bloque aciertan (**localidad espacial**).

**Los datos que se vuelven a usar** aciertan solo si todo lo usado entretanto cabe en la cache (**localidad temporal**); si no, fallos de capacidad.

**Con LRU, una línea de menos es tan malo como 4**: con 15 líneas, cada bloque se expulsa justo antes de volver a usarlo.

**Bloques más grandes, menos fallos**: la mitad con 64 bytes. La cache aún debe guardar V y W: 16 líneas × 32 B = 8 líneas × 64 B.

---

## Tarjeta 10 — Hacia atrás y hacia adelante

*id: `rev-intro` · step*

REVCOPY copia V en W en orden inverso, **W[i] = V[N-1-i]**: lee V hacia atrás, de V[63] a V[0], y escribe W hacia adelante.

Un almacenamiento (store) que falla también trae su bloque, y escribe en él: el bloque queda **modificado**. Recorre los accesos, al menos hasta el 34: **¿qué elementos de V fallan?**

*Mientras explora:* Recorre los accesos con ▶, o con F▶ de fallo en fallo.

---

## Pregunta 11 — Fallos hacia atrás

*id: `q-rev` · question · numbers*

¿Qué elemento de V falla en **segundo** lugar, después de V[63]? ¿Cuántos fallos hay en total? ¿Cuántos bloques se **escriben** en la memoria?

**1. Segundo fallo de V** — Respuesta correcta: 55 elemento (tolerancia 0)
- *Si acierta:* Correcto: V[55], el último elemento del bloque V[48–55]. Hacia atrás, un bloque falla en su último elemento, y sus otros 7 elementos aciertan.
- *Si falla:* V[63] es el último elemento de su bloque. ¿Cuál es el último del bloque anterior?

**2. Fallos** — Respuesta correcta: 16 fallos (tolerancia 0)
- *Si acierta:* Correcto: 16, como hacia adelante: el sentido no cambia el número de fallos.
- *Si falla:* ¿Cambia el número de bloques de V y W al recorrerlos hacia atrás?

**3. Bloques escritos en memoria** — Respuesta correcta: 6 bloques (tolerancia 0)
- *Si acierta:* Correcto: 6 de los 8 bloques de W salen de la cache modificados; los 2 últimos siguen en la cache al final.
- *Si falla:* ¿Cuántos bloques modificados de W siguen en la cache al final?

**Pista:** Un bloque guarda 8 floats: V[56–63], V[48–55]... Hacia atrás, ¿qué elemento de cada bloque se accede primero?

**Muéstrame:** El acceso marcado es el segundo fallo de V.

---

## Pregunta 12 — Saltando por un vector

*id: `q-stride` · question · numbers*

STRIDE3 suma un elemento de cada tres: V[0], V[3], V[6]… (un **stride** de 3). ¿Cuál es su **tasa de fallos**? ¿Y con un stride de 8: V[0], V[8], V[16]…?

**1. Stride 3** — Respuesta correcta: 37.5 % (tolerancia 0.2)
- *Si acierta:* Correcto: 24 fallos de 64 accesos, 3 de cada 8: un bloque de 8 floats solo sirve a unos 8/3 accesos.
- *Si falla:* ¿Cuántos accesos caen, en promedio, en un bloque de 8 floats?

**2. Stride 8** — Respuesta correcta: 100 % (tolerancia 0.2)
- *Si acierta:* Correcto: con un stride de 8 o más, cada acceso está en un bloque distinto: todos los accesos fallan, y la cache trae 8 floats para usar solo uno.
- *Si falla:* Con un stride de 8, ¿cuántos accesos caen en cada bloque?

**Pista:** Cuenta los accesos que caen en un bloque de 8 floats con un stride de 3, y con un stride de 8.

**Muéstrame:** Los números marcados son los totales de todo el programa.

---

## Pregunta 13 — Repaso: bloques de 64 bytes

*id: `recap-2` · question · numbers*

Con bloques de **64 bytes** (16 floats), ¿cuál es la tasa de fallos de STRIDE3? ¿A partir de qué stride fallan todos los accesos?

**1. Stride 3** — Respuesta correcta: 18.75 % (tolerancia 0.2)
- *Si acierta:* Correcto: 12 fallos en 64 accesos, 3 de cada 16: cada bloque sirve a unos 16/3 accesos.
- *Si falla:* Con bloques de 8 floats fallaban 3 de cada 8 accesos. ¿Y con 16?

**2. Stride** — Respuesta correcta: 16 elementos (tolerancia 0)
- *Si acierta:* Correcto: un stride de 16 o más: cada acceso cae en un bloque distinto.
- *Si falla:* ¿Cuántos floats guarda ahora un bloque?

**Pista:** Cuenta los accesos que caen en un bloque de 16 floats con un stride de 3.

**Muéstrame:** Los totales de todo el programa.

---

## Tarjeta 14 — Conclusiones

*id: `conclusions-rev` · step*

> El sentido no importa; el stride, sí: cuanto mayor es, menos elementos de cada bloque se usan, y con un stride tan grande como el bloque fallan todos los accesos.

**Un almacenamiento (store)** trae su bloque como una carga; el bloque modificado se escribe en la memoria cuando sale de la cache.

---

## Pregunta 15 — Una matriz por un vector

*id: `q-mv-rows` · question · numbers*

**C15.1** (Recuadro 1/3)

MV-rows calcula Y = A·X, con A de 8×8 floats. El bucle interno (j) recorre una **fila de A** y X, y calcula Y[i].

**C15.2** (Recuadro 2/3)

En la tabla de accesos, la columna **It.** da la iteración i del bucle externo y j del interno: **2.5** es i = 2, j = 5.

**C15.3** (Recuadro 3/3)

A está guardada **por filas**: una fila son 8 floats contiguos, justo un bloque. En el mapa, cada fila de A es una fila del dibujo.

¿Cuántos **fallos** hay en los accesos a A, a X y a Y? ¿Cuántos bloques se **escriben** en la memoria principal?

**1. Fallos de A** — Respuesta correcta: 8 fallos (tolerancia 0)
- *Si acierta:* Correcto: 8, uno por fila: cada fila es un bloque, que se usa entero y después nunca más.
- *Si falla:* ¿Se usa algún bloque de A en dos iteraciones del bucle externo?

**2. Fallos de X** — Respuesta correcta: 1 fallos (tolerancia 0)
- *Si acierta:* Correcto: 1. X tiene 8 floats, un bloque: falla una vez, y se vuelve a usar en cada iteración del bucle externo, así que se queda en la cache.
- *Si falla:* X tiene 8 floats: ¿cuántos bloques? ¿Sale de la cache?

**3. Fallos de Y** — Respuesta correcta: 1 fallos (tolerancia 0)
- *Si acierta:* Correcto: 1. Y tiene 8 floats, un bloque: el primer STORE falla y lo trae; los 7 siguientes aciertan.
- *Si falla:* Y tiene 8 floats: ¿cuántos bloques?

**4. Bloques escritos en la MM** — Respuesta correcta: 0 bloques (tolerancia 0)
- *Si acierta:* Correcto: ninguno. B9, el bloque de Y, queda modificado (M), pero no sale de la cache durante el programa.
- *Si falla:* Un bloque se escribe en la memoria solo cuando sale de la cache modificado.

**Pista:** ¿Cuántos bloques tiene A? ¿Se usa algún bloque de A en dos iteraciones distintas del bucle externo?

**Muéstrame:** Los números marcados son los totales de todo el programa.

---

## Pregunta 16 — La misma matriz, por columnas

*id: `q-mv-cols` · question · numbers*

MV-cols hace el mismo cálculo, pero A está guardada **por columnas**: el bucle interno salta 8 elementos en cada acceso (un stride de 8). En el mapa, cada fila del dibujo es una columna de A.

Con 4 líneas, ¿cuántos fallos **en frío** y cuántos **de capacidad** hay?

**1. Fallos en frío** — Respuesta correcta: 10 fallos (tolerancia 0)
- *Si acierta:* Correcto: los mismos 10 bloques que por filas: los datos son los mismos.
- *Si falla:* ¿Cambian los bloques que usa el programa al guardar A por columnas?

**2. Fallos de capacidad** — Respuesta correcta: 63 fallos (tolerancia 0)
- *Si acierta:* Correcto: 63. 56 de A: desde la 2.ª iteración, todos sus accesos fallan; sus 8 bloques no caben en 4 líneas. Y 7 de Y: su bloque se expulsa en cada iteración.
- *Si falla:* La 2.ª iteración del bucle externo vuelve a leer los 8 bloques de A: ¿siguen en la cache?

**Pista:** La segunda iteración del bucle externo lee A[1], A[9], A[17]...: los mismos 8 bloques que la primera. ¿Siguen en la cache?

**Muéstrame:** Los números marcados son los totales de todo el programa.

---

## Pregunta 17 — ¿Cuántas líneas?

*id: `q-mv-lines` · question · numbers*

La lección ha cambiado la cache a **9 líneas**. ¿Cuántos **fallos de capacidad** tiene ahora MV-cols? ¿Cuál es el **número mínimo de líneas** sin fallos de capacidad?

**1. Fallos de capacidad (9 líneas)** — Respuesta correcta: 63 fallos (tolerancia 0)
- *Si acierta:* Correcto: siguen siendo 63, como con 4 líneas.
- *Si falla:* Con LRU, ¿qué bloque se expulsa cuando falta una sola línea?

**2. Número mínimo de líneas** — Respuesta correcta: 10 líneas (tolerancia 0)
- *Si acierta:* Correcto: 10 líneas: los 8 bloques de A (las 8 columnas), el bloque de X y el bloque de Y. Con una línea menos, el LRU siempre expulsa el bloque que se necesitará antes: todo o nada.
- *Si falla:* Cuenta los bloques que usa una iteración del bucle externo: los de A, de X y de Y.

**Pista:** Cuenta los bloques que usa una iteración del bucle externo. Tienen que seguir todos en la cache hasta la iteración siguiente.

**Muéstrame:** La lección ha cambiado la cache a 10 líneas: mira los fallos de capacidad.

---

## Pregunta 18 — Repaso: bloques de 64 bytes

*id: `recap-3` · question · numbers*

Con bloques de **64 bytes** (16 floats: dos columnas de A) y 6 líneas, ¿cuántos fallos en frío hay en A? ¿Cuántos fallos de capacidad tiene MV-cols?

**1. Fallos en frío de A** — Respuesta correcta: 4 fallos (tolerancia 0)
- *Si acierta:* Correcto: A tiene 64 floats, 4 bloques de 16.
- *Si falla:* A tiene 8×8 floats: ¿cuántos bloques de 16?

**2. Fallos de capacidad** — Respuesta correcta: 0 fallos (tolerancia 0)
- *Si acierta:* Correcto: ninguno: una iteración usa los 4 bloques de A, y los de X e Y: caben en 6 líneas.
- *Si falla:* ¿Cuántos bloques usa una iteración del bucle externo? ¿Caben en 6 líneas?

**Pista:** Dos columnas de A caben en un bloque: ¿cuántos bloques ocupa A?

**Muéstrame:** Los totales de todo el programa.

---

## Tarjeta 19 — Conclusiones

*id: `conclusions-cols` · step*

> La misma matriz: por filas, 10 fallos; por columnas, 73, salvo que la cache guarde todos los bloques que usa una iteración del bucle externo.

**Con LRU, todo o nada**: con una línea menos de las necesarias, cada bloque se expulsa justo antes de volver a usarse.

---

## Tarjeta 20 — Lo que ya sabes hacer

*id: `summary` · step*

**Contar los fallos en frío**: uno por bloque, con datos contiguos, hacia adelante o hacia atrás.

**Predecir la tasa de fallos con un stride**: crece con el stride, hasta el 100 % con un stride tan grande como el bloque.

**Decir si hay fallos de capacidad**: los datos que se vuelven a usar aciertan solo si todo lo usado entretanto cabe en la cache.

*(Nota)* Los procesadores reales tienen bloques de 64 bytes, y caches de cientos o miles de líneas, en varios niveles.

# Català: Lliçó 6. Quan falla la cache?

Els accessos de cinc programes a la cache, un a un i sense temps: fallades en fred i de capacitat, localitat espacial i temporal, strides, i una matriu desada per files o per columnes.

*Text de la lliçó `L6-locality` (v22). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — Lliçó 6. Quan falla la cache?

*id: `welcome` · step*

A les lliçons 1 a 5, cada càrrega (load) trigava sempre el mateix: els processadors no tenien cache. Una **cache** desa còpies de blocs de memòria usats fa poc. Un accés **encerta** (cache hit) si el seu bloc és a la cache, i **falla** (cache miss) si cal portar-lo de la memòria principal, que és lenta.

Fes les **tres parts** en ordre: al final de cadascuna tornes aquí.

**Parts:**

1. Exemple inicial: lectures consecutives de dos vectors
2. Accessos en sentit contrari i amb salts
3. Accessos a una matriu, per files i per columnes

Final: Resum de la lliçó

---

## Targeta 2 — El panell Cache

*id: `tour` · step*

Recorre la traça de Base (V[i] + W[i], N = 64). Abans de cada pas, endevina: el següent accés encertarà o fallarà? Què canviarà a la cache?

Endevina també quantes fallades hi haurà en total, i com quedarà la cache al final.

**C2.1** (Requadre 1/12)

El programa Base, que coneixes de la lliçó 1: suma els elements de dos **vectors** (arrays) de floats, V i W.

**C2.2** (Requadre 2/12)

Cada iteració llegeix V[i] i W[i] de la memòria (dues càrregues, load), en l'ordre i = 0, 1, 2… fins a N − 1 = 63.

**C2.3** (Requadre 3/12)

Al panell del processador, la caixa **Memòria** descriu la cache del processador.

**C2.4** (Requadre 4/12)

Un clic a sobre: les seves línies i la mida dels seus blocs. **Configura la cache…** els canvia; en aquesta lliçó, els canvien les targetes quan cal.

**C2.5** (Requadre 5/12)

Un panell nou, **Cache**. La capçalera descriu la cache: **4 línies**, a cadascuna hi cap un bloc de **32 bytes**.

Simula quins accessos encerten i fallen, **sense temps**: les instruccions s'executen una rere l'altra, i només compten les seves càrregues i emmagatzematges (store).

**C2.6** (Requadre 6/12)

El **mapa de memòria**: els elements de V i W.

Una marca │ separa els blocs; a cadascun hi caben **8 floats** (de 4 bytes).

**C2.7** (Requadre 7/12)

La **cache**: les seves 4 línies, buides al principi (—).

**C2.8** (Requadre 8/12)

▶ executa el primer accés, V[0]. El seu bloc mai no ha estat a la cache: una **fallada en fred** (cold miss).

En verd, el bloc B0 (V[0] a V[7]): s'ha portat de la memòria. Emmarcat, V[0], la dada que ha demanat el programa.

**C2.9** (Requadre 9/12)

La línia L0 desa ara una còpia del bloc: la seva etiqueta (tag) és **B0**.

**C2.10** (Requadre 10/12)

La **taula d'accessos**, una fila per accés: la instrucció, l'element, la seva adreça i el seu bloc, el resultat i la línia.

**C2.11** (Requadre 11/12)

La línia damunt del mapa explica cada accés.

**C2.12** (Requadre 12/12)

◀ retrocedeix; ◀F F▶ salten de fallada en fallada; ⏮ ⏭ van al principi i al final; ▶▶ reprodueix la traça.

*Mentre explora:* Prem ⓘ a cada part del panell per a més detalls.

---

## Pregunta 3 — Totes les fallades de Base

*id: `q-base` · question · numbers*

Base amb N = 64 fa 128 accessos: 64 a V i 64 a W. Quantes **fallades** hi ha? Quina és la **taxa de fallades** (fallades / accessos)?

**1. Fallades** — Resposta correcta: 16 fallades (tolerància 0)
- *Si encerta:* Correcte: 8 blocs de V i 8 de W, una fallada cadascun: el primer element de cada bloc.
- *Si falla:* Quants blocs de 8 floats ocupa V? I W?

**2. Taxa de fallades** — Resposta correcta: 12.5 % (tolerància 0.1)
- *Si encerta:* Correcte: 1 de cada 8 accessos (16 / 128): els altres 7 elements del bloc encerten. És la **localitat espacial**: els elements següents són al bloc ja portat.
- *Si falla:* La taxa és les fallades ÷ els 128 accessos.

**Pista:** Quants floats desa un bloc? Cada vector té 64 elements: quants blocs són?

**Mostra-m'ho:** Els números marcats són els totals de tot el programa.

**Després de respondre:**

*Requadre 1/1:* El botó **Σ** mostra els totals de tot el programa.

16 fallades, totes en fred: una taxa de fallades del 12,5 %.

---

## Pregunta 4 — Quin tipus de fallades?

*id: `q-base-kind` · question · single*

Totes les fallades de Base són **fallades en fred**. Per què no hi ha fallades de capacitat, amb una cache de només 4 línies?

- **Cada bloc deixa de fer-se servir abans de sortir de la cache** — *✅ Correcta*
  - Sí: cada bloc es fa servir a la cache mentre el bucle accedeix als seus elements, i mai més: n'hi ha prou amb 2 línies perquè no hi hagi fallades de capacitat, una per a V i una per a W.
- **Els 16 blocs de V i W caben a les 4 línies de la cache** — *❌ Incorrecta*
  - No: 16 blocs no caben en 4 línies; mira el mapa: la majoria dels blocs són vermells, expulsats.
- **La cache porta el bloc següent abans que el programa el necessiti** — *❌ Incorrecta*
  - No: aquí no hi ha prefetching; cada bloc el porta el seu primer accés, una fallada en fred.

**Pista:** Quan un bloc de V surt de la cache, el programa el torna a llegir més tard?

**Mostra-m'ho:** El mapa al final: els blocs expulsats (vermell) no es tornen a accedir.

---

## Pregunta 5 — Predicció: una cache d'una línia

*id: `q-one-line` · question · numbers*

Es canvia la cache a **1 línia** de 32 bytes. Dels 128 accessos que fa el programa Base, quants fallen ara?

*Només predicció (es comprova a la targeta següent)*

**1. Fallades** — Resposta correcta: 128 fallades (tolerància 0)

*En desar:* Predicció desada. A continuació, el panell Cache la comprovarà.

**Pista:** Amb una línia, què hi ha a la cache quan s'accedeix a W[0]? I quan s'accedeix a V[1]?

---

## Targeta 6 — Una línia: la traça

*id: `one-line-check` · step*

La teva predicció: `{{answerCheck.q-one-line.0}}`. **128 fallades**: tots els accessos.

V[i] i W[i] s'alternen, i cadascun expulsa el bloc de l'altre: 16 fallades en fred i 112 de capacitat.

**C6.1** (Requadre 1/4)

▶ executa el primer accés, V[0].

V[0] falla (en fred): el seu bloc B0 entra a l'única línia, L0.

**C6.2** (Requadre 2/4)

▶ un altre cop: W[0].

W[0] també falla: el seu bloc B8 entra a L0, i expulsa B0.

**C6.3** (Requadre 3/4)

Els accessos següents, ràpid. Mira els comptadors d'encerts i fallades.

**C6.4** (Requadre 4/4)

**Σ**: els totals de tot el programa.

---

## Pregunta 7 — Tornar a fer servir les dades

*id: `q-rep` · question · numbers*

**C7.1** (Requadre 1/3)

Base-twice posa el bucle de Base dins d'un **bucle extern** de 2 iteracions: r = 0 i r = 1.

En codi màquina, r = 0 abans, i 3 instruccions al final.

**C7.2** (Requadre 2/3)

El **bucle intern** és el bucle de Base, de Loop a *if c go to Loop*.

Outer: i = 0 el torna a començar a cada iteració de r.

**C7.3** (Requadre 3/3)

La columna It. dona r i i: l'accés 128, It. 0.63, acaba el primer recorregut. El següent, It. 1.0, comença el segon.

Amb la cache de 4 línies, quantes **fallades de capacitat** hi ha? Quin és el **nombre mínim de línies** amb què el segon recorregut només encerta?

**1. Fallades de capacitat (4 línies)** — Resposta correcta: 16 fallades (tolerància 0)
- *Si encerta:* Correcte: el segon recorregut torna a fallar als seus 16 blocs: van ser expulsats.
- *Si falla:* Quan comença el segon recorregut, quins blocs queden a les 4 línies?

**2. Nombre mínim de línies** — Resposta correcta: 16 línies (tolerància 0)
- *Si encerta:* Correcte: 16 línies desen els 16 blocs de V i W (**localitat temporal**: dades que es tornen a fer servir aviat).
- *Si falla:* Quants blocs diferents fa servir un recorregut? Tots han de ser encara a la cache quan comença el segon recorregut.

**Pista:** Quants blocs diferents fa servir un recorregut? El segon recorregut només encerta si tots són encara a la cache.

**Mostra-m'ho:** La lliçó ha canviat la cache a 16 línies: mira les fallades de capacitat.

**Després de respondre:**

*Requadre 1/4:* Amb 4 línies, només queden els 4 últims blocs del primer recorregut: V[0] i W[0] tornen a fallar.

*Requadre 2/4:* **16 fallades de capacitat**: el segon recorregut falla una vegada a cadascun dels 16 blocs.

*Requadre 3/4:* 15 línies: una altra vegada 16 fallades de capacitat. V[0] expulsa B8, el bloc que W[0] necessita a continuació, i així tots: LRU sempre expulsa el bloc següent.

*Requadre 4/4:* 16 línies desen els 16 blocs de V i W: **0 fallades de capacitat**, el segon recorregut només encerta.

---

## Pregunta 8 — Repàs: blocs de 64 bytes

*id: `recap-1` · question · numbers*

**C8.1** (Requadre 1/2)

La lliçó ha canviat la cache: ara els seus blocs són de **64 bytes**, 16 floats. Continua tenint 4 línies.

**C8.2** (Requadre 2/2)

▶: V[0] falla, i el seu bloc B0 porta **16 elements** a L0, de V[0] a V[15].

Amb blocs de **64 bytes** i 4 línies, quina és la **taxa de fallades**? Quantes línies, com a mínim, fan que el segon recorregut només encerti?

**1. Taxa de fallades** — Resposta correcta: 6.25 % (tolerància 0.1)
- *Si encerta:* Correcte: 16 fallades en 256 accessos, 1 de cada 16: cada bloc desa 16 floats.
- *Si falla:* Amb blocs de 8 floats era 1 fallada de cada 8 accessos. I amb 16?

**2. Nombre mínim de línies** — Resposta correcta: 8 línies (tolerància 0)
- *Si encerta:* Correcte: 8 línies: V i W ocupen ara 4 blocs cadascun.
- *Si falla:* Quants blocs de 16 floats ocupen V i W?

**Pista:** Un bloc de 64 bytes desa 16 floats: quants blocs ocupen V i W?

**Mostra-m'ho:** Els totals de tot el programa.

**Després de respondre:**

*Requadre 1/3:* 16 fallades en 256 accessos: **6,25 %**, la meitat del 12,5 % amb blocs de 32 bytes. Cada fallada porta 16 floats.

*Requadre 2/3:* 7 línies: encara 8 fallades de capacitat. V i W ocupen 8 blocs: un no hi cap.

*Requadre 3/3:* 8 línies desen els 8 blocs: **0 fallades de capacitat**. Només queden les 8 fallades en fred: 3,1 %.

---

## Targeta 9 — Conclusions

*id: `conclusions-base` · step*

> Una fallada per bloc: el primer accés (en fred); els altres elements del bloc encerten (**localitat espacial**).

**Les dades que es tornen a fer servir** encerten només si tot el que s'usa mentrestant cap a la cache (**localitat temporal**); si no, fallades de capacitat.

**Amb LRU, una línia de menys és tan dolent com 4**: amb 15 línies, cada bloc s'expulsa just abans de tornar-lo a fer servir.

**Blocs més grans, menys fallades**: la meitat amb 64 bytes. La cache encara ha de desar V i W: 16 línies × 32 B = 8 línies × 64 B.

---

## Targeta 10 — Cap enrere i cap endavant

*id: `rev-intro` · step*

REVCOPY copia V a W en ordre invers, **W[i] = V[N-1-i]**: llegeix V cap enrere, de V[63] a V[0], i escriu W cap endavant.

Un emmagatzematge (store) que falla també porta el seu bloc, i hi escriu: el bloc queda **modificat**. Recorre els accessos, com a mínim fins al 34: **quins elements de V fallen?**

*Mentre explora:* Recorre els accessos amb ▶, o amb F▶ de fallada en fallada.

---

## Pregunta 11 — Fallades cap enrere

*id: `q-rev` · question · numbers*

Quin element de V falla en **segon** lloc, després de V[63]? Quantes fallades hi ha en total? Quants blocs s'**escriuen** a la memòria?

**1. Segona fallada de V** — Resposta correcta: 55 element (tolerància 0)
- *Si encerta:* Correcte: V[55], l'últim element del bloc V[48–55]. Cap enrere, un bloc falla en el seu últim element, i els altres 7 elements encerten.
- *Si falla:* V[63] és l'últim element del seu bloc. Quin és l'últim del bloc anterior?

**2. Fallades** — Resposta correcta: 16 fallades (tolerància 0)
- *Si encerta:* Correcte: 16, com cap endavant: el sentit no canvia el nombre de fallades.
- *Si falla:* Canvia el nombre de blocs de V i W en recórrer-los cap enrere?

**3. Blocs escrits a memòria** — Resposta correcta: 6 blocs (tolerància 0)
- *Si encerta:* Correcte: 6 dels 8 blocs de W surten de la cache modificats; els 2 últims són encara a la cache al final.
- *Si falla:* Quants blocs modificats de W continuen a la cache al final?

**Pista:** Un bloc desa 8 floats: V[56–63], V[48–55]... Cap enrere, quin element de cada bloc s'accedeix primer?

**Mostra-m'ho:** L'accés marcat és la segona fallada de V.

---

## Pregunta 12 — Saltant per un vector

*id: `q-stride` · question · numbers*

STRIDE3 suma un element de cada tres: V[0], V[3], V[6]… (un **stride** de 3). Quina és la seva **taxa de fallades**? I amb un stride de 8: V[0], V[8], V[16]…?

**1. Stride 3** — Resposta correcta: 37.5 % (tolerància 0.2)
- *Si encerta:* Correcte: 24 fallades de 64 accessos, 3 de cada 8: un bloc de 8 floats només serveix uns 8/3 accessos.
- *Si falla:* Quants accessos cauen, de mitjana, en un bloc de 8 floats?

**2. Stride 8** — Resposta correcta: 100 % (tolerància 0.2)
- *Si encerta:* Correcte: amb un stride de 8 o més, cada accés és en un bloc diferent: tots els accessos fallen, i la cache porta 8 floats per fer-ne servir només un.
- *Si falla:* Amb un stride de 8, quants accessos cauen a cada bloc?

**Pista:** Compta els accessos que cauen en un bloc de 8 floats amb un stride de 3, i amb un stride de 8.

**Mostra-m'ho:** Els números marcats són els totals de tot el programa.

---

## Pregunta 13 — Repàs: blocs de 64 bytes

*id: `recap-2` · question · numbers*

Amb blocs de **64 bytes** (16 floats), quina és la taxa de fallades de STRIDE3? A partir de quin stride fallen tots els accessos?

**1. Stride 3** — Resposta correcta: 18.75 % (tolerància 0.2)
- *Si encerta:* Correcte: 12 fallades en 64 accessos, 3 de cada 16: cada bloc serveix uns 16/3 accessos.
- *Si falla:* Amb blocs de 8 floats fallaven 3 de cada 8 accessos. I amb 16?

**2. Stride** — Resposta correcta: 16 elements (tolerància 0)
- *Si encerta:* Correcte: un stride de 16 o més: cada accés cau en un bloc diferent.
- *Si falla:* Quants floats desa ara un bloc?

**Pista:** Compta els accessos que cauen en un bloc de 16 floats amb un stride de 3.

**Mostra-m'ho:** Els totals de tot el programa.

---

## Targeta 14 — Conclusions

*id: `conclusions-rev` · step*

> El sentit no importa; l'stride, sí: com més gran és, menys elements de cada bloc es fan servir, i amb un stride tan gran com el bloc fallen tots els accessos.

**Un emmagatzematge (store)** porta el seu bloc com una càrrega; el bloc modificat s'escriu a la memòria quan surt de la cache.

---

## Pregunta 15 — Una matriu per un vector

*id: `q-mv-rows` · question · numbers*

**C15.1** (Requadre 1/3)

MV-rows calcula Y = A·X, amb A de 8×8 floats. El bucle intern (j) recorre una **fila d'A** i X, i calcula Y[i].

**C15.2** (Requadre 2/3)

A la taula d'accessos, la columna **It.** dona la iteració i del bucle extern i j de l'intern: **2.5** és i = 2, j = 5.

**C15.3** (Requadre 3/3)

A està desada **per files**: una fila són 8 floats contigus, just un bloc. Al mapa, cada fila d'A és una fila del dibuix.

Quantes **fallades** hi ha en els accessos a A, a X i a Y? Quants blocs s'**escriuen** a la memòria principal?

**1. Fallades d'A** — Resposta correcta: 8 fallades (tolerància 0)
- *Si encerta:* Correcte: 8, una per fila: cada fila és un bloc, que es fa servir sencer i després mai més.
- *Si falla:* Es fa servir algun bloc d'A en dues iteracions del bucle extern?

**2. Fallades d'X** — Resposta correcta: 1 fallades (tolerància 0)
- *Si encerta:* Correcte: 1. X té 8 floats, un bloc: falla una vegada, i es torna a fer servir a cada iteració del bucle extern, així que es queda a la cache.
- *Si falla:* X té 8 floats: quants blocs? Surt de la cache?

**3. Fallades d'Y** — Resposta correcta: 1 fallades (tolerància 0)
- *Si encerta:* Correcte: 1. Y té 8 floats, un bloc: el primer STORE falla i el porta; els 7 següents encerten.
- *Si falla:* Y té 8 floats: quants blocs?

**4. Blocs escrits a la MM** — Resposta correcta: 0 blocs (tolerància 0)
- *Si encerta:* Correcte: cap. B9, el bloc d'Y, queda modificat (M), però no surt de la cache durant el programa.
- *Si falla:* Un bloc s'escriu a la memòria només quan surt de la cache modificat.

**Pista:** Quants blocs té A? Es fa servir algun bloc d'A en dues iteracions diferents del bucle extern?

**Mostra-m'ho:** Els números marcats són els totals de tot el programa.

---

## Pregunta 16 — La mateixa matriu, per columnes

*id: `q-mv-cols` · question · numbers*

MV-cols fa el mateix càlcul, però A està desada **per columnes**: el bucle intern salta 8 elements a cada accés (un stride de 8). Al mapa, cada fila del dibuix és una columna d'A.

Amb 4 línies, quantes fallades **en fred** i quantes **de capacitat** hi ha?

**1. Fallades en fred** — Resposta correcta: 10 fallades (tolerància 0)
- *Si encerta:* Correcte: els mateixos 10 blocs que per files: les dades són les mateixes.
- *Si falla:* Canvien els blocs que fa servir el programa en desar A per columnes?

**2. Fallades de capacitat** — Resposta correcta: 63 fallades (tolerància 0)
- *Si encerta:* Correcte: 63. 56 d'A: des de la 2a iteració, tots els seus accessos fallen; els seus 8 blocs no caben en 4 línies. I 7 d'Y: el seu bloc s'expulsa a cada iteració.
- *Si falla:* La 2a iteració del bucle extern torna a llegir els 8 blocs d'A: continuen a la cache?

**Pista:** La segona iteració del bucle extern llegeix A[1], A[9], A[17]...: els mateixos 8 blocs que la primera. Són encara a la cache?

**Mostra-m'ho:** Els números marcats són els totals de tot el programa.

---

## Pregunta 17 — Quantes línies?

*id: `q-mv-lines` · question · numbers*

La lliçó ha canviat la cache a **9 línies**. Quantes **fallades de capacitat** té ara MV-cols? Quin és el **nombre mínim de línies** sense fallades de capacitat?

**1. Fallades de capacitat (9 línies)** — Resposta correcta: 63 fallades (tolerància 0)
- *Si encerta:* Correcte: continuen sent 63, com amb 4 línies.
- *Si falla:* Amb LRU, quin bloc s'expulsa quan en falta una sola línia?

**2. Nombre mínim de línies** — Resposta correcta: 10 línies (tolerància 0)
- *Si encerta:* Correcte: 10 línies: els 8 blocs d'A (les 8 columnes), el bloc d'X i el bloc d'Y. Amb una línia menys, el LRU sempre expulsa el bloc que es necessitarà abans: tot o res.
- *Si falla:* Compta els blocs que fa servir una iteració del bucle extern: els d'A, d'X i d'Y.

**Pista:** Compta els blocs que fa servir una iteració del bucle extern. Han de continuar tots a la cache fins a la iteració següent.

**Mostra-m'ho:** La lliçó ha canviat la cache a 10 línies: mira les fallades de capacitat.

---

## Pregunta 18 — Repàs: blocs de 64 bytes

*id: `recap-3` · question · numbers*

Amb blocs de **64 bytes** (16 floats: dues columnes d'A) i 6 línies, quantes fallades en fred hi ha a A? Quantes fallades de capacitat té MV-cols?

**1. Fallades en fred d'A** — Resposta correcta: 4 fallades (tolerància 0)
- *Si encerta:* Correcte: A té 64 floats, 4 blocs de 16.
- *Si falla:* A té 8×8 floats: quants blocs de 16?

**2. Fallades de capacitat** — Resposta correcta: 0 fallades (tolerància 0)
- *Si encerta:* Correcte: cap: una iteració fa servir els 4 blocs d'A, i els d'X i Y: caben en 6 línies.
- *Si falla:* Quants blocs fa servir una iteració del bucle extern? Caben en 6 línies?

**Pista:** Dues columnes d'A caben en un bloc: quants blocs ocupa A?

**Mostra-m'ho:** Els totals de tot el programa.

---

## Targeta 19 — Conclusions

*id: `conclusions-cols` · step*

> La mateixa matriu: per files, 10 fallades; per columnes, 73, tret que la cache desi tots els blocs que fa servir una iteració del bucle extern.

**Amb LRU, tot o res**: amb una línia menys de les necessàries, cada bloc s'expulsa just abans de tornar-se a fer servir.

---

## Targeta 20 — El que ja saps fer

*id: `summary` · step*

**Comptar les fallades en fred**: una per bloc, amb dades contigües, cap endavant o cap enrere.

**Predir la taxa de fallades amb un stride**: creix amb l'stride, fins al 100 % amb un stride tan gran com el bloc.

**Dir si hi ha fallades de capacitat**: les dades que es tornen a fer servir encerten només si tot el que s'usa mentrestant cap a la cache.

*(Nota)* Els processadors reals tenen blocs de 64 bytes, i caches de centenars o milers de línies, en diversos nivells.

