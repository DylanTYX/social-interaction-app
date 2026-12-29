# Data model

All data is in one Supabase Postgres database, defined by the files in
`supabase/migrations`. Vector search for job descriptions uses pgvector in the
same database.

## Tables

```mermaid
erDiagram
  users ||--o{ personas : owns
  users ||--o{ job_descriptions : owns
  users ||--o{ resumes : owns
  users ||--o{ interview_sessions : owns
  users ||--o{ llm_usage : owns
  job_descriptions ||--o{ job_description_chunks : "split into"
  job_descriptions |o--o{ interview_sessions : grounds
  resumes |o--o{ interview_sessions : grounds
  personas |o--o{ interview_sessions : interviews
  interview_sessions ||--o{ interview_messages : contains
  interview_sessions ||--o{ interview_turn_analyses : "scored by"
  interview_sessions ||--o{ coach_answers : caches
  interview_sessions |o--o{ llm_usage : "billed to"
```

| Table                     | One row is                                                 |
| ------------------------- | ---------------------------------------------------------- |
| `personas`                | An interviewer in a user's library, preset or custom       |
| `job_descriptions`        | A saved job description                                    |
| `job_description_chunks`  | A piece of one, with its 1,536-dimension embedding         |
| `resumes`                 | A saved resume                                             |
| `interview_sessions`      | One round: setup, status, summary, scores and organisation |
| `interview_messages`      | One message, from the candidate or the interviewer         |
| `interview_turn_analyses` | The score for one answer, and the strategy chosen after it |
| `coach_answers`           | Cached coaching for one answer                             |
| `llm_usage`               | Token counts for one model call                            |

`users` is Supabase's own `auth.users`. Deleting a user deletes everything they
own.

## Points worth knowing

- **A session is one round.** Rounds in a loop share a `loop_id`. Each keeps its
  own transcript and scores.
- **`persona_config` is a copy.** It is taken when the session starts, so editing
  or deleting a persona never changes a past interview.
- **`title` is separate from `scenario_title`.** The scenario title goes into the
  prompt. The title is the user's own label, so renaming a session does not
  change what the interviewer is told.
- **`active_seconds` counts time on the page.** Duration is derived from it, so
  time away does not count.
- **`resumes.profile` is unused.** The resume is sent whole.
- **`llm_usage` outlives its session.** Deleting a session sets `session_id` to
  null and keeps the cost record.
- **`llm_usage.call_site` is a closed list.** A new kind of model call needs a
  migration that adds its name.

## Access rules

Row-level security is on for every table. A user can reach only rows where
`user_id` is their own, or whose parent session is their own.

A signed-in user can also call the database directly with the public key, so
privileges are limited too:

- `interview_sessions` cannot be updated directly.
- `llm_usage` cannot be inserted, updated or deleted directly.

Both are written through functions that check ownership.

## Functions

| Function                       | Purpose                                                       | Runs as |
| ------------------------------ | ------------------------------------------------------------- | ------- |
| `append_interview_turn`        | Save both messages, the score and session progress atomically | Owner   |
| `update_session_progress`      | Update the allowed session fields                             | Owner   |
| `record_session_activity`      | Add time on page, at most two minutes a call                  | Owner   |
| `record_llm_usage`             | Insert usage rows for the caller                              | Owner   |
| `match_job_description_chunks` | Find the closest chunks by cosine similarity                  | Caller  |
| `llm_usage_summary`            | Total the caller's usage                                      | Caller  |
| `set_updated_at`               | Trigger that keeps `updated_at` current                       | Trigger |

"Owner" functions are `security definer`. They bypass row-level security, so
each one checks `auth.uid()` itself. `llm_usage_summary` returns nothing in the
SQL Editor, because there is no signed-in user there.

## Job description retrieval

1. On save, the text is split into chunks, embedded with
   `text-embedding-3-small` and stored.
2. A description of four chunks or fewer is sent whole in every prompt.
3. For a longer one, each turn searches with the previous focus plus the latest
   answer, and uses up to four chunks above a similarity of 0.3.

An HNSW index covers the embeddings. Changing the embedding model means
re-embedding every stored chunk, because vectors from different models cannot be
compared.

Text that an open interview is using cannot be edited. Otherwise half of that
interview would be based on one version and half on another. Labels can be edited
at any time.

## Migrations

| File                            | Contents                                              |
| ------------------------------- | ----------------------------------------------------- |
| `0001_schema.sql`               | Extensions, tables, constraints, indexes and triggers |
| `0002_security.sql`             | Row-level security and privileges                     |
| `0003_functions.sql`            | The functions above                                   |
| `0004_usage_rows_read_only.sql` | Stops users changing or deleting their usage rows     |

Run them in order. Each is safe to run twice. To change the schema, add a new
numbered file. Do not edit an old one, because a database that has already run it
will not pick up the change. Tests in `src/shared/supabase` check that the
functions match the tables.

## Retention

Data stays until it is deleted. Settings offers a JSON export and a button that
deletes all sessions. The export covers sessions with their messages, personas
and job descriptions; it does not include resumes. There is no automatic expiry
and no in-app account deletion.
