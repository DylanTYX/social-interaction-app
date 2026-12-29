# Design decisions

Each entry gives the decision, the reason and the trade-off. The choice of a
modular monolith is covered in the [architecture overview](overview.md).

## Interview behaviour

### The score steers the next question

**Decision.** Each answer is scored before the next question is written.
**Why.** Real interviewers react to what they hear. Scoring only at the end
would make this a question bank with a report.
**Trade-off.** Every turn has an extra model call on its critical path. A
four-second deadline limits the wait.

### Levels with descriptions, averaged by code

**Decision.** The model gives each criterion a level from 1 to 5 against a written
description. Code averages them. Scores are shown out of 5.
**Why.** In the scoring evaluation the model was too generous when it chose a
total from 0 to 100, most of all on code. A description says what each level
means, and a formula treats every answer the same way.
**Trade-off.** An average hides which part was weak, so the parts are always shown
with it. The new marks have not been measured with live models yet.

### Code picks the move, the model writes the sentence

**Decision.** Deterministic code chooses the next move. The model only words it.
**Why.** Rules can be tested, repeated and explained in the report. A model
asked to do both would drift.
**Trade-off.** The code handles only the cases it was written for.

### A topic has a limit

**Decision.** Follow-ups on one topic stop at one, two or three, set by a dial.
**Why.** Left alone, the interviewer could stay on one weak story for the whole
interview.
**Trade-off.** An unfinished point can be left behind.

### Four dials with three levels

**Decision.** Warmth, challenge, follow-ups and surprises, each low, medium or
high.
**Why.** The first six dials overlapped, one had no useful effect, and nobody
could tell a 6 from a 7. Each level now has a sentence that says what you will
notice.
**Trade-off.** Less fine control.

### The app decides when the interview ends

**Decision.** The interview has a set number of questions, and follow-ups count.
**Why.** You can see how much is left, and it always ends with a goodbye and a
report.
**Trade-off.** It can end on a topic that has just opened.

### The private note goes last

**Decision.** The instruction for this turn is the final message in the prompt.
**Why.** Earlier in the prompt, the model tended to continue the conversation
and ignore it.
**Trade-off.** It changes every turn, so it can never be cached. It is short.

### Scoring does not know the persona

**Decision.** The scorer receives no persona information.
**Why.** Otherwise a warm interviewer could raise the score, and it would
measure the interviewer and not the candidate.
**Trade-off.** Demanding interviewers still ask harder questions, so scores from
different interviewers are not equal. Progress says so when they change.

### Countable things are counted in code

**Decision.** Word counts, fillers, hedges and numbers are computed.
**Why.** A model can miscount or leave a field out.
**Trade-off.** Pattern matching misses unusual wording.

### Warmth is friendliness, not praise

**Decision.** A warm interviewer adds kind words but never says how good an
answer was.
**Why.** Praise would reveal the score mid-interview.
**Trade-off.** Warmth is a narrower effect than users may expect.

### Nationality is biography only

**Decision.** Nationality never affects behaviour. In voice mode it selects an
accent and nothing else.
**Why.** Deriving behaviour from national origin is stereotyping. National
culture scores describe populations and do not apply to individuals.
**Trade-off.** Accents need voices that sound right. Each non-English voice was
checked by ear, and rejected ones fall back to neutral English.

## Voice

### Delivery is feedback, not score

**Decision.** Pace, fillers and pauses are shown to the user and never sent to
the scorer. Only pauses longer than 2.5 seconds are reported.
**Why.** Pausing is part of planning speech, and waiting longer improves
answers. Delivery can also sway how listeners judge content, so the two are kept
apart.
**Trade-off.** The feedback leaves out how something was said, such as tone.

### One send time everywhere

**Decision.** Six seconds of silence sends a spoken answer, at every level and in
drills. A countdown shows from three seconds, and speaking again cancels it.
**Why.** A level changes what the interviewer does, never how the app works, so
nothing has to be learned again after moving up. A wait that is too short loses
the end of an answer, while one that is too long costs a few seconds, and "I'm
done" skips it. See [the evidence](../research/evidence.md#speaking).
**Trade-off.** Someone who thinks for longer than six seconds must press Pause.

### The question is spoken and shown

**Decision.** Voice mode shows the interviewer's words, and one button hides them.
**Why.** Some people need the text, and a beginner who misses a question has
nothing to go on. It is also there when audio fails.
**Trade-off.** Real interviews have no subtitles, and reading while listening to
the same words adds load.

## Setup and feedback

### Setup asks three questions

**Decision.** Role, type and level. The level fills in the interviewer, the length
and the tips.
**Why.** The first version had four steps and many fields, most of which a
beginner could not answer.
**Trade-off.** An advanced user opens a dialog to reach the dials.

### Tips only when they are wanted

**Decision.** A tip follows each answer at the Guided level, and is off at the
others. The confidence and relevance meters beside the chat were removed.
**Why.** Quick feedback suits beginners and gets in the way of others. The meters
drew attention away from the answer.
**Trade-off.** At the higher levels nothing is said until the end.

### You rate yourself first

**Decision.** The finish screen asks how it went before showing the score. The
rating stays in the browser.
**Why.** It is a moment to reflect, and the report can compare the two.
**Trade-off.** One extra tap, which can be skipped.

### No average across types

**Decision.** Scores are averaged within one type of interview only. A full day
has no total, and two different types are not compared.
**Why.** A coding score and a screening score are marked on different things.
**Trade-off.** There is no single number for "how am I doing". A full day still
points to its lowest mark, because one thing to work on is more useful than none.

## Interface

### Flat and light, with one dark surface

**Decision.** White pages, hairlines and space do the grouping. Navy is kept for a
spoken interview and for the one thing that matters most on a page.
**Why.** The answer and the advice should be what stands out.
**Trade-off.** With so little colour, spacing and type size have to be right.

### Frosted glass only on bars that float

**Decision.** Blur is used where content scrolls behind a bar, and on the voice
controls. Cards, forms and reports are solid.
**Why.** On a white page glass only looks grey, and it makes text harder to read. See
[the evidence](../research/evidence.md#interface).
**Trade-off.** The style is less striking.

### An unknown error is never shown

**Decision.** The user sees only messages written for them. The cause goes to the
log.
**Why.** A raw message can reveal how the app is built and does not help anyone
fix the problem.
**Trade-off.** Finding a cause needs the reference id and the log.

## Rounds and loops

### One session per round

**Decision.** A loop is several session rows with a shared `loop_id`.
**Why.** Each round has its own persona, rubric, score and report. All single
round features work in loops unchanged.
**Trade-off.** Nothing crosses between rounds unless it is copied into the brief.

### Earlier questions cross only within a family

**Decision.** Scores, strengths and gaps go to every later round. Questions go
only to rounds of the same family, at most four from each round.
**Why.** Two technical rounds can pick the same problem. An HR round cannot use
a coding question, and it would be paid for on every turn.
**Trade-off.** A similar question could still appear across families.

### Topics covered restart each round

**Decision.** Coverage is not merged between rounds.
**Why.** Merging would mark everything as covered early and switch off the
prompt for new topics when a long loop needs it most.
**Trade-off.** A later round may revisit a competency.

### One record per round type

**Decision.** Everything about a round type is in one typed record.
**Why.** A missing field is a compile error, so a new type cannot ship half
configured.
**Trade-off.** The record is long.

### Coding rounds get a written problem and a longer clock

**Decision.** The problem stays on screen, and a code answer gets 20 minutes.
**Why.** Nobody should have to remember constraints while writing code.
**Trade-off.** A coding round has fewer questions.

### Code is reviewed, not run

**Decision.** The interviewer reads code. Nothing executes it.
**Why.** Running user code safely is a large security task, and the rubric
assesses reasoning that a human would judge by reading.
**Trade-off.** Code that does not compile can still be reviewed kindly.

## Data and models

### Everything is in Postgres

**Decision.** Vectors sit in pgvector next to the other tables.
**Why.** One ownership rule covers all data, and there is no second store to
keep in step.
**Trade-off.** It would not suit millions of documents.

### The resume is sent whole

**Decision.** The interviewer reads the full resume text.
**Why.** A summary would drop the details worth asking about.
**Trade-off.** More input tokens, partly offset by caching.

### Prompts are ordered for caching

**Decision.** Fixed content first, changing content after.
**Why.** The provider discounts a repeated prefix of at least 1,024 tokens.
**Trade-off.** Anything added to the fixed part must stay constant for the whole
round.

### The database protects server-owned fields

**Decision.** Session progress and usage are written through database functions.
**Why.** Users can reach the database API directly, so a check in a route is not
enough.
**Trade-off.** Changing these fields needs a migration.

### One model per job

**Decision.** `gpt-5.6-luna` writes for the user (interviewer and coach).
`gpt-6-luna` scores, summarises, cleans job descriptions and judges evaluations.
The defaults are in `src/shared/llm/models.ts`.
**Why.** Each job needs a different balance of quality and cost. A judge must
not be the same generation as the model it rates.
**Trade-off.** Models retire, so defaults have to change. A default moves only
after its evaluation is run against the old model.

### Job descriptions are pasted or uploaded, not fetched

**Decision.** The app does not download a posting from a URL.
**Why.** Job sites often block it, and fetching user-supplied addresses from the
server is a security risk.
**Trade-off.** One more step for the user, helped by a tidy-up action.

### Drill questions are files, not a vector store

**Decision.** The question bank is TypeScript data.
**Why.** About 300 questions chosen by topic need no search.
**Trade-off.** Adding a question needs a deployment.

### Evaluations stay out of the app

**Decision.** Evaluation code is in `tools`, and lint stops the app importing it.
**Why.** It would otherwise reach the browser bundle, along with model prices.
**Trade-off.** Results are read from files, not in the app.

## Sources

Research on marking, dials and feedback is in
[Evidence](../research/evidence.md).

The papers were cited without access to the originals. Check them before quoting.

- Pauses and planning: Goldman-Eisler (1968), _Psycholinguistics_; Jefferson
  (1989) on silences in conversation
- Waiting longer after a question: Rowe (1986), _Journal of Teacher Education_
  37(1), 43-50
- How hesitation affects listeners: Brennan and Williams (1995), _Journal of
  Memory and Language_ 34(3), 383-398
- Vocal cues in interviews: DeGroot and Motowidlo (1999), _Journal of Applied
  Psychology_ 84(6), 986-993
- Text shown beside identical speech: Mayer (2009), _Multimedia Learning_;
  Kalyuga, Chandler and Sweller (1999), _Applied Cognitive Psychology_ 13(4),
  351-371
- Captions for those who need them: WCAG 2.2, success criterion 1.2.4
- OpenAI [prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching),
  [pricing](https://developers.openai.com/api/docs/pricing) and
  [deprecations](https://developers.openai.com/api/docs/deprecations)
