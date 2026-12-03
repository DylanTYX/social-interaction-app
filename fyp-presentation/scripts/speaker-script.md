# Speaker cues

Short lines to say on each slide, in the order things appear. Say them in your own words. The full version, as sentences to read, is [read-aloud-script.pdf](read-aloud-script.pdf).

| Part | Time | Running total |
|---|---|---|
| Act 1, the problem: slides 1–4 | 2:15 | 2:15 |
| Act 2, the product: slide 5 + live demo | 9:45 | 12:00 |
| Act 3, how and proof: slides 6–11 | 4:30 | 16:30 |
| Switching to the browser and back | 0:20 | **16:50** |
| Buffer | 3:10 | 20:00 |

---

## Slide 1: the purpose · 0:20

- Hi, I'm Dylan, and this is ConvoTrainer.
- A private place to practise interviews, with an interviewer that actually listens.
- That exchange is a real reply from my app to a vague answer.
- Let me start with why this project mattered to me.

---

## Slide 2: I chose this project because I've lived the problem · 0:40

- My supervisor offered this project. I chose it because I'd lived the problem.
- Most practice partners were other students, with no experience as interviewers.
- Practising with friends never felt real.
- I held back, worried about being judged.
- Students need somewhere private, with no one judging, that still behaves like a real interviewer.

---

## Slide 3: being watched makes candidates perform worse · 0:40

- And it's not just me.
- Students who were watched performed about half as well as those working in private.
- That's a randomised study of 48 computer science students, and the watched group was more stressed too.
- So practice should be private. But alone, nobody pushes back.

---

## Slide 4: private practice today doesn't talk back · 0:35

- A question bank is private, but it never reacts to you.
- A friend reacts, but it isn't private, and they aren't always free.
- A chatbot is private, but it doesn't mark you against a rubric.
- That's the gap I built for.

---

## Slide 5: every answer changes the next question · 0:45

- You answer. The AI scores it against the rubric.
- My code picks one of nine strategies, weakest gap first, and steers the next question.
- Purple is the AI model. Green is my code.
- So the answer you give decides what you're asked next.
- Let me show you.

**→ Switch to the browser for the demo.**

---

## Slide 6: the server holds the decisions and the secrets · 0:50

- Here's what was happening underneath. Everything you saw, I built.
- Browser and server in Next.js, OpenAI for the models, Supabase for data, Azure for voice.
- No keys in the browser. Each turn is saved all or nothing. Each user sees only their own data.
- Two models on purpose: one talks, one scores. About five seconds per answer.

---

## Slide 7: hard problem 1, the model judges and my code decides · 0:40

- The first hard problem: following up on what you actually said, reliably.
- The top is the AI judging the answer against the rubric.
- The bottom is my code, finding the vague phrases and picking the strategy.
- So code finds the exact words to quote back, and the model doesn't have to guess.

---

## Slide 8: hard problem 2, different interviewers, fair scores · 0:35

- The second hard problem: every interviewer should feel different, but none can change your score.
- Here's the vague answer from the demo, given to two interviewers.
- Rachel is strict and sceptical: she quotes my words and says she's not convinced.
- Isabella is warm and lenient: she thanks me and asks gently.
- Each dial becomes a number and an instruction in my code.
- But the scorer never sees the persona, so a friendlier interviewer can't buy you a better score.

---

## Slide 9: hard problem 3, cost · 0:40

- The third problem: if it's expensive, students won't use it.
- In rehearsal, a whole interview cost about a third of a cent.
- Nearly half the input came from the cache.
- A cached prompt, short memory, only the relevant job text, and the cheaper model where it's enough.

---

## Slide 10: hard problem 4, can the scores be trusted? · 1:00

- The last and hardest: do the scores mean anything?
- In all six round types, it ranks good and bad answers in the right order.
- It separates them about 3.7 times better than counting keywords.
- All six persona dials change the interview as designed, rated by a judge that didn't know the persona. Pace makes questions shorter, 32 words down to 18.

---

## Slide 11: a private interviewer that listens and pushes back · 0:40

- A private interviewer that listens and pushes back.
- It works live, it ranks answers correctly, and it costs about a third of a cent.
- Next is a study with real students, and human raters checking the scores.
- Thank you. I'm happy to take questions.

---

## If you blank

Read the headline and say what the biggest thing on the slide shows.

## Don't say

- "Users found it useful", "realistic", "accurate", "scalable". None of these was measured.
- That it builds confidence or reduces anxiety, as a result. That's what it's *for*, not something measured.
- That the study proves ConvoTrainer helps. It shows why privacy matters.
- Any number from the seeded Analytics page as a result.
