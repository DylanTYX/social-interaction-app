# How the interviewer works

After each answer, the app marks it, picks the next move, and tells the
interviewer model what to do. One model marks, another writes the question, and
the decision between them is plain code.

| Part                 | Where                                       | Kind                               |
| -------------------- | ------------------------------------------- | ---------------------------------- |
| Marking              | `src/modules/assessment/domain`             | Model call, with the total in code |
| Choosing a move      | `src/modules/interview/domain/next-move.ts` | Deterministic code                 |
| Interviewer dials    | `src/modules/personas/domain/dials.ts`      | Deterministic code and prompt text |
| Writing the question | `src/modules/interview/server`              | Model call                         |

The research behind each part, and how strong it is, is in
[Evidence](../research/evidence.md).

## Marking an answer

Each round type has its own criteria. The model gives each one a level from 1 to
5, using a written description of what an answer at that level looks like. It
gives no mark to a criterion the question did not ask for.

| Round           | Criteria                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------- |
| Screening call  | Answers the question, motivation, match with the role, clear and concise                            |
| Behavioural     | Answers the question, situation and task, your own actions, result                                  |
| HR              | Answers the question, motivation, working with others, clear expectations                           |
| Coding          | Understanding the problem, approach, correctness, cost, edge cases, code quality, thinking out loud |
| System design   | Requirements, overall design, depth, trade-offs, scale and failure, clear explanation               |
| CS fundamentals | Accuracy, how and why, real example, alternatives                                                   |

The descriptions are in `rubrics.ts`. The Help page shows the candidate the same
ones.

Four rules hold for every mark:

- **Code works out the score.** An answer's score is the average of its criteria.
  The model is never asked for a total.
- **The marker never sees the interviewer.** `analyzeResponse` takes no persona
  argument, and a test checks that two personas send identical requests. A warm
  interviewer cannot raise a score.
- **Length and confidence earn nothing.** The prompt says so. How well this is
  followed has not been measured yet.
- **Notes come before marks,** so each mark follows from something the answer
  said.

### Marks between two levels

A model that picks whole levels would give many answers the same score. The app
therefore also asks how likely the model found each level. An answer it saw as
60% level 3 and 40% level 4 gets 3.4. This comes back in the same reply, so it
needs no extra call.

If the model does not report likelihoods, the app uses the whole level it chose.
Averaging several criteria still gives a score between two levels. Whether the
current model reports them is on the
[list of paid runs still to do](../evaluation/overview.md#paid-runs-still-to-do).

Scores are stored from 0 to 100 and shown out of 5 with one decimal. Interviews
marked before this rubric existed are read through `readCriteria`, so they still
open.

## Round types

Each round type is one record in `src/modules/rounds/domain/round-types.ts`,
holding its guidance, opening question and the shorter opening used later in a
full day. Only the coding round has an editor.

A round is set by its number of questions, and follow-ups count. The setup page
offers 4, 6, 8, 10 or 12. Time is an estimate: two minutes a question, or five in
a coding round.

The app counts the questions and ends the interview after the last answer.
Silence, or a word or two such as "ready", is not an answer. The question is
asked again the first time and used up the second time, so an interview always
ends.

## Choosing the next move

`decideNextMove` works down this list and stops at the first that applies:

1. **The topic has had its follow-ups.** Move to a new topic.
2. **The answer missed the basics,** such as the question itself or the
   situation. Sort that out first.
3. **A claim has nothing behind it.** Quote the candidate's words and ask for the
   evidence.
4. **A criterion is weak.** Ask the question written for that criterion.
5. **A surprise is due.** Ask something unexpected.
6. **The answer holds up.** Go one level deeper the first time, then change
   topic.

A criterion below 2.5 counts as missed, and the first one missed in rubric order
is asked about. If none was missed, the lowest is asked about when it is below
3.5.

The move is saved with the answer as one of nine strategies in
`interview-strategy.ts`.

### Claims without evidence

Seven kinds of wording are found by pattern matching. In order of priority:

1. unclear part in the work ("helped with")
2. unclear decision maker ("we decided")
3. a leadership claim with no detail
4. an outcome put down to outside factors
5. an impact with nothing to show its size
6. a technical claim with no explanation
7. a lesson with no change

The Challenge dial decides how many of them are worth a question: none at low,
the first four at medium, and all seven at high.

### Surprises

A surprise is asked only after an answer that holds up, so it never replaces a
question about a weakness, and never twice in a row. The draw is seeded from the
session and turn. The same interview therefore always makes the same choice,
which makes it testable.

## Telling the model

The decision becomes a short private note: the next move, the main gap, a topic
to pick up, and how to deliver the question.

The note is the last message in the prompt. Placed before the conversation, it
was mostly ignored.

Prompt order:

1. Fixed instructions, interviewer, round guidance, short job description and
   resume
2. Retrieved job description excerpts and the rolling summary
3. The last six messages
4. The candidate's answer
5. The private note

The fixed part comes first because the provider discounts a repeated prefix.

## Interviewers

An interviewer has a background (name, nationality, industry, seniority, years of
experience and interests), four dials and a speaking speed.

### Dials

Every dial has three levels, each described by what the candidate will notice.

| Dial       | Low                      | Medium                     | High                                     | Set by       |
| ---------- | ------------------------ | -------------------------- | ---------------------------------------- | ------------ |
| Warmth     | No reassurance           | Polite and even            | One friendly remark before each question | Prompt       |
| Challenge  | Accepts what is said     | Asks for proof if vague    | Gives a counterargument                  | Code, prompt |
| Follow-ups | 1 a topic, then moves on | Up to 2                    | Up to 3                                  | Code         |
| Surprises  | None                     | At most 1 in the interview | Up to 4 in the interview                 | Code         |

The first version had six dials from 1 to 10 and a questioning style. They were
replaced for these reasons:

- **Three levels, not ten.** Nobody could say what separated a 6 from a 7, and at
  one dial there was no difference at all.
- **Strictness and pushback became Challenge.** Both made questions more
  demanding.
- **Probing depth became Follow-ups,** a count that code can guarantee.
- **Pace became speaking speed.** It changed the voice, and its predicted effect
  on tone failed.
- **Questioning style was removed.** Each style was a combination of dials.

Saved interviewers from the old version are converted when they are read.

### Presets

All six work in software, so any of them can run any type of interview.

| Interviewer        | Warmth | Challenge | Follow-ups | Surprises | Speaks |
| ------------------ | ------ | --------- | ---------- | --------- | ------ |
| Isabella Rodriguez | High   | Low       | Low        | Low       | Slowly |
| Marcus Johnson     | Medium | Low       | Low        | Medium    | Fast   |
| Sarah Chen         | Medium | Medium    | Medium     | Low       | Medium |
| Priya Sharma       | High   | High      | Medium     | Low       | Medium |
| Lars Petersen      | Low    | High      | Low        | High      | Fast   |
| Aisyah Rahman      | Low    | High      | High       | Medium    | Medium |

The three levels at setup each start with one of these: Guided uses Isabella
Rodriguez, Realistic uses Sarah Chen and Tough uses Aisyah Rahman.

### Nationality and accent

Nationality is biography. The prompt tells the model it does not affect
behaviour, and a test checks that changing only the nationality changes only that
word in the prompt.

In voice mode, nationality also selects an accent. The voice is chosen on the
speech path only, and the interviewer model is never told about it. A nationality
without an accepted voice uses neutral English. See
[voice accents](../evaluation/overview.md#voice-accents).

## Memory within and across rounds

**Within a round.** The prompt lists the questions already asked. Messages older
than the last six are folded into a rolling summary, refreshed every two turns. A
behavioural round also keeps track of which of 12 competencies it has covered, so
that a new topic is really new.

**Across a full day.** Each round is its own session, linked by a `loop_id`. When
a round ends, the next interviewer gets a short brief: earlier scores, repeated
strengths and gaps, and up to four earlier questions to avoid. Questions are
passed only between rounds of the same family, because a coding problem tells an
HR interviewer nothing useful.

## Voice

Azure transcribes speech in the browser. Six seconds of silence sends the
answer, at every level. Pace, filler words and pauses longer than 2.5 seconds are
worked out from the recogniser's timings and shown as information. They are never
sent to the marker.

The interviewer's words are shown while they are spoken, and one button hides
them for practice closer to the real thing. Coding problems stay on screen.

## Not built

- Hints when a candidate is stuck
- Checking a claim against something said several turns earlier
