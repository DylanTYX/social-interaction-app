# Requirements

## The problem

Interview practice usually takes one of three forms:

- **Question lists** ask the same things in the same order, whatever you say.
- **Mock interviews with a person** adapt well but are hard to arrange and
  repeat.
- **General chatbots** can play an interviewer but do not grade against a rubric
  or push back reliably.

In the first and third, nothing connects how you answered to what you are asked
next. ConvoTrainer is built around that connection. It also covers a second gap:
a real process is several rounds with different people, not one conversation.

The users are Computer Science students and recent graduates.

## Scope

In scope: adaptive interviews in text or voice, single or multi-round, grounded
in a job description and resume, with scoring, reports, coaching and drills.

Out of scope:

- Running the candidate's code
- A hire or no-hire verdict
- Languages other than English
- Modelling culture or nationality as behaviour

## Functional requirements

"Tests" means automated tests exist in that area. Module names refer to folders
in `src/modules`.

### Setup

| ID  | Requirement                                                           | Met in                  | Checked by                |
| --- | --------------------------------------------------------------------- | ----------------------- | ------------------------- |
| F1  | Start an interview from a free-text role description                  | `interview`             | Tests                     |
| F2  | Add a job description by paste or PDF, and base questions on it       | `documents`             | Tests                     |
| F3  | Add a resume by paste or PDF, and have the interviewer read all of it | `documents`             | Tests                     |
| F4  | Save, edit and delete documents in a library                          | `documents`             | Tests                     |
| F5  | Configure the interviewer, with dials that change the interview       | `personas`              | Tests, persona evaluation |
| F6  | Build an interview from one or more rounds                            | `rounds`                | Tests                     |
| F7  | Use a different interviewer in each round                             | `interview`, `sessions` | Tests                     |

### Interview

| ID  | Requirement                                                         | Met in                    | Checked by                |
| --- | ------------------------------------------------------------------- | ------------------------- | ------------------------- |
| F8  | Score every answer against the rubric for its round                 | `assessment`              | Tests, scoring evaluation |
| F9  | Use the score to choose the next question                           | `interview`               | Tests, persona evaluation |
| F10 | Do not repeat a question within a round                             | `interview`               | Tests                     |
| F11 | Tell later rounds what earlier rounds found and asked               | `interview`               | Tests                     |
| F12 | Open each round with a question that suits its type and position    | `rounds`, `interview`     | Tests                     |
| F13 | Follow up vague wording by quoting it                               | `assessment`, `interview` | Tests, persona evaluation |
| F14 | Vary the interview with topic changes and hypotheticals             | `interview`               | Tests, persona evaluation |
| F15 | Accept typed code in technical rounds, in text and voice            | `rounds`, `interview`     | Tests                     |
| F16 | Transcribe speech and speak replies, with an accent where available | `speech`, `personas`      | Tests, listening check    |
| F17 | Resume an interrupted interview                                     | `sessions`, `interview`   | Tests                     |
| F18 | End early and still get a report                                    | `interview`               | Not tested                |

### After the interview

| ID  | Requirement                                              | Met in                      | Checked by                 |
| --- | -------------------------------------------------------- | --------------------------- | -------------------------- |
| F19 | Report overall and per-answer scores, strengths and gaps | `reports`, `assessment`     | Tests for the calculations |
| F20 | Give tips, a rewrite and a suggested answer on request   | `coaching`                  | Tests, coaching evaluation |
| F21 | Show behavioural topics not yet practised                | `assessment`                | Tests                      |
| F22 | Combine the rounds of a loop into one report             | `reports`                   | Not tested                 |
| F23 | Show progress and suggest what to practise               | `progress`                  | Tests                      |
| F24 | Offer single-question drills, spoken or typed            | `question-bank`, `coaching` | Tests                      |

### Account and data

| ID  | Requirement                                   | Met in                     | Checked by     |
| --- | --------------------------------------------- | -------------------------- | -------------- |
| F25 | Sign in, and see only your own data           | `auth`, row-level security | Tests, in part |
| F26 | Export your data as JSON                      | `src/app/api/me/export`    | Not tested     |
| F27 | Delete all interview history                  | `src/app/api/me/sessions`  | Not tested     |
| F28 | See your own token use and its estimated cost | `usage`                    | Tests          |

## Non-functional requirements

| ID  | Requirement                                             | How it is met                                                                  |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| N1  | The same answer gets a stable score                     | Low temperature and written levels. Spread was 1.15 points before the redesign |
| N2  | The interviewer's personality does not affect the score | The scorer never receives the persona. Tested                                  |
| N3  | Cost is measured                                        | Every model call is recorded in `llm_usage`                                    |
| N4  | One user cannot reach another's data                    | Row-level security on every table                                              |
| N5  | Untrusted text is contained                             | Size limits, marked blocks and flattened values                                |
| N6  | Secrets never reach the browser                         | Server-only keys, short-lived speech tokens and lint rules                     |
| N7  | A turn is saved completely or not at all                | One database function writes the whole turn                                    |
| N8  | A bad or slow model reply does not stop the interview   | Deadlines, JSON repair and a retry                                             |
| N9  | A candidate can use it on a laptop without instructions | A three-question setup, a tour and guides. Not tested with users               |

## Ethical requirements

| ID  | Requirement                                       | How it is met                                                                    |
| --- | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| E1  | Nationality never drives interviewer behaviour    | The prompt says so, and a test compares personas that differ only in nationality |
| E2  | Nationality may select an accent and nothing else | The voice is chosen outside the prompt. Only voices accepted by ear are used     |
| E3  | No national culture scores are used               | Behaviour comes only from the dials                                              |
| E4  | No hiring verdict                                 | The report gives scores and feedback only                                        |
| E5  | The candidate's own words are used                | The resume is sent whole, and probes quote the answer                            |
| E6  | Limits are stated openly                          | See [limits](features.md#limits) and [evaluation](../evaluation/overview.md)     |

## Not met

| Requirement                                | State                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Scoring checked by more than one person    | One labeller set every expected band                                                          |
| Evidence that practice improves interviews | No user study                                                                                 |
| New marking and dials measured live        | Built and checked offline. Needs [paid runs](../evaluation/overview.md#paid-runs-still-to-do) |
| Rate limits across several servers         | Counted per process                                                                           |
| Content Security Policy                    | Not set                                                                                       |
| Coding rounds on phones                    | Partly met. The editor fits but is cramped                                                    |
| Data retention period                      | Data stays until deleted                                                                      |
| Reordering rounds in setup                 | Rounds can be added, edited and removed only                                                  |
