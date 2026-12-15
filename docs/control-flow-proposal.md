# Propuesta: sintaxis del control de flujo

Aprobada por el autor (2026-12-15; decisiones en la sección 7). Concreta la sección 7 de [functional-execution.md](functional-execution.md). El simulador ya está programado (paso 1 de la sección 8); falta la web. Al terminar la web, pasará a ese documento, en inglés, y este se borrará.

Solo afecta a los **programas ejecutables** (los que tienen `data`). Los programas con strides y las lecciones L0–L3 siguen igual.

## 1. La idea

Un programa deja de ser «el cuerpo de un bucle» y pasa a ser **una lista de instrucciones**:

- empieza en la primera y termina después de la última, si esta no salta hacia atrás;
- cualquier instrucción puede llevar una etiqueta;
- los saltos van a una etiqueta.

Con eso bastan dos saltos para escribir `for`, `while`, `do while`, `if`, `if-else`, `break`, `continue` y bucles anidados. También desaparece la necesidad de Rep y del epílogo: la inicialización, los bucles y el código final son instrucciones normales.

## 2. La sintaxis

| Texto | Significado | En una máquina real |
|---|---|---|
| `L1: x = A[i]` | instrucción con la etiqueta L1 | etiqueta |
| `go to L1` | salta siempre | `jmp`, `j`, `b` |
| `if c go to L1` | salta si c ≠ 0 | x86 `test` + `jnz`; RISC-V `bnez` |
| `go to end`, `if c go to end` | salta detrás de la última instrucción: el programa acaba | `ret` |

**Reglas**

1. Una etiqueta es un nombre (letras, dígitos, `_`). No puede repetirse ni llamarse como una variable, un array o `end`.
2. Una etiqueta no es una instrucción: no cuesta nada ni se cuenta.
3. La comparación es una instrucción aparte, como hoy: `c = i < N` y después `if c go to L`. Vale igual para INT y FLOAT. La sección 2.1 explica por qué no hay un tercer salto que junte las dos.
4. No hay `&&` ni `||`: se escriben con dos saltos, como hace el compilador (ejemplo 2).
5. `end` solo hace falta para acabar desde un salto que no está al final. Un programa cuya última instrucción no salta hacia atrás acaba solo.
6. `if c go back` e `if c skip k` siguen valiendo en un programa **sin** etiquetas. En uno con etiquetas son un error, para no mezclar dos formas de decir lo mismo.

**Coste y predicción**

- Todos los saltos ocupan un puerto BRANCH y cuentan como instrucciones.
- Cada salto condicional tiene su contador de 2 bits. Al principio, los saltos hacia atrás se predicen tomados, y los que van hacia delante, no tomados (como hoy).
- `go to L` nunca falla la predicción.
- Tras un fallo, el procesador se para hasta resolver el salto, más la penalización (como hoy).

### 2.1. ¿Hace falta «comparar y saltar» en una sola instrucción?

Sería `if i < N go to L`, en lugar de `c = i < N` e `if c go to L`. No permite escribir nada nuevo.

| A favor | En contra |
|---|---|
| Es una instrucción real en RISC-V (`blt`, `bne`) | x86 y ARM comparan aparte, que es lo que enseñan hoy las lecciones |
| Se parece más al C, y el programa tiene una línea menos por salto | Dos formas de escribir lo mismo: más que explicar y más que comprobar |
| No gasta un registro para la condición | El mismo bucle da resultados distintos según cómo se escriba: confunde al comparar dos versiones |
| En los x86 recientes, la comparación y el salto suelen fusionarse en una sola micro-operación: el coste real se parece más a este | RVCAT no modela la fusión, por decisión; esta forma la introduciría de manera indirecta |
| | No serviría para FLOAT: habría que explicar la excepción |

**Cuánto cambia el tiempo.** Ciclos por iteración, simulados con N = 400, con la comparación del salto del bucle aparte → junta:

| Programa | B1 | B2 | B4 | GC |
|---|---|---|---|---|
| Base | 7,0 → 6,0 | 4,0 → 4,0 | 4,0 → 4,0 | 4,0 → 4,0 |
| V1 | 7,0 → 6,0 | 3,5 → 3,0 | 2,0 → 2,0 | 2,0 → 2,0 |
| LIST | 6,0 → 6,0 | 5,0 → 5,0 | 5,0 → 5,0 | 5,0 → 5,0 |

Solo se nota cuando limita el ancho del procesador (B1 y, en V1, B2). Si limita una cadena de dependencias, no cambia nada.

**Decisión: no se incluye.** Con dos saltos basta, hay una sola forma de escribir cada cosa y los números de las lecciones no se mueven. Si más adelante se quiere una lección sobre RISC-V, se puede añadir sin tocar los programas que ya existan.

## 3. Ejemplos

He ejecutado los cinco con un intérprete de prueba: los resultados y los fallos de predicción que indico son reales. Los ciclos dependerán del procesador.

`S` es el número de operaciones del algoritmo por vuelta (sección 4).

### Ejemplo 1. Bucles anidados: sumar una matriz

```c
for (i = 0; i < N; i++)
  for (j = 0; j < M; j++)
    s += A[i][j];
```

```text
        s = 0.0
        i = 0
Li:     j = 0
Lj:     x = A[i][j]
        s = s + x
        j = j + 1
        c = j < M
        if c go to Lj         S = 1
        i = i + 1
        c = i < N
        if c go to Li
```

Con N = 50 y M = 8 se ejecutan 2202 instrucciones. El salto interior falla 50 veces, una por fila, al salir del bucle.

- **Por columnas:** se intercambian los dos bucles.
- **Repetir un cálculo R veces** (el Rep de hoy): un bucle exterior más.

### Ejemplo 2. `while` con dos condiciones: buscar un valor

```c
while (i < N && A[i] != key)
  i++;
```

```text
        i = 0
Loop:   c = i >= N
        if c go to end
        x = A[i]
        c = x == key
        if c go to end
        i = i + 1
        go to Loop                S = 1
```

La condición se comprueba al principio, así que el cuerpo puede no ejecutarse nunca. Hoy eso no se puede escribir. Si `key` está en la posición 30, hay un solo fallo de predicción: la salida.

### Ejemplo 3. `if-else`

```c
for (i = 0; i < N; i++)
  if (A[i] < T) lo += A[i];
  else          hi += A[i];
```

```text
        i = 0
Loop:   x = A[i]
        c = x < T
        if c go to Less
        hi = hi + x
        go to Next
Less:   lo = lo + x
Next:   i = i + 1
        c = i < N
        if c go to Loop       S = 1
```

Con 200 valores aleatorios y T en el centro, el salto del `if` falla 103 veces: es imprevisible. Con los mismos valores ordenados, solo 3 veces.

### Ejemplo 4. Desenrollado con bucle de restos

```c
for (i = 0; i < N; i++)     // desenrollado 4 veces
  s += V[i];
```

```text
        s = 0
        i = 0
        n4 = N - 3
        c = i >= n4
        if c go to Rest
L4:     x0 = V[i]
        s = s + x0
        x1 = V[i+1]
        s = s + x1
        x2 = V[i+2]
        s = s + x2
        x3 = V[i+3]
        s = s + x3
        i = i + 4
        c = i < n4
        if c go to L4        S = 4
Rest:   c = i >= N
        if c go to end
L1:     x0 = V[i]
        s = s + x0
        i = i + 1
        c = i < N
        if c go to L1         S = 1
```

Funciona con cualquier N, también 0, y no solo con múltiplos de 4. Lo he comprobado con N = 0, 1, 2, 3, 4, 5, 100 y 103: la suma es correcta y las operaciones contadas son siempre N.

### Ejemplo 5. Ordenación por inserción

```c
for (i = 1; i < N; i++) {
  int x = A[i], j = i - 1;
  while (j >= 0 && A[j] > x) {
    A[j+1] = A[j];
    j--;
  }
  A[j+1] = x;
}
```

```text
        i = 1
Li:     x = A[i]
        j = i - 1
Lj:     y = A[j]
        c = y <= x
        if c go to Put
        A[j+1] = y
        j = j - 1
        c = j >= 0
        if c go to Lj        S = 1
Put:    A[j+1] = x
        i = i + 1
        c = i < N
        if c go to Li
```

El mismo programa, según los datos (N = 40):

| Datos | Instrucciones | Fallos de predicción |
|---|---|---|
| ordenados | 352 | 2 |
| aleatorios | 2919 | 45 |

## 4. Contar operaciones e iteraciones

**Ciclos por operación.** Propongo que cada salto que cierra un bucle lleve su S, el campo `stride` que ya tiene hoy:

> operaciones = suma, para cada salto hacia atrás, de (veces que se ejecuta) × S

- Un bucle interior tiene S = 1 si no se indica otra cosa; uno exterior, S = 0 (no cuenta).
- El bucle desenrollado del ejemplo 4 pone S = 4 y el de restos, S = 1: el total es N.
- Si el total es 0 (los datos ordenados del ejemplo 5), solo se muestran los ciclos.

**Iteraciones en el Timeline y en la Cache.** Cada instrucción lleva el número de vuelta de sus bucles, de fuera a dentro: `2.5` es i = 2, j = 5. El color cambia con la vuelta del bucle más interior.

**Análisis estático.** Solo del bucle más interior, como ya se decidió. Si hay varios, se elige en una lista, y por defecto sale el que más instrucciones ejecuta.

## 5. Cómo se ve

Las etiquetas van en una columna estrecha, en la misma fila que la instrucción, que solo aparece si el programa las tiene. El cuerpo de cada bucle se sangra.

**Bucles y bloques básicos.** Hay un boceto interactivo con cuatro opciones y cuatro programas: abrir `docs/control-flow-mockup.html` en el navegador. En todas, las flechas van en una franja propia a la izquierda del texto y nunca lo tapan.

| Opción | Bucles | Saltos hacia delante | Bloques básicos | Valoración |
|---|---|---|---|---|
| A | flecha | flecha discontinua, siempre | no se marcan | completa, pero densa si hay varios saltos |
| B | corchete | no se ven | fondo alterno | limpia, pero no dice adónde salta cada uno; el fondo ya se usa para el camino crítico y para los aciertos y fallos |
| C | flecha | flecha al señalar el salto | línea de separación | los bucles se ven de un vistazo, y lo demás, cuando se pide |
| **D (elegida)** | flecha | flecha al señalar el salto | recuadro ligero | los bloques destacan más, pero suelen ser cortos y el panel se carga |

En la opción D:

- Cada nivel de anidamiento tiene su carril y su color: el bucle exterior, a la izquierda.
- Un botón **−** sobre la flecha pliega el bucle en una línea (`Lj … 7 instrucciones`), y **+** lo despliega. Plegar solo afecta al panel Programa, no a la simulación ni al Timeline.
- Al señalar un salto se resaltan su flecha y la instrucción de destino.
- Los programas sin etiquetas se ven como hoy.

En el editor se escribe todo seguido, `Lj: x = A[i][j]`, y RVCAT separa la etiqueta.

En el fichero JSON se añaden dos campos, `label` y `target`:

```json
{ "label": "Lj", "text": "x = A[i][j]", "type": "MEM", "oper": "LOAD", "size": "word",
  "destin": "x", "source1": "i", "source2": "A", "source3": "j" },
{ "text": "if c go to Lj", "type": "BRANCH", "source1": "c", "target": "Lj", "stride": 1 }
```

## 6. Errores

| Error | Cuándo se avisa |
|---|---|
| la etiqueta no existe, está repetida o tiene el nombre de una variable | al cargar o editar |
| `go back` o `skip` en un programa con etiquetas | al cargar o editar |
| instrucciones a las que no se llega nunca | aviso, al cargar o editar |
| el programa no termina (más de 200 000 instrucciones) | al ejecutar, con la etiqueta del bucle que no acaba |

## 7. Decisiones

**Tomadas**

1. Las etiquetas van en una columna propia, y los bucles se marcan con flechas (sección 5).
2. Las operaciones se cuentan con la S de cada bucle (sección 4).
3. `end` es una etiqueta reservada, solo para acabar desde un salto que no está al final.
4. Rep y epílogo no existen en los programas con etiquetas. Los programas con strides los conservan hasta que se conviertan; cuando todos usen la representación general, dejarán de ser una opción separada.
5. Los cuatro ejecutables actuales (`f1-random`, `f1-sorted`, `BSEARCH-data`, `LIST`) se pasan a etiquetas.
6. No hay un tercer salto `if i < N go to L` (sección 2.1).
7. Los bucles y los bloques básicos se marcan con la opción D: flechas y un recuadro ligero para cada bloque (sección 5).

## 8. Orden de trabajo

1. **Simulador (hecho):** etiquetas, los dos saltos, iteraciones anidadas y contador de operaciones. El modelo de tiempo ya sigue la traza ejecutada, así que cambia poco.
2. **Web:** leer los textos nuevos, columna de etiquetas, flechas y plegado de los bucles, iteraciones en el Timeline y la Cache, errores.
3. **Programas:** los cinco ejemplos de arriba y la conversión de los cuatro actuales, con las instrucciones para escribir programas con una IA al día.
4. **Análisis estático** del bucle interior.

Para más adelante: un asistente que inserte un bucle o un `if-else` con sus etiquetas, y ejecutar el camino equivocado tras un fallo.
