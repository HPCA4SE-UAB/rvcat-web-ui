# Split of Lessons 1 and 2 into four lessons (strategy)

Decided by the author on 2026-12-30: Lessons 1 (L0A-ooo, 52 cards, about 55-69 minutes) and 2
(L0B-bounds, 34 cards, about 58-71 minutes) are too long for many students. They become four
consecutive lessons of about 30-40 minutes, each one in 3 parts (2 when 3 would be forced). The
progress of the students is ignored (they have hardly used the simulator yet), and the lessons get
a new notation: the number of the lesson in the id.

## New ids

| Lesson | id | Comes from | Processors |
|---|---|---|---|
| 0 | L0-tour | (unchanged) | L0-CPU, GC-small, GC-search |
| 1 | L1-ooo | L0A-ooo, parts 1-3 | L1-CPU |
| 2 | L2-critical | L0A-ooo, parts 4-5 | L1-CPU |
| 3 | L3-bounds | L0B-bounds, parts 1-3 | L3-CPU (was L2-CPU) |
| 4 | L4-ports | L0B-bounds, parts 4-5 | L3-CPU, L4-FLOAT, L4-MEM, L4-BOTH (were L2-*) |
| 5 | L5-simd | L0C-simd | L5-CPU (was L3-CPU) |
| 6 | L6-locality | L1-locality (old series) | GC-small |
| 7 | L7-cache | L2-cache (old series) | GC-base |
| 8 | L8-branches | L0D-branches (Lesson 6 until 2026-12-31) | L8-CPU (was L6-CPU, before L4-CPU) |

The author proposed "L2-bounds" for Lesson 2 as an example; the new Lesson 2 is about the critical
path and the latency bound, and the method with the bounds is in Lesson 3, so the proposal is
L2-critical and L3-bounds (agreed on 2026-12-30). The processor names follow the lesson
where each one first appears (agreed on 2026-12-30): a student who reads "L3-CPU" in
Lesson 5 would look for it in Lesson 3. Rename in the order L4-CPU -> L6-CPU, L3-CPU -> L5-CPU,
L2-* -> L3-*, so that no name is used twice.

The old series (L1-locality, L2-cache, L3-prefetch, L4-branches, titled "Lección 1: …" to
"Lección 4: …") collides with the new numbers in the ids and in the titles. Decided: out of the menu (public/index.json); the files stay in the repository until they are rewritten.
On 2026-12-31 the two lessons of the cache come back as Lessons 6 and 7 (L6-locality, L7-cache), and the
branches go to Lesson 8 (L8-branches, L8-CPU); L3-prefetch and L4-branches stay out of the menu.

## The parts of each lesson

The cards are the same; only the welcome, the end and the new recaps are written.

**Lesson 1. L1-ooo: Explaining performance: when does each instruction start? (3 parts, 32-40 min)**

| Part | Cards | Minutes |
|---|---|---|
| 1. Do fewer instructions take less time? | loop .. recap-1 (11, 3 optional) | 10-12 |
| 2. One at a time: what does an iteration cost? | latency .. recap-2 (6) | 7-10 |
| 3. When does each instruction start? | overlap .. recap-3 (15) | 15-18 |

- welcome: the one of L0A-ooo, with three parts; the paradox (V2 does not gain) stays open: "you
  will solve it in Lesson 2".
- summary (new): what the student can do now: say when an instruction starts and what it waits for
  (the by-hand answers for V1); that the sequential model fails; out of order, renaming, in-order
  dispatch and retire. selfCheck with 3 ideas (from the ideas of recap-2 and recap-3). "In
  Lesson 2: who sets the time of the loop?"

**Lesson 2. L2-critical: Who sets the time of the loop? (3 parts, 25-30 min)**

| Part | Cards | Minutes |
|---|---|---|
| 1. Backwards from the end: the critical path | where (new), q-pace .. critical, recap-crit (new) | 9-11 |
| 2. The chain that sets the time | slow-loads .. recap-4 (9) | 9-11 |
| 3. Your turn: a loop that you have not seen | v3-predict .. q-limit (3) | 7-9 |

- welcome (new): Lesson 1 explained when each instruction starts; this one, what sets the time of
  the whole loop, and the paradox of V2.
- where (new step, like "recap" of L0B): Base 4, V1 2, V2 4 cycles per operation; each instruction
  starts when its inputs are ready (cells with a dot); the timeline of Base. No new idea.
- recap-crit (new, selfCheck of 2-3 questions): (1) how do you find, from the end, what an
  instruction waited for; (2) what is the critical path; (3) why do instructions outside it cost
  nothing.
- summary: the one of L0A-ooo without its first point (by hand, now in Lesson 1). "In Lesson 3:
  what if there is no room for all of them?"

**Lesson 3. L3-bounds: What if there is no room for all of them? (3 parts, 34-41 min)**

| Part | Cards | Minutes |
|---|---|---|
| 1. A prediction that fails: what can each resource do? | recap .. recap-1 (7) | 12-15 |
| 2. Counting instead of simulating | q-pipe .. recap-3 (6) | 12-14 |
| 3. A method that gives the minimum time | method .. recap-4 (5) | 10-12 |

- welcome: the one of L0B-bounds, with three parts ("In Lessons 1 and 2 you predicted…").
- summary (new): the first three points of the summary of L0B-bounds (what an instruction waits for,
  the minimum by hand, what is worth improving) with the answer of predict-real; selfCheck with its
  first two ideas and the one of recap-4. "In Lesson 4: when the count is not enough".

**Lesson 4. L4-ports: Shared ports, and your turn (2 parts, 24-30 min)**

| Part | Cards | Minutes |
|---|---|---|
| 1. Shared ports: when counting is not enough | where (new), q-prefix .. recap-prefix (7) | 13-16 |
| 2. Your turn: which processor would you buy? | buy .. scale-check (7) | 12-15 |

Two parts and not three: "buy" and "q-next" (V3) are only two cards, too short to be a part.

- welcome (new): Lesson 3 gave a method for the minimum time; this one, when a loop takes more than
  the minimum, and how to use the method to choose a processor.
- where (new step): the method in five steps and the two bounds, with V3 on L3-CPU (2 cycles per
  operation). No new idea.
- summary: the one of L0B-bounds with PREFIX and SCALE (the answers of scale-predict and
  scale-new) and the paragraph of the minimum; selfCheck with its three ideas.

## References to change

- L0-tour, card map: "V2 not: you will understand it in Lesson 1" -> "in Lessons 1 and 2".
- Lesson 3 (from L0B): "In Lesson 1 you predicted…", "the four programs of Lesson 1", "the rule of
  Lesson 1", "as in Lesson 1", "step 1 you know from Lesson 1", "the time of Lesson 1" -> Lessons 1
  and 2, or Lesson 2 (the chains and V3 are in Lesson 2).
- Lesson 5 (from L0C): "the method of Lesson 2" -> Lesson 3; "SCALE, from Lesson 2" and "PREFIX, from
  Lesson 2" -> Lesson 4; "Lessons 1 and 2" -> "the earlier lessons"; title "Lesson 3." -> "Lesson 5.";
  "the same as L2-CPU" -> "the same as L3-CPU"; "Do Lessons 1 and 2 first" -> "1 to 4".
- Lesson 6 (from L0D): "the method of Lesson 2" -> Lesson 3; "as in Lesson 3", "the method of
  Lesson 3" (SIMD) -> Lesson 5; "Lessons 1 to 3" -> "1 to 5"; title "Lesson 4." -> "Lesson 6.".
- The minutes and the number of parts in the descriptions of each lesson.
- public/index.json (lesson, studentLessons), docs/lessons.md, the skill (SKILL.md, reference.md),
  the strategies (renamed L1-L2, L3-L4, L5 and L6-strategy.md), the memory notes.
