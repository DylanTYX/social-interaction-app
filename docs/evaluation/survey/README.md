# Scope survey

A short survey to test whether the app covers the interviews students actually
face.

**This survey has not been run.** `survey-responses-sample.csv` contains 12
invented responses, marked `TRUE` in the `Synthetic` column. They exist to try
out the analysis. They are not evidence and must never be reported as findings.

| File                          | Contents                                |
| ----------------------------- | --------------------------------------- |
| `survey-form.gs`              | Google Apps Script that builds the form |
| `survey-responses-sample.csv` | 12 synthetic responses                  |

## What it tests

The app was built before the survey was written, so the survey checks the scope
and did not shape it.

| Claim                                                | Would be wrong if                                            |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| Computing students are the right users               | Technical rounds matter equally in every faculty, or in none |
| The six round types are the right ones               | Nobody rates one of them above "slightly" relevant           |
| The drill topics match what is asked                 | A topic comes up often that the app does not cover           |
| Follow-ups that react to answers are what is missing | People mostly want more questions                            |
| Voice is the right default                           | Most people prefer typing                                    |
| Multi-round practice is worth having                 | Opinion is split or negative                                 |

## Method

- **Form:** 16 questions, about four minutes, anonymous, with consent asked
  first. It collects no names, emails or student numbers.
- **People:** students and recent graduates from several faculties, reached
  through group chats and clubs. This is a convenience sample.
- **Target:** at least 30 responses, including 10 from computing, across at least
  three faculties.
- **Analysis:** counts and medians by faculty. A sample this small and
  self-selected does not support significance tests.

## Building the form

1. Open [script.google.com](https://script.google.com) and create a project.
2. Paste in `survey-form.gs`, save it, and run `createScopeSurvey`.
3. Grant the permissions it asks for. The log shows the edit and share links.
4. Check the consent wording before sharing.

Delete the synthetic rows before adding any real responses.
