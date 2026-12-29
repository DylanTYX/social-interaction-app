# Development

How to run ConvoTrainer on your own machine.

## What you need

- Node.js 22.22.2 or later
- A [Supabase](https://supabase.com) project (the free tier is enough)
- An [OpenAI](https://platform.openai.com) API key with credit
- For voice mode, an Azure Speech resource (the free F0 tier is enough)

## Setup

### 1. Install

```bash
git clone <repository-url>
cd <repository-folder>
npm ci
```

### 2. Create the database

1. Create a Supabase project.
2. Open the **SQL Editor** and run each file in `supabase/migrations/`, one at a
   time, in number order. Each is safe to run twice.
3. Under **Authentication**, make sure the **Email** provider is on. For local
   work you can turn off "Confirm email", so new accounts can sign in at once.
4. Under **Authentication → URL Configuration**, set the site URL to
   `http://localhost:3000` and add `http://localhost:3000/**` to the redirect
   URLs.

### 3. Get the keys

- **Supabase:** the project URL and the `anon` or publishable key, from the API
  settings.
- **OpenAI:** a secret key. API calls fail until the account has credit.
- **Azure (voice only):** create a Speech resource and copy one key and its
  region, such as `southeastasia`.

### 4. Configure

```bash
cp .env.example .env.local
```

Fill in the values from step 3. Git ignores `.env.local`. Never commit it.

To check the OpenAI key and models, run `npm run eval:models`. It sends one tiny
request to each model and costs about $0.001.

### 5. Run

```bash
npm run dev
```

Open <http://localhost:3000>, create an account, start a text interview, answer
one question, and end it. You should get a report with a score.

## Voice from another device

Browsers allow the microphone only on `localhost` or HTTPS. To test from a phone
on the same network:

1. Run `npm run dev:https` and accept the local certificate.
2. Add the computer's address to `NEXT_DEV_ORIGINS`, for example
   `192.168.1.42`.
3. Add `https://192.168.1.42:3000/**` to the Supabase redirect URLs.
4. Open the HTTPS address on the device and accept the certificate warning.

## Environment variables

### Required

| Variable                        | Purpose                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `OPENAI_API_KEY`                | All model calls. Server only                                                    |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                                                            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase key. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` also works; set one |

### Voice

| Variable              | Purpose                                         |
| --------------------- | ----------------------------------------------- |
| `AZURE_SPEECH_KEY`    | Exchanged on the server for a short-lived token |
| `AZURE_SPEECH_REGION` | Region of the Speech resource                   |

### Optional

| Variable                    | Default                 | Purpose                                                         |
| --------------------------- | ----------------------- | --------------------------------------------------------------- |
| `INTERVIEWER_MODEL`         | `gpt-5.6-luna`          | Writes the questions                                            |
| `COACH_MODEL`               | `gpt-5.6-luna`          | Writes suggested answers and rewrites                           |
| `ANALYZER_MODEL`            | `gpt-6-luna`            | Scores answers                                                  |
| `SUMMARY_MODEL`             | `gpt-6-luna`            | Summarises older messages                                       |
| `JD_CLEAN_MODEL`            | `gpt-6-luna`            | Tidies pasted job descriptions                                  |
| `JUDGE_MODEL`               | `gpt-6-luna`            | Judges evaluations. Not used by the app                         |
| `STEER_DEADLINE_MS`         | `4000`                  | Longest wait for a score before the next question. `0` waits    |
| `RETRIEVAL_DEADLINE_MS`     | `3000`                  | Longest wait for job description search. `0` waits              |
| `PERSIST_DEADLINE_MS`       | `3000`                  | Longest wait for a late score after the reply                   |
| `NEXT_DEV_ORIGINS`          | None                    | Extra addresses allowed to open the development server          |
| `SUPABASE_SERVICE_ROLE_KEY` | None                    | `cost-report` and `seed:demo` only. Bypasses row-level security |
| `DEMO_EMAIL`                | `demo@convotrainer.dev` | Account used by `seed:demo`                                     |
| `DEMO_PASSWORD`             | None                    | Password for that account                                       |

After changing a model, run `npm run eval:models`, then the evaluation for that
part of the app. The embedding model is fixed in code, because changing it means
re-embedding all stored job descriptions.

## Daily work

```bash
npm run check    # types, lint, formatting and tests
npm run format   # fix formatting
```

Run `npm run check` before you push.

- **Where code goes:** see
  [layers inside a module](../architecture/overview.md#layers-inside-a-module).
- **New dependency between modules:** add it to `MODULE_DEPENDENCIES` in
  `eslint.config.mjs`. Lint fails otherwise.
- **New API route:** wrap the handler in `authenticatedRoute`.
- **Schema change:** add a new numbered file in `supabase/migrations/`.
- **New kind of model call:** add its name to the `llm_usage` check constraint in
  a migration.
- **New UI component:** look in `src/shared/components/ui` first, and follow the
  [UI design system](../architecture/ui-design-system.md).

### Adding a feature

1. Create `src/modules/<name>` with only the layers it needs. Extend an existing
   module instead if the feature belongs to one.
2. Add the module and what it may import to `MODULE_DEPENDENCIES` in
   `eslint.config.mjs`, and to the table and graph in the
   [architecture overview](../architecture/overview.md#modules).
3. Put rules and calculations in `domain`, with tests beside them.
4. If it stores data, add a migration with row-level security and a repository
   in `server`.
5. Add API handlers in `src/app/api` and pages in `src/app`. Keep both thin.
6. Before writing a helper or component, look in `src/shared`. When a second
   feature needs something, move it there instead of copying it.
7. Run `npm run check`.

## Operator scripts

These read `.env.local`. Arguments go after `--`.

```bash
npm run cost-report -- --since=7d        # cost over a period
npm run cost-report -- --session=<id>    # cost of one session
npm run seed:demo -- --confirm           # fill the demo account
```

The evaluation commands are in
[Testing](testing.md#evaluation-harnesses).

## Troubleshooting

| Symptom                                                | Likely cause and fix                                                                           |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| "Supabase is not configured"                           | The URL or public key is missing. Restart the server after editing `.env.local`                |
| Sent back to sign-in after registering                 | The redirect URL is missing in Supabase, or the email is not confirmed                         |
| No confirmation email                                  | Supabase limits built-in emails to a few an hour. Turn off "Confirm email" for local work      |
| "The interviewer is unavailable right now"             | The OpenAI key is missing, wrong or out of credit. Run `npm run eval:models`                   |
| The first message fails, or resumed sessions are blank | `0003_functions.sql` has not been run                                                          |
| Every page shows an error with a `ref`                 | Find the `ref` in the server log. A migration may be missing                                   |
| Voice does not hear you                                | Microphone access is blocked, the page is not secure, or the Azure key and region do not match |
| Every request fails after a week away                  | Supabase pauses idle free projects. Restore it in the dashboard                                |
| The server or tests fail to start                      | Node is older than 22.22.2                                                                     |
