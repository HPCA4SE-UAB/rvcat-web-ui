# The teaching strategy of a lesson

The strategy is written **before** the cards, agreed with the user, and kept next to the lesson
(`docs/lessons/ID-strategy.md`). The cards are only its implementation. When a lesson is reviewed,
write or update its strategy first, mark the gaps, and then change the cards.

## 1. Parts and objectives

Divide the lesson into parts of 5 to 15 minutes. Each part has **one objective, two or three at most**.

An objective says what the student **will be able to do**, in a way that can be observed: *predict*,
*explain why*, *compute*, *locate in the timeline*, *choose*. "Know", "see" or "understand" are not
objectives: nobody can check them, not even the student.

- Good: "given the program and the latencies, compute the latency bound of a loop".
- Bad: "understand the critical path".

If the objective needs "and" to be written, it is probably two parts. Give each part a title that is
a question or a task, without its answer (SKILL.md, §3, rule 2).

## 2. The steps of a part: four questions

Each part is a sequence of steps; a step teaches **one idea** and takes from one to three cards. For
each step, answer the four questions:

| | Question | How to answer it |
|---|---|---|
| 1 | **Before**: what does the student know already? | Only what an earlier step, part or lesson taught, or the declared prerequisites. Name the step. Include the wrong idea that the student probably has: it is the best starting point |
| 2 | **To learn**: what is new in this step? | One sentence, with one new idea. At most one new word of the simulator and one of the theory |
| 3 | **How**: what does the student do to learn it? | The activity of the *student* (predicts, compares, locates, computes, changes a parameter), not what the card says. Name the cards |
| 4 | **Awareness**: how does the student notice that they have learned it? | The evidence that the student sees: see §3. If there is none, write **none**: it is a gap to solve, not to hide |

Check the chain:

- The "to learn" of a step appears in the "before" of a later one. If it does not, why is it taught?
- Nothing in "how" uses an idea that is not in "before" or in "to learn".
- "Read the card" is not a "how". Two cards in a row that are only read are a warning.
- The last step of a part checks the objective of the part, not a detail of its last card.

## 3. Ways to make the student aware of what they have learned

"Correct!" says that an answer is right, not what was learned. From weak to strong:

1. **Confirmation**: the student answers, and the simulator (not the text) shows that it is so.
   `predict`, or a `question` followed by a simulation.
2. **The reason, not the result**: the answer asks *why*; the right option is the idea of the step, and
   each wrong one is a typical error, whose explanation gives a clue.
3. **Before and after**: the student sees again their own first answer, next to what they know now.
   `{{answer.ID.K}}`, or `{{answerCheck.ID.K}}` with colours (numeric questions with `predictOnly`);
   `{{choice.ID}}` for a one-click prediction.
4. **A new case, without help**: the same idea in a program, a processor or an N not seen yet. It is the
   only real proof of the objective: at least one for each part.
5. **Own words**: the student writes the conclusion before reading it (`selfCheck`), voluntary and
   without a mark. Use it only if the user asks for it.

A surprise is also a valid awareness: *I do not know this yet*. It needs two things: the card says
that it will be explained, and a later card goes back to it and closes it (way 3).

Close each part with a card that names the objective as something already done ("now you can tell,
from the timeline, why an instruction waits") and points to the evidence of the student, instead of a
summary of the theory. A list of concepts to reread does not make anybody aware of anything.

## 4. Format of the document

```markdown
# ID: teaching strategy
Prerequisites: ...        Question of the whole lesson: ...

## Part 1. Title (minutes; cards first – last)
Objective: the student can ...

### 1.1 Name of the step (cards a, b)
- **Before**: ...
- **To learn**: ...
- **How**: ...
- **Awareness**: ...
- **Gap**: ... (only if there is one, with a proposal)

## Summary of the gaps
```

Every card of the lesson belongs to a step; a card that does not fit in any of them is unnecessary, or
optional ("In depth"). Keep each answer to one or two sentences.

## 5. Example: part 5 of lesson 0

The whole strategy is in `docs/lessons/L0-strategy.md`. Its last part is the model to follow: the
student predicts, experiments, and then sees their own prediction corrected next to the reason.

> **Part 5. The two bounds: predict without simulating.** Objective: the student can compute the two
> bounds of a loop, and say which changes of the processor will make it faster.
>
> **5.2 Will a faster addition help the three versions?** (`q-fast`)
> - **Before**: the two bounds (5.1); the chain of `sum` of each version (part 4).
> - **To learn**: an improvement helps only until the other bound takes over.
> - **How**: computes, with paper and the Static Analysis panel of the program Base, the time of the
>   three versions with FLOAT.ADD = 1, and saves the numbers (`predictOnly`: no mark).
> - **Awareness**: not yet; the numbers are kept for step 5.4 (before and after).

A step can leave its awareness for later, if it says where.
