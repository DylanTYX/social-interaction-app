# ConvoTrainer

ConvoTrainer is a web app for practising job interviews with an AI interviewer.
It scores each answer as you give it, and the score decides what you are asked
next: a vague answer gets a follow-up for specifics, a strong one gets a harder
question. It is a university final-year project, scoped to Computer Science
roles.

## Features

- **Quick to start.** Name the role, choose the type of interview and pick a
  level: Guided, Realistic or Tough. Everything else is filled in.
- **Questions that follow your answers.** Every answer is marked, and plain code
  turns the marks into the interviewer's next move.
- **Six types of interview.** Screening call, behavioural, HR, coding, system
  design and CS fundamentals, each with its own criteria.
- **Full days.** Run several rounds in one sitting, with a different interviewer
  in each. Later interviewers are briefed on the earlier rounds.
- **Speak or type.** Spoken answers are transcribed, with pace, filler words and
  pauses. Coding rounds have a code editor.
- **Interviewers you can adjust.** Four dials (warmth, challenge, follow-ups and
  surprises), each low, medium or high. They change the questions, never the
  marks.
- **Grounded in your documents.** Questions draw on a job description and a
  resume, pasted or uploaded as PDF.
- **A report you can act on.** One thing to change, a score out of 5 with what it
  is made of, and coaching for every answer.
- **Drills and progress.** About 300 single questions across 15 topics, and
  progress tracked for each type of interview.

[Features](docs/product/features.md) describes each one and its limits.

## Stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Framework | Next.js 16 (App Router), React 19, TypeScript                  |
| UI        | Tailwind CSS 4, shadcn/ui, Radix, CodeMirror                   |
| Data      | Supabase: Postgres, row-level security, pgvector, email auth   |
| AI        | OpenAI chat completions and embeddings, called from the server |
| Speech    | Azure Speech SDK, in the browser with a short-lived token      |
| Checks    | Vitest, ESLint, Prettier, GitHub Actions                       |

## Quick start

You need Node.js 22.22.2 or later, a Supabase project and an OpenAI API key
with credit. Voice mode also needs an Azure Speech resource.

```bash
npm ci
cp .env.example .env.local
```

1. Run the files in `supabase/migrations/` in the Supabase SQL Editor, in
   number order.
2. Fill in `.env.local`:

   ```bash
   OPENAI_API_KEY=
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   AZURE_SPEECH_KEY=      # voice mode only
   AZURE_SPEECH_REGION=   # voice mode only
   ```

3. Start the app and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

The [development guide](docs/guides/development.md) covers each step in full,
with every environment variable and common problems.

## Scripts

| Command                   | What it does                                                   |
| ------------------------- | -------------------------------------------------------------- |
| `npm run dev`             | Development server                                             |
| `npm run dev:https`       | Development server over HTTPS, for voice from another device   |
| `npm run build` / `start` | Production build, and serving it                               |
| `npm run check`           | Types, lint, formatting and tests                              |
| `npm test`                | Tests only; offline, no keys needed                            |
| `npm run format`          | Format the repository with Prettier                            |
| `npm run eval:scoring`    | Measure the answer scorer (makes paid API calls)               |
| `npm run eval:personas`   | Measure the interviewer dials (free unless `--live` is passed) |
| `npm run eval:coaching`   | Measure the coach (free unless `--live` is passed)             |
| `npm run eval:models`     | Send one small paid request to each configured model           |
| `npm run cost-report`     | Report token use and cost from the database                    |
| `npm run seed:demo`       | Fill a demo account with sample data                           |

## Architecture

The app is a modular monolith: one Next.js deployment and one database, with the
code divided into feature modules. Each module holds its own components, hooks,
domain logic, browser code and server code. ESLint enforces which modules may
import which.

```mermaid
flowchart LR
  Browser["Browser<br/>React UI"]
  subgraph App["Next.js on one deployment"]
    Pages["src/app<br/>pages and API routes"]
    Modules["src/modules<br/>feature modules"]
    Shared["src/shared<br/>UI, LLM, server helpers"]
  end
  DB[("Supabase<br/>Postgres, auth, pgvector")]
  AI["OpenAI"]
  Azure["Azure Speech"]

  Browser --> Pages
  Pages --> Modules
  Modules --> Shared
  Pages --> Shared
  Modules --> DB
  Modules --> AI
  Browser -- "audio, short-lived token" --> Azure
```

One interview turn works like this:

1. The answer reaches `/api/chat`. The server loads the session and retrieves
   relevant parts of the job description.
2. A small model marks the answer from 1 to 5 on each criterion for that type of
   interview.
3. Plain code averages the marks and picks a move, such as "ask for the result"
   or "change topic".
4. The interviewer model receives that move as the last line of its prompt and
   streams the next question.
5. The question, answer and score are saved in one database transaction.

The [architecture overview](docs/architecture/overview.md) explains the
reasoning, the module map and the rules.

## Project structure

```text
src/
  app/          Routes: pages, layouts and API handlers
  modules/      Feature modules (interview, assessment, personas, speech, ...)
  shared/       Code with no feature knowledge: UI, LLM clients, server helpers
  proxy.ts      Refreshes the Supabase session on each request
supabase/
  migrations/   Database schema, security and functions, in number order
tools/
  evals/        Evaluation harnesses for scoring, personas, coaching, models
  demo-seed/    Demo account data
docs/           Documentation and recorded evaluation results
```

Tests sit beside the code they cover, as `*.test.ts` or `*.test.tsx`.

## Evaluation

The AI parts are measured as well as unit tested. In the recorded runs of the
submitted version:

- the scorer put 77.8% of 90 scored answers in the expected band, against
  55.6% for a keyword baseline, and separated strong from weak answers by 43.7
  points against 11.7;
- five of the six interviewer dials had the effect predicted for them. Pace did
  not.

The marking and the dials have been redesigned since, and need
[new runs](docs/evaluation/overview.md#paid-runs-still-to-do). The expected bands come from a single labeller and no user study has been run.
[Evaluation](docs/evaluation/overview.md) gives the method, all results and the
limits on what they show.

## Documentation

- [Documentation index](docs/README.md)
- [Architecture overview](docs/architecture/overview.md)
- [Features](docs/product/features.md) and
  [requirements](docs/product/requirements.md)
- [Development](docs/guides/development.md),
  [testing](docs/guides/testing.md) and
  [deployment](docs/guides/deployment.md)
- [Evaluation](docs/evaluation/overview.md) and the
  [evidence](docs/research/evidence.md) behind the design
