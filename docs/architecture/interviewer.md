# How the interviewer works

After each answer, the app scores it, picks a move, and tells the interviewer
model what to do next. The scoring uses one model, the writing uses another, and
the decision between them is plain code.

| Part                 | Where                           | Kind                                  |
| -------------------- | ------------------------------- | ------------------------------------- |
| Scoring              | `src/modules/assessment/domain` | Model call, plus text metrics in code |
| Choosing a move      | `src/modules/interview/domain`  | Deterministic code                    |
| Persona and dials    | `src/modules/personas/domain`   | Deterministic code and prompt text    |
| Writing the question | `src/app/api/chat`              | Model call                            |

## Scoring

The scorer returns a score from 0 to 100, sub-scores, strengths and gaps. The
scale has fixed anchors:

| Score  | Meaning               |
| ------ | --------------------- |
| 0-25   | No real engagement    |
| 26-45  | Fails on fundamentals |
| 46-65  | Partial               |
| 66-80  | Solid                 |
| 81-100 | Strong                |

A confident, well-presented answer that is wrong belongs in the lower bands.

Rounds fall into two families with different sub-scores:

- **Behavioural** (screening, behavioural, HR): situation, task, action and
  result.
- **Technical** (technical coding, system design, CS fundamentals): problem
  framing, approach, correctness, complexity, communication, edge cases and code
  quality.

Two rules hold for every score:

- **The scorer never sees the persona.** `analyzeResponse` takes no persona
  argument, and a test checks that two personas send identical requests. A warm
  interviewer cannot inflate a score.
- **Code counts what can be counted.** Word counts, hedges, fillers and vague
  phrases come from `text-metrics.ts`, not from the model.

## Round types

| Round           | Scored on                                                                                   | Default length |
| --------------- | ------------------------------------------------------------------------------------------- | -------------- |
| Screening       | Clarity, motivation, fit, concision                                                         | 15 min         |
| Behavioural     | STAR, clarity, specificity                                                                  | 20 min         |
| HR              | Motivation, values fit, logistics, questions for the company                                | 20 min         |
| Technical SWE   | Problem framing, approach, correctness, complexity, communication, edge cases, code quality | 25 min         |
| System design   | Requirements, architecture, depth, trade-offs, scalability, communication                   | 30 min         |
| CS fundamentals | Precision, contrast, concrete grounding, stated trade-offs                                  | 20 min         |

Each round type is one record in `src/modules/rounds/domain`, holding its
rubric, length, opening question and the shorter opening used later in a loop.
Only the technical SWE round has a code editor.

The number of questions follows from the length: about two minutes an exchange,
or five in a coding round, with a minimum of 4 and a maximum of 20.

## Choosing the next move

`decideInterviewAction` returns one of nine strategies:

| Strategy               | Used when                                                                    |
| ---------------------- | ---------------------------------------------------------------------------- |
| `CLARIFY_SITUATION`    | The context is missing, or the problem was misread                           |
| `DRILL_SPECIFICITY`    | The actions are vague, or complexity and edge cases are missing              |
| `CHALLENGE_OWNERSHIP`  | It is unclear what the candidate did, or why they chose this solution        |
| `EXPLORE_RESULT`       | The outcome is missing or has no number                                      |
| `ASSESS_THINKING`      | Technical rounds: the reasoning is weak or not explained                     |
| `PROBE_ACTION`         | The answer is adequate and can go deeper, or a technical answer is incorrect |
| `ACKNOWLEDGE_STRENGTH` | The score is above 75, so raise the bar                                      |
| `PIVOT_TOPIC`          | Curveball: open a competency the round has not covered                       |
| `HYPOTHETICAL_TWIST`   | Curveball: change a fact in the candidate's own scenario                     |

The order of precedence is fixed:

1. **Clarification.** If the situation is missing or the problem was misread, sort
   that out first.
2. **Evidence probes.** Follow up vague or unowned wording.
3. **Curveballs.** These only replace `ACKNOWLEDGE_STRENGTH` or `PROBE_ACTION`,
   so they never interrupt a needed follow-up.

### Evidence probes

Seven signals are found by pattern matching, and each keeps the candidate's
exact words so the interviewer can quote them:

- unclear ownership ("helped with")
- unclear decision maker ("we decided")
- a leadership claim without evidence
- an outcome credited to outside factors
- an impact with no number
- a technical claim with no detail
- a lesson with no example

There is at most one probe per turn. The probing depth dial decides which
signals are worth a question.

### Curveballs

The chance of a curveball rises with the unpredictability dial, the questioning
style, and whether recent moves have repeated. At unpredictability 1 it is
always zero.

The random draw is seeded from the session id and turn number. The same session
state therefore always gives the same decision, which makes the engine testable
and a session reproducible.

### Difficulty

The next question's difficulty, from 1 to 10, comes from the score, repetition,
and the difference between strictness and warmth. A strict interviewer asks
harder questions after the same answer. This is why scores are not directly
comparable across interviewers, and the report says how demanding each one was.

## Steering the model

The decision becomes a short steering note: the approach and why, what to focus
on, the difficulty, one strength, one gap, and how to deliver the question.

The note is the last message in the prompt. Placed before the conversation, it
was mostly ignored. In the recorded persona run, with the note last, every topic
change the engine asked for opened the subject it named.

Prompt order:

1. Fixed instructions, persona, round rubric, short job description and resume
2. Retrieved job description excerpts and the rolling summary
3. The last six messages
4. The candidate's answer
5. The steering note

The fixed part comes first because the provider discounts a repeated prefix.

## Personas

A persona has an identity (name, nationality, industry, seniority,
communication style, years of experience), a questioning style and six dials
from 1 to 10.

### Questioning styles

| Style            | Behaviour                                                |
| ---------------- | -------------------------------------------------------- |
| `supportive`     | Gives room to think, clarifies, never pressures          |
| `socratic`       | Answers with the next question: why, what if             |
| `deep_dive`      | Stays on one subject and asks for detail                 |
| `bar_raiser`     | Wants evidence for every claim                           |
| `conversational` | Natural discussion that picks up the candidate's threads |
| `stress`         | Applies pressure without reassurance                     |

### Dials

| Dial             | Low to high effect in the current code                                         |
| ---------------- | ------------------------------------------------------------------------------ |
| Strictness       | Acceptance bar from 32 to 95; required specifics from 1 to 5; harder questions |
| Warmth           | From 0 to 18 words of friendliness before the question                         |
| Pace             | Question length from 61 down to 16 words; speech rate from -20% to +25%        |
| Pushback         | From accepting claims to challenging every one                                 |
| Probing depth    | Follow-ups per subject from 1 to 5; more signals trigger a probe               |
| Unpredictability | Curveball chance from 0% to 89%, depending on style and repetition             |

Dials work in two ways. Some feed the decision engine, and all of them add
concrete lines to the prompt or the steering note. A number alone, such as
"strictness 8", had little effect on the model, so each level is written out as
an instruction. [Evaluation](../evaluation/overview.md#interviewer-dials) shows
which dials have a measured effect.

### Presets

The dial columns are strictness, warmth, pace, pushback, probing depth and
unpredictability.

| Persona            | Style            | S   | W   | Pace | Push | Probe | Unp. |
| ------------------ | ---------------- | --- | --- | ---- | ---- | ----- | ---- |
| Sarah Chen         | `deep_dive`      | 5   | 5   | 2    | 5    | 9     | 2    |
| Marcus Johnson     | `conversational` | 2   | 5   | 9    | 2    | 2     | 5    |
| Aisyah Rahman      | `bar_raiser`     | 9   | 2   | 5    | 9    | 9     | 5    |
| Priya Sharma       | `socratic`       | 9   | 9   | 5    | 5    | 5     | 2    |
| Lars Petersen      | `stress`         | 5   | 2   | 9    | 9    | 2     | 9    |
| Isabella Rodriguez | `supportive`     | 2   | 9   | 2    | 2    | 5     | 2    |

### Nationality and accent

Nationality is biography. The prompt tells the model it does not affect
behaviour, and a test checks that changing only the nationality changes only
that word in the prompt.

In voice mode, nationality also selects an accent. The voice is chosen on the
speech path only, and the interviewer model is never told about it. A
nationality without an accepted voice uses neutral English, and the setup screen
says so. See
[voice accents](../evaluation/overview.md#voice-accents).

## Memory within and across rounds

**Within a round.** The prompt lists questions already asked and competencies
not yet covered. Messages older than the last six are folded into a rolling
summary, refreshed every two turns.

**Across a loop.** Each round is its own session, linked by a `loop_id`. When a
round ends, the next interviewer gets a short brief: earlier scores, repeated
strengths and gaps, and up to four earlier questions to avoid. Questions are
passed only between rounds of the same family, because a coding problem tells an
HR interviewer nothing useful. Competency coverage restarts in each round.

## Voice

Azure transcribes speech in the browser. Four seconds of silence submits the
answer. Pace, filler words and pauses longer than 2.5 seconds are computed from
the recogniser's timings and shown as feedback. They are never sent to the
scorer.

The interviewer's words are hidden by default in voice mode, as they would be in
a real interview. One button shows the transcript, and it appears by itself if
audio fails. Coding problems are always shown on screen.

## Not built

- Hints when a candidate is stuck
- Checking a claim against something said several turns earlier
- Reordering rounds during setup

## Sources

- [Microsoft: technical interviewing](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing):
  what interviewers probe
- [Amazon: how Amazon hires](https://www.aboutamazon.com/news/workplace/how-amazon-hires)
  and [Leadership Principles in interviews](https://www.aboutamazon.co.uk/news/working-at-amazon/amazon-leadership-principles-interviewer):
  the bar raiser and deep dive styles
- [SHRM: reducing bias in hiring](https://www.shrm.org/topics-tools/news/talent-acquisition/7-practical-ways-to-reduce-bias-hiring-process):
  persona-blind scoring
- [HackerRank: interview best practices](https://support.hackerrank.com/articles/5533854049-hackerrank-interview-best-practices)
  and [candidate experience](https://support.hackerrank.com/articles/6477583642-ensuring-a-great-candidate-experience):
  rubrics and the supportive style
- [MIT: the STAR method](https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/)
  and [Caltech: behavioural interview guide](https://hr.caltech.edu/departments/recruiting-services/behavioral-interview-guide):
  the behavioural rubric
- [arXiv 2608.10412](https://arxiv.org/abs/2608.10412): AI interviewers rarely
  probe deeper unless told to
