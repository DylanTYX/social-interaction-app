# Testing

There are two kinds of check. Automated tests prove the code does what it was
written to do. Evaluation harnesses measure whether the AI parts are any good.

## Automated tests

```bash
npm test             # run everything once
npm run test:watch   # rerun on change
npm run check        # types, lint, formatting and tests
```

Tests need no network, keys or database. They run on Vitest and sit next to the
code they cover.

| Kind                 | Files                  | Covers                                                      |
| -------------------- | ---------------------- | ----------------------------------------------------------- |
| Domain rules         | `src/modules/*/domain` | Rubrics, next move, surprises, dials, metrics, insights     |
| API handlers         | `src/app/api`          | Sign-in, limits, validation, ownership, unsafe input        |
| Server code          | `src/modules/*/server` | Repositories, prompts and summaries, with a fake database   |
| Shared code          | `src/shared`           | Error messages, request parsing, model settings, migrations |
| Components and hooks | `*.test.tsx`           | Timers, loading and error states, and controls, in jsdom    |
| Tools                | `tools`                | Demo data and evaluation setup                              |

`.test.ts` files run in Node. `.test.tsx` files run in jsdom.

### What to test

- Put a rule in a plain function in `domain` and test it there. This covers most
  behaviour without rendering anything.
- Write a handler test when a route spends money, takes untrusted input or
  decides who can see something.
- Test the property that matters. For example, one test checks that candidate
  text is never collected as an interviewer question, because that text goes into
  a later prompt.
- Do not assert on model wording. It changes from run to run.

## Evaluation harnesses

These use the same functions as the app and live in `tools/evals`.

| Command                                     | Measures                                        | Cost  |
| ------------------------------------------- | ----------------------------------------------- | ----- |
| `npm run eval:scoring`                      | Score accuracy and spread on labelled answers   | $0.05 |
| `npm run eval:personas`                     | What each dial changes in simulated interviews  | Free  |
| `npm run eval:personas -- --live --runs=51` | Dial effects on written questions, blind judged | $0.15 |
| `npm run eval:coaching`                     | Whether prompts name the rubric, offline        | Free  |
| `npm run eval:coaching -- --live`           | Whether coaching improves an answer             | $0.05 |
| `npm run eval:models`                       | Whether each configured model accepts a request | $0.01 |

Costs are estimates from the recorded runs. Every harness that calls a model
is a manual step and never runs in CI.

Run the matching harness after changing a prompt, a rubric or a model, and
compare it with a fresh run of the old version. Method and results are in
[Evaluation](../evaluation/overview.md), with the
[runs still to do](../evaluation/overview.md#paid-runs-still-to-do).

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and every push to `main`:
types, lint, formatting, tests, then a production build. Run `npm run check`
first to catch the same problems locally.

## Not covered

- **Browser end-to-end tests.** The main paths need a microphone and live
  services. A broken setup step would be found by hand.
- **Real database rules.** Tests read the migration files but do not run
  row-level security against a live database.
- **Load.** The rate limiter counts per process and has not been load tested.
- **Usability.** No sessions with real users have been run.
