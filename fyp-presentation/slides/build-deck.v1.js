// Builds ConvoTrainer-FYP-Presentation.pptx.
// Run:  NODE_PATH=<dir with pptxgenjs> node build-deck.js
// Every number comes from fyp-presentation/evidence/numbers.json, which
// records where each one was measured. Edit that file, not this one.

const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const N = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence/numbers.json"), "utf8"));
const SHOT = (f) => path.join(ROOT, "assets/screenshots", f);

const C = {
  navy: "0E1A3A", blue: "2563EB", ink: "0F172A", body: "475569", muted: "64748B",
  line: "E2E8F0", panel: "F8FAFC", white: "FFFFFF", green: "15803D", amber: "B45309",
  modelFill: "EDE9FE", modelLine: "7C3AED", modelText: "4C1D95",
  codeFill: "CCFBF1", codeLine: "0D9488", codeText: "134E4A",
  lightBlue: "DBEAFE",
  bg: "F4F6FA", rose: "BE123C", roseSoft: "FDA4AF", roseTint: "FFF1F2", soft: "93C5FD",
};
const SERIF = "Georgia", MONO = "Courier New";
const FONT = "Arial";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "ConvoTrainer: adaptive interview practice";
pres.author = "Tan Yi Xiang Dylan";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

const W = 13.333, M = 0.6;

// Animation tags. Shapes added while a tag is set get it as their name;
// slides/animate.py turns the tags into a build sequence that plays on slide entry.
// "a-03" = the third step; a "-w" suffix wipes in from the left instead of fading.
let CUR = null;
const tag = (n) => { CUR = n; };
function animate(s) {
  const inject = (o) => (CUR ? Object.assign({}, o, { objectName: CUR }) : o);
  const sh = s.addShape.bind(s), tx = s.addText.bind(s), im = s.addImage.bind(s);
  s.addShape = (k, o) => sh(k, inject(o));
  s.addText = (t, o) => tx(t, inject(o));
  s.addImage = (o) => im(inject(o));
  return s;
}


// Speaker notes come from scripts/speaker-script.md (the "> " lines under "## Slide N").
const SCRIPT = fs.readFileSync(path.join(ROOT, "scripts/speaker-script.md"), "utf8");
function notes(slide, n) {
  const block = SCRIPT.split(/\n## Slide /).find((b) => b.startsWith(n + ":"));
  if (!block) return;
  const body = block.split("\n---")[0].split("\n");
  const point = body[0].replace(/^\d+:\s*/, "").replace(/\s*·.*$/, "");
  const cues = body.filter((l) => l.startsWith("- ") || l.startsWith("**→")).map((l) => l.replace(/^- /, "\u2022 ").replace(/\*\*/g, ""));
  slide.addNotes(["POINT: " + point, ""].concat(cues).join("\n"));
}


function title(slide, text, opts = {}) {
  slide.addText(text, {
    x: M, y: 0.6, w: W - 2 * M, h: 0.8, fontFace: FONT, fontSize: 30, bold: true,
    color: opts.dark ? C.white : C.navy, margin: 0, valign: "top", isTextBox: true,
  });
}
// Where we are in the talk: a small label above every headline.
const SECTION = {
  2: "THE PROBLEM", 3: "THE PROBLEM", 4: "THE GAP", 5: "THE SOLUTION", 6: "HOW IT\u2019S BUILT",
  7: "HARD PROBLEM 1  \u00B7  RELIABLE FOLLOW-UPS", 8: "HARD PROBLEM 1  \u00B7  RELIABLE FOLLOW-UPS",
  9: "HARD PROBLEM 2  \u00B7  COST", 10: "HARD PROBLEM 3  \u00B7  CAN THE SCORES BE TRUSTED?", 11: "CONCLUSION",
};
function num(slide, n, dark) {
  slide.addText(String(n), { x: W - 1.0, y: 7.0, w: 0.5, h: 0.3, fontFace: FONT, fontSize: 10,
    color: dark ? "94A3B8" : C.muted, align: "right", margin: 0, isTextBox: true });
  if (SECTION[n]) slide.addText(SECTION[n], { x: M, y: 0.3, w: 9, h: 0.28, fontFace: FONT, fontSize: 11, bold: true,
    charSpacing: 3, color: dark ? "93C5FD" : n <= 4 ? C.rose : C.blue, margin: 0, valign: "top", isTextBox: true });
}
// A white card with a soft shadow. Cards group things; one navy card per slide marks the hero.
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12,
    fill: { color: o.fill || C.white }, line: { color: o.line || (o.fill && o.fill !== C.white ? o.fill : C.line), width: 0.75 },
    shadow: o.flat ? undefined : { type: "outer", color: "0F172A", opacity: o.fill === C.navy ? 0.25 : 0.08, blur: 16, offset: 4, angle: 90 } });
}
// The "so what" line under a slide's content: one style everywhere.
function takeaway(slide, plain, coloured, color, y) {
  slide.addText([{ text: plain, options: { color: C.ink } }, { text: coloured, options: { color } }],
    { x: M, y, w: W - 2 * M, h: 0.6, fontFace: SERIF, fontSize: 22, margin: 0, valign: "middle", isTextBox: true });
}
function caps(slide, t, x, y, w, color) {
  slide.addText(t, { x, y, w, h: 0.28, fontFace: FONT, fontSize: 11, bold: true, charSpacing: 3, color: color || C.muted,
    margin: 0, valign: "top", isTextBox: true });
}
function source(slide, text) {
  slide.addText(text, { x: M, y: 6.95, w: W - 2.2, h: 0.35, fontFace: FONT, fontSize: 10,
    color: C.muted, margin: 0, valign: "top", isTextBox: true });
}
function text(slide, t, o) {
  slide.addText(t, Object.assign({ fontFace: FONT, fontSize: 15, color: C.body, margin: 0,
    valign: "top", isTextBox: true }, o));
}
function shot(slide, file, x, y, w) {
  const h = w / 1.6; // 2880x1800 captures
  slide.addShape(pres.shapes.RECTANGLE, { x: x - 0.02, y: y - 0.02, w: w + 0.04, h: h + 0.04,
    fill: { color: C.white }, line: { color: C.line, width: 1 },
    shadow: { type: "outer", color: "0F172A", opacity: 0.12, blur: 12, offset: 3, angle: 90 } });
  slide.addImage({ path: SHOT(file), x, y, w, h });
}
function box(slide, label, x, y, w, h, kind, sub, sz = {}) {
  const k = kind === "model" ? [C.modelFill, C.modelLine, C.modelText]
    : kind === "code" ? [C.codeFill, C.codeLine, C.codeText]
    : [C.panel, C.line, C.ink];
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08,
    fill: { color: k[0] }, line: { color: k[1], width: 1.25 } });
  const runs = [{ text: label, options: { bold: true, color: k[2], fontSize: sz.l || 15, breakLine: !!sub, paraSpaceAfter: 3 } }];
  if (sub) runs.push({ text: sub, options: { color: k[2], fontSize: sz.s || 12 } });
  slide.addText(runs, { x: x + 0.1, y, w: w - 0.2, h, fontFace: FONT, align: "center",
    valign: "middle", margin: 0, isTextBox: true });
}
function arrow(slide, x1, y1, x2, y2, color = C.muted) {
  slide.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2),
    w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color, width: 1.5, endArrowType: "triangle" } });
}
function key(slide, x, y) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: y + 0.06, w: 0.22, h: 0.22, rectRadius: 0.04,
    fill: { color: C.modelFill }, line: { color: C.modelLine, width: 1 } });
  text(slide, "AI model", { x: x + 0.3, y, w: 1.1, h: 0.34, fontSize: 12, valign: "middle" });
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 1.45, y: y + 0.06, w: 0.22, h: 0.22, rectRadius: 0.04,
    fill: { color: C.codeFill }, line: { color: C.codeLine, width: 1 } });
  text(slide, "Plain code", { x: x + 1.75, y, w: 1.2, h: 0.34, fontSize: 12, valign: "middle" });
}

// ---------------------------------------------------------------- 1. Cover: the purpose
{
  const s = animate(pres.addSlide()); s.background = { color: C.navy };
  const SERIF = "Georgia", SOFT = "93C5FD", DIM = "94A3B8";
  tag("a-01");
  s.addText([{ text: "A private place to practise interviews,", options: { breakLine: true } }, { text: "with an interviewer that " }, { text: "actually listens.", options: { color: SOFT } }],
    { x: M, y: 1.75, w: 12, h: 1.9, fontFace: SERIF, fontSize: 46, color: C.white, margin: 0, valign: "top", isTextBox: true });
  tag("a-02");
  s.addText([{ text: "Convo", options: { color: C.white } }, { text: "Trainer", options: { color: SOFT } }],
    { x: M, y: 5.0, w: 7, h: 0.8, fontFace: FONT, fontSize: 36, bold: true, margin: 0, isTextBox: true });
  text(s, "Interview practice without the fear of being judged", { x: M, y: 5.8, w: 7.2, h: 0.5, fontSize: 18, color: "CBD5E1" });
  tag("a-03");
  text(s, [{ text: "Tan Yi Xiang Dylan  \u00B7  U2322482F", options: { breakLine: true, color: C.white } },
    { text: "Supervisor: Mr. Oh Hong Lye", options: { breakLine: true } },
    { text: "NTU CCDS  \u00B7  Final Year Project CCDS25-1280", options: {} }],
    { x: 8.2, y: 5.15, w: W - M - 8.2, h: 1.0, fontSize: 12, color: DIM, align: "right", paraSpaceAfter: 3 });
  tag(null);
  notes(s, 1);
}

// ---------------------------------------------------------------- 2. Why I built this (from the report's Motivation section)
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "I chose this project because I\u2019ve lived the problem");
  const lines = [
    "No practice partner\nwhen I needed one.",
    "Practising with friends\nnever felt real.",
    "I held back, worried\nabout being judged.",
  ];
  lines.forEach((t, k) => {
    const x = M + k * 4.1;
    tag("a-0" + (k + 1));
    card(s, x, 1.85, 3.85, 2.45);
    s.addText("\u201C", { x: x + 0.3, y: 1.95, w: 1, h: 0.9, fontFace: SERIF, fontSize: 64, color: C.rose, margin: 0, valign: "top", isTextBox: true });
    text(s, t, { x: x + 0.3, y: 2.75, w: 3.4, h: 1.3, fontFace: SERIF, fontSize: 26, color: C.ink });
  });
  tag("a-04");
  card(s, M, 4.65, W - 2 * M, 1.45, { fill: C.navy });
  text(s, [{ text: "What students need: somewhere " }, { text: "private, with no one judging,", options: { color: C.soft, breakLine: true } },
    { text: "that still behaves like a " }, { text: "real interviewer.", options: { color: C.soft } }],
    { x: M + 0.45, y: 4.65, w: W - 2 * M - 0.9, h: 1.45, fontFace: SERIF, fontSize: 24, color: C.white, valign: "middle" });
  tag(null);
  num(s, 2); notes(s, 2);
}

// ---------------------------------------------------------------- 3. Evidence that being watched hurts
// Behroozi et al., ESEC/FSE 2020 (report ref [9]); "half as well" is the authors' own summary.
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "Being watched makes candidates perform worse");
  tag("a-01");
  // One sentence, one typeface: muted lead-in, the result large, muted close.
  card(s, M, 1.7, 6.0, 3.55, { fill: C.navy });
  const muted = "B8C4D9";
  s.addText([
    { text: "Students who were watched performed", options: { fontSize: 20, color: muted, breakLine: true, paraSpaceAfter: 6 } },
    { text: "about ", options: { fontSize: 50, color: C.white } }, { text: "half", options: { fontSize: 50, color: C.roseSoft, breakLine: true } },
    { text: "as well", options: { fontSize: 50, color: C.white, breakLine: true, paraSpaceAfter: 8 } },
    { text: "as those working in private.", options: { fontSize: 20, color: muted } },
  ], { x: M + 0.5, y: 1.7, w: 5.1, h: 3.55, fontFace: SERIF, margin: 0, valign: "middle", lineSpacingMultiple: 0.95, isTextBox: true });
  tag("a-02");
  // Supporting detail: two facts, same rhythm, centred on the card.
  caps(s, "THE STUDY", 7.25, 2.45, 5, C.muted);
  text(s, [
    { text: "48 computer science students", options: { bold: true, color: C.ink, fontSize: 20, breakLine: true, paraSpaceAfter: 2 } },
    { text: "randomly assigned: watched, or alone", options: { breakLine: true, paraSpaceAfter: 22 } },
    { text: "Significantly more stress", options: { bold: true, color: C.ink, fontSize: 20, breakLine: true, paraSpaceAfter: 2 } },
    { text: "for those who were watched", options: {} },
  ], { x: 7.25, y: 2.85, w: 5.4, h: 2.2, fontSize: 17, color: C.body });
  tag("a-03");
  takeaway(s, "Practice should be private. ", "But alone, nobody pushes back.", C.rose, 5.6);
  tag(null);
  source(s, "M. Behroozi, S. Shirolkar, T. Barik and C. Parnin, \u201CDoes stress impact technical interview performance?\u201D ESEC/FSE 2020.");
  num(s, 3); notes(s, 3);
}

// ---------------------------------------------------------------- 2. The gap
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "Private practice today doesn't talk back");
  const cols = [
    ["Question banks", ["yes", "yes", "no", "no"]],
    ["Mock with a friend", ["no", "no", "yes", "varies"]],
    ["General chatbot", ["yes", "yes", "partly", "no"]],
    ["ConvoTrainer", ["yes", "yes", "yes", "yes"]],
  ];
  const rows = ["Private: no one watching", "Available any time", "Reacts to what you said", "Feedback against a rubric"];
  const x0 = M, rowW = 3.9, colW = 1.95, y0 = 1.6, rh = 0.8;
  cols.forEach(([h], i) => {
    const x = x0 + rowW + i * colW;
    tag(i === 3 ? "a-01" : null);
    if (i === 3) card(s, x + 0.05, y0 - 0.15, colW - 0.1, rh * 5 + 0.25);
    text(s, h, { x, y: y0, w: colW, h: rh, fontSize: 15, bold: true, align: "center", valign: "middle",
      color: i === 3 ? C.blue : C.ink });
  });
  rows.forEach((r, j) => {
    const y = y0 + rh * (j + 1);
    tag(null);
    s.addShape(pres.shapes.LINE, { x: x0, y, w: rowW + colW * 4, h: 0, line: { color: C.line, width: 1 } });
    text(s, r, { x: x0, y, w: rowW - 0.2, h: rh, fontSize: 16, color: C.ink, valign: "middle" });
    cols.forEach(([, v], i) => {
      const val = v[j];
      tag(i === 3 ? "a-01" : null);
      const glyph = val === "yes" ? "✓" : val === "no" ? "✗" : val;
      const color = val === "yes" ? C.green : val === "no" ? "94A3B8" : C.amber;
      text(s, glyph, { x: x0 + rowW + i * colW, y, w: colW, h: rh, align: "center", valign: "middle",
        fontSize: val.length > 3 ? 14 : 24, bold: true, color });
    });
  });
  tag("a-02");
  takeaway(s, "Missing: practice that is private, ", "and still pushes back on what you say.", C.blue, 5.75);
  tag(null);
  num(s, 4); notes(s, 4);
}

// ---------------------------------------------------------------- 3. The loop
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "ConvoTrainer: every answer changes the next question");
  key(s, M, 1.45);
  const y = 2.1, h = 1.45, w = 2.1, g = 0.37;
  const steps = [
    ["You answer", "text or voice", null],
    ["Scored", "against the round\u2019s rubric", "model"],
    ["Strategy picked", "probe, push harder, or move on", "code"],
    ["Steering note", "added privately to the prompt", "code"],
    ["Next question", "in the interviewer\u2019s own words", "model"],
  ];
  steps.forEach(([a, b, k], i) => {
    const x = M + i * (w + g);
    tag("a-" + String(2 * i + 1).padStart(2, "0"));
    box(s, a, x, y, w, h, k, b, { l: 16, s: 13 });
    tag("a-" + String(2 * i + 2).padStart(2, "0"));
    if (i < steps.length - 1) arrow(s, x + w + 0.04, y + h / 2, x + w + g - 0.04, y + h / 2);
  });
  // return path
  tag("a-10");
  const xl = M + w / 2, xr = M + 4 * (w + g) + w / 2, yb = y + h + 0.5;
  s.addShape(pres.shapes.LINE, { x: xr, y: y + h, w: 0.001, h: 0.5, line: { color: C.muted, width: 1.5 } });
  s.addShape(pres.shapes.LINE, { x: xl, y: yb, w: xr - xl, h: 0.001, line: { color: C.muted, width: 1.5 } });
  arrow(s, xl, yb, xl, y + h + 0.04);
  text(s, "every turn, in about five seconds", { x: xl, y: yb + 0.1, w: xr - xl, h: 0.35, fontSize: 14,
    color: C.muted, align: "center" });
  tag("a-11");
  card(s, M, 4.8, W - 2 * M, 1.35, { fill: C.navy });
  caps(s, "IN THE DEMO, WATCH FOR LINES LIKE", M + 0.4, 4.98, 8, C.soft);
  s.addText([{ text: "\u201CYou said you " }, { text: "\u2018helped with the testing\u2019", options: { color: C.soft } }, { text: "\u2026 I\u2019m not convinced yet.\u201D" }],
    { x: M + 0.4, y: 5.28, w: W - 2 * M - 0.8, h: 0.7, fontFace: SERIF, fontSize: 24, color: C.white, margin: 0, valign: "middle", isTextBox: true });
  tag(null);
  num(s, 5); notes(s, 5);
}

// ---------------------------------------------------------------- 4. Architecture
// Each part says its role, and each fact sits under the part it is about.
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "The server owns every decision and every secret");
  const c1 = M, w1 = 3.3, c2 = 4.45, w2 = 3.55, c3 = 8.55, w3 = W - M - 8.55;
  tag("a-01");
  box(s, "Browser", c1, 2.55, w1, 1.4, null, "shows the interview, records voice", { l: 17, s: 14 });
  tag("a-02");
  arrow(s, c1 + w1 + 0.06, 3.25, c2 - 0.06, 3.25);
  tag("a-03");
  box(s, "My server", c2, 1.8, w2, 2.9, "code", "scores each answer, picks the next move, builds the prompt", { l: 18, s: 14 });
  tag("a-04");
  [2.25, 3.25, 4.25].forEach((yy) => arrow(s, c2 + w2 + 0.06, 3.25, c3 - 0.06, yy));
  tag("a-05");
  box(s, "OpenAI", c3, 1.8, w3, 0.9, "model", "writes questions, judges answers", { l: 15, s: 13 });
  box(s, "Database", c3, 2.8, w3, 0.9, null, "everything you practise", { l: 15, s: 13 });
  box(s, "Azure Speech", c3, 3.8, w3, 0.9, null, "voice in and out", { l: 15, s: 13 });
  const facts = [
    [c1, w1, "No keys in the browser", "Voice gets a short-lived token."],
    [c2, w2, "Saved all or nothing", "Answer, reply and score together."],
    [c3, w3, "Each user sees only their data", "Enforced inside the database."],
  ];
  facts.forEach(([x, w, h, b], i) => {
    tag("a-0" + (6 + i));
    card(s, x, 5.15, w, 1.0);
    text(s, [{ text: h, options: { bold: true, color: C.ink, breakLine: true } }, { text: b, options: {} }],
      { x: x + 0.25, y: 5.15, w: w - 0.5, h: 1.0, fontSize: 14, valign: "middle", paraSpaceAfter: 3 });
  });
  tag(null);
  num(s, 6); notes(s, 6);
}

// ---------------------------------------------------------------- 6. Model judges, code decides
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "The model judges; my code decides");
  // The real report from the 2 Dec rehearsal: the model's judgement above, code's flags below.
  const pad = 0.2, top = 1.55, iw = 8.2, ih = iw / 2.81;
  tag("a-01");
  card(s, M, top, iw + 2 * pad, ih + 2 * pad);
  s.addImage({ path: SHOT("flagged-phrases.png"), x: M + pad, y: top + pad, w: iw, h: ih });
  const lx = M + iw + 2 * pad + 0.3, lw = W - M - lx, total = ih + 2 * pad, gap = 0.2, lh = (total - gap) / 2;
  const lab = (y, fill, ln, tc, head, body) => {
    card(s, lx, y, lw, lh);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx + 0.3, y: y + 0.34, w: 0.22, h: 0.22, rectRadius: 0.04, fill: { color: fill }, line: { color: ln, width: 1 } });
    text(s, [{ text: head, options: { bold: true, color: tc, breakLine: true, paraSpaceAfter: 4 } }, { text: body, options: {} }],
      { x: lx + 0.65, y: y + 0.27, w: lw - 0.85, h: lh - 0.4, fontSize: 15 });
  };
  tag("a-02");
  lab(top, C.modelFill, C.modelLine, C.modelText, "AI model", "Top: judges the answer against the rubric.");
  tag("a-03");
  lab(top + lh + gap, C.codeFill, C.codeLine, C.codeText, "My code", "Bottom: finds the vague phrases, and picks the next question.");
  tag("a-04");
  takeaway(s, "Code finds the exact words to quote back, ", "so the model doesn\u2019t have to guess.", C.blue, 5.35);
  tag(null);
  num(s, 7); notes(s, 7);
}

// ---------------------------------------------------------------- 6b. Personas: a simple callout
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "Personas change how she asks, never how you\u2019re scored");
  [["STRICTNESS", "How good an answer must be before she moves on"], ["PACE", "How long her questions are allowed to be"], ["PROBING DEPTH", "How many vague phrases she will chase"]].forEach(([a, b], k) => {
    const x = M + k * 4.1;
    tag("a-0" + (k + 1));
    card(s, x, 1.75, 3.85, 1.85);
    caps(s, a, x + 0.35, 2.05, 3.2, C.blue);
    text(s, b, { x: x + 0.35, y: 2.45, w: 3.2, h: 1.0, fontFace: SERIF, fontSize: 21, color: C.ink });
  });
  tag("a-04");
  card(s, M, 4.0, W - 2 * M, 1.75, { fill: C.navy });
  caps(s, "FAIR BY DESIGN", M + 0.45, 4.3, 6, C.soft);
  s.addText([{ text: "The scorer never sees the persona, so a friendlier interviewer " }, { text: "can\u2019t buy you a better score.", options: { color: C.soft } }],
    { x: M + 0.45, y: 4.65, w: W - 2 * M - 0.9, h: 0.95, fontFace: SERIF, fontSize: 24, color: C.white, margin: 0, valign: "top", isTextBox: true });
  tag(null);
  num(s, 8); notes(s, 8);
}

// ---------------------------------------------------------------- 7. Cost
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "A whole interview costs about a third of a cent");
  tag("a-01");
  card(s, M, 1.7, 5.3, 4.0, { fill: C.navy });
  caps(s, "ONE WHOLE INTERVIEW", M + 0.45, 2.05, 4.5, C.soft);
  text(s, N.cost.demo_interview, { x: M + 0.45, y: 2.4, w: 4.6, h: 1.2, fontSize: 60, bold: true, color: C.white, valign: "middle" });
  text(s, "5 minutes, 3 scored answers, as the report shows it", { x: M + 0.45, y: 3.65, w: 4.5, h: 0.7, fontSize: 16, color: "CBD5E1" });
  tag("a-02");
  text(s, N.cost.cached_share, { x: M + 0.45, y: 4.3, w: 4.5, h: 0.7, fontSize: 34, bold: true, color: C.soft, valign: "middle" });
  text(s, "of input served from cache, about 30% off the bill", { x: M + 0.45, y: 4.95, w: 4.5, h: 0.8, fontSize: 14, color: "CBD5E1" });
  tag("a-03");
  const tech = [
    ["Cached prompt", "Instructions, persona and CV are reused all session."],
    ["Short memory", "Last 6 messages plus a running summary."],
    ["Relevant job text only", "Long postings are searched, not sent whole."],
    ["Right-sized models", "The cheaper model wherever it\u2019s enough."],
  ];
  tech.forEach(([h, b], k) => {
    const x = 6.25 + (k % 2) * 3.27, y = 1.7 + Math.floor(k / 2) * 2.1;
    card(s, x, y, 3.11, 1.9);
    caps(s, "0" + (k + 1), x + 0.3, y + 0.28, 1, C.blue);
    text(s, [{ text: h, options: { bold: true, color: C.ink, breakLine: true, paraSpaceAfter: 6 } }, { text: b, options: {} }],
      { x: x + 0.3, y: y + 0.62, w: 2.55, h: 1.15, fontSize: 15 });
  });
  tag(null);
  source(s, N.cost.source);
  num(s, 9); notes(s, 9);
}

// ---------------------------------------------------------------- 8. Evidence
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "It ranks answers correctly, and the dials work as claimed");
  const stats = [
    [N.scoring.headline, "ROUND TYPES", "ranked strong > middling > weak"],
    [N.scoring.ratio, "VS KEYWORD COUNTING", "wider gap between strong and weak answers"],
    ["5 of 6", "PERSONA DIALS", "behaved as predicted, judged blind"],
  ];
  stats.forEach(([a, k, b], i) => {
    const x = M + i * 4.1;
    tag("a-0" + (i + 1));
    card(s, x, 1.7, 3.85, 2.6);
    caps(s, k, x + 0.35, 2.0, 3.2, C.muted);
    text(s, a, { x: x + 0.35, y: 2.35, w: 3.3, h: 1.15, fontFace: SERIF, fontSize: 54, color: C.blue, valign: "middle" });
    text(s, b, { x: x + 0.35, y: 3.55, w: 3.15, h: 0.65, fontSize: 15 });
  });
  tag("a-04");
  card(s, M, 4.65, W - 2 * M, 0.85, { fill: C.lightBlue, flat: true });
  text(s, [{ text: "Built right, too:  ", options: { bold: true, color: C.navy } },
    { text: `${N.tests.count} automated tests on every change.`, options: { color: C.ink } }],
    { x: M + 0.4, y: 4.65, w: W - 2 * M - 0.8, h: 0.85, fontSize: 16, valign: "middle" });
  tag(null);
  source(s, "Scoring: npm run eval (18 answers \u00D7 5 runs). Personas: npm run eval:persona -- --live (14 settings \u00D7 51). Both re-run 2 Dec 2026; outputs in evidence/.");
  num(s, 10); notes(s, 10);
}

// ---------------------------------------------------------------- 9. Conclusions
// Ends on what is substantiated and what is not, not on "thank you".
{
  const s = animate(pres.addSlide()); s.background = { color: C.navy };
  title(s, "The loop works and is measured; real users are next", { dark: true });
  const col = (x, label, labelColor, items, color) => {
    card(s, x, 1.7, 5.95, 3.1, { fill: "16224A", line: "2B3A66" });
    caps(s, label, x + 0.4, 1.98, 5, labelColor);
    text(s, items.map((t, k) => ({ text: t, options: { breakLine: k < items.length - 1 } })),
      { x: x + 0.4, y: 2.4, w: 5.2, h: 2.4, fontFace: SERIF, fontSize: 19, color, paraSpaceAfter: 14 });
  };
  tag("a-01");
  col(M, "SHOWN", "86EFAC", [
    "An interviewer that listens and pushes back.",
    "Decisions in tested code.",
    "About five seconds and a third of a cent per answer.",
  ], C.white);
  tag("a-02");
  col(6.78, "NOT SHOWN YET", "FCD34D", [
    "That it improves real interviews: no user study yet.",
    "That scores match human interviewers: raters next.",
    "Strong scoring of coding answers.",
  ], "CBD5E1");
  tag("a-03");
  s.addText([{ text: "Private practice, with an interviewer that listens, pushes back, and tells you why. ", options: { color: C.white } },
    { text: "Built, tested and measured.", options: { color: C.soft } }],
    { x: M, y: 5.35, w: W - 2 * M, h: 1.35, fontFace: SERIF, fontSize: 22, margin: 0, valign: "top", isTextBox: true });
  tag(null);
  num(s, 11, true); notes(s, 11);
}

// ---------------------------------------------------------------- Backups
// ---------------------------------------------------------------- 5. One turn
{
  const s = animate(pres.addSlide()); s.background = { color: C.bg };
  title(s, "Backup: one turn, with a time limit on every slow step");
  const T = N.latency;
  const x0 = 2.9, scale = 0.95; // inches per second
  const y0 = 1.85, rh = 0.62;
  const rows = [
    ["Find job-description excerpts", 0, T.retrieval_s, "code", `${T.retrieval_s} s  (limit 3 s)`],
    ["Score the answer", T.retrieval_s, T.scorer_s, "model", `${T.scorer_s} s typical  (limit ${T.limit_s} s)`],
    ["Pick strategy, write note", T.retrieval_s + T.scorer_s, 0.06, "code", "milliseconds"],
    ["First word of the reply", T.retrieval_s + T.scorer_s + 0.06, T.ttft_s, "model", `${T.ttft_s} s`],
  ];
  rows.forEach(([label, start, dur, kind, cap], i) => {
    const y = y0 + i * (rh + 0.18);
    tag("a-0" + (i + 1));
    text(s, label, { x: M, y, w: 2.2, h: rh, fontSize: 14, color: C.ink, valign: "middle" });
    const k = kind === "model" ? [C.modelFill, C.modelLine] : [C.codeFill, C.codeLine];
    tag("a-0" + (i + 1) + "-w");
    s.addShape(pres.shapes.RECTANGLE, { x: x0 + start * scale, y: y + 0.08, w: Math.max(dur * scale, 0.06),
      h: rh - 0.16, fill: { color: k[0] }, line: { color: k[1], width: 1 } });
    tag("a-0" + (i + 1));
    const capX = i === 1 ? x0 + (start + dur) * scale + 0.12 : x0 + (start + dur) * scale + 0.12;
    text(s, cap, { x: capX, y, w: 2.6, h: rh, fontSize: 13, valign: "middle" });
  });
  // limit marker for scorer
  tag("a-02");
  const lx = x0 + (T.retrieval_s + T.limit_s) * scale;
  s.addShape(pres.shapes.LINE, { x: lx, y: y0 + rh + 0.12, w: 0.001, h: rh + 0.1,
    line: { color: C.amber, width: 1.5, dashType: "dash" } });
  // axis
  tag(null);
  const ya = y0 + 4 * (rh + 0.18) + 0.05;
  s.addShape(pres.shapes.LINE, { x: x0, y: ya, w: 9 * scale, h: 0.001, line: { color: C.line, width: 1 } });
  for (let t = 0; t <= 9; t++) text(s, `${t} s`, { x: x0 + t * scale - 0.3, y: ya + 0.05, w: 0.6, h: 0.3,
    fontSize: 11, color: C.muted, align: "center" });
  // one number, no boxes
  tag(null);
  key(s, 9.75, 1.3);
  tag("a-05");
  text(s, `${T.blocking_median_s} s`, { x: M, y: 5.6, w: 2.2, h: 0.9, fontSize: 44, bold: true, color: C.navy, valign: "middle" });
  text(s, `median wait for the first word after a scored answer (${T.n_scored} rehearsal turns, worst ${T.worst_s} s). The wait ends as soon as the score arrives.`,
    { x: M + 2.4, y: 5.6, w: 8.5, h: 0.9, fontSize: 15, valign: "middle" });
  tag(null);
  source(s, `Server timing log from rehearsal interviews on ${N.date}.`);
}

{
  const s = pres.addSlide(); s.background = { color: C.bg };
  title(s, "Backup: scoring accuracy by round type");
  const r = N.scoring.by_round;
  s.addChart(pres.charts.BAR, [{ name: "In band", labels: r.map((x) => x[0]), values: r.map((x) => x[1]) }], {
    x: M, y: 1.5, w: 7.6, h: 4.9, barDir: "bar", chartColors: [C.blue],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '0"%"', dataLabelFontSize: 13, dataLabelColor: C.ink, dataLabelFontFace: FONT,
    catAxisLabelColor: C.body, catAxisLabelFontSize: 13, catAxisLabelFontFace: FONT, catAxisOrientation: "maxMin",
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 110, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
  });
  text(s, N.scoring.backup_note, { x: 8.6, y: 1.6, w: 4.13, h: 4.8, fontSize: 14 });
  source(s, N.scoring.source);
}
{
  const s = pres.addSlide(); s.background = { color: C.bg };
  title(s, "Backup: does each persona dial change the interview?");
  const rows = [[
    { text: "Dial moved 2 → 9", options: { bold: true, color: C.white, fill: { color: C.navy } } },
    { text: "Measured on", options: { bold: true, color: C.white, fill: { color: C.navy } } },
    { text: "Effect (1–10 scale)", options: { bold: true, color: C.white, fill: { color: C.navy } } },
    { text: "95% interval", options: { bold: true, color: C.white, fill: { color: C.navy } } },
    { text: "As predicted?", options: { bold: true, color: C.white, fill: { color: C.navy } } },
  ]].concat(N.persona.rows.map((r) => r.map((c) => ({ text: String(c) }))));
  s.addTable(rows, { x: M, y: 1.55, w: W - 2 * M, colW: [2.0, 2.4, 2.5, 1.8, 3.43], fontFace: FONT, fontSize: 14,
    color: C.ink, border: { type: "solid", color: C.line, pt: 1 }, rowH: 0.5, valign: "middle" });
  source(s, N.persona.source);
}

{
  const s = pres.addSlide(); s.background = { color: C.bg };
  title(s, "Backup: which model does which job, and why");
  const H = (t) => ({ text: t, options: { bold: true, color: C.white, fill: { color: C.navy } } });
  const rows = [[H("Job"), H("Model"), H("Why this one"), H("How it was checked")]].concat([
    ["Interviewer (talks)", "gpt-5.6-luna, reasoning off", "Plays the persona well; streams, so the first word arrives in about 0.8 s", "Persona eval: 5 of 6 dials as predicted"],
    ["Scorer", "gpt-6-luna, temperature 0.1, fixed JSON", "Same answer, same score (average spread 1.15 points); the cheaper of the two", "Scoring eval: 18 answers \u00D7 5 runs"],
    ["Coach (stronger answer)", "gpt-5.6-luna, low reasoning", "Read word for word, so it may plan before writing", "Coach eval"],
    ["Summary, job-text tidy-up", "gpt-6-luna", "Compression and extraction; cheap", "Spot-checked against known facts"],
    ["Job-description search", "text-embedding-3-small", "Every stored vector depends on it, so it is fixed", "\u2014"],
    ["Evaluation judge", "gpt-6-luna", "A different family from the interviewer: no model grades its own family", "\u2014"],
    ["Voice", "Azure Speech", "Speech-to-text and text-to-speech; key stays on the server", "\u2014"],
  ].map((r) => r.map((c) => ({ text: c }))));
  s.addTable(rows, { x: M, y: 1.45, w: W - 2 * M, colW: [2.3, 2.75, 4.48, 2.6], fontFace: FONT, fontSize: 12,
    color: C.ink, border: { type: "solid", color: C.line, pt: 1 }, valign: "middle", rowH: 0.56 });
  source(s, "Defaults in src/lib/models.ts; every model can be overridden by setting, and npm run eval:models checks each job with one small call before a switch.");
}

pres.writeFile({ fileName: path.join(__dirname, "ConvoTrainer-FYP-Presentation.pptx") })
  .then((f) => console.log("wrote", f));
