# Prepared answers for the live round

Read these aloud in the voice interview. Say so on stage: "I'll read prepared answers so it's repeatable; everything the interviewer does is live."

**Voice mode sends your answer after 4 seconds of silence** (a countdown shows). So read each answer straight through without long pauses, then stop talking.

**Setup:**
- **Voice** interview (the app's main mode). Text is the fallback if the microphone fails.
- Role brief below.
- Job description: **Northwind Pay, Graduate Backend Engineer, Payments Platform**.
- Resume: **Alex Tan · Resume**.
- Round: **Behavioural, 5 min** (slider all the way left, "~4 questions").
- Interviewer: **Rachel Lim**, Engineering Manager, Payments Platform. She is in the persona library. Her dials: **strictness 9, warmth 2, pace 5, pushback 9, probing depth 7, curveballs 4**, Bar Raiser. (Probing depth and curveballs were lowered on 3 Dec; change them once in the app, see the runbook's day-before list.)

**Role brief**

> Graduate backend engineer at a payments company, working on payment services and reliability.

**Let Rachel finish speaking the opening question before you start.** (In text mode: wait 2–3 seconds after the opening appears before pasting; an answer sent within about a second isn't scored.)

---

## Answer 1: the vague one

Rehearsal showed that the opening is a "tell me about yourself" question. This answer fits it, and is deliberately vague:
- "was involved in", "helped with" and "we decided";
- "significantly faster", with no number;
- no "I led".

> I'm a final-year computer science student, and I want to do backend work because of my internship at a payments startup. I was involved in a project where our team moved part of the payments system to a new database. We decided to do the migration over a weekend and I helped with the testing. It went pretty well overall and it made things significantly faster.

**What to point at:** she pushes back and asks what you did, usually quoting your own words. In rehearsal (2 Dec, before the dial change) it said: *You said you "helped with the testing" and that the migration made things "significantly faster." I'm not convinced yet by either claim.* Then it asked what *you* did and what the measurements were. With the 3 Dec settings, the test script gave: *You said "was involved in" and "helped with the testing." What testing tasks did you personally own, what measured result supports "significantly faster," and how did your work make the migration safe? I'm not convinced yet.* Expect this length: about 20 seconds spoken. The side panel shows a low score with notes such as "Add one concrete example" and "Mention measurable impact".

---

## Answer 2: the strong one (the same story, now specific; about 35 seconds aloud)

This answers the follow-up directly. It names your own part, separates it from the team's, and gives the data and the before/after numbers, plus what you'd do differently.

> Fair challenge. My part was verification; my lead chose the weekend. We moved the refunds ledger from MySQL to PostgreSQL. I wrote a script that replayed a week of refunds, a hundred and twenty thousand records, against both databases and compared every balance. It found thirty-seven mismatches from a currency rounding bug, which I fixed before cutover. On "faster": the refunds report went from about nine seconds to just over one. Next time, I'd test on production-sized data earlier.

**What to point at:** the score for this answer is much higher than for Answer 1. The next question is harder (raise the bar).

---

## Spare answer: off-topic on purpose (only if you are ahead of time)

After Answer 2, Rachel drills into the rollback check. This answer *dodges* that question with a different story. In rehearsal it scored 30%, and her reply opened: *"You have not answered the rollback question."* Use it to show that the interviewer holds you to the question and doesn't just accept a polished story. Skip it if you are behind.

> My first refactor at the internship was a single 2,000-line pull request, and it sat in review for over a week because nobody could review it safely. I closed it myself and split it into four pull requests behind a feature flag, each under 500 lines with its own tests. Median review time went from two days to half a day, and we shipped it without a rollback. Since then I size a change by how long it takes someone to review, not how long it takes me to write.

---

## Rules

- **Never end before one scored answer.** The report would show 0%.
- **If the reply to Answer 2 hasn't come back by the 5:00 mark,** skip the spare answer and end the interview.
- **The interviewer's wording changes every run,** but the opening has always been "tell me about yourself". The quote-back is triggered by phrases in *your* answer, not by the question.
