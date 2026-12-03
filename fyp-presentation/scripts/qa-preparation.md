# Q&A preparation

Short answers first. Say the first sentence, then stop, and only go deeper if they ask. ⚠ marks the questions most likely to be asked, or hardest to answer.

---

## The evidence

**⚠ 1. How do you know the scores are right?**
I check that they're consistent and that they separate good answers from bad ones. I don't yet have agreement with human interviewers. I wrote 18 answers to sit in known bands, scored each 5 times, and 77.8% landed in the right band, against 55.6% for keyword counting. The bands are my own labels, though, so the next step is human raters scoring the same answers. The rater sheet and Cohen's kappa are already built (`npm run eval:raters`).

**⚠ 2. Your report says 88.9%. Why does the slide say 77.8%?**
The report was written on an earlier version of the prompt and models. OpenAI is retiring the older ones, so I migrated. I re-ran the same harness on 2 December on what's running today, and I quote that. The separation between strong and weak answers is unchanged at 43.7.

**⚠ 3. Did you test it with real users? The report mentions user acceptance testing.**
No user study was run. The evaluation is the automated harnesses you saw, and a study with real candidates is the first item under "what's next". *(Answer this plainly. Don't defend the report section.)*

**4. Isn't using an AI to grade an AI circular?**
For the coach's improvement figure, yes, and I label it as a consistency check, not proof. The scoring eval compares against my hand-set bands, not against another model. The persona eval uses a separate judge that is never told which persona wrote the question.

**5. What does "separation 43.7 vs 11.7" mean?**
The average score of strong answers minus the average of weak answers. The AI scorer puts 43.7 points between them; counting keywords puts 11.7. If good and bad answers don't pull apart, nothing else about the scoring matters.

**6. Where does the scorer fail? Is 77.8% good enough?**
It ranks correctly everywhere and is calibrated loosely. In all 6 round types strong scores above middling and middling above weak. 4 of 18 answers miss their band, all on the generous side: weak technical, screening and HR answers land at 48–52 when "weak" means 45 or below. Runs barely vary, so it's a consistent offset, not noise. I deliberately didn't tune the prompt to these 18 answers before presenting, because that would be tuning on the test set. The fix is a held-out set of answers and human raters.

**7. Do the persona dials really do anything?**
Yes, all six, and it's measured. I moved one dial at a time from 2 to 9, generated 51 follow-up questions per setting, and had a separate model rate them without being told which persona wrote them. Every dial moves the thing it's for, on a 1–10 scale: curveballs +5.7 topic shifts, warmth +5.2 supportiveness, probing depth +3.6 adaptivity, strictness +2.5 and pushback +1.7 demandingness. Pace is about speed and length, which the judge doesn't rate, so I counted words: 32 at pace 2, 18 at pace 9.

*If they ask about side effects, or about the backup table's "As predicted?" column:* the dials aren't perfectly independent. Strictness makes her slightly less warm (−1.0), warmth slightly less demanding (−1.8), and pace makes fast questions read slightly colder (−1.4). Before the run I wrote one prediction per dial. Five held. Pace's prediction was the strictest, "no change on anything the judge rates", so its small side effect counts as the one miss. "So the dial works, and my forecast about it was too strict. The others have side effects of the same size; their predictions just didn't mention them."

*If they ask whether the dials changed recently:* yes, on 3 December. A test on a vague answer showed most dials asked nearly the same question, because my code's steering note overrode the persona. Now every dial adds its own instruction to that note, at five levels. Before and after, blind: strictness +1.6 → +2.5, warmth +4.2 → +5.2, probing +2.5 → +3.6, curveballs +4.1 → +5.7, pushback about the same. The files are in `evidence/dial-tuning/`.

*If they ask "does one step make a difference?":* the ends are clearly different people; one step changes a number, such as the acceptance bar by 7 points out of 100 or the question length by 5 words. Neighbouring steps are close by design.

**8. How did you test the system itself?**
About 1,100 automated tests across 97 files (many parameterised over every dial and round type), run with type checking, lint and a build on every push. They include the chat route itself: a slow scorer, a failing scorer, a disconnect mid-reply, and injected fake markers. Writing those tests found a real bug, where a non-JSON scorer reply became a made-up 50/100. I fixed it. There is no browser end-to-end suite; the rehearsal interviews on the real build served as the end-to-end check, with the logs saved.

---

## The design

**⚠ 9. Why not let the model decide everything?**
Decisions in code can be tested and repeated, and they're cheap. The model is good at judging language and writing it, and weaker at reliably following rules. So the model scores and writes, and code picks the strategy, spots vague phrases and does all the arithmetic on the report.

**10. Why regex for vague phrases instead of asking the model?**
It's free, instant and deterministic. "Was involved in" either appears or it doesn't. The model then gets told to quote that exact phrase, which is why the quote-back is reliable.

**11. Why does the steering note go last?**
Measured: placed before the transcript, the model followed a topic change 0 out of 10 times; placed after your answer, 10 out of 10. The most recent message wins.

**⚠ 12. Does every reply get steered by the score?**
In rehearsal, yes: 9 of 9, after one change that measuring prompted. The scorer originally had a 4 s limit; its typical time turned out to be about 3.9 s, so 3 of 9 replies went out unsteered. I raised the limit to 8 s (`STEER_DEADLINE_MS`). The wait still ends as soon as the score arrives, so normal turns aren't slower. The limit only matters if OpenAI stalls, and then the reply still goes out and the late score is still saved.

**12b. What are the strategies? How does it pick one?**
Nine, picked by my code in a fixed order, so the most basic problem gets fixed first:

1. **Clarify situation**: the story is missing its context.
2. **Drill specificity**: the action is too vague.
3. **Challenge ownership**: it's unclear what *you* did. *(The one in the demo.)*
4. **Explore result**: no outcome, or no number.
5. **Raise the bar**: the answer is strong, so ask something harder. *(In the code it's `ACKNOWLEDGE_STRENGTH`; the steering note calls it `RAISE_THE_BAR`, because a model told "acknowledge strength" opened every turn with a compliment.)*
6. **Probe action**: usable, but the steps need more depth.
7. **Assess thinking**: ask them to reason out loud.
8. **Pivot topic** and 9. **Hypothetical twist**: the curveballs, which change subject or ask "what if".

The first five come from the scorer's verdict. On top of that, the code scans for vague phrases like "helped with" or "we decided"; if it finds one, it picks the matching probe and quotes the phrase back. Curveballs only replace a "this answer is fine" move, never a weakness, so a vague answer is never let off the hook. Technical rounds use the same nine moves with their own rubric.

*Short version if asked in passing:* "Nine, from clarifying the situation to raising the bar. The weakest part of the answer always decides."

**12c. Where do the slide 8 replies come from?**
"I sent the same answer to both interviewers with a small evaluation script. It uses exactly the same prompts as the app, just without the browser, so I could compare them side by side." **Open to show:**
- The script: [src/eval/run-dial-feel.ts](../../src/eval/run-dial-feel.ts)
- Its output, every reply side by side: [feel-after.md](../evidence/dial-tuning/feel-after.md) (and [feel-before.md](../evidence/dial-tuning/feel-before.md), from before the dial change)
- The blind test of all six dials: [eval-persona-live-2026-12-03.txt](../evidence/eval-persona-live-2026-12-03.txt)

*If asked how the script was made, answer truthfully, including any AI help.*

**12d. What is "keyword counting"? Why not just use that?**
It's a simple rule-based scorer with no AI: [answer-heuristics.ts](../../src/lib/answer-heuristics.ts). It adds up points for what an answer *contains*:

| Check | Points |
|---|---|
| Length 25–180 words | 25 (8 if shorter, 16 if longer) |
| Any digit | 12 |
| A result word ("increased", "reduced", "delivered", "%"…) | 13 |
| A situation word ("project", "team", "deadline"…) | 8 |
| At least two "I" words ("I", "my", "built", "designed"…) | 17 |
| Few filler words ("um", "like", "basically"…) | 15 (4 if three or more) |

Capped at 45 if it doesn't read as at least two real sentences. I use it for the free try-it box on the landing page, where calling the AI for anonymous visitors would cost money, and as the baseline in my evaluation.

**The killer example:** it gives my two demo answers the **same score, 65**. The strong one writes its numbers as words, so it gets no digit points; the vague one says "I", "project" and "team" often enough. The AI scorer gave the vague one 43–48 and the strong one far higher.

**The 3.7×:** on my 18 test answers, the AI scorer's strong answers average 84.5 and weak ones 40.7, a gap of 43.7 points. Keyword counting's gap is 11.7. 43.7 ÷ 11.7 ≈ 3.7. *(Limit: I wrote and labelled the 18 answers myself; human raters are next.)*

**13. Why these models? Why two?**
Each job has a different requirement. The interviewer talks, so it's chosen for playing the persona and for speed: it streams with reasoning off, and the first word arrives in about 0.8 s. The scorer has to be consistent, so it runs at temperature 0.1 with fixed JSON output; the same answer scores within about 1 point across runs, and it's also the cheaper model. My evaluation judge comes from a different model family from the interviewer, so no model grades its own family. Every model can be swapped by a setting, and `npm run eval:models` checks each job with one small call before a switch. *(Backup slide: "Which model does which job".)*

**14. Why Supabase and pgvector, not a vector database?**
The job-description search then sits under the same row-level security as everything else. The database filters by the signed-in user, which an external vector store can't do.

**15. What happens if OpenAI is slow or down?**
Every slow step has a time limit: job-text search 3 s, scorer 8 s (raised from 4 s after measuring), late score 3 s. If the reply itself fails, the client checks whether the turn was saved before retrying, so you don't get duplicates.

**16. Why not fine-tune a model?**
There's no labelled dataset of interview answers and scores to fine-tune on, and the rubric changes per round type. Prompting plus code-side decisions is cheaper to change and easier to test.

---

## Security and privacy

**17. Can a candidate trick the interviewer with prompt injection?**
Everything the candidate or a document supplies goes inside fenced blocks, and fake fence markers are neutralised. The model has no tools, so at worst it says something odd. One known gap: the **scorer's** prompt doesn't fence the answer yet, so a candidate could try to talk the scorer into a higher score. It only affects their own practice score.

**18. What personal data do you hold, and where does it go?**
Their answers, resume and job descriptions, in Supabase, readable only by them because of row-level security. Text is sent to OpenAI to generate questions, and the upload screens say so. Users can export their data, and there is an export endpoint.

**19. Could one user see another's data?**
Not through the app. Row-level security is enforced inside Postgres on every table, including the vector search.

---

## Cost and scale

**20. What does it cost to run?**
About a third of a cent for a 5-minute interview, measured from token counts. Across all recorded usage, 46% of input tokens came from OpenAI's cache, saving about 30%. As arithmetic, not a measurement: 1,000 users doing 5 such interviews a week is about $15 a week.

**21. Would it scale?**
Not yet as-is. The rate limiter is in-process, so it isn't shared across server instances, and there's no spending cap. Both are known and listed. Nothing has been load-tested, so I wouldn't claim it scales.

**22. Why is the wait about 5 seconds?**
Almost all of it is the scorer, about 3.9 s, by design, because scoring before the next question is the point of the product. Questions that don't need scoring, like the opening, take about 1.4 s.

---

## The product

**⚠ 22b. Your study is about whiteboard coding interviews. Does it apply here?**
Partly, and I don't stretch it. It shows that being observed adds stress and lowers performance when solving interview problems. That's the reason privacy matters in practice. It doesn't test ConvoTrainer, and it doesn't cover every interview type. Whether practising with ConvoTrainer improves real interviews needs a user study, which is the first item on my "not shown yet" list.

**22c. Isn't an AI interviewer still a kind of "being watched"?**
It's private: there's no person and no peer, and each user's data is readable only by them. They can export it, and delete their sessions, resumes and job descriptions. Whether students actually *feel* less judged with it is something only a user study can show; I haven't claimed it.

**22d. Was this your idea?**
No. The project was proposed by my supervisor, Mr. Oh Hong Lye, and I chose it because it matched my own experience of preparing for interviews. The design, the build and the evaluation are my work.

**22e. Why demo a behavioural round, if this is for CS students?**
Every software hiring loop includes a behavioural interview, and this job description lists one. Students already have plenty of coding practice tools, like LeetCode, but very little that gives feedback on behavioural answers, which is where vague answers cost the most. It's also where my scoring is strongest. The technical round exists, with a code editor, but code isn't executed, and coding answers are the scorer's weakest area, so I'd rather be upfront about that than demo it.

**22f. Where does "about half as well" come from?**
My report's reference [9]: Behroozi et al., ESEC/FSE 2020, a randomised study of 48 computer science students. "Half as well" is the lead researcher's own summary in NC State's press release; the stress finding is from the paper itself. Sources are listed in `evidence/sources.md`.

**23. How is this different from just using ChatGPT?**
ChatGPT doesn't score each answer against a rubric, doesn't change its questioning from that score in a consistent, testable way, and doesn't track progress per round type. Those three are the product.

**24. Why was the demo history seeded?**
Building five weeks of history live would take hours and real spend. I said it was seeded, and none of its numbers are presented as results. The interview itself was live.

**25. What would you do differently?**
Get human ratings of the scorer much earlier, and measure timings from the start. The original 4 s scoring limit was set before I had real timings, and turned out to be too tight.

**26. Does voice mode work?**
Yes, it's the main mode, and it's what I demoed. Azure handles speech-to-text and the interviewer's voice, and the live panel shows speaking pace in words per minute. Text mode is there for when a microphone isn't practical. *(The accent clips in `docs/artifacts/voice-audition/` are on the laptop if they ask to hear it.)*
