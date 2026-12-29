# Evaluation

Unit tests cannot show whether a model's output is useful, so the AI parts are
measured separately. This page gives the method, the results so far and what they
do not show. The raw output is in [results](results/).

> **The scoring, dial and coaching results below are from the submitted version.**
> The marking and the interviewer dials have since been redesigned, for the
> reasons those results gave. The new versions are built and pass their offline
> checks, but have not been measured with live models. See
> [paid runs still to do](#paid-runs-still-to-do).

| Question                                       | Result, submitted version                               |
| ---------------------------------------------- | ------------------------------------------------------- |
| Does the scorer tell strong answers from weak? | Yes: 43.7 points apart, against 11.7 for a baseline     |
| Does it place answers in the expected band?    | 77.8% of the time, against 55.6% for a baseline         |
| Do the interviewer dials work as intended?     | Five of six. The prediction for pace failed             |
| Does coaching improve an answer's score?       | Yes, by 11.6 points on average, with a circular measure |
| What does an interview cost?                   | $0.0069 a session in the recorded usage                 |

The commands are in [Testing](../guides/testing.md#evaluation-harnesses).

## Paid runs still to do

Each of these calls OpenAI, so none has been run. The costs are estimates from
the earlier runs. Start from a clean commit, and save the output in
[results](results/).

| #   | Run                                         | What it settles                                                                                                                     | About |
| --- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | `npm run eval:models`                       | Whether every model still accepts requests                                                                                          | $0.01 |
| 2   | `npm run eval:scoring -- --runs=5`          | Whether the new criteria fix the lenient coding marks, and whether the model reports the likelihoods used between levels            | $0.05 |
| 3   | `npm run eval:personas -- --live --runs=51` | Whether Warmth, Challenge and Surprises change the questions as intended                                                            | $0.15 |
| 4   | `npm run eval:coaching -- --live`           | Whether rewrites still add claims the candidate did not make                                                                        | $0.05 |
| 5   | One full practice interview by voice        | Whether the spoken flow, the ending and the six-second wait feel right, and whether a drill from its report works on the right part | $0.05 |

Two results need action if they come out badly:

- **Run 2 says 0% of marks fall between two levels.** The model does not report
  likelihoods. The app still works with whole levels. For finer marks, set
  `ANALYZER_MODEL` to a model that reports them.
- **Run 2 is still lenient on code.** Tighten the descriptions for the coding
  round in `src/modules/assessment/domain/rubrics.ts` and run it again.

## Scoring

### Method

The set has 18 answers across the six round types, each labelled weak, mediocre
or strong. Every answer was scored five times by `gpt-6-luna`, giving 90 calls.
A score counts as correct if it falls in the band for its label: weak 0-45,
mediocre 40-72, strong 68-100. The bands overlap on purpose, because borderline
answers can reasonably go either way.

The baseline is a keyword heuristic with no model.

### Results

| Measure                       | Scorer | Baseline |
| ----------------------------- | ------ | -------- |
| Band accuracy                 | 77.8%  | 55.6%    |
| Strong minus weak, in points  | 43.7   | 11.7     |
| Mean spread between runs (SD) | 1.15   | -        |
| Required fields present       | 100%   | -        |

Strong answers averaged 84.5 and weak ones 40.7. The largest spread for any
answer was 3.90 points.

| Round type      | Band accuracy |
| --------------- | ------------- |
| Behavioural     | 100%          |
| System design   | 100%          |
| CS fundamentals | 100%          |
| HR              | 67%           |
| Screening       | 50%           |
| Technical SWE   | 33%           |

### What it means

- The scorer is consistent, and it orders answers well.
- All 20 misses were too high. The scorer is lenient, never harsh.
- Coding answers are the weakest area. Weak code averaged 49.6 and mediocre code
  76.2, both above their bands. Treat scores in coding rounds with care.

### What changed because of this

- Each criterion now has five levels with a written description. The model used
  to give 0 to 10 on each, and a total from 0 to 100.
- Code works out the total. The model no longer gives one.
- Every type of round has its own criteria. Screening, HR and CS fundamentals had
  been marked on ones made for other rounds.

## Interviewer dials

### Method

Each dial was set to 2 and then to 9 with everything else held constant. The
interviewer wrote 51 questions for each of 14 settings, and a judge model rated
them without knowing the setting. The expected effect of each dial was written
down before the run.

### Results

| Dial             | Predicted effect of a higher setting | Change from 2 to 9 [95% CI]      | Held |
| ---------------- | ------------------------------------ | -------------------------------- | ---- |
| Strictness       | More demanding                       | +2.5 [2.1, 2.9]                  | Yes  |
| Warmth           | More supportive                      | +5.2 [5.0, 5.4]                  | Yes  |
| Pushback         | More demanding                       | +1.7 [1.3, 2.1]                  | Yes  |
| Probing depth    | Follows the answer more closely      | +3.6 [2.6, 4.6]                  | Yes  |
| Unpredictability | Changes topic more                   | +5.7 [4.7, 6.5]                  | Yes  |
| Pace             | No effect on tone                    | Supportiveness -1.4 [-1.7, -1.0] | No   |

Pace was meant to change only the length of questions. It did shorten them, from
32 words to 18, but short questions also read as less supportive.

Other findings:

- Whenever the engine asked for a topic change, the question opened the named
  subject.
- Pushback had a larger effect on how closely the question followed the answer
  (+3.6) than on its predicted measure.
- At probing depth 9, 38 of 51 questions quoted the candidate's words, against 6
  of 51 at depth 2.
- An offline check covered every setting from 1 to 10. Two neighbouring settings
  of probing depth, 6 and 7, behaved the same.

This run was made from a working tree with uncommitted changes, and the output
says so. Repeat it from a clean commit before relying on the exact figures.

### What changed because of this

The six dials from 1 to 10 became four with three levels. The reasons are in
[Interviewer](../architecture/interviewer.md#dials).

The rules behind the new dials can be checked for free, because code applies
them. In 200 simulated interviews of eight answers, for each level:

| Dial       | What was counted             | Low | Medium | High |
| ---------- | ---------------------------- | --- | ------ | ---- |
| Challenge  | Claims quoted back           | 0.0 | 1.3    | 2.5  |
| Follow-ups | New topics (fewer is deeper) | 4.0 | 2.7    | 2.3  |
| Surprises  | Unexpected questions         | 0.0 | 0.7    | 1.6  |

Warmth changes only the wording, so it needs a live run.

## Coaching

### Method

The coach rewrote 22 sample answers. The scorer rated each answer before and
after, and a judge checked the rewrites for invented facts.

### Results

| Measure                                      | Result                     |
| -------------------------------------------- | -------------------------- |
| Mean improvement                             | +11.6 points [+6.1, +17.2] |
| Answers that improved                        | 17 of 22                   |
| Weak answers (9)                             | +21.1                      |
| Mediocre answers (6)                         | +11.5                      |
| Strong answers (7)                           | -0.6                       |
| Suggested answers scored as strong           | 21 of 22                   |
| Rewrites with at least one unsupported claim | 77.3%                      |
| Numbers from the original answer kept        | 21 of 30                   |
| Scoring criteria named in the coach prompt   | 28 of 28                   |

### What it means

- **The improvement is circular.** The coach is given the criteria that the
  scorer uses, so the gain shows that rewrites fit the rubric. It does not show
  that a candidate interviews better.
- **Rewrites often add claims the candidate did not make,** despite an explicit
  instruction not to. Users should check a rewrite before using it.
- **Longer answers score higher.** Rewrites grew by 35 words on average, and the
  growth correlates with the gain (r = 0.63).
- Strong answers have little to gain.

## Voice accents

An interviewer's accent comes from an Azure voice. Voices native to an
English-speaking country need no check. For other nationalities, a voice made for
another language reads English, and the result can be hard to follow.

One listener heard one sentence from 40 voices covering 20 nationalities. A
speech recogniser's error rate set the listening order and did not decide the
result.

- **Accepted:** Chinese, Korean, Swedish, Spanish, Mexican, French, German,
  Italian, Danish, Indonesian
- **Rejected:** Japanese, Vietnamese, Brazilian

Brazilian voices were tested again later, and two others were accepted. Their
entries are in `src/modules/speech/domain/speech-voices.ts`. Japanese and
Vietnamese personas use neutral English.

## Token cost

Every model call is recorded, and `npm run cost-report` prices it. The recorded
report covers 278 calls across 10 sessions.

| Measure                   | Value   |
| ------------------------- | ------- |
| Input tokens              | 322,650 |
| Output tokens             | 23,154  |
| Input served from cache   | 45.6%   |
| Total cost                | $0.0689 |
| Cost per session          | $0.0069 |
| Cost per interviewer turn | $0.0005 |
| Saved by caching          | $0.0302 |

Most of these calls used models the app no longer uses by default, and many
sessions were short. Use the figures as a guide to scale, not a forecast. Prices
were checked on 2026-10-20 and are in `src/modules/usage/domain/pricing.ts`.

## Limits

- **One labeller.** The same person wrote the answers' labels and the rubric.
  Accuracy means agreement with that person. A second labeller is the most useful
  next step.
- **Small sets.** With 18 scoring answers, one answer is worth 5.6 percentage
  points. Results for a single round type rest on two to five answers.
- **Models judging models.** The judge is a different generation from the model
  it rates, but may share its habits.
- **One model version.** Results apply to the models named in each output file.
- **No user study.** Nothing here shows that practising with the app improves
  real interviews.
- **Synthetic survey data.** The [scope survey](survey/README.md) has not been
  answered by real people.
