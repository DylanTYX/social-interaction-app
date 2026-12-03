# ConvoTrainer FYP presentation: Phase 1 plan

Prepared 27 November 2026 from the repository at `af935bb` (branch `update/security-coding-and-models`, clean tree).
This is the investigation and plan only. No slides, no final script, and no application files have been touched.

**How this was produced.** I read the docs for context, then traced the code: the chat route, decision engine, persona engine, analyzer, report and analytics pages, migrations, security layer and eval harnesses. Every important claim below was checked against source. I re-checked six of them by hand:

- message ordering in `toOpenAIMessages`;
- the 4 s steer deadline;
- the client-computed `averageScore`;
- the RLS grants;
- the empty-session score;
- the current preset dials.

I ran the test suite today on Node 22.23.1: **94 files, 1016 tests, all passing, 4.6 s**. I made no billed API calls.

Paths are relative to the repo root. `route.ts:NNN` means `src/app/api/chat/route.ts` unless stated otherwise.

---

## Revision 2 (27 Nov): decisions after your feedback

These override the sections below where they conflict.

**Ground rule:** present the app as it is now. The submitted report is not changed, and the deck does not try to match it. Where an examiner raises a report figure, the answer is in the Q&A preparation.

**Removed from the deck**
- UAT and user testing. None was run, so it is not mentioned anywhere.
- AI-assisted authorship. You will handle this yourself.
- Owners being able to edit their own scores. Out of scope; it is the user's own integrity.
- The 88.9% vs 81.1% reconciliation story. Slides quote only the latest re-run, with its date.
- A separate "limits" slide. It is folded into a short "What's next" on the closing slide.
- "One labeller, circular coach metric." Not on slides. It is kept in the Q&A preparation, because "how do you know the scores are right?" is the most likely examiner question.

**Added**
- **Slide 7: "Keeping a turn cheap".** About 45 s, a few lines only:
  - prompt templates split into a fixed, cacheable part and a per-turn part;
  - only the last 6 messages plus a rolling summary, not the whole transcript;
  - short job descriptions inlined, long ones retrieved;
  - a smaller model where it is enough, and capped output length.
  - It closes with one *measured* number: the cost of the round the examiners just watched, from the token counts OpenAI returned (the report shows it).

**Voice personas: not shown in the deck or the main demo**
- Embedding clips takes about 40 s with the explanation, and audio playback is a risk on a machine you haven't tested.
- The examiners can't read spoken questions, and voice isn't where the engineering is.
- One sentence in the demo covers it ("there's also a voice mode; I'm in text so the room doesn't decide the demo").
- The accent clips already recorded (`docs/artifacts/voice-audition/*.wav`) are kept on the laptop for Q&A, if asked.

**Structure (approved):** demo between the slides, 9-minute demo.

| # | Slide | Time |
|---|---|---|
| 1 | Title | 0:15 |
| 2 | Practice doesn't adapt to what you say | 0:40 |
| 3 | Every answer changes the next question → **demo** | 0:50 |
| — | Live demo | 9:00 |
| 4 | Architecture: the server owns every decision and secret | 0:50 |
| 5 | One turn, with time limits | 1:05 |
| 6 | The model judges; code decides | 1:00 |
| 7 | Keeping a turn cheap | 0:45 |
| 8 | How I know it works (tests · scoring vs keyword baseline · persona dials · two faults measuring caught) | 1:15 |
| 9 | What's next, and thank you | 0:40 |

That is slides 7:20, demo 9:00 and switching 0:20, so **16:40 in total and a 3:20 buffer**.

**Evidence to refresh before any number goes on a slide** (blocked on OpenAI credit and the service role key):
1. `npm run eval -- --runs=5`: scoring band accuracy, separation and SD on the current prompt.
2. `npm run eval:persona -- --live`: the persona dials after the 21 Oct changes.
3. Latency: from the app's own `[turn-timing]` log lines over real rehearsal interviews, with the log saved. This replaces the n = 10 isolated-call figure.
4. Cost: the per-interview cost line on the report, plus `npm run cost-report` over the rehearsal sessions.
5. ~~Test count after the new chat route tests.~~ **Done, 27 Nov.** 1088 tests in 97 files, all passing, in 4.5 s on Node 22; `tsc` and lint are clean. Three new files with 72 tests: the chat route (41), next-round (16) and chat-recovery (15). They are untracked and not committed.
6. **Scoring bug fixed, 27 Nov, at your request.** A scorer reply with no numeric score (prose, a refusal, or `{}`) used to become a made-up 50/100. That score was saved, averaged and used to steer the next question. It is now treated as unscored, like a failed call. The fix is in `src/lib/response-analyzer.ts`, with 9 regression tests that fail on the old code. The suite is now **1097 tests in 97 files**, all passing; `tsc` and lint are clean. The scoring eval now counts such a reply as an error instead of a 50, so a re-run measures more strictly than before. Not committed.

**Demo account materials:** `assets/demo-account/`. Three job descriptions, a one-page resume (PDF) consistent with the seeded history, and the prepared answers.

---

## 0. Read this first: three things that change the presentation

1. **Your submitted report and the current app disagree on the headline numbers.**
   - The report (`~/Downloads/…_Final_Report_final.docx`, "Submitted on 19 October 2026") gives **88.9% band accuracy and 41.0 separation**, and names `gpt-5-mini` and `gpt-4o-mini`.
   - The current app runs `gpt-5.6-luna` and `gpt-6-luna`. Its committed artifacts (`docs/artifacts/eval-gpt-6-luna.txt`, 19 Oct) give **81.1% and 43.7**.
   - The same-day re-run of the *old* model also gave 81.1%. So 88.9% does not replicate on the current fixtures and prompt. It is not that the new model is worse.
   - The examiners have probably read the report, so the deck must reconcile the two explicitly. Handled well, this becomes one of your strongest moments (slide 7). **Question Q1.**
2. **The report describes user acceptance testing that did not happen.**
   - It has a section title "5.9 Evaluation and User Acceptance Testing", a "5.9.2 User Acceptance Testing" heading in the contents, and a thank-you to participants in the acknowledgements.
   - You confirmed on 14 Nov that no UAT was run. The repo now says so (`docs/TESTING.md`, commit `178f33f`), and `docs/artifacts/survey-responses-sample.csv` is 12 synthetic rows, each flagged `Synthetic = TRUE`.
   - The presentation must not imply user testing. You need a prepared, honest answer for when an examiner asks about §5.9.2. **Q2.**
3. **The live demo has two hard external dependencies that were broken the last time they were checked.**
   - **OpenAI credit** ran out on 20–21 Oct. Until it is topped up, the app cannot interview at all.
   - **`SUPABASE_SERVICE_ROLE_KEY` is empty** in `.env.local`, so `npm run seed:demo` cannot build the account with five weeks of history. Without seeded data, the Analytics page shows its empty states.
   - Both need you to act. **Q3, Q4.**

---

## 1. Executive summary

**What it is.** ConvoTrainer is a web app for practising job interviews against an AI interviewer, in text or voice. You describe the role and can attach a job description and a resume. You then pick an interviewer persona and one or more rounds: screening, behavioural, technical SWE (with a code editor), system design, CS fundamentals or HR. Afterwards you get a report and, over time, analytics.

**The one idea that makes it more than a chatbot wrapper.** Every substantive answer is scored against the round's rubric *before* the next question is written. Plain code then turns that score into a questioning strategy, and the strategy goes back into the interviewer's prompt as a private steering note. This is the answer → judge → adapt loop, and it is the stated gap in `docs/REQUIREMENTS.md §1`: none of a question bank, a human mock interview or a general chatbot does it.

**How it divides the work, which is the core engineering message.** Models do the parts that need language: the reply, the rubric judgement and the summary. Code does everything that should be reproducible:

- detecting evidence signals with regexes;
- picking the strategy;
- seeded curveballs;
- the difficulty target;
- counting metrics;
- building the report;
- applying analytics thresholds.

**Stack.** Next.js 16 App Router, React 19 and TypeScript. Supabase provides Postgres with row-level security, pgvector and SQL functions. OpenAI supplies two chat models and an embedding model. Azure Speech handles STT and TTS in the browser using a short-lived token minted by the server. There are 314 commits from Dec 2025 to Nov 2026.

**Evidence.**
- *Verification:* 1016 unit and route tests, with CI running typecheck, lint, tests and build.
- *Evaluation:* three harnesses (scoring, persona, coach) with committed artifacts. They use pre-registered expectations, blind judging and bootstrap CIs.
- *Gaps:* no real-user evaluation of any kind, no human validation of any AI metric, and no E2E tests.

---

## 2. Feature inventory

Status key: ✅ fully implemented · ◐ partial or with known defects · ✗ planned only. "Demo?" scores suitability for the live demo.

| Capability | What it does / internal path | Status | Demo? |
|---|---|---|---|
| **Setup wizard** (4 steps) | Steps: context (text/voice, role brief, JD/resume pickers) → rounds (presets, 6 types, 5–90 min) → interviewer (persona library + editor) → review. `src/app/simulate/setup`, `src/components/setup/*` | ✅ | **High**, about 1.5 min |
| **Adaptive text interview** | `/api/chat`: assessor → decision engine → steering note → streamed reply → one-transaction persist | ✅ | **Core** |
| Live coaching rail | Four running measures plus a one-line hint. Hidden below the `xl` breakpoint. On technical rounds its STAR tips fire wrongly (they read defaulted STAR fields) | ◐ | Medium: behavioural only, wide screen |
| **Behavioural signal probes** | 7 regex signal types, e.g. "involved in" or "we decided". The probe quotes the candidate's exact phrase back (`text-metrics.ts`, `decision-engine.ts:317-428`) | ✅ | **High**: visible and deterministic |
| Persona system | 6 dials and 6 questioning styles become numeric prompt directives and decision-policy inputs. 6 presets | ✅ | High, shown in setup |
| JD grounding (RAG) | 1,200-char chunks, `text-embedding-3-small`, pgvector HNSW, top 4 with cosine ≥0.3. JDs of ≤4 chunks are inlined whole | ✅ | Low visibility. Explain, don't show |
| Resume grounding | Inlined whole and fenced as untrusted | ✅ | Optional |
| Multi-round loops | One session per round, linked by `loop_id`. Code-built handover brief; a different persona per round. `next-round` route has no test | ✅ / untested | Secondary: show a finished loop report, don't run one |
| Coding round | CodeMirror editor in 5 languages, `problem` card, 20-min answer clock. **Code is reviewed, never executed** | ✅ | Secondary: slow to demo live |
| **Voice mode** | Azure STT (continuous, word timings), TTS sentence by sentence while the reply streams, silence detection (2 s warning, 4 s submit), accent per nationality, delivery metrics | ✅ | Optional, one turn at most. Mic and room risk |
| **Session report** | Assembled in code from stored per-turn analyses (no LLM). Contents: predict-then-reveal, overall and cards, dimension radar, per-answer score with quoted phrases, "How [name] interviewed you", competency coverage | ✅ | **High** |
| Suggested answer (coach) | On demand per answer. LLM writes `{suggestedAnswer, rewrite, tips}`; cached per `(session, turn)` | ✅ | High: one live LLM call |
| **Analytics** | Per round type: trend (≥4 points to chart, ≥8 to state a direction), difficulty marker on each point, rubric averages, "what answers lacked", voice delivery, coverage. Deliberately holds back when data is thin | ✅ | **High, but needs data** (seed or real history) |
| Sessions management | Rename, tag, pin, archive, bulk actions, compare two. `abandoned` status is offered in the filter but never written | ◐ | Skip |
| Quick drills | 300 bank questions (15 categories × 20), speak or type, coaching but no score | ✅ | Skip (separate journey) |
| Libraries | Personas, JDs (PDF upload, "tidy up" LLM clean), resumes. Edits blocked while a session using the item is in progress | ✅ | Skip |
| Usage and cost | Every model call recorded to `llm_usage`. Priced server-side in `/api/me/usage`; shown on Settings and the report | ✅ | One-line mention |
| Settings and export | Profile, usage, JSON export (omits resumes, analyses, coach answers, usage), delete history | ◐ | Skip |
| Resume an interrupted session | `/resume` plus `chat-recovery.ts` (no unit test) | ✅ / untested | Fallback only |
| Landing page | Product-led mocks generated by the app's own functions | ✅ | Optional 15 s opener |
| Out of scope by design | Executing code, hire/no-hire verdicts, non-English, culture as behaviour (`REQUIREMENTS.md §2`) | — | Mention in Q&A |

**The end-to-end journeys.**
1. **Single round, the primary journey:** setup → live adaptive interview → report → suggested answer → analytics over time. Every important subsystem is in this path.
2. Multi-round loop: setup with several rounds → round 1 → handover brief → round 2 with a different persona → loop report.
3. Quick drill: pick a question → speak → coaching and delivery readout.

---

## 3. System architecture

```
Browser (Next.js client, React 19)
 ├─ setup wizard · interview screen (text / voice) · report · analytics
 ├─ Azure Speech SDK  ←── short-lived token ── /api/speech-token
 │     STT (word timings → delivery metrics, computed client-side)
 │     TTS (speaks each sentence as the reply streams)
 └─ fetch / SSE
       │
Next.js route handlers (src/app/api/*): 27 routes
 ├─ auth on every route (getCurrentUser → 401) · in-process rate limit (rate-limit.ts)
 ├─ 256 KB body cap (read-json.ts) · bounded inputs (input-limits.ts)
 ├─ /api/chat: the turn pipeline (section 4)
 ├─ lib/: response-analyzer · decision-engine · persona-engine · steering-block
 │        summary · competencies · loop-brief · text-metrics · untrusted-content
 └─ lib/db/: the only place that touches Supabase
       │                                   │
OpenAI                               Supabase Postgres
 interviewer gpt-5.6-luna (streamed)  9 tables, RLS user_id = auth.uid() everywhere
 assessor    gpt-6-luna (JSON mode)   pgvector HNSW on job_description_chunks
 summary / JD tidy-up gpt-6-luna      SQL functions: append_interview_turn (one txn, FOR UPDATE),
 coach       gpt-5.6-luna             record_llm_usage, record_session_activity, match_job_description_chunks
 embeddings  text-embedding-3-small   llm_usage: one row per model call
```

Key architectural decisions (from `docs/DESIGN-DECISIONS.md`, checked against code):

| Decision | Why | Trade-off you must own |
|---|---|---|
| Score steers the next question (§1) | It is the product's reason to exist | Adds a model call and latency to every turn, so the scorer needs a deadline |
| Everything in Postgres, including vectors (§2) | Retrieval runs under the same RLS: the RPC filters on `auth.uid()` *inside* the database | Less specialised than a dedicated vector DB. Irrelevant at this scale |
| Stable/volatile prompt layers (§3) | The constant prefix can hit OpenAI's prompt cache (≥1,024 tokens) | On small prompts caching does not fire, and the docs say so |
| One session row per round (§4) | Each round keeps its own rubric, persona and report | Loop views have to aggregate across rows |
| Model has no tools; code decides (§8, `untrusted-content.ts:17-19`) | Limits what prompt injection can achieve | Behaviour still depends on the model following the note |
| Server-owned fields enforced by the database (§9) | Defence beyond the route | **Only partly true; see §7 Q&A (RLS grants)** |
| Code reviewed, not executed (§6) | No sandbox to secure; the round grades reasoning | The assessor can be fooled by fluent wrong code (measured, §7) |
| Evaluation harnesses are operator tooling, enforced by lint (§13) | Keeps billed scripts and the rate card out of the bundle | — |

---

## 4. AI implementation: one turn, traced

`POST /api/chat {sessionId, userMessage, streamResponse}` runs the following steps (`maxDuration = 60 s`).

1. **Guards.**
   - Auth → 401.
   - Rate limit: 60 per minute per user, in memory.
   - `userMessage` ≤10,000 chars.
   - The session must exist and not be completed.
2. **Context, all code.**
   - Last 12 messages read; the last 6 are sent verbatim.
   - Persona prompt built from stored `personaConfig`.
   - Previous turn's strategy and `nextFocus`.
3. **JD retrieval** (`:564-597`). The query is the previous turn's `nextFocus` plus the answer, so it searches for what is about to be probed, not what was just said. Large JDs embed the query and call the RPC. **Raced against 3 s**; on a miss the turn continues without JD context.
4. **Assessor, LLM** (`response-analyzer.ts`).
   - `gpt-6-luna`, temperature 0.1, JSON mode, 900 tokens (one retry at 1,600 if truncated).
   - Prompt: the round rubric, anchored score bands (0–25 / 26–45 / 46–65 / 66–80 / 81–100), the code-detected signals marked "score evidence, not claims", then the question and answer.
   - Returns:
     - `overallScore` 0–100;
     - STAR or 7 technical sub-scores, each 0–10;
     - vagueness, assertiveness and clarity;
     - strengths and gaps, at most 3 lines of 200 chars;
     - `followupTopics`.
   - Malformed output: strip code fences, slice the outer braces, then `JSON.parse` → `jsonrepair` → throw. A missing field gets a neutral default and is recorded in `omittedFields`.
   - Trivial answers are not scored at all (`yes`, `ok`, under 10 chars, or the no-response placeholder).
   - **The route waits at most 4 s** (`STEER_DEADLINE_MS`, `:116`, `:1011-1021`). If the scorer misses, the reply goes out without steering.
5. **Decision engine, code** (`decision-engine.ts`).
   - A rubric-specific ladder picks one of 9 strategies, for example situation missing → CLARIFY, ownership <5 → CHALLENGE, score >75 → RAISE THE BAR.
   - An **evidence probe** can override it. 7 signal types are detected by regex. The probe tier is gated by the probing-depth dial, and the probe quotes the candidate's exact phrase.
   - A **seeded curveball** may then replace a bland move. The chance depends on the unpredictability dial and the questioning style; the roll uses FNV-1a with a Murmur finaliser over `sessionId:turn`, so it is reproducible.
   - **Difficulty target** = `clamp(1..10, round(score/10 + repetitionBoost + (strictness − warmth)/4))`.
6. **Prompt assembly** (`buildPromptLayers :253-360`, `toOpenAIMessages :415-429`), in this order:
   1. System, stable: 15 interviewer rules plus the untrusted-content rule, persona, fenced role brief, round playbook, loop brief, small JD, and the fenced resume. This is the cacheable prefix.
   2. System, volatile: retrieved JD excerpts and the rolling summary, both fenced.
   3. The last 6 messages.
   4. User: the answer.
   5. **System: the behaviour note goes LAST.** It holds the steering block, the already-asked list, the coverage steer and 1–2 playbooks. The code comment records a measurement: a pivot was followed **0/10 times with the note before the exchange and 10/10 after** (DESIGN-DECISIONS §17). It is small but decisive: without it, the adaptive loop did not actually steer.
   6. Optional: one of three situational notes (silence, near-trivial reply, coding answer that ran out of time).
7. **Interviewer, LLM.** `gpt-5.6-luna`, temperature 0.7, 320 tokens, streamed as SSE (`start` / `delta` / `done` / `error`). Each persona dial reaches the prompt as a *number*, not an adjective:
   - acceptance bar `40+5×strictness`;
   - acknowledgement word budget from warmth;
   - question word budget `60−3×pace`;
   - 5 challenge rungs from pushback;
   - minimum follow-ups from probing depth.
8. **Late verdict.** A scorer that missed its 4 s gets up to 3 s more after the stream ends. If it lands, it is still saved; if not, the turn is stored unscored.
9. **Persist.** `append_interview_turn` (`0003_functions.sql:70-137`) locks the session `FOR UPDATE` and inserts the user row, the assistant row and the analysis row in **one transaction**.
10. **After `done`, off the critical path.**
    - The rolling summary is refreshed every 2nd turn after 6 messages (under 180 words, fenced on reuse).
    - The question is embedded and matched against 12 competency probes at cosine ≥0.42 for coverage.
    - Every model call's tokens, including cached tokens, are flushed to `llm_usage` in `finally`, even on failure.

**What OpenAI provides vs what you built.**
- *OpenAI:* text generation, JSON mode, embeddings, prompt caching.
- *ConvoTrainer:* the rest, including:
  - the rubric and anchored bands, and the signal detector;
  - the strategy ladder, seeded curveballs and difficulty formula;
  - the translation of dials into numeric directives, the steering note and its placement;
  - the deadline races with late-verdict promotion;
  - the trust boundary, the transactional persist, and the token accounting;
  - the model-contract adapter (`model-params.ts`: three API parameter shapes) and the model registry with retirement dates (`models.ts`).

**Reliability mechanisms.**
- deadlines on retrieval (3 s), steering (4 s) and the late verdict (3 s);
- truncation retry;
- jsonrepair plus neutral defaults;
- if the client disconnects mid-stream, the turn still persists;
- stream recovery on the client: ask `/resume` whether the turn landed, and only re-POST if it didn't;
- generic errors with a ref id, so OpenAI and Postgres internals never reach the user.

**Known weaknesses** (for honesty in Q&A; none should be shown on stage):
- The assessor prompt does not fence the candidate's answer.
- The analyzer and interviewer `fetch` calls have no timeout of their own; only `maxDuration` bounds them.
- The streaming error path collapses "busy" and "unavailable" into one generic message.
- The "already asked" list only sees the 12-message window, so roughly 6 questions.
- `cs_fundamentals` is scored on the technical rubric, including `codeQuality`.

---

## 5. Analytics: what every number actually is

**Every score is an LLM judgement, or an average of them. Code then filters and aggregates.** Nothing is "objectively measured" except the counted text and speech metrics. Say this plainly.

| Shown | Computed as | Source |
|---|---|---|
| Overall score (report) | Mean of per-answer `overallScore` (LLM). **Computed in the browser** and PATCHed; the server clamps it to 0–100 | `interview-metrics.ts`, `use-interview-turn-state.ts:311-361` |
| Communication card | Mean assertiveness (LLM) ×10, captioned with *counted* hedges | `report-insights.ts:139-163` |
| STAR / technical card | Mean of sub-scores (LLM) ×10, naming the weakest part | `interview-metrics.ts:115-133` |
| Dimension radar | Per-axis means (LLM), fixed axis order, outward means better | `dimension-radar.tsx` |
| Per-answer row | LLM score, strengths and gaps, plus up to 3 **code-detected quoted phrases** | `turn-score.tsx` |
| "How [name] interviewed you" | Counts of strategies stored per turn (code) | `interviewer-behaviour.ts` |
| Difficulty band | `(strictness − warmth)/4`. Scores are **not** adjusted for it, and the report says which band | `interview-difficulty.ts` |
| Competency coverage | Embedding similarity of the interviewer's *questions* to 12 probes. It measures what was asked, not how well it was answered | `competencies.ts`, `competency-matching.ts` |
| Pace / fillers / pauses | Counted from Azure word timings in the browser. WPM bands 110/150/185; fillers per 100 words; pause ≥2.5 s. Never reaches the scorer | `speech-metrics.ts` |
| Analytics trend | Per round type. Only completed sessions with ≥3 scored answers count. Chart needs ≥4 points; a direction in words needs ≥8 (last ≤5 vs previous ≤5); it says "tougher/gentler" if difficulty shifted ≥0.75 | `progress-insights.ts`, `session-stats.ts:92-105` |
| Weakest rubric part | Needs ≥4 answers and no tie | `progress-insights.ts:478-490` |

**Guards against misleading claims** (strong talking points):
- per-round-type separation, because each rubric differs;
- minimum-sample thresholds;
- a difficulty marker on each trend point;
- scoring is persona-blind (`analyzeResponse` takes no persona);
- a "what this page does not track" note;
- predict-then-reveal on the report.

**Where it is inconsistent** (Q&A only, don't present):
- Recommendations, "vs last session" and Compare skip the minimum-sample rule.
- Ending with zero scored answers writes `averageScore: 0`, so the report shows 0%. `getAverage([])` returns 0 (`interview-metrics.ts:34-40`), and `persistTurn` sends it. **Never end a demo session before at least one scored answer.**
- Labels drift: the rail's "Confidence" is the report's "Communication", and the rail's "Conciseness" is the report's "Specificity".
- The report page itself carries no "these are AI judgements" note; Analytics and Help do.

---

## 6. Technical contribution assessment

Authorship: all 314 commits are under your name. **45 carry a `Co-Authored-By: Claude` trailer.** I cannot tell which code you wrote by hand. See **Q5**: how you describe AI-assisted development is a decision for you, and may be covered by NTU's AI-use declaration rules.

| # | Contribution | What was implemented | Complexity | Why it matters | Evidence | Priority |
|---|---|---|---|---|---|---|
| C1 | **Adaptive turn pipeline** | Assess, then decide, then steer, then stream, then persist, with three raced deadlines and late-verdict promotion | High: concurrency, latency budget, partial failure | It *is* the product. It keeps the interview responsive when the scorer is slow | `route.ts:981-1056, 1243-1282`; DESIGN-DECISIONS §1, §17; 0/10 → 10/10 note placement | **Slide 5 + demo** |
| C2 | **"The LLM judges, code decides"** | Decision engine (9 strategies, rubric ladders), regex signal probes that quote the candidate, seeded curveballs, difficulty formula; dials converted to numeric directives | High: original design work | Reproducible and testable behaviour around a stochastic model | `decision-engine.ts` (35 tests), `persona-engine.arbitrary.test.ts` (2,000 random personas), `persona-sweeps.ts` (5 of 6 dials resolve all 10 steps) | **Slide 6 + demo** |
| C3 | **Evaluation methodology** | 3 harnesses. Scoring: 18 banded fixtures, keyword baseline, separation and stability. Persona: 14 arms × 51, blind judge, pre-registered expectations, bootstrap CI. Coach: paired uplift with a null model and a noise floor | High: methodological | Turns "it works" into numbers, and found real bugs | `src/eval/*`, `docs/artifacts/*`, EVALUATION / PERSONA-EVAL / COACHING | **Slide 8** |
| C4 | **Measured model migration** | Model registry with retirement dates; a three-contract parameter adapter; written pass criteria *before* re-running; old vs new on the same tree | Medium–high | Forced by OpenAI retirements (`gpt-4o-mini` retires 14 Jan 2027, the `gpt-5-mini` snapshot on 11 Dec 2026). Shows engineering discipline. It also explains 88.9 → 81.1 | `models.ts`, `model-params.ts`, `eval-gpt-{4o-mini,6-luna}.txt`, TOKEN-COST §migration | **Slide 7** |
| C5 | **Data layer and integrity** | 9 tables under RLS; transactional `append_interview_turn` with a row lock; pgvector retrieval inside RLS; usage rows made read-only (0004) | Medium | Multi-tenant isolation plus a consistent transcript | `supabase/migrations/0001-0004`, `migrations.test.ts` | Slide 4 |
| C6 | **Trust boundary for untrusted text** | Fenced blocks with forged markers defused, one-line inline values, capped notes, a model with no tools; route tests for injection; offline `npm run security-demo` | Medium | Resumes and JDs are attacker-controllable input to a prompt | `untrusted-content.ts`, `security-demo` output, SECURITY.md (OWASP LLM Top 10 mapping) | Slide 4 annotation, Q&A |
| C7 | **Voice pipeline** | Server-minted Azure token; TTS sentence by sentence while streaming; silence detection; delivery metrics from word timings; accent and style per persona (voices auditioned) | Medium: integration plus UX | The realism of a spoken interview | `speech-service.ts`, `silence-detection.ts`, `speech-metrics.ts`, `voice-audition.md` | Mention; optional demo turn |
| C8 | **Cost instrumentation** | Every call recorded with cached tokens; a server-side rate card; honest "caching does not fire under 1,024 tokens" | Low–medium | Cost is measurable rather than argued. About $0.0012 per turn (estimated) | `token-usage.ts`, `pricing.ts`, TOKEN-COST.md | One line on slide 4 |

Integration vs original work:
- Integration or orchestration: OpenAI, Azure, Supabase.
- Custom logic built around them: C1, C6, C7, C8.
- Original design: C2, plus the C3 methodology.
- Nothing here is "novel AI research"; don't frame it that way.

---

## 7. Evidence and claim audit

Legend: **V** verified against code or an artifact · **Q** true, but needs a qualifier · **✗** remove or don't claim.

| # | Claim for the deck | Status | Source | Qualifier required |
|---|---|---|---|---|
| 1 | "1,016 automated tests across 94 files, all passing; CI runs typecheck, lint, tests and build" | **V** (run 27 Nov) | `vitest`, `.github/workflows/ci.yml` | Unit and route tests with mocks. **No E2E, no coverage measurement**; `chat/route.ts`, `next-round` and `chat-recovery.ts` are untested |
| 2 | "Assessor: 81.1% band accuracy, separation 43.7 vs 11.7 for a keyword baseline, mean SD 1.36" | **V** | `docs/artifacts/eval-gpt-6-luna.txt` (19 Oct, 18 fixtures × 5) | Author-written fixtures, one labeller, no CI. One fixture flip ≈ 5.6 pts. All 17 misses were *too high* (lenient) |
| 3 | "88.9% band accuracy" (the report) | **Q** | August run, no artifact | Old model, old fixtures and prompt. Did not replicate (81.1% on the same day for both models). Present it as superseded |
| 4 | "Persona dials measurably change the interviewer: 6 of 6 pre-registered expectations held" | **Q** | `persona-eval-live-gpt-5.6-luna.txt` (14 × 51, judge `gpt-6-luna`) | LLM judge from the same vendor; one question and one answer; **predates the 21 Oct persona changes**; run-to-run noise up to 0.3. Small effects for warmth (+0.5) and pushback (+0.8) |
| 5 | "Moving the steering note after the exchange: pivot followed 0/10 → 10/10" | **Q** | `route.ts:396-414`, REQUIREMENTS F9 | n = 10, no committed raw artifact |
| 6 | "Probes quoted the candidate in 0/51 runs on the new model; fixing the app prompt gave 51/51" | **V** | PERSONA-EVAL §5, the before-fix artifact | A fault in the app found by the harness |
| 7 | "Coach rewrites score +11.6 points higher (95% CI 6.1–17.2)" | **Q** | `coach-eval-gpt-5.6-luna.txt` | **Circular**: the app's own analyzer scores it. r = 0.63 with words added. 77% of rewrites were flagged for an unsupported claim. A consistency check, not proof |
| 8 | "Same answer → difficulty 8/10 under Aisyah vs 4/10 under Isabella" | **Q** | DEMO.md, formula in `decision-engine.ts:640-667` | **Re-run `npm run eval:persona` before quoting.** The `persona-eval.txt` artifact is stamped "dirty tree, regenerate". DEMO.md also still says "5 to 7" in one place |
| 9 | "Median first word in 892 ms" | **Q** | TOKEN-COST, PERSONA-EVAL | n = 10, no artifact, not an end-to-end turn time. Real `[turn-timing]` logs have never been read. Better: measure during rehearsal |
| 10 | "About a cent and a quarter per 10-question round" | **Q** | TOKEN-COST | Estimated, never validated on live `llm_usage`. Use "about", or measure in rehearsal via Settings → Usage |
| 11 | "Every user's data is isolated by row-level security" | **V** | `0002_security.sql` | Isolation **between** users holds. A user can still edit **their own** scores and transcript over PostgREST, and `update_session_progress` is executable by `authenticated`. Don't say "tamper-proof" |
| 12 | "Prompt-injection controls" | **Q** | `untrusted-content.ts`, `security-demo` | "Reduces", never "prevents". The assessor prompt leaves the answer unfenced |
| 13 | "Scales" / "production-ready" | **✗** | — | In-process rate limit, no spending cap, no CSP, no load test. Say "single-instance prototype, with known steps to scale" |
| 14 | "Users found it useful", "improves interview performance" | **✗** | — | No user testing, and the survey CSV is synthetic. **Must not appear** |
| 15 | "Realistic interviewer" | **✗** as a claim | — | Unmeasured. Say "designed to behave like…", with the rules it follows |
| 16 | "Accurate feedback" | **✗** | — | Say "consistent with the rubric on a test set". No human validation |
| 17 | Docs-internal stale figures (751/896/381 tests; 88.9% in REQUIREMENTS F8 and DESIGN-DECISIONS; "~590-token prefix"; "coach live never run") | — | various docs | Don't show those docs. If you want them fixed, that's an app-repo docs change outside this task. **Q6** |

**Verification vs evaluation, as it should appear on slide 8:**
- *Verification (does the code do what I intended?)*: the tests, CI, the deterministic persona sweeps and the security demo.
- *Evaluation (does it do its job?)*: the scoring harness and the persona experiment. The coach uplift is weaker evidence.
- *Not evaluated:* whether the interview helps real candidates. Name that as the next study.

---

## 8. Recommended narrative

**One-sentence thesis:** *"A practice interview only helps if what you say changes what you get asked next. I built that loop, kept the model's job to judging and talking, put every decision in testable code, and measured where it holds and where it doesn't."*

**Structure: a sandwich, not slides then demo.**
- Before the demo, Acts I and II take about 2 minutes, enough to know what to watch for.
- The **demo** (about 9 minutes) is the experience.
- After the demo, Acts III and IV (about 6 minutes) explain *what they just saw*: "the question that quoted 'involved in' back at me came from…".

The benefit: the engineering slides refer to concrete behaviour the examiners have just seen. That is far more convincing than describing it in the abstract, and it removes the duplication between slides and demo. The risk is that a demo overrun squeezes the engineering. The runbook below has hard cut points to prevent that.

*Alternative if you prefer: all slides, then the demo. It's simpler to run, but the engineering slides become abstract and the demo then repeats them. I don't recommend it.*

- **Act I, the opportunity** (slide 2): the three existing options and the missing loop.
- **Act II, the experience** (slide 3, then the demo): the loop in one picture, then live.
- **Act III, the engineering** (slides 4–7): the architecture, one turn, judgement vs decision, and what measuring found.
- **Act IV, the evidence** (slides 8–9): verification vs evaluation, then limits and next steps.

---

## 9. Storyboard

Total slide time is about **8 min 05 s**, split 1:50 before the demo and 6:15 after.

| # | Title | Main message | Key content | Visual | Evidence | Time | Transition |
|---|---|---|---|---|---|---|---|
| 1 | **ConvoTrainer**: adaptive interview practice | Who I am and what this is | Name, matric no., supervisor, CCDS25-1280, one-line subtitle | Navy title slide with a real screenshot of the interview screen | — | 0:15 | "Let me start with why." |
| 2 | Practice doesn't adapt to what you say | The gap is the answer→judge→adapt loop | 3 columns (question bank / human mock / chatbot), each with one missing property; a footer line naming the common gap | Three-column comparison, one ✓/✗ row per property (adapts · available anytime · grades against a rubric) | REQUIREMENTS §1, report §1.2 | 0:40 | "So the core of ConvoTrainer is that loop." |
| 3 | Every answer changes the next question | The product in one loop | Loop diagram: answer → assessed against the round rubric → strategy chosen → private steering note → next question; around it, the four surfaces (setup, interview, report, analytics) | Circular loop, with LLM steps and code steps coloured differently (this colour key is reused on later slides) | `route.ts`, decision-engine | 0:55 | **"Let me show you."** → DEMO |
| — | *Live demo* | | | | | *~9:00* | Return: "Here's what was happening underneath." |
| 4 | Architecture: three services, one trust boundary | The server owns every decision and every secret | Browser / Next.js routes / OpenAI · Azure · Supabase. Annotations: auth + rate limit on every route; Azure key never reaches the browser; RLS on every table; pgvector inside RLS; every model call recorded | Simple 3-tier diagram, 6–8 boxes, labelled arrows | Section 3 | 0:55 | "The interesting part is one arrow: a single turn." |
| 5 | One turn, under a seven-second budget | How the loop stays fast when the scorer is slow | Horizontal timeline: retrieval ≤3 s → assessor raced 4 s → decision engine (code, ms) → reply streams (~0.9 s to the first word, n = 10) → late verdict ≤3 s → one transaction. Callout: the steering note moved last, 0/10 → 10/10 | Timeline in the style of the report's Figure 3.3, rebuilt as native shapes | `route.ts:116,126,133`, §17 | 1:15 | "Notice which boxes are the model and which are code." |
| 6 | The model judges; code decides | Determinism where it matters | Two columns. **LLM:** score and rubric fields, reply wording, summary. **Code:** 7 regex evidence signals (quotes your phrase), 9-strategy ladder, seeded curveballs, difficulty formula, every report number. A persona-dial strip: strictness → acceptance bar 40+5s; pace → word budget 60−3p. Line: "scoring never sees the persona" | Two-column split plus one small highlighted code excerpt (the difficulty formula, or the `SIGNAL_PROBES` entry for "involved in") | `decision-engine.ts`, `persona-engine.ts`, sweeps | 1:00 | "Because the decisions are code, I could test them, and measure the parts that aren't." |
| 7 | What measuring found | Measurement found real faults, and I acted on them | Three short cases, each *finding → fix → result*: (1) steering note ignored → moved last → 0/10 → 10/10; (2) model migration: probes stopped quoting the candidate → fixed the app prompt → 0/51 → 51/51; (3) my report's 88.9% didn't replicate on re-run → current figure is 81.1% for both models, and I quote the re-run | Three stacked "finding → fix → result" rows | §17, PERSONA-EVAL §5, EVALUATION §migration | 1:10 | "So what does the evidence add up to?" |
| 8 | Evidence: verified vs evaluated | Separate "built right" from "does its job" | Left, *verification*: 1,016 tests / 94 files, CI gates, deterministic dial sweeps, security demo. Right, *evaluation*: assessor 81.1% / sep 43.7 vs keyword 11.7 / SD 1.36; persona 6/6 expectations, 14×51 blind-judged. Coach +11.6 shown greyed with "circular" | Two panels; one small bar chart (separation: assessor vs keyword); method line under each number | §7 rows 1, 2, 4, 7 | 1:15 | "And what it doesn't show." |
| 9 | Limits, and what I'd do next | Honest boundaries and concrete next steps | **Not shown yet:** real-user benefit (no user study run), human agreement with the scores (one labeller), behaviour at scale. **Known risks:** lenient on fluent wrong answers; scores self-editable by their owner; in-process rate limit. **Next:** human rater pass (sheet + Cohen's κ already built: `npm run eval:raters`), a small user study, server-side scoring and an E2E suite | Three short columns | §7, TESTING.md, PRODUCTION-REVIEW | 0:45 | "To wrap up…" |
| 10 | Summary | The impression to leave | Three lines: built the loop · kept decisions in testable code · measured it honestly. "Thank you, happy to take questions." | Same look as slide 1; product screenshot | — | 0:15 | Q&A |

**Backup slides** (after the end, not presented; for Q&A): data model (9 tables, ownership); prompt layer structure (the report's Figure 3.2 style); per-fixture scoring table; persona effect table with CIs; voice pipeline; model choice and cost per call site; the security / OWASP-LLM mapping.

---

## 10. Visual theme

**Recommendation: use the app's own visual identity**, not the generic navy/teal idea. The examiners will see the app for nine minutes. Slides that look like the product make the deck and the demo read as one piece of work. `docs/DESIGN.md` already defines a restrained, product-led system that matches everything on your "avoid" list.

| Role | Value | Use |
|---|---|---|
| Navy | `#0E1A3A` | Title and closing slides, big numbers, the sidebar-like left rail on section slides |
| Primary blue | blue-600 `#2563EB` (the app's `--primary`) | The one accent: highlights, chart bars, active arrows |
| Slate | 900 `#0F172A` text · 600 `#475569` body · 200 `#E2E8F0` hairlines · 50 `#F8FAFC` panels | Foundation |
| Green / amber | success / warning | Good / needs attention only (e.g. ✓/✗ on slide 2, limits on slide 9). **Red never** |
| Diagram key | **Model call** = one muted colour; **code** = another | Used consistently on slides 3–6. I suggest violet-tinted for model and teal-tinted for code, matching the figures in your report (your earlier teal/purple choice). The alternative is to keep diagrams monochrome blue/slate. **Q7** |
| Headings | **Bricolage Grotesque** 700, sentence case | As in the app |
| Body | **Geist** 400/500 | As in the app |
| Code | Geist Mono | Only the one excerpt on slide 6 |

Layout rules:
- 16:9, a white ground and generous margins.
- One idea per slide, with a takeaway *sentence* as the title.
- At most about 25 words of body text per slide.
- Real screenshots in a thin `slate-200` frame with soft shadow (the app's interface-mock style).
- No stock images, icon tiles, gradients, sparkles or animation beyond simple appear builds on slides 5 and 7.

**Font risk:** Bricolage and Geist are not installed on this Mac, and won't be on a lab PC. Phase 2 plan: install them locally (free, Google Fonts), build with them, and **embed or export a PDF copy**. If you present from a machine without them, PowerPoint substitutes them. Bring the PDF as a fallback.

---

## 11. Selected demo workflow

**Primary journey:** *one behavioural round with a demanding interviewer, followed end to end*.

> Setup (role + JD + Aisyah Rahman) → live text interview: 2 prepared answers, one vague and one strong, plus an optional third → end → report (predict → reveal → per-answer → how Aisyah interviewed you → suggested answer) → Analytics over time.

**Why this one, against the criteria:**
- *Value and UX:* it is the whole product loop in one sitting.
- *Visual:* the streaming reply, the live coaching rail, the radar, the reveal.
- *Technical:* it exercises C1, C2, C5, C8 and the report pipeline.
- *Reliability:*
  - Text mode removes the microphone and Azure risk.
  - Behavioural is the round type where the assessor scored 100% in band (`eval-gpt-6-luna.txt`), and the round where signal probes are most visible.
  - The "involved in / helped with" probe is triggered by a regex, so it fires **deterministically**. With two diffuse-ownership markers and no leadership claim, it fires at any probing depth.
- *Explainability:* each visible behaviour maps to one function.
- *Time:* a 5-minute round targets 4 answers (`MIN_TURNS = 4`), and you can end after 2–3.

**Why not the others as primary:**
- A full loop takes too long.
- The coding round has a long answer time and the code is not executed, which invites the wrong question.
- Voice depends on the room and the mic, and the examiners can't read the questions because they are spoken by design.
- Drills are a separate journey without scoring.

**Secondary items, used only if on time:**
- (a) Analytics on seeded history. *Must* be introduced as "seeded data, not results" (DEMO.md rule).
- (b) Optionally, **one voice answer** in a separate pre-opened voice session, to show TTS, the accent and delivery metrics. Include it only if rehearsal shows it is reliable in the room.

**Honesty rule.** Answers are **pasted from a prepared file** so nobody watches you type. Say so ("I'll paste prepared answers to save time; everything the interviewer does is live"). Seeded analytics are labelled as seeded. Nothing pre-generated is presented as live.

### SHOW / EXPLAIN / PROVE

| Stage | SHOW | EXPLAIN (one or two sentences) | PROVE (if asked) |
|---|---|---|---|
| Setup | Role brief, JD chip, round = behavioural 5 min, persona card for Aisyah with dials and "How they interview" | "The dials aren't adjectives. Each becomes a number in the prompt and in the decision policy. Scoring never sees them." | `persona-engine.ts:245-431`; `analyzeResponse` has no persona parameter |
| Opening question | Interviewer opens with the behavioural opener | "The first question comes from the round type's opening brief, grounded on the role." | `opening-brief.ts`, `round-types.ts` |
| Answer 1 (vague) | Reply streams, **quoting "involved in" back**; the coaching rail updates | "A regex flagged 'involved in' and 'helped with'. Two diffuse markers with no 'I led' means the engine must probe ownership, and it tells the model to quote the phrase." | `text-metrics.ts` patterns, `decision-engine.ts:402-428` |
| Answer 2 (strong) | A harder, deeper question | "Score above 75 → RAISE THE BAR, and the difficulty target goes up with strictness minus warmth." | `decision-engine.ts:640-667` |
| End | End interview → report loads | "No model writes this report. It's assembled from the per-answer judgements that were saved in the same transaction as each turn." | `report/route.ts`, `append_interview_turn` |
| Report | Predict → reveal; per-answer rows with the quoted phrase; radar; "How Aisyah interviewed you" (e.g. "pushed for specifics ×N") | "These are AI judgements against a rubric, not measurements. What's counted in code is labelled as counted." | `report-insights.ts`, `interviewer-behaviour.ts` |
| Suggested answer | One live coach call: rewrite + tips | "This one is a model call. It's cached per answer, and it's told not to invent facts. That's measured, and it doesn't always comply." | `coach-prompt.ts:140-144`; 77% flag rate |
| Analytics (seeded) | Trend per round type with difficulty markers; a held-back direction; "what your answers lacked" | "It refuses to say you're improving until there are eight sessions of one round type, because each rubric is different." | `progress-insights.ts:36,42` |

---

## 12. Demo runbook and fallbacks

**Starting point:** already signed in, on the **Dashboard**. Browser zoom 125%, window wide enough for the coaching rail (≥1280 px, `xl`). A JD already saved in the library. The prepared answers are open in a notes window.

| Time | Screen / action | Demonstrate | Explain | Technical significance |
|---|---|---|---|---|
| 0:00–0:30 | Dashboard → **New interview** | Where a user starts | "Seeded history; I'll come back to it" | — |
| 0:30–1:45 | Wizard: Text · paste role brief · pick saved JD · Rounds: Quick practice → Behavioural, 5 min · Interviewer: **Aisyah Rahman** (open "Customise", point at dials) · Review → **Start interview** | Configuration drives behaviour | Dials → numbers; scoring persona-blind; length → about 4 questions | C2 |
| 1:45–2:15 | Opening question appears (non-streamed, **wait 2–4 s**) | — | Opening brief per round type | — |
| 2:15–3:45 | Paste **Answer 1 (vague)** → reply streams | **The quoted-phrase probe**, rail update | Signal → strategy → note placed last (0/10 → 10/10) | C1, C2 |
| 3:45–5:00 | Paste **Answer 2 (strong)** → harder question | Raise the bar | Difficulty formula; scorer races a 4 s deadline | C1 |
| 5:00–5:45 | *(Optional, cut first if behind)* Answer 3, short → **End interview** | — | Ending early still produces a report | — |
| 5:45–7:30 | Report: enter a prediction → reveal; scroll to per-answer rows, radar, interviewer card, coverage | The feedback loop | Assembled in code from saved analyses; AI judgement vs counted | C5, analytics |
| 7:30–8:15 | **See a stronger answer** on Answer 1 (**wait 3–6 s**) | Coaching | One model call, cached | — |
| 8:15–9:00 | Sidebar → **Analytics** (seeded; say so) | Progress over time | Thresholds, per-round-type, difficulty markers | Guards |
| 9:00 | Back to slides | | | |

**Hard cut points:**
- At **5:00**, if Answer 2's reply hasn't come back, skip Answer 3 and end.
- At **8:15**, if still on the report, skip Analytics and say it's in a backup slide.

**Prepared inputs** (drafted now, to be finalised and rehearsed in Phase 2):
- *Role brief:* "Graduate software engineer at a fintech company, working on backend services and data pipelines."
- *Answer 1, vague.* It deliberately contains "was involved in", "helped with", "we decided" and "significantly faster", with no numbers:
  > "I was involved in a project where our team moved our app to a new database. We decided to do the migration over a weekend and I helped with the testing. It went pretty well overall and it made things significantly faster."
- *Answer 2, strong.* First person, a situation with stakes, specific actions, a quantified result, and a reflection. A STAR answer of about 120 words. I'll write it in Phase 2 so it fits the behavioural opener and the likely ownership follow-up.
- Since the model's wording varies, the runbook will carry two alternates for Answer 2.

**Waits to expect:**
- opening question: 2–4 s, not streamed;
- each reply: about 1 s to first words, plus up to 4 s for the scorer;
- suggested answer: 3–6 s, not streamed.

None of these are measured. **Time them in rehearsal** and fill the runbook with the real figures.

**Things not to do on stage:**
- End before one scored answer (the report would show 0%).
- Use a technical round with the coaching rail open (STAR tips misfire).
- Navigate Settings, libraries or drills.
- Show any docs.
- Show devtools.

**Fallbacks, in order:**
1. *Slow reply (more than 15 s):* keep talking (explain the deadline race). If no reply by 30 s, use **Send again** on the error card. The client checks `/resume` first, so there is no duplicate.
2. *OpenAI down or out of credit:* switch to a **pre-recorded screen capture of the same journey**, recorded in rehearsal, real and labelled "recorded yesterday". Then open a **previously completed real session report** in the app (it loads from Postgres with no model calls).
3. *Supabase or network down:* the screen recording, plus backup slides with real screenshots.
4. *Analytics empty* (no seed): skip it and show the backup slide screenshot taken from seeded data, labelled as such.
5. *Total failure:* narrate the recording. Say plainly what failed. DEMO.md's advice is right: a demo that admits a network failure and shows prepared evidence reads as prepared.

**Pre-demo checklist** (the full version goes in Phase 2's `demo-runbook.md`):
- Node 22 (`nvm use 22`); `npm run build && npm start` (production mode is faster than dev).
- OpenAI credit topped up; `npm run eval:models` preflight, which costs about $0.001 and is the only billed check.
- Supabase reachable.
- Demo account signed in, welcome dialog dismissed, JD saved.
- Seed done, or real history present.
- Recording and screenshots on disk.
- Laptop on mains power, notifications off.
- The venue network tested, or a phone hotspot ready.

---

## 13. Speaker script outline

This is an outline only. The full conversational script is written in Phase 2. Speaking rate is assumed at about 140 words per minute for slides with diagrams, so 8 minutes ≈ 1,100 words.

| Segment | Beats | Words | Time |
|---|---|---|---|
| S1 | Name; "an interview trainer whose questions react to your answers" | 35 | 0:15 |
| S2 | Three ways people practise; each misses something; the shared gap is the loop | 95 | 0:40 |
| S3 | The loop in one picture; which steps are model vs code; "watch for the interviewer quoting me" → demo cue | 125 | 0:55 |
| Demo | Separate script in `demo-runbook.md` | — | 9:00 |
| S4 | Return cue; three services; the server holds keys and decisions; RLS | 125 | 0:55 |
| S5 | Walk the timeline left to right; the deadlines; the 0/10 → 10/10 story | 170 | 1:15 |
| S6 | Model vs code; the "involved in" regex you just saw; dials as numbers; persona-blind scoring | 140 | 1:00 |
| S7 | Three findings → fixes; addresses 88.9 vs 81.1 directly | 160 | 1:10 |
| S8 | Verification vs evaluation; what each number means and its caveat | 170 | 1:15 |
| S9 | What's not shown; what I'd do next | 100 | 0:45 |
| S10 | Three-line close | 35 | 0:15 |
| **Total** | | **~1,155** | **~8:25 incl. pauses → trim to 8:05 in drafting** |

**Overall timing:**
- slides 8:05;
- demo 9:00;
- **buffer 2:55** (switching to the browser and back is about 0:20 of it);
- **total 17:05, with 20:00 as the hard limit**.

This is realistic only if the demo is rehearsed at least twice with a stopwatch on the presentation machine and network. The single biggest timing risk is AI latency on the opening question and the coach call, which is why the cut points exist.

---

## 14. Q&A question bank

Each entry gives a short answer and where the evidence is. Phase 2 expands each into a conversational answer with the technical explanation, follow-ups and key points. ⚠ marks a likely hard question.

**Product and problem**
1. *Why this problem?* Practice is most useful when it reacts to you. A human mock interviewer is scarce, and the alternatives don't adapt. Cite report §1.2–1.3. Follow-up: "Who are the users?" Students and graduates in CS roles; that is why the drill bank is scoped to CS (`DRILLS.md`).
2. *How is this different from asking ChatGPT to interview me?* A general chatbot has no rubric, no scoring, no policy for what to ask next, no memory of what was asked across rounds, and no record over time. Here code chooses the strategy and the model only writes it.
3. ⚠ *Have you shown it helps anyone?* **No, and I'm not claiming it.** I measured the components, not the outcome. A user study is the next step. If asked about the report's UAT section, see **Q2**.

**Architecture and engineering**
4. *Why Next.js plus Supabase rather than a separate backend?* One TypeScript codebase. Route handlers keep the secrets server-side. Postgres gives RLS, transactions and pgvector in one place, and retrieval stays inside RLS (DESIGN-DECISIONS §2).
5. *How do you keep a turn consistent?* `append_interview_turn` writes the user row, the assistant row and the analysis in one transaction with `FOR UPDATE`. Follow-up ⚠: "duplicates on retry?" The client checks `/resume` before re-posting, but there is no idempotency key, so a race is possible. That is a known gap.
6. *What happens if OpenAI is slow or down?* Three deadlines; the reply goes out without steering; a late verdict is still saved. Errors map 429 → "busy" and 401/403 → "unavailable". The error card resends after checking `/resume`. Admit that the streaming path collapses the error messages into one.
7. ⚠ *How would it scale?* Today it is a single instance: an in-memory rate limiter, and no spending cap. Next steps: a shared store for the limiter (Redis or Postgres), per-user quotas, a queue for the post-turn work, and reading the `[turn-timing]` logs to find the bottleneck.
8. ⚠ *Can a user cheat their own scores?* Yes, for their own data only. The RLS grants let an owner edit their own analyses, and the average score is computed by the client. Other users are fully isolated. The fix is to compute the average server-side and revoke direct writes, routing them through security-definer functions (already the pattern for usage rows).

**AI implementation**
9. *How is the prompt built?* Stable then volatile layers, then the transcript and answer, then the steering note last. Explain why each sits where it does.
10. *Why put the steering note last?* The 0/10 → 10/10 check. Recency wins in chat models. Follow-up: "n = 10?" Agree it's small; the effect was all or nothing, and the persona harness later confirmed 153/153 pivots opened the named subject.
11. *How do you get reliable JSON?* JSON mode, then a parse → jsonrepair → throw chain; neutral defaults with `omittedFields` recorded; field completeness was 100% in the eval. JSON *schema* mode is a possible upgrade.
12. ⚠ *What if the model hallucinates?* Interviewer: grounded on the fenced resume and JD, and told not to invent company facts, but it can still be wrong (report §6.1). Coach: 77% of rewrites were flagged by a blind judge for an unsupported claim, and that number is reported, not hidden. The model has no tools, so a hallucination can't trigger an action.
13. ⚠ *Prompt injection via a resume?* Fenced blocks with forged markers defused, the untrusted-content rule, no tools, and code making the decisions. Admit that the assessor prompt doesn't fence the answer. Defences reduce injection; they don't prevent it (SECURITY.md, LLM01).
14. *Why two different models?* Different jobs. The interviewer needs fluent and fast output (temperature 0.7, streamed); the assessor needs steady JSON (temperature 0.1), and gained separation 36.6 → 43.7 with SD 2.01 → 1.36 on the same fixtures. Migration was forced by retirements. Pass criteria were written before the runs. **Don't cite the incomplete 20 Oct three-way comparison.**
15. *How do personas work, and does a strict persona score you lower?* Dials become numeric directives and decision inputs. **Scoring is persona-blind**, but question difficulty differs, so the report shows the difficulty band and doesn't adjust the score.

**Analytics**
16. ⚠ *Are your scores objective?* No. They are LLM judgements against an explicit rubric with anchored bands; only the counts (hedges, WPM, fillers) are measured. That is why the analytics need minimum samples and stay per round type.
17. *How is the overall score computed?* The mean of per-answer scores. Admit it is computed client-side; mention the empty-session 0% bug if pressed.
18. *What does competency coverage mean?* The interviewer's questions are embedded and matched against 12 probes at cosine ≥0.42. It measures what was *asked*, not how well it was answered.

**Testing and evaluation**
19. *What do 1,016 tests prove?* That the deterministic logic, route guards, migrations and prompt construction behave as specified. They don't prove the model behaves; that is what the harnesses are for. No E2E and no coverage figure.
20. ⚠ *Why is 81.1% lower than the 88.9% in your report?* Same-day re-runs on the current fixtures and prompt gave 81.1% for both the old and new models. The August number came from an older configuration. I quote the re-run. The miss pattern: all 17 misses were lenient.
21. ⚠ *Who decided the "correct" bands?* Me alone: author-written fixtures and one labeller. The blind rater sheet with Cohen's κ is built (`npm run eval:raters`) but has not been run with second raters. That is the first thing I'd do.
22. *Isn't an LLM judging an LLM circular?* For the coach uplift, yes, and I call it a consistency check. The persona judge is blind to the arm, and I report cross-axis leakage and run-to-run noise (0.3).
23. *Is 18 fixtures enough?* Enough to catch systematic failures, not enough for a confidence interval. One flip ≈ 5.6 pts.

**Critical thinking**
24. *Hardest technical challenge?* Making the loop real: the score had to arrive in time *and* the model had to obey it. That meant the deadline race plus note placement, and each was found by measuring.
25. *What would you do differently?* Build the evaluation harness and the human-rater pass first, before tuning prompts. Compute scores server-side from day one. Add E2E tests (Playwright) early.
26. *Biggest limitation?* No evidence of benefit to users. Second, scores validated by one person.
27. *With three more months?* A user study with pre/post mock interviews rated by humans; the inter-rater pass; executing code in a sandbox for technical rounds; a shared rate limiter and quotas.
28. ⚠ *How much of this did you write yourself vs AI tools?* See **Q5**. Prepare an honest answer consistent with your declaration.

---

## 15. Questions requiring your input

| # | Question | Why it matters |
|---|---|---|
| **Q1** | Which report did the examiners receive: the 19 Oct version in Downloads (88.9%, gpt-4o-mini / gpt-5-mini, UAT section), or a later revision? | Decides whether slide 7 reconciles 88.9 → 81.1 and how the models are named |
| **Q2** | Does the submitted report still contain the UAT section, the "five participants" text or the acknowledgement of UAT participants? If so, how do you want to address it if asked (e.g. "planned and prepared, not conducted; the report overstated it")? | Academic integrity. The deck will claim no user testing either way |
| **Q3** | Can you top up OpenAI credit before rehearsal? | Without it there is no live demo |
| **Q4** | Can you add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` so I can run `seed:demo` (writes only to the demo account)? Or do you have real practice history on an account you'd rather show? | Analytics and the dashboard depend on it. I won't change env files myself |
| **Q5** | How should the deck and Q&A describe AI-assisted development (45 of 314 commits carry a Claude co-author trailer)? Does NTU require a declaration? | Authorship claims must be accurate |
| **Q6** | Several repo docs carry stale figures (test counts, 88.9%, "~590 tokens"). Leave them (they aren't presented), or fix them separately later? | Examiners may browse the repo |
| **Q7** | Theme: app brand (navy + blue, recommended), with teal/purple for code vs model in diagrams? Or your navy/teal suggestion? | Visual identity |
| **Q8** | Assessment format: is there a marking rubric for the presentation (e.g. a required literature or methodology slide, a set slide count, or a template from CCDS)? Who are the examiners (supervisor plus a second examiner)? | I couldn't find this in the repo |
| **Q9** | Presentation machine: your Mac (fonts, the dev server, and the recording all local) or a lab PC? Date and venue network? | Fonts, the demo environment and timing |
| **Q10** | Include one optional voice answer in the demo? | Shows Azure, accents and delivery metrics, but adds mic risk |

---

## 16. Phase 2 plan (on approval)

All output goes in `fyp-presentation/`. No app source, schema, env or dependency changes, and no commits.

1. **Setup.** A local tool environment inside `fyp-presentation/`: a Python venv with `python-pptx`, or a local `package.json` with `pptxgenjs`. Install Bricolage and Geist for rendering. LibreOffice and Playwright browsers are already on this machine.
2. **Screenshots** (`assets/`). Run the app (Node 22, production build) and capture real screens of the demo journey with Playwright, using the demo account. Needs Q3 and Q4. No personal data and no keys in any frame.
3. **Re-run free evidence.** `npm run eval:persona` (offline) to confirm the 8/10 vs 4/10 figure before quoting it; `npm test` again on the final day. Billed runs only with your go-ahead.
4. **Build** `slides/ConvoTrainer-FYP-Presentation.pptx`: editable native shapes for every diagram, real screenshots, backup slides, and speaker notes.
5. **Write** `scripts/speaker-script.md`, `scripts/demo-runbook.md` (with final answers, real waits and a recovery tree) and `scripts/qa-preparation.md` (expanded from section 14).
6. **Validate.**
   - Render every slide to PNG with LibreOffice (`renders/`) and inspect each for overflow, alignment, contrast and legibility.
   - Re-check every claim in the deck against section 7.
   - Word-count the script against the timing.
   - Do a dry run of the demo with a stopwatch.
7. **Record the fallback video** of the demo journey during the dry run.
