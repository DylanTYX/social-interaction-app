# Architecture overview

ConvoTrainer is a modular monolith with layered feature modules. It is one
Next.js application, one deployment and one Postgres database. Inside it, code
is grouped by feature, and each feature is split into layers.

## Why this shape

The project has one developer, one deployable and one database. That rules most
of the decision.

**Features share data and types.** Saving one interview turn touches messages,
scores and session progress together. In one process and one database that is a
single transaction and a shared TypeScript type.

**Next.js already provides the outer layer.** The App Router separates pages
(views) from route handlers (controllers). Classic MVC on top of it would be a
horizontal split: a change to drills would touch a `models`, a `views` and a
`controllers` folder, each full of unrelated features. Grouping by feature keeps
that change in one folder.

**Microservices would cost more than they return.** They let teams deploy and
scale separately. With one developer there is nobody to separate, and the price
would be network calls, several deployments and transactions spread across
services.

**A plain monolith has the opposite problem.** Without boundaries, any file can
import any other. The module rules below prevent that and are checked by lint. If
one feature ever needed to run separately, its dependencies are already listed.

The trade-off is that all features deploy together and share one process.

## Top-level layout

| Folder                | Holds                                                                  | May import                 |
| --------------------- | ---------------------------------------------------------------------- | -------------------------- |
| `src/app`             | Routing, page composition, API handlers                                | Modules, shared            |
| `src/modules/<name>`  | One feature                                                            | Its listed modules, shared |
| `src/shared`          | Code with no feature knowledge: UI, hooks, LLM clients, server helpers | Shared only                |
| `tools`               | Operator scripts: evaluations, cost report, demo data                  | Anything                   |
| `supabase/migrations` | Schema, row-level security, database functions                         | -                          |

## Modules

| Module          | Responsibility                                                       |
| --------------- | -------------------------------------------------------------------- |
| `rounds`        | The six round types, their rubrics, lengths and loop configuration   |
| `assessment`    | Criteria, marking answers, text metrics, competencies, score display |
| `speech`        | Recognition, synthesis, silence detection, voices, delivery metrics  |
| `personas`      | Interviewer profiles, the four dials, prompt text, voice selection   |
| `sessions`      | Saved interviews: setup, levels, storage, tagging, resuming          |
| `documents`     | Job descriptions and resumes: upload, PDF text, chunking, retrieval  |
| `question-bank` | Drill topics and questions                                           |
| `interview`     | Setup, the live interview, the next move, private notes, loop briefs |
| `coaching`      | Suggested answers, rewrites and tips                                 |
| `reports`       | Report components for a round and a loop                             |
| `progress`      | Scores over time, goals and what to practise next                    |
| `usage`         | Token usage and cost                                                 |
| `onboarding`    | The tour and the guides on the Help page                             |
| `marketing`     | Landing page components                                              |
| `auth`          | Sign-in form parts, safe error wording, safe redirects               |
| `shell`         | Navigation on laptop and phone, and the command palette              |

### Allowed dependencies

This graph is `MODULE_DEPENDENCIES` in `eslint.config.mjs`. An arrow means "may
import". There are no cycles. `usage` depends on no module and none depends on
it.

```mermaid
flowchart TD
  shell --> auth
  shell --> onboarding
  onboarding --> interview
  onboarding --> sessions
  onboarding --> assessment
  onboarding --> rounds
  interview --> documents
  interview --> personas
  interview --> sessions
  interview --> question-bank
  interview --> assessment
  interview --> rounds
  interview --> speech
  reports --> sessions
  reports --> personas
  reports --> assessment
  reports --> rounds
  progress --> sessions
  progress --> personas
  progress --> assessment
  progress --> rounds
  progress --> speech
  coaching --> question-bank
  coaching --> assessment
  coaching --> rounds
  coaching --> speech
  marketing --> assessment
  marketing --> interview
  marketing --> reports
  marketing --> rounds
  documents --> sessions
  sessions --> personas
  sessions --> assessment
  sessions --> rounds
  sessions --> speech
  personas --> assessment
  personas --> speech
  assessment --> rounds
  question-bank --> rounds
  usage
```

## Layers inside a module

A module has only the layers it needs.

| Layer        | Holds                                              | Runs in           |
| ------------ | -------------------------------------------------- | ----------------- |
| `components` | React components for this feature                  | Browser           |
| `hooks`      | React state and effects                            | Browser           |
| `client`     | Browser-only code without React, such as API calls | Browser           |
| `domain`     | Rules, types and calculations                      | Browser or server |
| `server`     | Database repositories and server-only model calls  | Server only       |
| `testing`    | Test fixtures                                      | Tests only        |

Put a rule in `domain` when it can be a plain function. That is what makes it
testable without a browser, a database or a network. A few domain files build and
send a model request themselves, such as the answer scorer and the coach, so
that the evaluation harnesses can call the same code as the app.

`question-bank` is mostly data, so its files sit at the module root.

## How the rules are enforced

`eslint.config.mjs` applies `no-restricted-imports`, and CI runs lint on every
push to `main` and every pull request.

- A module may import only the modules listed for it, and never `src/app`.
- `src/shared` may not import a module or `src/app`.
- `server` code may be imported only by API handlers and other `server` code.
  This keeps database access and secrets out of the browser bundle.
- `domain` code may not import `components`, `hooks`, `client` or `server`.
- Token prices are server-only.
- App code may not import `tools` or a module's `testing` folder.
- Every folder in `src/modules` must be in `MODULE_DEPENDENCIES`, below the
  modules it depends on. Lint stops otherwise, so a cycle cannot be added.
- Test files are exempt.

`import/order` keeps imports in one order: packages, then `@/`, then relative.

To add a dependency between modules, add it to `MODULE_DEPENDENCIES`. If that
would create a cycle, move the shared part down into a module both can use, or
into `src/shared` if it has no feature knowledge.

## API handlers

Every API handler is wrapped by `src/shared/server/authenticated-route.ts`. The
wrapper:

1. loads the signed-in user, or returns 401;
2. applies a per-user rate limit, or returns 429;
3. runs the handler with a Supabase client that acts as that user;
4. turns any thrown error into a safe message with a reference id.

Handlers read bodies with `readJsonBody`, which caps the size, and check fields
with the helpers in `src/shared/server/query.ts`.

## The life of one interview turn

`POST /api/chat` handles one exchange.

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as /api/chat
  participant D as Postgres
  participant A as Scorer model
  participant E as Next move (code)
  participant I as Interviewer model

  B->>R: answer
  R->>D: load session, messages, earlier moves
  R->>D: retrieve job description chunks
  R->>A: score the answer against them
  A-->>R: levels, strengths, gaps
  R->>E: levels + dials + earlier moves
  E-->>R: the next move
  R->>I: prompt, with the private note last
  I-->>B: next question, streamed
  R->>D: save messages and score in one transaction
  R->>D: update summary, coverage and usage
```

1. **Validate.** The answer must be 10,000 characters or fewer, and the session
   must still be open.
2. **Load.** The session, its messages and the earlier moves. The app counts the
   questions answered and works out whether this was the last.
3. **Retrieve.** A short job description is sent whole. A longer one is searched
   for the four closest chunks. The resume is always sent whole.
4. **Mark.** A small model gives the answer a level on each criterion, and code
   averages them. A non-answer, such as "ready", is skipped and asked again once.
5. **Decide.** Deterministic code picks the next move. After the last answer, the
   interviewer closes instead.
6. **Generate.** The prompt is ordered stable parts first, so the provider can
   cache them, and the private note last, so it is followed.
7. **Stream.** The reply is sent as server-sent events: `start`, `delta`, `done`
   or `error`.
8. **Save.** `append_interview_turn` writes both messages, the score and the
   session progress atomically.
9. **Finish.** Refresh the summary when due, update the topics covered in a
   behavioural round, and record token usage.

### When something is slow or fails

| Step             | Limit | What happens                                                           |
| ---------------- | ----- | ---------------------------------------------------------------------- |
| Scoring          | 4 s   | The question goes out without a chosen move                            |
| Retrieval        | 3 s   | The turn continues without job description excerpts                    |
| Late score       | 3 s   | After the reply, wait this long before saving without it               |
| Malformed scores | -     | Repair the JSON, retry once if cut off, else leave the answer unscored |
| Whole request    | 60 s  | The platform ends the function                                         |

The client can also recover. If the stream breaks, it checks whether the turn
was saved before sending again.

See [Interviewer](interviewer.md) for how the decision is made and
[Data model](data-model.md) for what is stored.
