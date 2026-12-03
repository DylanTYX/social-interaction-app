# Demo runbook (9 minutes)

**On stage, use the 10 steps on [cue-card.pdf](cue-card.pdf).** This page is the reference behind them: the checklist, the waits, and what to do when something breaks. Read it while rehearsing, not during the talk.

The demo runs in **voice mode**, the app's main mode. The scoring waits below were measured on 2 December in text mode; **voice adds the time to speak each answer and to hear each question, so time one full voice rehearsal in a similar room.** Answers to paste are in [../assets/demo-account/demo-answers.md](../assets/demo-account/demo-answers.md).

## The day before

0. **Update Rachel's settings once (2 minutes).** Sidebar → **Personas** → **Rachel Lim** → set **Probing depth 7** and **Curveballs 4** → Save. Her other dials stay: strictness 9, warmth 2, pace 5, pushback 9, Bar Raiser. This makes her quote two of your phrases (not four) and never swap the pushback for a surprise twist.
1. **Re-seed the demo account so the history is recent.** Run `npm run seed:demo -- --confirm`.
   - It replaces the account's sessions, including old rehearsals.
   - It keeps the job descriptions, the uploaded resume and the Rachel Lim persona.
2. **Run one full rehearsal** with the runbook below and a stopwatch. That leaves one **real** completed report on the account, which is fallback 2.
3. **Record your screen during that rehearsal** (Cmd+Shift+5). Save it as `fyp-presentation/assets/demo-recording.mov`. That is fallback 3.

## 30 minutes before

| Check | How |
|---|---|
| Node 22 | `nvm use 22` |
| App running in production mode | `npm run build && npm start`, then open `http://localhost:3000` |
| Scoring limit set | `.env.local` contains `STEER_DEADLINE_MS=8000` (set 2 Dec) |
| OpenAI working | `npm run eval:models`: all 7 lines say `ok`. Costs under $0.01 |
| Signed in as `demo@convotrainer.dev` | Dashboard shows "Welcome back, Alex" |
| Browser | Chrome, zoom 110–125%, window at least 1280 px wide so the coaching panel shows. Bookmarks bar hidden |
| Prepared answers | `demo-answers.md` open on a second screen or printed, to read aloud |
| Microphone | Room mic tested in Chrome; mic permission allowed for `localhost:3000`; laptop volume up so the room hears the interviewer |
| Laptop | On mains power, notifications off (Do Not Disturb), other apps closed |
| Network | Venue Wi-Fi tested, **phone hotspot ready** |

Start the demo on the **Dashboard**.

---

## The run

| Clock | Do | Say (roughly) | Expect |
|---|---|---|---|
| **0:00** | Dashboard | "Meet Alex, a final-year student with an interview at Northwind Pay next week. His history here is **seeded**, not real usage; I'll come back to it at the end." | — |
| **0:20** | **New interview** → **Voice interview** → paste the role brief | "Voice is the main way to practise, so I'll do this live, out loud." | — |
| **0:40** | Switch on **Job description** → *Northwind Pay*. Switch on **Resume** → *Alex Tan · Resume* | "The interviewer reads the real job posting and Alex's CV, so the questions are about what's actually on them." | — |
| **1:00** | **Continue** → Rounds: **Behavioural**, Length fully left | "Every software hiring loop has a behavioural round, including this job's. Coding practice is everywhere; behavioural practice isn't, and that's where vague answers hurt most. There's a technical round with a code editor too." | — |
| **1:30** | **Continue** → click **Rachel Lim** | "This is Rachel, the interviewer. She's strict and digs into vague answers. Her dials change how she asks; later I'll show you the same answer with a gentler interviewer." | — |
| **1:55** | **Continue** → **Start interview** → allow the mic | — | Rachel **speaks** the opening question ("tell me about yourself") |
| **2:20** | Read **Answer 1** aloud, then stop talking | "I'll read prepared answers so it's repeatable. Everything the interviewer does is live." | Sends after **4 s of silence** (countdown shows). Reply starts about 5 s later, spoken aloud |
| **3:00** | While waiting, then when she replies | "One model is scoring my answer, and my code is deciding what to do with the score." → "Notice she didn't just move on. She pushed back and asked what I personally did. I'll show how on slide 7. On the right, the score is low, and because I spoke, it shows my speaking pace." | In rehearsal she quoted "helped with the testing" back. Live wording varies; the pushback is the point |
| **4:00** | Read **Answer 2** aloud, then stop talking | "Same story, now with what I did, the numbers and what I'd change." | A harder follow-up, spoken |
| **5:00** | **End interview** | — | Report in **3–4 s** |
| **5:15** | Type a prediction (70) → **Reveal my score** | "It asks you to predict first. The gap between how it felt and how it went is a useful skill." | — |
| **5:40** | Point at the cost line at the top | "That's what this interview just cost, from the token counts OpenAI returned." | Rehearsal cost: about $0.003 |
| **6:10** | Scroll to the transcript | "Per answer: what worked, what didn't, and the exact phrases that cost points. No model writes this page; it's built from the scores saved during the interview." | Vague answer low, specific answer high (rehearsal: 43% → 88%) |
| **7:00** | *(Optional, only if ahead)* Under Answer 1: **See a stronger answer** | "One model call. It restructures my own answer, using only facts I gave." | About 12 s to load; keep talking |
| **7:45** | Sidebar → **Analytics** | "Seeded history again. Each round type is tracked separately, and it won't claim a trend until there's enough data." | — |
| **8:30** | Back to the slides (**slide 6**) | "That's the product. Here's what was happening underneath." | — |

## Hard cut points

- **At 5:00,** if Answer 2's reply hasn't arrived: wait at most 15 s more, then end the interview.
- **Skip the coach step** ("See a stronger answer") unless you're ahead of time.
- **At 8:30,** wherever you are: go back to the slides.

## If something goes wrong

| What happens | What to do and say |
|---|---|
| **The reply doesn't quote your exact words** | Normal: the wording varies. If she still pushes for specifics, that's the point. Say: *"She worded it differently this time; the flagged phrases are on the report."* Carry on. |
| **Mic fails, or speech-to-text badly mishears you** | End the interview, start a **Text interview** with the same settings (about 30 s), and paste the answers instead. Say: *"The room's mic isn't cooperating, so I'll switch to text; it's the same interviewer and scoring."* |
| Reply slow (more than 15 s) | Keep talking about the time limits. At 30 s, use **Send again** on the error card. The app checks whether the turn was already saved, so nothing is duplicated. |
| OpenAI down or out of credit | Open the **real report from yesterday's rehearsal** (Sessions → newest). It loads from the database with no model calls. Then play the screen recording, labelled "recorded yesterday". |
| Wi-Fi down | Phone hotspot. If that fails, play the recording and use the backup slides. |
| Total failure | Play the recording and narrate it. Say plainly what failed. |

## Don't

- End the interview before at least one scored answer, or the report shows 0%.
- Start answering before the interviewer has finished speaking the opening.
- Pause for more than 3 seconds in the middle of an answer: after 4 seconds of silence it sends.
- Open Settings, devtools or the docs.
- Present any Analytics number as a result. It is seeded.
