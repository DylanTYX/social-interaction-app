# Read-aloud script

Read this as written, or close to it. Each slide's animations play **by themselves** when it opens, so you never click for an animation. You click only where it says **[CLICK]**.

- **[CLICK]** = press → or the clicker once, to go to the next slide.
- **(pause)** = wait a second for the slide to finish building.
- **[SWITCH TO DEMO]** / **[BACK TO SLIDES]** = Cmd+Tab between Chrome and PowerPoint.

About 17 minutes in total: slides ~7, demo ~9.

---

## Slide 1: Cover

*(Let them read it for two seconds.)*

Hi, I'm Dylan, and this is ConvoTrainer: a private place to practise interviews, with an interviewer that actually listens.

That exchange on screen is a real reply from my app, to a deliberately vague answer.

Let me start with why this project mattered to me.

**[CLICK]**

---

## Slide 2: Why I chose it

This project was offered by my supervisor, and I chose it because I've lived the problem.

When I was preparing for interviews, most of my practice partners were other students, with no experience as interviewers. Practising with friends never felt like a real interview. And I held back, because I was worried about being judged.

What students need is somewhere private, with no one judging, that still behaves like a real interviewer, so they can build confidence before the real thing.

**[CLICK]**

---

## Slide 3: Being watched hurts

And it's not just me.

*(pause)*

In a randomised study of 48 computer science students, those who solved an interview problem while being watched performed about half as well as those who worked in private, and they were significantly more stressed.

So practice should be private. But when you practise alone, nobody pushes back.

**[CLICK]**

---

## Slide 4: The gap

Here's what exists today.

A question bank is private and always there, but it never reacts to what you say. A mock with a friend reacts, but it isn't private and your friend isn't always free. A general chatbot is private, but it only partly follows you, and it doesn't mark you against a rubric.

*(pause)*

That's the gap I built for: practice that's private, and still pushes back on what you say.

**[CLICK]**

---

## Slide 5: The loop

This is ConvoTrainer. Every answer changes the next question.

You answer, by voice or text. An AI model scores it against the round's rubric. My code picks one of nine strategies, always going after the weakest gap first, such as challenging what you personally did. It adds a private steering note to the prompt. Then the AI asks the next question in the interviewer's own words. Purple is the AI model; green is my own code.

So the answer you give decides what you're asked next.

Let me show you.

**[SWITCH TO DEMO]**

---

## Demo (about 9 minutes)

*(Dashboard is open.)*

Meet Alex, a final-year student with an interview at Northwind Pay next week. His history here is seeded, not real usage; I'll come back to it at the end.

*(Click **New interview** → **Voice interview**, paste the role brief.)*

Voice is the main way to practise, so I'll do this live, out loud.

*(Switch on the job description and resume.)*

The interviewer reads the real job posting and Alex's CV, so the questions are about what's actually on them.

*(Rounds: **Behavioural**, slider fully left.)*

I'll run a behavioural round. Every software hiring loop has one, including this job's. There's plenty of practice for coding questions, but very little for behavioural ones, and that's where vague answers hurt most. There's a technical round with a code editor too.

*(Pick **Rachel Lim**.)*

This is Rachel, the interviewer. She's strict and digs into vague answers. Her dials change how she asks; later I'll show you the same answer with a gentler interviewer.

*(**Start interview**. Allow the microphone. Rachel speaks the opening question.)*

I'll read prepared answers so it's repeatable. Everything the interviewer does is live. This first one is deliberately vague.

*(Read **Answer 1** aloud. Then stop talking; it sends after four seconds of silence.)*

While she thinks: one model is scoring my answer, and my code is deciding what to do with that score.

*(When she replies:)*

Notice she didn't just move on. She pushed back on my vague answer and asked what I personally did. My code spotted the vague phrases; I'll show how on slide 7. On the right, the score is low, and because I spoke, it also shows my speaking pace.

*(Read **Answer 2** aloud, then stop talking.)*

Same story, but now with what I did, the numbers, and what I'd change.

*(When she replies:)*

A good answer doesn't end it. She raises the bar and asks something harder.

*(Click **End interview**.)*

*(Type 70 as the prediction → **Reveal my score**.)*

It asks you to predict your score first, because noticing the gap between how it felt and how it went is a useful skill.

*(Point at the cost line at the top.)*

That's what this interview just cost, from the token counts OpenAI returned.

*(Scroll to the transcript.)*

For each answer: what worked, what didn't, and the exact phrases that cost points. The vague answer scored low and the specific one scored much higher. No model writes this page; it's built from the scores saved during the interview.

*(Only if you're ahead of time: under Answer 1, click **See a stronger answer**, and keep talking while it loads.)*

This is one model call. It restructures my own answer, and it's told to use only facts I actually gave.

*(Sidebar → **Analytics**.)*

This history is seeded again. Each round type is tracked separately, because each has its own rubric, and it won't claim a trend until there's enough data.

That's the product. Now, here's what was happening underneath.

**[BACK TO SLIDES]**  *(you land on slide 6)*

---

## Slide 6: How it's built

Everything you saw, I built: the interview engine, the scoring, the reports and analytics, and the evaluation tools.

From left to right: the browser, and my server, both in Next.js. Then OpenAI for the models, a Supabase database, and Azure for voice.

The server owns every decision and every secret. There are no keys in the browser. Each answer, reply and score is saved together, all or nothing. And each user can only ever see their own data, enforced inside the database itself.

I use two models on purpose: one that talks, and one that scores consistently. Each answer takes about five seconds.

**[CLICK]**

---

## Slide 7: Hard problem 1, reliable follow-ups

The first hard problem: an AI interviewer has to follow up on what you actually said, reliably.

This is the real report from a rehearsal. The top part is the AI model judging the answer against the rubric. The bottom part is my code, which found the vague phrases and picked the strategy for the next question.

So code finds the exact words to quote back, and the model doesn't have to guess.

**[CLICK]**

---

## Slide 8: Hard problem 2, different interviewers, fair scores

The second hard problem: each interviewer should feel different, but none of them can change your score.

Here's the same vague answer from the demo, given to two different interviewers.

*(pause)*

Rachel is strict and sceptical. She quotes my own words back and says she's not convinced. Isabella is warm and lenient. She thanks me and gently asks me to walk her through it. Each dial becomes a number and an instruction in my code.

But the scorer is the same, and it never sees the persona, so a friendlier interviewer can't buy you a better score.

**[CLICK]**

---

## Slide 9: Hard problem 3, cost

The third problem: if it's expensive, students won't use it.

The report showed what that interview cost. In rehearsal, a whole interview came to about a third of a cent, and nearly half of the input came from OpenAI's cache.

Four things keep it there: a cached prompt, a short memory, sending only the relevant part of the job posting, and using the cheaper model wherever it's enough.

**[CLICK]**

---

## Slide 10: Hard problem 4, can the scores be trusted?

The last problem, and the hardest: how do I know the scores mean anything?

*(pause)*

I wrote answers at three quality levels across all six round types. In every one, the scorer ranks them in the right order.

It also separates good from bad answers about 3.7 times better than counting keywords.

For the personas, a separate model rated the interviewer's questions without knowing which persona wrote them. All six dials change the interview as designed. Strictness makes her more demanding, warmth more supportive, and pace makes her questions shorter, from 32 words to 18.

**[CLICK]**

---

## Slide 11: Summary

So: a private interviewer that listens and pushes back.

It works live, as you saw. It ranks answers correctly in every round type. And it costs about a third of a cent per interview.

Next is a study with real students preparing for interviews, and human raters checking the scores.

Thank you. I'm happy to take questions.

*(Stop. Stay on this slide.)*
