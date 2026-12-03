# Presentation brief: the hard rules

Every slide, cue and demo step is checked against this page. If something breaks a rule, the slide changes, not the rule. A rule changes only by editing this file.

Status: **CONFIRMED** (one message with the confidence angle; 9-minute demo and 8 minutes of slides; pitch to open, defence to close).

---

## 1. The objective

Leave the examiners convinced of four things, in this order:

1. **The problem is real.** Students hold back from practising because they fear being judged, yet nothing private today behaves like a real interviewer.
2. **I built a working product that solves it.** They see it live.
3. **I understand the engineering, and can defend it.** I explain the hard problems I solved, not every feature.
4. **I measured it honestly.** I show what is proven, and say plainly what isn't.

This presentation **shows** the work and the end product. It does **not** re-explain the report. Detail lives in the report, the backup slides and the Q&A.

## 2. The audience

FYP examiners (supervisor and second examiner). They are technical, may not have read the report closely, and there is no published rubric. They judge understanding, personal contribution and honesty.

## 3. The one message

> Students need somewhere private to practise interviews, free from the fear of being judged, that still behaves like a real interviewer, so they can build confidence before the real thing. I built one: it listens, pushes back, and tells you why. And I measured how well it works.

If a slide does not support this sentence, it goes to backup or is cut.

## 4. Format: a product pitch with an FYP defence inside it

Three acts. Hard limit 20:00; target about 17:00.

| Act | Purpose | Slides | Time |
|---|---|---|---|
| **1. Problem** | Why this matters: my story, the evidence, the gap | Cover + 3 slides | ~2:15 |
| **2. Product** | What it is, then the live demo | 1 slide + demo | ~9:45 (demo 9:00) |
| **3. Proof** | How it's built, four hard problems solved, what's shown and what isn't | 6 slides | ~4:30 |
| Buffer | Switching screens and the unexpected | — | ~3:00 |

## 5. Content rules

1. **One point per slide, stated as the headline sentence.** One focal element per slide. At most about 30 words of body text.
2. **Present tense only.** No history, no "used to", no before/after, no "after the migration". Past changes belong in the Q&A.
3. **Engineering is framed as hard problems solved:** reliable follow-ups, personas that feel different but score fairly, cost, trustworthy scores.
4. **Personal contribution is said once,** out loud: "Everything you saw, I built."
5. **No formulas, code or model names on main slides.** Plain English. Precision lives in the backups and the Q&A.
6. **Every number is traceable** to `evidence/numbers.json`. Nothing is invented, rounded up or extrapolated.
7. **Honesty:**
   - Seeded data is called seeded.
   - Pasted answers are said to be pasted.
   - No claims of user testing or UAT.
   - Never say "accurate", "realistic", "scalable" or "users found".
   - The talk ends on what it achieves, then a forward-looking "Next" (user study, human raters). Limits are answered honestly in Q&A, not given equal billing on the last slide.
8. **The cited study** (Behroozi et al. 2020) is used only for why privacy matters, never as evidence that ConvoTrainer works.
9. **Out of the talk entirely:** a stand-alone tech-stack or logo slide, AI-assisted authorship, UAT, owners editing their own scores. Naming the technology *on its own component* in the architecture diagram is expected and stays.
10. **Confidence is the aim, not a result.** Say the product is *for* practising without judgement and building confidence. Never say it *does* build confidence or reduce anxiety; no study has measured that.

## 6. Design system ("Conversation")

The deck has one visual idea: **it is about a conversation, so it looks like one.** Quoted speech always appears in chat bubbles, the same way the app shows it.

**Fonts: three, no others.** These are the app's own fonts, installed on the presenting Mac.

| Role | Font | Use |
|---|---|---|
| Display | **Bricolage Grotesque** (Bold, Regular) | Headlines 30 · statements 40–46 · hero numbers 44–64 · quotes and takeaways 22 |
| Text | **Geist** (Regular, Medium, SemiBold) | Body 15–17, labels inside diagrams |
| Mono | **Geist Mono** (Medium) | Section labels (spaced capitals, 11), data captions, sources (9–10) |

**Colours: five plus neutrals, no others.**

| Colour | Hex | Meaning |
|---|---|---|
| Navy | `#0E1A3A` | Headlines, dark grounds, interviewer bubbles |
| Blue | `#2563EB` | The product and solution; candidate bubbles; primary data |
| Sky | `#93C5FD` | Accent on dark grounds |
| Rose | `#E11D48` | The problem act only |
| Violet / Teal | `#6D28D9` / `#0F766E` (tints `#EDE9FE` / `#CCFBF1`) | "AI model" / "my code", and nothing else |
| Neutrals | ground `#F4F6FA`, card `#FFFFFF`, line `#E2E8F0`, body `#475569`, muted `#64748B` | Everything else |

**Components:**
- **Chat bubbles.** Interviewer bubbles are navy with white text (white with navy text on dark slides) and a tail on the left; candidate bubbles are blue with white text and a tail on the right. Speech text is Bricolage.
- **Icons.** Lucide line icons (the app's own set), one colour each, 0.35–0.6", never inside filled circles. **An icon is only allowed when it identifies a thing:** a product, a component, a step, or a variable on a chart. Never on a card that already has a stronger visual, never inside speech, never two icon sets in one table, and no sparkles for "AI". If in doubt, leave it out.
- **Cards.** White, 0.12" corner radius, a soft shadow on the grey ground. At most one navy hero card per slide.
- **Data.** Drawn, not default charts: dot rows for "n of N", rounded proportion bars, comparison bars. Numbers in Bricolage, labels in Geist.

**Layout:**
- 0.6" outer margins and a 0.25" gutter.
- Section label at 0.32", headline at 0.62", content from 1.6".
- One focal element per slide.
- Line breaks are deliberate: break at phrase boundaries, never leave a single word orphaned on a last line, and set large statements with explicit breaks.
- The takeaway line under a slide's content is always Bricolage Regular 22, with the second clause in colour.

**Motion:** simple fades that build each slide in reading order, playing automatically; fade transitions between slides. Motion directs attention and never decorates.

## 7. Presenter rules (I don't memorise well)

1. **The headline is the cue.** If I blank, I read the headline, point at the focal element and say what it shows.
2. **Speaker notes are cues, not prose:** the point plus at most 4 short prompts, in the order things appear.
3. **One printed page** (`scripts/cue-card.pdf`) covers every slide and the 10 demo steps.
4. **Answers in the demo are pasted,** never typed or recalled.

## 8. The demo

- **Run in voice mode,** the app's main mode, reading the prepared answers aloud. Text is the fallback if the microphone fails.
- **A behavioural round,** justified in one line: every hiring loop has one, and coding practice is everywhere but behavioural practice isn't.
- **Told through a person:** "Meet Alex, a final-year student with an interview at Northwind Pay next week."
- **The moment to land:** the interviewer quotes Alex's vague words back. Then the score jumps from vague to specific, then the report and the coach, then progress over time.
- **One spoken line per step.** Show; don't lecture.
- **Hard cut points:** at 5:00 end the interview; at 8:30 return to the slides.
- **Fallbacks:** yesterday's real report, then a screen recording.

## 9. Done means

- Every slide passes sections 5 and 6, and the timing in section 4 holds in a timed rehearsal.
- The deck is opened once in PowerPoint itself to check the fonts and the builds.
- The cue card and speaker notes match the slides exactly.
