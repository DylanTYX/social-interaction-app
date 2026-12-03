# ConvoTrainer FYP presentation

Everything for the 20-minute presentation and demo. Nothing in here is used by the app.

**Start with [BRIEF.md](BRIEF.md): the confirmed objective and hard rules every slide is built against.**

## Running order (about 16½ minutes of 20)

The story: practising privately *and* well is hard → ConvoTrainer is a private interviewer that listens and pushes back → live demo → how it works, and how I know.

1. **Act 1, the problem: slides 1–4** (2:15). The purpose, why I built it, the evidence that being watched hurts, and the gap in today's tools.
2. **Act 2, the product: slide 5 and the live demo** (9:45). The loop, then the demo on the [cue card](scripts/cue-card.pdf).
3. **Act 3, how and proof: slides 6–11** (4:30). Architecture, the model judges and my code decides, personas, cost, evidence, and what is shown and what isn't yet.
4. **Q&A.** Prepared answers are in [scripts/qa-preparation.md](scripts/qa-preparation.md). The four backup slides come after slide 11: the one-turn timeline, scoring by round type, persona dials, and which model does which job.

## Files

| Path | What it is |
|---|---|
| `slides/ConvoTrainer-FYP-Presentation.pptx` | The deck: 11 slides plus 4 backups. Speaker notes are on every slide |
| `slides/build-deck.js` | Regenerates the deck. Edit numbers in `evidence/numbers.json`, not here |
| `slides/animate.py` | Adds the build animations (slides 2–5) and fade transitions after `build-deck.js` |
| `renders/` | A PDF and images of every slide. Bring the PDF as a fallback |
| `scripts/cue-card.pdf` | **The one page to have with you on the day:** every slide and the 10 demo steps. Print it |
| `scripts/read-aloud-script.pdf` | The full talk as sentences to read, with [CLICK], [SWITCH TO DEMO] and [BACK TO SLIDES] markers (markdown version alongside) |
| `scripts/speaker-script.md` | The same cues per slide, with timings; also in the deck's speaker notes |
| `scripts/demo-runbook.md` | The demo: setup checklist, minute-by-minute run, cut points, fallbacks |
| `scripts/argument-and-defence.md` | Each claim in the talk, why it was built that way, where it's weaker than it looks, and how to phrase it. **Read before the Q&A prep** |
| `scripts/qa-preparation.md` | 26 likely questions with short answers |
| `assets/demo-account/` | The prepared answers, the three job descriptions, and the resume (HTML and PDF) used on the demo account |
| `assets/screenshots/` | Real screenshots from the 2 Dec rehearsals |
| `evidence/` | Every number in the deck, with its source: eval outputs, the server timing log, the cost report |
| `plan.md` | The Phase 1 investigation and plan |

## Rebuilding the deck

```bash
cd fyp-presentation/slides
npm install pptxgenjs@3.12.0 lucide-static@0.556.0 sharp@0.33.5 --prefix /tmp/deck   # once
NODE_PATH=/tmp/deck/node_modules node make-icons.js    # once: renders the icons into assets/icons/
NODE_PATH=/tmp/deck/node_modules node build-deck.js
python3 animate.py ConvoTrainer-FYP-Presentation.pptx
soffice --headless --convert-to pdf --outdir ../renders ConvoTrainer-FYP-Presentation.pptx
```

**Fonts.** The deck uses the app's own fonts, Bricolage Grotesque, Geist and Geist Mono, which are installed on this Mac in `~/Library/Fonts`.
- On this Mac, PowerPoint shows the deck exactly as designed.
- On another computer, either install the same fonts, or in PowerPoint turn on **Preferences → Save → Embed fonts in the file** before copying the deck across. The PDF in `renders/` always looks right.

## Where the numbers come from

| Claim on a slide | Source |
|---|---|
| 1,106 tests | `npm test` on 3 Dec (97 files, all passing) |
| 77.8% band accuracy, separation 43.7 vs 11.7 | `evidence/eval-scoring-2026-12-02.txt` (`npm run eval -- --runs=5`) |
| Persona dial results | `evidence/eval-persona-live-2026-12-03.txt` (`npm run eval:persona -- --live --runs=51`); before/after in `evidence/dial-tuning/` |
| 5.2 s median wait, scorer 3.9 s, first word 0.78 s, score in hand for 9 of 9 replies (8 s limit) | `[turn-timing]` lines in `evidence/server-2026-12-02-steer8s.log` and `evidence/server-2026-12-02.log` |
| About $0.003 per interview | Report page token line, 2 Dec rehearsal |
| 46% cached, about 30% saved | `evidence/cost-report-2026-12-02.txt` |
| Persona dials: all 6 work as designed (5 of 6 pre-written predictions held) | `evidence/eval-persona-live-2026-12-03.txt`; pace length in its "what the follow-ups looked like" section |
| Slide 8 replies (Rachel vs Isabella) | `evidence/dial-tuning/feel-after.md` (`src/eval/run-dial-feel.ts`) |

## Honesty rules for the day

- The Analytics history is **seeded**. Say so, and never quote its numbers as results.
- No user study was run. Don't imply one.
- Answers in the demo are prepared and read aloud. Say so. Everything the interviewer does is live.
