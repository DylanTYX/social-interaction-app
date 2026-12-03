# The argument, and whether it holds up

This is what the presentation is trying to convince the examiners of, claim by claim, with an honest check of each one. It's for you, not for the slides. Read it before the Q&A preparation.

## The case in one sentence

> I built a practice interviewer whose next question depends on how well you answered the last one. The model judges and talks, while plain code makes the decisions so they can be tested. I measured it, and I know where it falls short.

You are not claiming that it makes people better at interviews (no user study) or that its scores match human interviewers (no human raters). You are claiming that it **works as designed, is engineered soundly, and is measured honestly**. Every claim below supports that, and none goes further.

---

## Claim 1: Students need private practice that still pushes back (slides 1–4)

**What you say:**
- Your own experience: no partner when you needed one, friends didn't feel like a real interview, and you held back on your strengths. This comes from your report's Motivation section.
- **Say you *chose* the project because you'd lived the problem. Don't say you came up with it:** your supervisor proposed it.
- The evidence: in a randomised trial, students solving an interview problem while watched performed about half as well as those working in private, with more stress (Behroozi et al., ESEC/FSE 2020, your reference [9]).
- The gap: today's private options (question banks, chatbots) don't react or mark against a rubric, and a mock with a friend isn't private.

**How solid:** the personal story is yours and needs no defence. The study is peer-reviewed and directly about being observed during interview-style problem solving.

**Where it's weaker:**
- The study is about technical whiteboard problems, not every interview type.
- "About half as well" is the authors' own summary of their result.
- **It shows that being watched hurts performance. It does not show that ConvoTrainer helps.** Never blur that line.

**"Couldn't I just prompt ChatGPT?"** It can follow a conversation, but it doesn't score every answer against a fixed rubric, its questioning policy can't be tested, and it doesn't track progress per round type. Those three are the product.

**Verdict:** sound and well-sourced. Keep "partly" for the chatbot, and never present the study as evidence for the app itself.

---

## Claim 2: Every answer changes the next question (slide 5 and the demo)

**How it works:** the answer is scored by a model. Code picks a strategy from the score (probe, raise the bar, move on, and so on) and writes a private steering note. The note goes last in the interviewer's prompt, right after your answer.

**Evidence:**
- The demo shows it live: the vague answer gets probed, the strong one gets a harder question.
- The score arrived before the reply in **9 of 9** rehearsal turns.
- In the persona eval, the interviewer opened the new topic it was told to open in **153 of 153** follow-ups.

**Where it looks better than it is:** "the score arrived in time" is not the same as "the model obeyed the note". Obedience is measured separately:
- topic changes: 153 of 153;
- quoting the candidate's words back: 39 of 51 with probing at 9, and 47 of 51 with pushback at 9. **Most of the time, not always.**

**How to say it:** "The score always reaches the next question. The model follows topic changes every time and quotes your words back most of the time."

**Verdict:** sound, as long as you don't claim it obeys 100% of the time.

---

## Claim 3: The model judges and talks; code makes the decisions (slide 7)

This is your main design idea. It's also where an examiner will test you hardest, so here is each part.

### 3a. Spotting vague phrases with hard-coded patterns

**What's hard-coded:** about 30 patterns in `src/lib/text-metrics.ts`, grouped into 7 kinds of evidence gap:

| Kind | Example phrases |
|---|---|
| Ownership unclear | "was involved in", "helped with" |
| Decider unclear | "we decided", only when there's no "I decided" anywhere in the answer |
| Leadership claimed, not shown | "I led", "I owned" |
| Blame placed elsewhere | "wasn't my fault", "they didn't deliver" |
| Impact without a number | "significantly faster", only when the whole answer contains no number |
| Technical claim without how | "I optimized X", with no mechanism |
| Lesson without a change | "I learned to…" |

**What the patterns do (only two things):**
1. Tell the scorer "these phrases appeared; mark down missing evidence, not the words themselves".
2. Tell the interviewer to quote that exact phrase back and ask what you personally did.

**They never deduct points by themselves.**

**"Why not get the model to spot them?"**
- **The quote has to be exact.** The interviewer says "you said 'helped with'". If a model picks the phrase, it can paraphrase or invent words you never used, and "you said X" when you didn't is the worst mistake an interviewer can make. A pattern match is guaranteed to be words that are really in your answer.
- **Same answer, same flags.** It's deterministic, so it can be tested: there are 23 unit tests on this file.
- **Free and instant.** No extra model call inside a turn that already takes about 5 seconds.
- **Explainable.** The report can show exactly which phrase cost you and why.

**"Won't the dictionary need to be huge? Won't it miss things?"**
It will miss things, and that's deliberate. **It isn't the only check:**
- The model scorer judges ownership and impact on its own, holistically. On the report in the demo, the model's own note "Uses ambiguous ownership language…" appears next to the code's flagged phrases. That's the two working together.
- The design rule, written in the code, is **precision over recall.** A missed phrase costs almost nothing, because the model still marks the answer down. A false flag makes the interviewer accuse you of something you didn't say, which is much worse. So the list stays short and conservative.
- A handful of habits ("involved in", "helped with", "we", "significantly") covers most of the vagueness candidates actually produce. The list doesn't need to cover all of English.

**Honest weaknesses, so you say them before they do:**
- **English only, and it misses paraphrases.** "I was on the team that…" isn't caught. The model still judges it, but there's no quote-back.
- **It can fire on a legitimate "we".** This is reduced in two ways: "we decided" is ignored if you also say "I decided", and a flag only triggers a *question*, never a penalty.
- **Its precision on real candidates' answers hasn't been measured.** That needs real user data.

**The best answer if pressed:** "The natural next step is a hybrid. The model proposes vague phrases, and code checks that each one is an exact substring of the answer before the interviewer quotes it. That keeps the model's coverage and the code's guarantee."

**Verdict:** sound, *as a precision layer on top of the model*. Never present it as "the system detects vagueness" on its own.

### 3b. Code picks the strategy (1 of 9)

**Why code:** the same score and signals always give the same strategy, so it's testable and consistent across personas.

**Weakness:** the thresholds were set by hand, not tuned on data.

**How to say it:** "It's a rule set I can test and change, not a learned policy."

**Verdict:** sound.

### 3c. Persona dials are numbers

**How it works:** strictness sets the acceptance bar (25 + 7 × strictness, so 32 to 95), pace caps question length (66 − 5 × pace words, so 61 to 16), and probing depth sets how many of the 7 phrase kinds can trigger a probe. Every dial also adds its own instruction to the private steering note, at five levels, and the code decides each turn whether a curveball fires.

**Evidence:** one dial at a time, 51 follow-ups per setting, rated by a separate model that isn't told which persona wrote them. **All 6 dials move what they're for; 5 of 6 pre-written predictions held** (pace's prediction, "no change on anything rated", missed by a small side effect).

**Weaknesses:**
- **Pace** was predicted to change nothing. It made questions shorter, and the judge read that as curter. That's a side effect, not a broken dial.
- **The dials aren't fully independent.** Strictness also lowers warmth.
- **The judge is still a model,** although it is blind to the persona.

**Verdict:** sound. The slide claims what was measured: all six dials do their job. The pre-written predictions, including the one that missed, stay in the backup slide and Q&A, so nothing is hidden.

### 3d. The scorer never sees the persona

**Why:** a kinder interviewer must not buy you a better score.

**Evidence:** a test fails if any persona text reaches the scorer.

**Verdict:** sound and simple. A good point to make.

---

## Claim 4: One turn takes about 5 seconds, and nothing can freeze it (slide 6)

**Evidence:** a 5.2 s median wait for the first word after a scored answer (worst 6.8 s), measured from the server's own timing log.

**Where it's weak:**
- **Small sample:** 9 turns, one laptop, one network.
- **Five seconds of silence feels long in voice mode.**

**"Why not reply immediately and score in the background?"** That's a real alternative: the reply would be faster, but steering would lag one question behind. Scoring first is the point of the product, so you chose it.

**How to say it:** "about five seconds". **Never "fast" or "real-time".**

**Verdict:** sound, with the sample-size caveat.

---

## Claim 5: It's cheap enough to use daily (slide 9)

**Evidence:**
- About $0.003 for a whole interview. That's from token counts OpenAI returned, priced at 20 Oct rates.
- 46% of input tokens came from OpenAI's cache.

**Where it's weak:**
- **The $0.003 is one interview.** Say "about".
- **The 46% comes from all recorded usage, which is mostly older models.**
- **The four techniques are standard practice, not inventions.** Present them as engineering discipline, not novelty.

**Verdict:** sound. The cost being *visible on the report* is the strongest part, because it's measured, not estimated.

---

## Claim 6: How I know it works (slide 10)

**Tests, 1,106.** A count isn't coverage, so don't lean on the number. Lean on what they cover: the chat route with a slow scorer, a failing scorer, disconnects and injected text. There are no browser end-to-end tests.

**"6 of 6 round types ranked correctly."**
- *Weak spot:* each round type has only 2–5 test answers, and you wrote them and their bands. It's a sanity check, not validation.
- *How to say it:* "It never ranks a worse answer above a better one in my test set."

**"Gap of 43.7 vs 11.7 for keyword counting."**
- *Weak spot:* keyword counting is a low bar.
- *What it proves:* the scorer isn't just counting buzzwords.

**77.8% in the exact band.** All the misses are too generous, by about 5 points, on weak non-behavioural answers. You chose not to tune the prompt on these same answers, because that would be grading your own homework.

**Verdict:** sound as evidence of *consistency and sanity*. Never call it "accurate" or "validated".

---

## Claim 7: The server owns every decision and secret (slide 6)

**Evidence:** keys never reach the browser, row-level security is enforced in Postgres (including the vector search), and each turn is saved in one transaction. All of it is standard and true.

**Known gap:** the scorer's prompt doesn't fence the candidate's answer the way the interviewer's prompt does. Someone could try to talk the scorer up, but it only inflates their own practice score.

**Verdict:** sound.

---

## Things that look good on paper but are weaker than they sound

| On the slide | Why it's weaker | Say instead |
|---|---|---|
| 9 of 9 replies with the score in hand | The score was *available*; obedience is a separate measure | "The score always reaches the next question; the model follows it most of the time" |
| 6 of 6 round types | 2–5 answers each, written by me | "Never ranked a worse answer higher in my test set" |
| 43.7 vs 11.7 | Keyword counting is a weak baseline | "It isn't just counting buzzwords" |
| 46% cached | Mostly older-model traffic | "Caching works in practice; about a third off the bill" |
| 1,106 tests | A count isn't coverage | Name what they cover |
| Blind persona judge | Still a model judging a model | "Blind, with predictions written first, and one prediction failed" |
| Vague-phrase patterns | A short, fixed list | "Precision layer; the model covers the rest" |

## The three things to land, whatever else happens

1. **The loop is real and you saw it live:** 43% → probe that quotes you → 88% → a harder question.
2. **Decisions are in code, so they're testable.** The model does only what needs a model.
3. **Everything is measured, including what didn't work.** all 6 dials work, with their side effects reported, and the scorer is lenient on weak answers. That honesty is what makes the rest believable.
