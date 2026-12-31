# English: A first look: RVCAT in 3 minutes

Five quick experiments: you predict with one click, the simulator answers. The questions that the lessons answer.

*Text of the lesson `L0-tour` (v6). The values in `{{…}}` are computed by RVCAT when shown (results of the simulation or answers of the student).*

---

## Card 1 — RVCAT in 3 minutes

*id: `welcome` · step*

The same computation can take **twice the time**… or half.

5 experiments: you predict with one click, the simulator answers.

---

## Card 2 — 1. A loop that adds two vectors

*id: `base` · step*

1,000 elements of V and W, with a loop of 7 instructions: **4 cycles per iteration**.

**C2.1** (Box 1/4)

The program Base, in **C**: it adds the N = 1,000 elements of arrays **V** and **W**.

Look at its **loop**: we will measure how long it takes.

**C2.2** (Box 2/4)

The processor does not run C: the compiler translates the loop into **machine instructions**.

This line of C becomes **4 machine instructions**.

**C2.3** (Box 3/4)

**Each row is one machine instruction**, written in a readable way. The first one of the loop is:

`tmp = V[i]` ⟷ `movss xmm1, [rdi+rax*4]`

Click the instruction that reads **W[i]** from memory.

- Row 0: ❌ This one sets sum to 0, before the loop. Try another one.   `xorps xmm0, xmm0`
- Row 1: ❌ This one sets i to 0, before the loop. Try another one.   `xor eax, eax`
- Row 2: ❌ This one reads V[i]. Try another one.   `movss xmm1, [rdi+rax*4]`
- Row 3: ❌ This one adds; it does not read memory. Try another one.   `addss xmm0, xmm1`
- Row 4: ✅ Yes: it reads W[i] and leaves it in **tmp**.   `movss xmm1, [rsi+rax*4]`
- Row 5: ❌ This one adds; it does not read memory. Try another one.   `addss xmm0, xmm1`
- Row 6: ❌ This one moves on to the next element. Try another one.   `add rax, 1`
- Row 7: ❌ This one checks whether any elements are left. Try another one.   `cmp rax, rdx`
- Row 8: ❌ This one goes back to the start of the loop. Try another one.   `jne .L3`

**C2.4** (Box 4/4)

7 instructions × 1,000 loop iterations, about 7,000 instructions. **How many cycles will they take?**

Click **Run Simulation**.

*To go on:* Click Run Simulation

**After answering:**

*Box 1/1:* **`{{cycles}}` cycles** for 1,000 iterations:

**`{{cyclesPerAlgOp|0}}` cycles per iteration** (on the screen, **Cycles/Alg Oper**).

With this number we will compare versions of the loop.

---

## Card 3 — 2. Version V1

*id: `v1` · step*

**V1** does the same sums in another order: first V[i] + W[i], and then it adds the result to sum.

The V1 loop also has **7 instructions**.

**How long will it take, compared with Base?**

**Choices:**

- The same → ✗ Surprise!
- Half → ✓ Well spotted!
- Twice → ✗ Surprise!

**After answering:**

**Half the time of Base.** Why? 🤔

**After answering:**

*Box 1/1:* **V1: `{{cyclesPerAlgOp|0}}` cycles per iteration**, half of Base.

The same instructions, in another order… Why? 🤔

---

## Card 4 — 3. Version V2

*id: `v2` · step*

But the 3 instructions that control the loop are not repeated.

For 2 elements of V and of W: **11 instructions** instead of 14, 20% fewer.

**And the time, compared with Base?**

**C4.1** (Box 1/1)

**V2** deals with **2 elements** of V and W in each iteration: twice the loads and the sums.

**Choices:**

- Less → ✗ Surprise!
- The same → ✓ Well spotted!
- More → ✗ Surprise!

**After answering:**

**The same as Base.** Fewer instructions… and no faster.

**After answering:**

*Box 1/1:* Half the iterations (500) to do the same operations (1,000), but each iteration takes twice as long, and the final time is the same.

**V2: `{{cycles}}` cycles in total (`{{cyclesPerAlgOp|2}}` per operation)**, the same as Base.

Fewer instructions (**`{{instructions}}`** vs 7,002)… and no faster.

---

## Card 5 — Inside the processor: Base

*id: `inside` · step*

Each row is an instruction, each column a cycle: many instructions at a time.

The **red E** make a staircase: each addition waits for the previous one. That chain sets the pace.

**C5.1** (Box 1/3)

The inside of the processor, cycle by cycle.

Each **row** is an **instruction**: it comes in (**D**), waits (**·**), is executed (**E**) and leaves (**R**).

**C5.2** (Box 2/3)

Each **column** is a **cycle**: the processor works on many instructions at once.

**C5.3** (Box 3/3)

The **red E** make a **staircase of dependences**: each sum waits for the previous one.

This chain sets the pace, whatever the number of instructions.

---

## Card 6 — 4. A matrix by a vector

*id: `rows` · step*

An 8×8 matrix, stored **by rows**, with a small cache: **`{{cycles}}` cycles**.

Each miss brings 8 contiguous elements: the next 7 accesses hit.

**C6.1** (Box 1/2)

Another program, MV-rows: a matrix A (8×8) by a vector X. A is stored in memory **by rows**. At the right, the **cache**: only 4 blocks of 8 elements.

A **miss** brings a whole block: the next 7 elements of A **hit**.

**C6.2** (Box 2/2)

The whole program: almost all the accesses (136) **hit**, and few miss (7.4%).

It is not on screen now, but the program takes **`{{cycles}}` cycles**.

---

## Card 7 — 5. The same matrix, by columns

*id: `cols` · step*

Another program, MV-cols. Same instructions, same computation: only the order of the data in memory changes.

**The number of misses and the execution time?**

**Choices:**

- Less → ✗ Surprise!
- The same → ✗ Surprise!
- More → ✓ Well spotted!

**After answering:**

**40% more.** Each access jumps to another block, and only 4 fit in the cache.

**After answering:**

*Box 1/2:* **`{{cycles}}` cycles: 40% more.** By columns, each access to A jumps to **another block**.

Only 4 blocks fit in the cache: when the loop accesses the same block again, it is gone, and the access **misses** again.

*Box 2/2:* The whole program: the same accesses (136), but **many more misses** (53.7%).

Same computation: only the order of the data changes.

---

## Card 8 — 6. A binary search

*id: `search` · step*

Each step needs the data of the previous one: **`{{cycles}}` cycles**, mostly waiting for the memory.

**C8.1** (Box 1/2)

Searching **key** in a sorted table.

Each step looks at the element in the middle, and discards half of the table.

**C8.2** (Box 2/2)

The first instruction reads the datum; with it, the last one gives the **b** of the next step.

The next read cannot start before: it does not know where to look.

**After answering:**

*Box 1/1:* **`{{cycles}}` cycles** for 16 steps: `{{cyclesPerAlgOp|0}}` cycles per step, nearly always waiting for the memory.

---

## Card 9 — 7. Two more instructions

*id: `prefetch` · step*

Two new instructions, **PREFETCH**: “bring this datum now, I may need it”.

They ask for the **two** elements that the next step could read. One of them will not be used.

**2 more instructions per step. The time?**

**Choices:**

- More → ✗ Surprise!
- The same → ✗ Surprise!
- Less → ✓ Well spotted!

**After answering:**

**40% less.** More instructions… and faster.

**After answering:**

*Box 1/1:* **`{{cycles}}` cycles: 40% fewer.**

More instructions… and faster.

---

## Card 10 — What you have seen… and where you will understand it

*id: `map` · step*

V1 twice as fast, V2 not: you will understand it in **Lessons 1 and 2**.

Rows or columns, and many other questions: in lessons that will come later.

Click **Finish**, and start Lesson 1 in the menu **📘 Lessons**.

# Castellano: Un primer vistazo: RVCAT en 3 minutos

Cinco experimentos rápidos: tú predices con un clic, el simulador responde. Las preguntas que responden las lecciones.

*Texto de la lección `L0-tour` (v6). Los valores entre `{{…}}` los calcula RVCAT al mostrarlos (resultados de la simulación o respuestas del estudiante).*

---

## Tarjeta 1 — RVCAT en 3 minutos

*id: `welcome` · step*

El mismo cálculo puede tardar **el doble**… o la mitad.

5 experimentos: tú predices con un clic, el simulador responde.

---

## Tarjeta 2 — 1. Un bucle que suma dos vectores

*id: `base` · step*

1.000 elementos de V y W, con un bucle de 7 instrucciones: **4 ciclos por iteración**.

**C2.1** (Recuadro 1/4)

El programa Base, en **C**: suma los N = 1.000 elementos de los vectores **V** y **W**.

Fíjate en el **bucle**: mediremos cuánto tarda.

**C2.2** (Recuadro 2/4)

El procesador no ejecuta C: el compilador traduce el bucle a **instrucciones máquina**.

Esta línea de C se convierte en **4 instrucciones máquina**.

**C2.3** (Recuadro 3/4)

**Cada fila es una instrucción máquina**, escrita de forma legible. La primera del bucle es:

`tmp = V[i]` ⟷ `movss xmm1, [rdi+rax*4]`

Pulsa la instrucción que lee **W[i]** de la memoria.

- Fila 0: ❌ Esta pone sum a 0, antes del bucle. Prueba otra.   `xorps xmm0, xmm0`
- Fila 1: ❌ Esta pone i a 0, antes del bucle. Prueba otra.   `xor eax, eax`
- Fila 2: ❌ Esta lee V[i]. Prueba otra.   `movss xmm1, [rdi+rax*4]`
- Fila 3: ❌ Esta suma; no lee la memoria. Prueba otra.   `addss xmm0, xmm1`
- Fila 4: ✅ Sí: lee W[i] y lo deja en **tmp**.   `movss xmm1, [rsi+rax*4]`
- Fila 5: ❌ Esta suma; no lee la memoria. Prueba otra.   `addss xmm0, xmm1`
- Fila 6: ❌ Esta pasa al elemento siguiente. Prueba otra.   `add rax, 1`
- Fila 7: ❌ Esta comprueba si quedan elementos. Prueba otra.   `cmp rax, rdx`
- Fila 8: ❌ Esta vuelve al inicio del bucle. Prueba otra.   `jne .L3`

**C2.4** (Recuadro 4/4)

7 instrucciones × 1.000 iteraciones del bucle, unas 7.000 instrucciones. **¿Cuántos ciclos tardarán?**

Pulsa **Simular**.

*Para seguir:* Pulsa Simular

**Después de responder:**

*Recuadro 1/1:* **`{{cycles}}` ciclos** para 1.000 iteraciones:

**`{{cyclesPerAlgOp|0}}` ciclos por iteración** (en pantalla, **Cycles/Alg Oper**).

Con este número compararemos versiones del bucle.

---

## Tarjeta 3 — 2. La versión V1

*id: `v1` · step*

**V1** hace las mismas sumas en otro orden: primero V[i] + W[i], y después añade el resultado a sum.

El bucle de V1 también tiene **7 instrucciones**.

**¿Cuánto tardará, comparado con Base?**

**Opciones:**

- Lo mismo → ✗ ¡Sorpresa!
- La mitad → ✓ ¡Bien visto!
- El doble → ✗ ¡Sorpresa!

**Después de responder:**

**La mitad que Base.** ¿Por qué? 🤔

**Después de responder:**

*Recuadro 1/1:* **V1: `{{cyclesPerAlgOp|0}}` ciclos por iteración**, la mitad que Base.

Las mismas instrucciones, en otro orden… ¿Por qué? 🤔

---

## Tarjeta 4 — 3. La versión V2

*id: `v2` · step*

Pero las 3 instrucciones que controlan el bucle no se repiten.

Para 2 elementos de V y de W: **11 instrucciones** en vez de 14, un 20% menos.

**¿Y el tiempo, comparado con Base?**

**C4.1** (Recuadro 1/1)

**V2** trata **2 elementos** de V y W en cada iteración: el doble de lecturas y de sumas.

**Opciones:**

- Menos → ✗ ¡Sorpresa!
- Igual → ✓ ¡Bien visto!
- Más → ✗ ¡Sorpresa!

**Después de responder:**

**Igual que Base.** Menos instrucciones… y no va más rápido.

**Después de responder:**

*Recuadro 1/1:* La mitad de iteraciones (500) para hacer las mismas operaciones (1.000), pero cada iteración tarda el doble, y el tiempo final es el mismo.

**V2: `{{cycles}}` ciclos en total (`{{cyclesPerAlgOp|2}}` por operación)**, igual que Base.

Menos instrucciones (**`{{instructions}}`** frente a 7.002)… y no va más rápido.

---

## Tarjeta 5 — Dentro del procesador: Base

*id: `inside` · step*

Cada fila, una instrucción; cada columna, un ciclo: muchas instrucciones a la vez.

Las **E rojas** forman una escalera: cada suma espera a la anterior. Esa cadena marca el ritmo.

**C5.1** (Recuadro 1/3)

El interior del procesador, ciclo a ciclo.

Cada **fila** es una **instrucción**: entra (**D**), espera (**·**), se ejecuta (**E**) y sale (**R**).

**C5.2** (Recuadro 2/3)

Cada **columna** es un **ciclo**: el procesador trabaja en muchas instrucciones a la vez.

**C5.3** (Recuadro 3/3)

Las **E rojas** forman una **escalera de dependencias**: cada suma espera a la anterior.

Esa cadena marca el ritmo, tenga las instrucciones que tenga.

---

## Tarjeta 6 — 4. Una matriz por un vector

*id: `rows` · step*

Una matriz 8×8, guardada **por filas**, con una cache pequeña: **`{{cycles}}` ciclos**.

Cada fallo trae 8 elementos contiguos: los 7 accesos siguientes aciertan.

**C6.1** (Recuadro 1/2)

Otro programa, MV-rows: una matriz A (8×8) por un vector X. A está guardada en memoria **por filas**. A la derecha, la **cache**: solo 4 bloques de 8 elementos.

Un **fallo** trae un bloque entero: los 7 elementos siguientes de A **aciertan**.

**C6.2** (Recuadro 2/2)

El programa entero: casi todos los accesos (136) **aciertan**, y pocos fallan (7,4%).

No se ve ahora, pero el programa tarda **`{{cycles}}` ciclos**.

---

## Tarjeta 7 — 5. La misma matriz, por columnas

*id: `cols` · step*

Otro programa, MV-cols. Mismas instrucciones, mismo cálculo: solo cambia el orden de los datos en memoria.

**¿El número de fallos y el tiempo de ejecución?**

**Opciones:**

- Menos → ✗ ¡Sorpresa!
- Igual → ✗ ¡Sorpresa!
- Más → ✓ ¡Bien visto!

**Después de responder:**

**Un 40% más.** Cada acceso salta a otro bloque, y en la cache solo caben 4.

**Después de responder:**

*Recuadro 1/2:* **`{{cycles}}` ciclos: un 40% más.** Por columnas, cada acceso a A salta a **otro bloque**.

Solo caben 4 bloques en la cache: cuando el bucle vuelve a acceder al mismo bloque, ya no está, y el acceso **falla** otra vez.

*Recuadro 2/2:* El programa entero: los mismos accesos (136), pero **muchos más fallos** (53,7%).

El mismo cálculo: solo cambia el orden de los datos.

---

## Tarjeta 8 — 6. Una búsqueda binaria

*id: `search` · step*

Cada paso necesita el dato del anterior: **`{{cycles}}` ciclos**, casi siempre esperando a la memoria.

**C8.1** (Recuadro 1/2)

Buscar **key** en una tabla ordenada.

Cada paso mira el elemento del medio y descarta la mitad de la tabla.

**C8.2** (Recuadro 2/2)

La primera instrucción lee el dato; con él, la última da la **b** del paso siguiente.

La lectura siguiente no puede empezar antes: no sabe dónde mirar.

**Después de responder:**

*Recuadro 1/1:* **`{{cycles}}` ciclos** para 16 pasos: `{{cyclesPerAlgOp|0}}` ciclos por paso, casi siempre esperando a la memoria.

---

## Tarjeta 9 — 7. Dos instrucciones más

*id: `prefetch` · step*

Dos instrucciones nuevas, **PREFETCH**: «trae ya este dato, que quizá lo necesite».

Piden los **dos** elementos que podría leer el paso siguiente. Uno de ellos sobrará.

**2 instrucciones más por paso. ¿El tiempo?**

**Opciones:**

- Más → ✗ ¡Sorpresa!
- Igual → ✗ ¡Sorpresa!
- Menos → ✓ ¡Bien visto!

**Después de responder:**

**Un 40% menos.** Más instrucciones… y más rápido.

**Después de responder:**

*Recuadro 1/1:* **`{{cycles}}` ciclos: un 40% menos.**

Más instrucciones… y más rápido.

---

## Tarjeta 10 — Lo que has visto… y dónde lo entenderás

*id: `map` · step*

V1 el doble de rápido, V2 no: lo entenderás en las **lecciones 1 y 2**.

Filas o columnas, y muchas otras preguntas: en lecciones que llegarán más adelante.

Pulsa **Terminar** y empieza la Lección 1 en el menú **📘 Lecciones**.

# Català: Un primer cop d'ull: RVCAT en 3 minuts

Cinc experiments ràpids: tu predius amb un clic, el simulador respon. Les preguntes que responen les lliçons.

*Text de la lliçó `L0-tour` (v6). Els valors entre `{{…}}` els calcula RVCAT en mostrar-los (resultats de la simulació o respostes de l'estudiant).*

---

## Targeta 1 — RVCAT en 3 minuts

*id: `welcome` · step*

El mateix càlcul pot trigar **el doble**… o la meitat.

5 experiments: tu predius amb un clic, el simulador respon.

---

## Targeta 2 — 1. Un bucle que suma dos vectors

*id: `base` · step*

1.000 elements de V i W, amb un bucle de 7 instruccions: **4 cicles per iteració**.

**C2.1** (Requadre 1/4)

El programa Base, en **C**: suma els N = 1.000 elements dels vectors **V** i **W**.

Fixa't en el **bucle**: mesurarem quant triga.

**C2.2** (Requadre 2/4)

El processador no executa C: el compilador tradueix el bucle a **instruccions màquina**.

Aquesta línia de C es converteix en **4 instruccions màquina**.

**C2.3** (Requadre 3/4)

**Cada fila és una instrucció màquina**, escrita de manera llegible. La primera del bucle és:

`tmp = V[i]` ⟷ `movss xmm1, [rdi+rax*4]`

Fes clic a la instrucció que llegeix **W[i]** de la memòria.

- Fila 0: ❌ Aquesta posa sum a 0, abans del bucle. Prova'n una altra.   `xorps xmm0, xmm0`
- Fila 1: ❌ Aquesta posa i a 0, abans del bucle. Prova'n una altra.   `xor eax, eax`
- Fila 2: ❌ Aquesta llegeix V[i]. Prova una altra.   `movss xmm1, [rdi+rax*4]`
- Fila 3: ❌ Aquesta suma; no llegeix la memòria. Prova una altra.   `addss xmm0, xmm1`
- Fila 4: ✅ Sí: llegeix W[i] i el deixa a **tmp**.   `movss xmm1, [rsi+rax*4]`
- Fila 5: ❌ Aquesta suma; no llegeix la memòria. Prova una altra.   `addss xmm0, xmm1`
- Fila 6: ❌ Aquesta passa a l'element següent. Prova una altra.   `add rax, 1`
- Fila 7: ❌ Aquesta comprova si queden elements. Prova una altra.   `cmp rax, rdx`
- Fila 8: ❌ Aquesta torna a l'inici del bucle. Prova una altra.   `jne .L3`

**C2.4** (Requadre 4/4)

7 instruccions × 1.000 iteracions del bucle, unes 7.000 instruccions. **Quants cicles trigaran?**

Fes clic a **Simula**.

*Per continuar:* Fes clic a Simula

**Després de respondre:**

*Requadre 1/1:* **`{{cycles}}` cicles** per a 1.000 iteracions:

**`{{cyclesPerAlgOp|0}}` cicles per iteració** (a la pantalla, **Cycles/Alg Oper**).

Amb aquest número compararem versions del bucle.

---

## Targeta 3 — 2. La versió V1

*id: `v1` · step*

**V1** fa les mateixes sumes en un altre ordre: primer V[i] + W[i], i després afegeix el resultat a sum.

El bucle de V1 també té **7 instruccions**.

**Quant trigarà, comparat amb Base?**

**Opcions:**

- El mateix → ✗ Sorpresa!
- La meitat → ✓ Ben vist!
- El doble → ✗ Sorpresa!

**Després de respondre:**

**La meitat que Base.** Per què? 🤔

**Després de respondre:**

*Requadre 1/1:* **V1: `{{cyclesPerAlgOp|0}}` cicles per iteració**, la meitat que Base.

Les mateixes instruccions, en un altre ordre… Per què? 🤔

---

## Targeta 4 — 3. La versió V2

*id: `v2` · step*

Però les 3 instruccions que controlen el bucle no es repeteixen.

Per a 2 elements de V i de W: **11 instruccions** en comptes de 14, un 20% menys.

**I el temps, comparat amb Base?**

**C4.1** (Requadre 1/1)

**V2** tracta **2 elements** de V i W a cada iteració: el doble de lectures i de sumes.

**Opcions:**

- Menys → ✗ Sorpresa!
- Igual → ✓ Ben vist!
- Més → ✗ Sorpresa!

**Després de respondre:**

**Igual que Base.** Menys instruccions… i no va més ràpid.

**Després de respondre:**

*Requadre 1/1:* La meitat d'iteracions (500) per fer les mateixes operacions (1.000), però cada iteració triga el doble, i el temps final és el mateix.

**V2: `{{cycles}}` cicles en total (`{{cyclesPerAlgOp|2}}` per operació)**, igual que Base.

Menys instruccions (**`{{instructions}}`** davant de 7.002)… i no va més ràpid.

---

## Targeta 5 — Dins del processador: Base

*id: `inside` · step*

Cada fila, una instrucció; cada columna, un cicle: moltes instruccions alhora.

Les **E vermelles** formen una escala: cada suma espera l'anterior. Aquesta cadena marca el ritme.

**C5.1** (Requadre 1/3)

L'interior del processador, cicle a cicle.

Cada **fila** és una **instrucció**: entra (**D**), espera (**·**), s'executa (**E**) i surt (**R**).

**C5.2** (Requadre 2/3)

Cada **columna** és un **cicle**: el processador treballa en moltes instruccions alhora.

**C5.3** (Requadre 3/3)

Les **E vermelles** formen una **escala de dependències**: cada suma espera l'anterior.

Aquesta cadena marca el ritme, tingui les instruccions que tingui.

---

## Targeta 6 — 4. Una matriu per un vector

*id: `rows` · step*

Una matriu 8×8, desada **per files**, amb una cache petita: **`{{cycles}}` cicles**.

Cada fallada porta 8 elements contigus: els 7 accessos següents encerten.

**C6.1** (Requadre 1/2)

Un altre programa, MV-rows: una matriu A (8×8) per un vector X. A està desada a la memòria **per files**. A la dreta, la **cache**: només 4 blocs de 8 elements.

Una **fallada** porta un bloc sencer: els 7 elements següents d'A **encerten**.

**C6.2** (Requadre 2/2)

El programa sencer: gairebé tots els accessos (136) **encerten**, i pocs fallen (7,4%).

Ara no es veu, però el programa triga **`{{cycles}}` cicles**.

---

## Targeta 7 — 5. La mateixa matriu, per columnes

*id: `cols` · step*

Un altre programa, MV-cols. Mateixes instruccions, mateix càlcul: només canvia l'ordre de les dades a la memòria.

**El nombre de fallades i el temps d'execució?**

**Opcions:**

- Menys → ✗ Sorpresa!
- Igual → ✗ Sorpresa!
- Més → ✓ Ben vist!

**Després de respondre:**

**Un 40% més.** Cada accés salta a un altre bloc, i a la cache només n'hi caben 4.

**Després de respondre:**

*Requadre 1/2:* **`{{cycles}}` cicles: un 40% més.** Per columnes, cada accés a A salta a **un altre bloc**.

Només caben 4 blocs a la cache: quan el bucle torna a accedir al mateix bloc, ja no hi és, i l'accés **falla** una altra vegada.

*Requadre 2/2:* El programa sencer: els mateixos accessos (136), però **moltes més fallades** (53,7%).

El mateix càlcul: només canvia l'ordre de les dades.

---

## Targeta 8 — 6. Una cerca binària

*id: `search` · step*

Cada pas necessita la dada de l'anterior: **`{{cycles}}` cicles**, gairebé sempre esperant la memòria.

**C8.1** (Requadre 1/2)

Cercar **key** en una taula ordenada.

Cada pas mira l'element del mig i descarta la meitat de la taula.

**C8.2** (Requadre 2/2)

La primera instrucció llegeix la dada; amb ella, l'última dona la **b** del pas següent.

La lectura següent no pot començar abans: no sap on mirar.

**Després de respondre:**

*Requadre 1/1:* **`{{cycles}}` cicles** per a 16 passos: `{{cyclesPerAlgOp|0}}` cicles per pas, gairebé sempre esperant la memòria.

---

## Targeta 9 — 7. Dues instruccions més

*id: `prefetch` · step*

Dues instruccions noves, **PREFETCH**: «porta ja aquesta dada, que potser la necessitaré».

Demanen els **dos** elements que podria llegir el pas següent. Un d'ells sobrarà.

**2 instruccions més per pas. El temps?**

**Opcions:**

- Més → ✗ Sorpresa!
- Igual → ✗ Sorpresa!
- Menys → ✓ Ben vist!

**Després de respondre:**

**Un 40% menys.** Més instruccions… i més ràpid.

**Després de respondre:**

*Requadre 1/1:* **`{{cycles}}` cicles: un 40% menys.**

Més instruccions… i més ràpid.

---

## Targeta 10 — El que has vist… i on ho entendràs

*id: `map` · step*

V1 el doble de ràpid, V2 no: ho entendràs a les **lliçons 1 i 2**.

Files o columnes, i moltes altres preguntes: en lliçons que arribaran més endavant.

Fes clic a **Acaba** i comença la Lliçó 1 al menú **📘 Lliçons**.

