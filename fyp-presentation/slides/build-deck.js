// Builds ConvoTrainer-FYP-Presentation.pptx on the "Conversation" design system (BRIEF.md §6).
// Run:  NODE_PATH=<dir with pptxgenjs> node build-deck.js   (after make-icons.js)
// Every number comes from fyp-presentation/evidence/numbers.json.

const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const N = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence/numbers.json"), "utf8"));
const SHOT = (f) => path.join(ROOT, "assets/screenshots", f);
const ICON = (name, colour) => path.join(ROOT, "assets/icons", `${name}-${colour}.png`);

// ---------------------------------------------------------------- tokens
const C = {
  navy: "0E1A3A", navy2: "16224A", navyLine: "2B3A66", blue: "2563EB", sky: "93C5FD", rose: "E11D48", roseSoft: "FDA4AF",
  violet: "6D28D9", violetTint: "EDE9FE", violetLine: "A78BFA", teal: "0F766E", tealTint: "CCFBF1", tealLine: "5EEAD4",
  green: "15803D", amber: "B45309", amberSoft: "FCD34D",
  bg: "F4F6FA", white: "FFFFFF", line: "E2E8F0", track: "E5EAF2", ink: "0F172A", body: "475569", muted: "64748B", grey: "94A3B8",
  onDark: "CBD5E1", onDarkMuted: "94A3B8",
};
const F = {
  display: "Bricolage Grotesque", text: "Geist", medium: "Geist Medium", semi: "Geist SemiBold", mono: "Geist Mono Medium",
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "ConvoTrainer: adaptive interview practice";
pres.author = "Tan Yi Xiang Dylan";
pres.theme = { headFontFace: F.display, bodyFontFace: F.text };
const W = 13.333, M = 0.6;

// ---------------------------------------------------------------- animation tags (see animate.py)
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
function slide(bg) {
  const s = animate(pres.addSlide());
  s.background = { color: bg || C.bg };
  return s;
}

// ---------------------------------------------------------------- speaker notes from the cue sheet
const SCRIPT = fs.readFileSync(path.join(ROOT, "scripts/speaker-script.md"), "utf8");
function notes(s, n) {
  const block = SCRIPT.split(/\n## Slide /).find((b) => b.startsWith(n + ":"));
  if (!block) return;
  const body = block.split("\n---")[0].split("\n");
  const point = body[0].replace(/^\d+:\s*/, "").replace(/\s*·.*$/, "");
  const cues = body.filter((l) => l.startsWith("- ") || l.startsWith("**→")).map((l) => l.replace(/^- /, "• ").replace(/\*\*/g, ""));
  s.addNotes(["POINT: " + point, ""].concat(cues).join("\n"));
}

// ---------------------------------------------------------------- primitives
function T(s, t, o) {
  s.addText(t, Object.assign({ fontFace: F.text, fontSize: 15, color: C.body, margin: 0, valign: "top", isTextBox: true }, o));
}
function icon(s, name, colour, x, y, size) {
  s.addImage({ path: ICON(name, colour), x, y, w: size, h: size });
}
function card(s, x, y, w, h, o = {}) {
  const fill = o.fill || C.white;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r || 0.12,
    fill: { color: fill }, line: { color: o.line || (fill === C.white ? C.line : fill), width: 0.75 },
    shadow: o.flat ? undefined : { type: "outer", color: "0F172A", opacity: fill === C.navy ? 0.25 : 0.07, blur: 18, offset: 4, angle: 90 } });
}
// Chat bubble: the deck's signature. Interviewer = tail left, candidate = tail right.
function bubble(s, x, y, w, h, who, fill) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.22, fill: { color: fill }, line: { color: fill, width: 0.5 },
    shadow: { type: "outer", color: "0F172A", opacity: 0.18, blur: 16, offset: 4, angle: 90 } });
  const t = 0.3;
  s.addShape(pres.shapes.RIGHT_TRIANGLE, { x: who === "candidate" ? x + w - 0.55 : x + 0.25, y: y + h - 0.02, w: t, h: t,
    flipV: true, flipH: who === "candidate", fill: { color: fill }, line: { color: fill, width: 0.5 } });
}
function kicker(s, t, x, y, colour, w) {
  s.addText(t, { x, y, w: w || 10, h: 0.26, fontFace: F.mono, fontSize: 11, charSpacing: 2, color: colour, margin: 0, valign: "top", isTextBox: true });
}
function headline(s, t, dark) {
  s.addText(t, { x: M, y: 0.62, w: W - 2 * M, h: 0.75, fontFace: F.display, fontSize: 30, bold: true,
    color: dark ? C.white : C.navy, margin: 0, valign: "top", isTextBox: true });
}
function takeaway(s, plain, coloured, colour, y) {
  s.addText([{ text: plain, options: { color: C.ink } }, { text: coloured, options: { color: colour } }],
    { x: M, y, w: W - 2 * M, h: 0.6, fontFace: F.display, fontSize: 22, margin: 0, valign: "middle", isTextBox: true });
}
function source(s, t, dark) {
  t = t.replace(/-/g, "\u2011"); // non-breaking hyphens: the mono font would merge "--" into one dash
  s.addText(t, { x: M, y: 6.98, w: W - 2.2, h: 0.3, fontFace: F.mono, fontSize: 9, color: dark ? C.onDarkMuted : C.muted, margin: 0, valign: "top", isTextBox: true });
}
function arrow(s, x1, y1, x2, y2, colour) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1, line: { color: colour || C.grey, width: 1.5, endArrowType: "triangle" } });
}
// A diagram node: icon, title, one line of role. kind: model | code | plain
function node(s, x, y, w, h, kind, ic, title, sub, o = {}) {
  const k = kind === "model" ? [C.violetTint, C.violetLine, C.violet, "violet"]
    : kind === "code" ? [C.tealTint, C.tealLine, C.teal, "teal"] : [C.white, C.line, C.navy, "navy"];
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: k[0] }, line: { color: k[1], width: 1 },
    shadow: { type: "outer", color: "0F172A", opacity: 0.06, blur: 12, offset: 3, angle: 90 } });
  const is = o.icon || 0.42;
  icon(s, ic, k[3], x + (w - is) / 2, y + (o.iconTop || 0.2), is);
  const runs = [{ text: title, options: { fontFace: F.semi, color: k[2], fontSize: o.t || 15, breakLine: true, paraSpaceAfter: 2 } },
    { text: sub, options: { color: k[2], fontSize: o.s || 12.5, breakLine: !!o.tech, paraSpaceAfter: 6 } }];
  if (o.tech) runs.push({ text: o.tech, options: { fontFace: F.mono, fontSize: 9.5, color: C.muted, charSpacing: 1 } });
  T(s, runs, { x: x + 0.12, y: y + (o.iconTop || 0.2) + is + 0.08, w: w - 0.24, h: h - is - 0.4, align: "center" });
}
function legend(s, x, y) {
  [["AI model", C.violetTint, C.violetLine], ["My code", C.tealTint, C.tealLine]].forEach(([t, f, l], i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + i * 1.55, y: y + 0.05, w: 0.22, h: 0.22, rectRadius: 0.05, fill: { color: f }, line: { color: l, width: 1 } });
    T(s, t, { x: x + i * 1.55 + 0.32, y, w: 1.2, h: 0.32, fontSize: 12, color: C.muted, valign: "middle" });
  });
}
// n of N as a row of dots; hollow ones can carry a small label underneath.
function dots(s, x, y, total, filled, d, gap, colour, hollowLabel) {
  const t = CUR;
  for (let i = 0; i < total; i++) {
    const on = i < filled;
    if (t) CUR = `${t}-s${i + 1}`;
    s.addShape(pres.shapes.OVAL, { x: x + i * (d + gap), y, w: d, h: d,
      fill: { color: on ? colour : C.white }, line: { color: on ? colour : C.grey, width: 1.5, dashType: on ? "solid" : "dash" } });
    if (!on && hollowLabel) T(s, hollowLabel, { x: x + i * (d + gap) - 0.3, y: y + d + 0.04, w: d + 0.6, h: 0.25, fontFace: F.mono, fontSize: 9, color: C.muted, align: "center" });
  }
  CUR = t;
}
function bar(s, x, y, w, h, frac, colour, track) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: { color: track || C.track }, line: { color: track || C.track, width: 0.5 } });
  const t = CUR;
  if (t) { const m = t.match(/^(a-\d\d)(-s\d+)?$/); CUR = m ? m[1] + "-w" + (m[2] || "") : t; }
  if (frac > 0) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: Math.max(w * frac, h), h, rectRadius: h / 2, fill: { color: colour }, line: { color: colour, width: 0.5 } });
  CUR = t;
}

// Section label above every headline, and the slide number.
const SECTION = {
  2: ["THE PROBLEM", C.rose], 3: ["THE PROBLEM", C.rose], 4: ["THE GAP", C.rose], 5: ["THE SOLUTION", C.blue],
  6: ["HOW IT’S BUILT", C.blue], 7: ["HARD PROBLEM 1  ·  RELIABLE FOLLOW-UPS", C.blue], 8: ["HARD PROBLEM 2  ·  DIFFERENT INTERVIEWERS, FAIR SCORES", C.blue],
  9: ["HARD PROBLEM 3  ·  COST", C.blue], 10: ["HARD PROBLEM 4  ·  CAN THE SCORES BE TRUSTED?", C.blue], 11: ["IN SUMMARY", C.sky],
};
function frame(s, n, dark) {
  if (SECTION[n]) kicker(s, SECTION[n][0], M, 0.32, SECTION[n][1]);
  s.addText(String(n), { x: W - 1.0, y: 6.98, w: 0.4, h: 0.3, fontFace: F.mono, fontSize: 9, color: dark ? C.onDarkMuted : C.muted, align: "right", margin: 0, isTextBox: true });
}

// ================================================================ 1. Cover
{
  const s = slide(C.navy);
  tag("a-01");
  kicker(s, "FINAL YEAR PROJECT  ·  CCDS25-1280", M, 0.6, C.sky);
  s.addText([{ text: "A private place to practise interviews,", options: { breakLine: true } }, { text: "with an interviewer that " }, { text: "actually listens.", options: { color: C.sky } }],
    { x: M, y: 1.05, w: W - 2 * M, h: 1.55, fontFace: F.display, fontSize: 42, bold: true, color: C.white, margin: 0, valign: "top", lineSpacingMultiple: 0.95, isTextBox: true });
  tag("a-02");
  bubble(s, 6.45, 3.0, 6.28, 0.78, "candidate", C.blue);
  T(s, "I was involved in a project… I helped with the testing.", { x: 6.72, y: 3.0, w: 5.8, h: 0.78, fontFace: F.display, fontSize: 16, color: C.white, valign: "middle" });
  tag("a-03");
  bubble(s, 3.0, 4.15, 7.7, 0.85, "interviewer", C.white);
  s.addText([{ text: "You said you " }, { text: "‘helped with the testing’", options: { color: C.blue } }, { text: "… I’m not convinced yet." }],
    { x: 3.28, y: 4.15, w: 7.3, h: 0.85, fontFace: F.display, fontSize: 18, color: C.navy, margin: 0, valign: "middle", isTextBox: true });
  tag("a-04");
  s.addText([{ text: "Convo", options: { color: C.white } }, { text: "Trainer", options: { color: C.sky } }],
    { x: M, y: 5.85, w: 6, h: 0.6, fontFace: F.display, fontSize: 30, bold: true, margin: 0, valign: "middle", isTextBox: true });
  T(s, "Interview practice without the fear of being judged", { x: M, y: 6.45, w: 7, h: 0.4, fontSize: 15, color: C.onDark });
  T(s, [{ text: "Tan Yi Xiang Dylan", options: { fontFace: F.semi, color: C.white, fontSize: 17, breakLine: true, paraSpaceAfter: 4 } },
    { text: "U2322482F  ·  Supervisor: Mr. Oh Hong Lye  ·  NTU CCDS", options: { fontSize: 12.5 } }],
    { x: 6.6, y: 5.88, w: W - M - 6.6, h: 0.85, color: C.onDarkMuted, align: "right", valign: "middle" });
  tag(null);
  notes(s, 1);
}

// ================================================================ 2. Why I chose it (report: Motivation)
{
  const s = slide();
  frame(s, 2);
  headline(s, "I chose this project because I’ve lived the problem");
  const said = [
    ["calendar-x", "No partner who knew\nhow to interview."],
    ["users", "Practising with friends\nnever felt real."],
    ["eye", "I held back, worried\nabout being judged."],
  ];
  said.forEach(([ic, t], k) => {
    const x = M + k * 4.1;
    tag("a-0" + (k + 1));
    bubble(s, x, 1.75, 3.85, 2.0, "candidate", C.blue);
    T(s, t, { x: x + 0.3, y: 1.75, w: 3.4, h: 2.0, fontFace: F.display, fontSize: 21, color: C.white, valign: "middle" });
  });
  tag("a-04");
  card(s, M, 4.7, W - 2 * M, 1.4, { fill: C.navy });
  s.addText([{ text: "What students need: somewhere " }, { text: "private, with no one judging,", options: { color: C.sky, breakLine: true } },
    { text: "that still behaves like a " }, { text: "real interviewer.", options: { color: C.sky } }],
    { x: M + 0.5, y: 4.7, w: W - 2 * M - 1.0, h: 1.4, fontFace: F.display, fontSize: 22, color: C.white, margin: 0, valign: "middle", isTextBox: true });
  tag(null);
  notes(s, 2);
}

// ================================================================ 3. Being watched hurts (Behroozi et al., FSE 2020; report ref [9])
{
  const s = slide();
  frame(s, 3);
  headline(s, "Being watched makes candidates perform worse");
  tag("a-01");
  card(s, M, 1.7, 7.5, 3.4);
  kicker(s, "INTERVIEW TASK PERFORMANCE", M + 0.45, 2.0, C.muted);
  const bx = M + 3.0, bw = 4.0;
  icon(s, "eye-off", "blue", M + 0.45, 2.55, 0.4);
  T(s, "Solved in private", { x: M + 1.0, y: 2.55, w: 2.0, h: 0.4, fontFace: F.medium, fontSize: 15, color: C.ink, valign: "middle" });
  bar(s, bx, 2.62, bw, 0.28, 1, C.blue);
  tag("a-02");
  icon(s, "eye", "rose", M + 0.45, 3.45, 0.4);
  T(s, "While watched", { x: M + 1.0, y: 3.45, w: 2.0, h: 0.4, fontFace: F.medium, fontSize: 15, color: C.ink, valign: "middle" });
  bar(s, bx, 3.52, bw, 0.28, 0.5, C.rose);
  tag("a-03");
  s.addText([{ text: "about " }, { text: "half", options: { bold: true } }, { text: " as well" }],
    { x: bx, y: 3.9, w: 3.0, h: 0.45, fontFace: F.display, fontSize: 19, color: C.rose, margin: 0, valign: "middle", isTextBox: true });
  T(s, "Bars show the authors’ own summary, not exact scores.", { x: M + 0.45, y: 4.55, w: 6.6, h: 0.35, fontSize: 12, color: C.muted });
  tag("a-04");
  kicker(s, "THE STUDY", 8.6, 1.95, C.muted);
  [["users", "48 computer science students", "randomly assigned: watched, or alone"], ["zap", "Significantly more stress", "for those who were watched"]].forEach(([ic, a, b], k) => {
    const y = 2.4 + k * 1.2;
    icon(s, ic, "navy", 8.6, y + 0.04, 0.38);
    T(s, [{ text: a, options: { fontFace: F.semi, color: C.ink, fontSize: 17, breakLine: true, paraSpaceAfter: 2 } }, { text: b, options: { fontSize: 14.5 } }],
      { x: 9.15, y, w: 3.6, h: 0.95 });
  });
  tag("a-05");
  takeaway(s, "Practice should be private. ", "But alone, nobody pushes back.", C.rose, 5.55);
  tag(null);
  source(s, "M. Behroozi, S. Shirolkar, T. Barik and C. Parnin, “Does stress impact technical interview performance?” ESEC/FSE 2020.");
  notes(s, 3);
}

// ================================================================ 4. The gap
{
  const s = slide();
  frame(s, 4);
  headline(s, "Private practice today doesn’t talk back");
  const cols = [
    ["book-open", "Question banks", ["yes", "yes", "no", "no"]],
    ["users", "Mock with a friend", ["no", "no", "yes", "varies"]],
    ["bot", "General chatbot", ["yes", "yes", "partly", "no"]],
    ["message-square-text", "ConvoTrainer", ["yes", "yes", "yes", "yes"]],
  ];
  const rows = [["lock", "Private: no one watching"], ["clock", "Available any time"], ["message-circle-reply", "Reacts to what you said"], ["clipboard-check", "Feedback against a rubric"]];
  const x0 = M + 3.85, cw = 2.05, y0 = 1.6, hh = 1.0, rh = 0.78;
  cols.forEach(([ic, h, vals], i) => {
    const x = x0 + i * cw, last = i === 3;
    tag(last ? "a-01" : null);
    if (last) card(s, x + 0.05, y0 - 0.1, cw - 0.1, hh + rh * 4 + 0.25);
    icon(s, ic, last ? "blue" : "muted", x + (cw - 0.4) / 2, y0 + 0.08, 0.4);
    T(s, h, { x, y: y0 + 0.55, w: cw, h: 0.35, fontFace: last ? F.semi : F.medium, fontSize: 14, color: last ? C.blue : C.ink, align: "center" });
    vals.forEach((v, j) => {
      const y = y0 + hh + j * rh;
      const ic2 = v === "yes" ? ["circle-check", "green"] : v === "no" ? ["circle-x", "grey"] : ["circle-dashed", "amber"];
      icon(s, ic2[0], ic2[1], x + (cw - 0.36) / 2, y + (v === "yes" || v === "no" ? 0.21 : 0.1), 0.36);
      if (v !== "yes" && v !== "no") T(s, v, { x, y: y + 0.48, w: cw, h: 0.25, fontFace: F.mono, fontSize: 9.5, color: C.amber, align: "center" });
    });
  });
  tag(null);
  rows.forEach(([ic, t], j) => {
    const y = y0 + hh + j * rh;
    s.addShape(pres.shapes.LINE, { x: M, y, w: x0 + 3 * cw - M, h: 0, line: { color: C.line, width: 1 } });
    T(s, t, { x: M, y, w: 3.6, h: rh, fontFace: F.medium, fontSize: 15, color: C.ink, valign: "middle" });
  });
  tag("a-02");
  takeaway(s, "Missing: practice that is private, ", "and still pushes back on what you say.", C.blue, 5.95);
  tag(null);
  notes(s, 4);
}

// ================================================================ 5. The loop
{
  const s = slide();
  frame(s, 5);
  headline(s, "ConvoTrainer: every answer changes the next question");
  legend(s, M, 1.7);
  const y = 2.2, h = 1.85, w = 2.1, g = 0.37;
  const steps = [
    ["plain", "mic", "You answer", "by voice, or text"],
    ["model", "gauge", "Scored", "against the round’s rubric"],
    ["code", "git-branch", "Strategy picked", "the weakest gap first"],
    ["code", "sticky-note", "Steering note", "added privately to the prompt"],
    ["model", "message-square-text", "Next question", "in the interviewer’s own words"],
  ];
  steps.forEach(([k, ic, a, b], i) => {
    const x = M + i * (w + g);
    tag("a-" + String(2 * i + 1).padStart(2, "0"));
    node(s, x, y, w, h, k, ic, a, b);
    tag("a-" + String(2 * i + 2).padStart(2, "0"));
    if (i < steps.length - 1) arrow(s, x + w + 0.05, y + h / 2, x + w + g - 0.05, y + h / 2);
  });
  tag("a-10");
  const xl = M + w / 2, xr = M + 4 * (w + g) + w / 2, yb = y + h + 0.35;
  s.addShape(pres.shapes.LINE, { x: xr, y: y + h, w: 0.001, h: 0.35, line: { color: C.grey, width: 1.5 } });
  s.addShape(pres.shapes.LINE, { x: xl, y: yb, w: xr - xl, h: 0.001, line: { color: C.grey, width: 1.5 } });
  arrow(s, xl, yb, xl, y + h + 0.05);
  T(s, "EACH ANSWER, IN ABOUT FIVE SECONDS", { x: xl, y: yb + 0.08, w: xr - xl, h: 0.3, fontFace: F.mono, fontSize: 10, color: C.muted, align: "center", charSpacing: 1 });
  // The nine strategies, in the order the code checks them. The one the demo shows is filled.
  tag("a-11");
  kicker(s, "MY CODE PICKS ONE OF 9", M, 4.98, C.teal, 6);
  // Named as in the code (INTERVIEW_STRATEGIES); "Raise the bar" is ACKNOWLEDGE_STRENGTH, which the steering note labels RAISE_THE_BAR.
  const chips = ["Clarify situation", "Drill specificity", "Challenge ownership", "Explore result", "Raise the bar",
    "Probe action", "Assess thinking", "Pivot topic", "Hypothetical twist"];
  const cg = 0.1, cw = (W - 2 * M - 8 * cg) / 9, cyy = 5.32, ch = 0.58;
  chips.forEach((label, i) => {
    CUR = "a-11-s" + i;
    const on = label === "Challenge ownership";
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M + i * (cw + cg), y: cyy, w: cw, h: ch, rectRadius: 0.1,
      fill: { color: on ? C.teal : C.tealTint }, line: { color: on ? C.teal : C.tealLine, width: 1 } });
    T(s, label, { x: M + i * (cw + cg) + 0.06, y: cyy, w: cw - 0.12, h: ch, fontFace: F.medium, fontSize: 10.5, color: on ? C.white : C.teal, align: "center", valign: "middle" });
  });
  tag("a-12");
  takeaway(s, "So the answer you give ", "decides what you\u2019re asked next.", C.blue, 6.12);
  tag(null);
  notes(s, 5);
}

// ================================================================ 6. Architecture: each part says its role; each fact sits under it
{
  const s = slide();
  frame(s, 6);
  headline(s, "The server owns every decision and every secret");
  // Same-height browser and server, centred on the three-box stack; role as title, technology as a small tag.
  const c1 = M, w1 = 3.3, c2 = 4.45, w2 = 3.55, c3 = 8.55, w3 = W - M - 8.55;
  const sy = 1.55, sh = 1.05, sg = 0.12, mid = sy + (3 * sh + 2 * sg) / 2, nh = 2.25, ny = mid - nh / 2;
  tag("a-01");
  node(s, c1, ny, w1, nh, "plain", "monitor", "Browser", "shows the interview, records voice", { icon: 0.48, iconTop: 0.45, t: 17, s: 13.5, tech: "NEXT.JS \u00B7 REACT" });
  tag("a-02");
  arrow(s, c1 + w1 + 0.06, mid, c2 - 0.06, mid);
  tag("a-03");
  node(s, c2, ny, w2, nh, "code", "server", "My server", "scores each answer, picks the next move, builds the prompt", { icon: 0.48, iconTop: 0.45, t: 17, s: 13.5, tech: "NEXT.JS API ROUTES \u00B7 TYPESCRIPT" });
  tag("a-04");
  [0, 1, 2].forEach((i) => arrow(s, c2 + w2 + 0.06, mid, c3 - 0.06, sy + i * (sh + sg) + sh / 2));
  tag("a-05");
  [["model", "cloud", "AI models", "write questions, judge answers", "OPENAI"],
   ["plain", "database", "Database", "everything you practise", "SUPABASE POSTGRES \u00B7 PGVECTOR"],
   ["plain", "audio-lines", "Voice", "speech to text, and back", "AZURE SPEECH"]].forEach(([k, ic, a, b, tech], i) => {
    const y = sy + i * (sh + sg), kk = k === "model" ? [C.violetTint, C.violetLine, C.violet, "violet"] : [C.white, C.line, C.navy, "navy"];
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: c3, y, w: w3, h: sh, rectRadius: 0.12, fill: { color: kk[0] }, line: { color: kk[1], width: 1 },
      shadow: { type: "outer", color: "0F172A", opacity: 0.06, blur: 12, offset: 3, angle: 90 } });
    icon(s, ic, kk[3], c3 + 0.3, y + (sh - 0.42) / 2, 0.42);
    T(s, [{ text: a, options: { fontFace: F.semi, color: kk[2], fontSize: 15, breakLine: true } }, { text: b, options: { color: kk[2], fontSize: 12.5, breakLine: true, paraSpaceAfter: 3 } },
      { text: tech, options: { fontFace: F.mono, fontSize: 9.5, color: C.muted, charSpacing: 1 } }],
      { x: c3 + 0.95, y, w: w3 - 1.1, h: sh, valign: "middle" });
  });
  tag("a-06");
  kicker(s, "WHAT THIS GUARANTEES", M, 5.25, C.muted);
  [[c1, w1, "key-round", "No keys in the browser", "Voice gets a\nshort-lived token."],
   [c2, w2, "layers", "Saved all or nothing", "Answer, reply and score\nare written as one."],
   [c3, w3, "shield-check", "Each user sees only their data", "Enforced inside\nthe database itself."]].forEach(([x, w, ic, h, b], i) => {
    tag("a-0" + (6 + i));
    card(s, x, 5.6, w, 1.1);
    T(s, [{ text: h, options: { fontFace: F.semi, color: C.ink, breakLine: true, paraSpaceAfter: 2 } }, { text: b }], { x: x + 0.3, y: 5.6, w: w - 0.5, h: 1.1, fontSize: 14, valign: "middle" });
  });
  tag(null);
  notes(s, 6);
}

// ================================================================ 7. The model judges; my code decides
{
  const s = slide();
  frame(s, 7);
  headline(s, "The model judges; my code decides");
  const pad = 0.2, top = 1.55, iw = 8.2, ih = iw / 2.81;
  tag("a-01");
  card(s, M, top, iw + 2 * pad, ih + 2 * pad);
  s.addImage({ path: SHOT("flagged-phrases.png"), x: M + pad, y: top + pad, w: iw, h: ih });
  const lx = M + iw + 2 * pad + 0.3, lw = W - M - lx, total = ih + 2 * pad, gap = 0.2, lh = (total - gap) / 2;
  const lab = (y, tint, line, colour, ic, icc, head, body) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx, y, w: lw, h: lh, rectRadius: 0.12, fill: { color: tint }, line: { color: line, width: 1 } });
    T(s, [{ text: head, options: { fontFace: F.semi, color: colour, fontSize: 16, breakLine: true, paraSpaceAfter: 3 } }, { text: body, options: { color: colour } }],
      { x: lx + 0.35, y: y + 0.28, w: lw - 0.6, h: lh - 0.45, fontSize: 14 });
  };
  tag("a-02");
  lab(top, C.violetTint, C.violetLine, C.violet, "sparkles", "violet", "AI model", "Top: judges the answer against the rubric.");
  tag("a-03");
  lab(top + lh + gap, C.tealTint, C.tealLine, C.teal, "code-xml", "teal", "My code", "Bottom: finds the vague phrases and picks the next strategy.");
  tag("a-04");
  takeaway(s, "Code finds the exact words to quote back, ", "so the model doesn’t have to guess.", C.blue, 5.35);
  tag(null);
  notes(s, 7);
}

// ================================================================ 8. Personas: the same vague answer, two interviewers, one score
{
  const s = slide();
  frame(s, 8);
  headline(s, "Same answer. Two interviewers. One scorer.");
  const PC = N.persona_compare;
  tag("a-01");
  bubble(s, 4.3, 1.45, W - M - 4.3, 1.05, "candidate", C.blue);
  T(s, PC.answer, { x: 4.55, y: 1.45, w: W - M - 4.8, h: 1.05, fontFace: F.display, fontSize: 14, color: C.white, valign: "middle" });
  // Rachel's reply, with the phrases she quotes back picked out.
  const quoted = (text) => text.split(/(“[^”]+”)/).filter(Boolean).map((part) =>
    part.startsWith("“") ? { text: part, options: { color: C.blue } } : { text: part });
  const colW = (W - 2 * M - 0.4) / 2;
  // The name leads, in the display face; the dials sit beside it, smaller and muted.
  [["a-02", "Rachel", "STRICT 9 · WARMTH 2 · PUSHBACK 9", quoted(PC.rachel)],
   ["a-03", "Isabella", "STRICT 2 · WARMTH 9 · PUSHBACK 2", [{ text: PC.isabella }]]].forEach(([t, name, dials, runs], k) => {
    const x = M + k * (colW + 0.4);
    tag(t);
    s.addText([{ text: name, options: { fontFace: F.display, fontSize: 18, bold: true, color: C.navy } },
      { text: "     " + dials, options: { fontFace: F.mono, fontSize: 10, color: C.muted, charSpacing: 1 } }],
      { x: x + 0.1, y: 2.84, w: colW - 0.2, h: 0.4, margin: 0, valign: "bottom", isTextBox: true });
    bubble(s, x, 3.3, colW, 1.75, "interviewer", C.white);
    s.addText(runs, { x: x + 0.3, y: 3.3, w: colW - 0.6, h: 1.75, fontFace: F.display, fontSize: 14, color: C.navy, margin: 0, valign: "middle", isTextBox: true });
  });
  tag("a-04");
  card(s, M, 5.55, W - 2 * M, 1.15, { fill: C.navy });
  s.addText([{ text: "The scorer never sees the persona, so a friendlier interviewer " }, { text: "can’t buy you a better score.", options: { color: C.sky } }],
    { x: M + 0.5, y: 5.55, w: W - 2 * M - 1.0, h: 1.15, fontFace: F.display, fontSize: 19, color: C.white, margin: 0, valign: "middle", isTextBox: true });
  tag(null);
  source(s, "Example replies, 3 Dec.");
  notes(s, 8);
}

// ================================================================ 9. Cost
{
  const s = slide();
  frame(s, 9);
  headline(s, "A whole interview costs about a third of a cent");
  tag("a-01");
  card(s, M, 1.7, 5.3, 4.5, { fill: C.navy });
  kicker(s, "ONE WHOLE INTERVIEW", M + 0.45, 2.05, C.sky);
  T(s, N.cost.demo_interview, { x: M + 0.45, y: 2.45, w: 4.6, h: 1.1, fontFace: F.display, fontSize: 60, bold: true, color: C.white, valign: "middle" });
  T(s, "5 minutes, 3 scored answers,\nas the report shows it", { x: M + 0.45, y: 3.6, w: 4.5, h: 0.7, fontSize: 15, color: C.onDark });
  tag("a-02");
  kicker(s, "SERVED FROM CACHE", M + 0.45, 4.85, C.sky);
  bar(s, M + 0.45, 5.25, 3.3, 0.22, 0.46, C.sky, C.navyLine);
  T(s, N.cost.cached_share, { x: M + 3.95, y: 5.1, w: 1.0, h: 0.5, fontFace: F.display, fontSize: 22, bold: true, color: C.white, valign: "middle" });
  T(s, "of input tokens, about 30% off the bill", { x: M + 0.45, y: 5.62, w: 4.5, h: 0.35, fontSize: 13, color: C.onDarkMuted });
  tag("a-03");
  [["archive", "Cached prompt", "Instructions, persona and CV are reused all session."],
   ["history", "Short memory", "Last 6 messages plus a running summary."],
   ["file-search", "Relevant job text only", "Long postings are searched, not sent whole."],
   ["cpu", "Right-sized models", "The cheaper model wherever it’s enough."]].forEach(([ic, h, b], k) => {
    const x = 6.25 + (k % 2) * 3.27, y = 1.7 + Math.floor(k / 2) * 2.3;
    card(s, x, y, 3.11, 2.15);
    T(s, "0" + (k + 1), { x: x + 0.3, y: y + 0.3, w: 1, h: 0.45, fontFace: F.display, fontSize: 22, bold: true, color: C.blue });
    T(s, [{ text: h, options: { fontFace: F.semi, color: C.ink, fontSize: 16, breakLine: true, paraSpaceAfter: 5 } }, { text: b, options: { fontSize: 14 } }],
      { x: x + 0.3, y: y + 0.85, w: 2.6, h: 1.2 });
  });
  tag(null);
  source(s, "Measured in a rehearsal interview, 2 Dec  ·  prices as of 20 Oct");
  notes(s, 9);
}

// ================================================================ 10. Proof: drawn, not written
{
  const s = slide();
  frame(s, 10);
  headline(s, "It ranks answers correctly, and the dials work as claimed");
  // Three equal cards spanning the margins exactly, centred in the space under the headline.
  const cg = 0.3, cw = (W - 2 * M - 2 * cg) / 3, cx = (k) => M + k * (cw + cg), cy = 1.85, ch = 4.35;
  const big = { w: 3.2, h: 1.15, fontFace: F.display, fontSize: 60, bold: true, color: C.blue, valign: "middle" };
  const cap = { w: cw - 0.7, h: 0.8, fontSize: 15 };
  tag("a-01");
  card(s, cx(0), cy, cw, ch);
  kicker(s, "RANKING", cx(0) + 0.4, cy + 0.4, C.muted);
  T(s, N.scoring.headline, { x: cx(0) + 0.4, y: cy + 0.8, ...big });
  dots(s, cx(0) + 0.4, cy + 2.3, 6, 6, 0.34, 0.18, C.blue);
  T(s, "round types where answers rank\nstrong > middling > weak", { x: cx(0) + 0.4, y: cy + 3.15, ...cap });
  tag("a-02");
  card(s, cx(1), cy, cw, ch);
  kicker(s, "VS KEYWORD COUNTING", cx(1) + 0.4, cy + 0.4, C.muted);
  T(s, N.scoring.ratio, { x: cx(1) + 0.4, y: cy + 0.8, ...big });
  const bw = cw - 1.75;
  T(s, "AI scorer", { x: cx(1) + 0.4, y: cy + 2.2, w: 1.0, h: 0.3, fontSize: 12.5, color: C.ink, valign: "middle" });
  bar(s, cx(1) + 1.35, cy + 2.26, bw, 0.18, 1, C.blue);
  CUR = "a-02-s4";
  T(s, "Keywords", { x: cx(1) + 0.4, y: cy + 2.6, w: 1.0, h: 0.3, fontSize: 12.5, color: C.ink, valign: "middle" });
  bar(s, cx(1) + 1.35, cy + 2.66, bw, 0.18, N.scoring.baseline_separation / N.scoring.separation, C.grey);
  tag("a-02");
  T(s, "wider gap between strong\nand weak answers", { x: cx(1) + 0.4, y: cy + 3.15, ...cap });
  tag("a-03");
  card(s, cx(2), cy, cw, ch);
  kicker(s, "PERSONA DIALS", cx(2) + 0.4, cy + 0.4, C.muted);
  T(s, "All 6", { x: cx(2) + 0.4, y: cy + 0.8, ...big });
  // Each dial by name, two columns, popping in one by one like the dots on the other cards.
  ["Strictness", "Warmth", "Pushback", "Probing depth", "Curveballs", "Pace"].forEach((name, i) => {
    const col = i % 2, row = Math.floor(i / 2), x = cx(2) + 0.4 + col * 1.6, y = cy + 2.04 + row * 0.31;
    CUR = "a-03-s" + (i + 1);
    s.addShape(pres.shapes.OVAL, { x, y: y + 0.07, w: 0.15, h: 0.15, fill: { color: C.blue }, line: { color: C.blue, width: 0.5 } });
    T(s, name, { x: x + 0.24, y, w: 1.35, h: 0.3, fontSize: 12.5, color: C.ink, valign: "middle" });
  });
  tag("a-03");
  T(s, "dials change the interview\nas designed", { x: cx(2) + 0.4, y: cy + 3.15, ...cap });
  tag(null);
  source(s, "Scoring: 18 test answers, 5 runs each, 2 Dec  ·  Personas: 51 questions per setting, judged blind, 3 Dec");
  notes(s, 10);
}

// ================================================================ 11. Conclusion: what it achieves, then what's next
{
  const s = slide(C.navy);
  frame(s, 11, true);
  headline(s, "A private interviewer that listens and pushes back", true);
  [["Live", "the full loop, working end to end, as you just saw"],
   [N.scoring.headline, "round types where it ranks answers correctly"],
   [N.cost.demo_interview, "per interview, about five seconds per answer"]].forEach(([big, small], k) => {
    const x = M + k * 4.1;
    tag("a-0" + (k + 1));
    card(s, x, 1.85, 3.85, 2.3, { fill: C.navy2, line: C.navyLine });
    T(s, big, { x: x + 0.4, y: 2.15, w: 3.1, h: 0.95, fontFace: F.display, fontSize: 44, bold: true, color: C.sky, valign: "middle" });
    T(s, small, { x: x + 0.4, y: 3.2, w: 3.1, h: 0.75, fontSize: 15, color: C.onDark });
  });
  tag("a-04");
  kicker(s, "NEXT", M, 4.75, C.sky);
  T(s, "A study with real students preparing for interviews,\nand human raters checking the scores.",
    { x: M, y: 5.1, w: W - 2 * M, h: 0.95, fontFace: F.display, fontSize: 22, color: C.white, valign: "middle" });
  tag(null);
  notes(s, 11);
}

// ================================================================ Backups (hidden; opened only if asked in Q&A)
function backupTitle(s, t) {
  kicker(s, "BACKUP", M, 0.32, C.blue);
  headline(s, t);
}
// A table on a white card: small spaced-capital headers, light horizontal rules only.
function tableCard(s, head, body, colW, y, rowH, fs) {
  const none = { type: "none" }, rule = { type: "solid", color: C.line, pt: 1 };
  const total = colW.reduce((a, b) => a + b, 0);
  card(s, M, y, W - 2 * M, 0.55 + rowH * body.length + 0.35);
  const rows = [head.map((h) => ({ text: h.toUpperCase(), options: { fontFace: F.mono, fontSize: 9.5, color: C.muted, charSpacing: 1, border: [none, none, rule, none] } }))]
    .concat(body.map((r, ri) => r.map((c, ci) => ({ text: String(c), options: {
      fontFace: ci === 0 ? F.semi : F.text, color: ci === 0 ? C.ink : C.body,
      border: [none, none, ri === body.length - 1 ? none : rule, none] } }))));
  s.addTable(rows, { x: M + (W - 2 * M - total) / 2, y: y + 0.2, w: total, colW, fontSize: fs || 13, rowH: [0.45].concat(body.map(() => rowH)), valign: "middle", margin: [0, 0.1, 0, 0.1] });
}
{
  const s = slide();
  backupTitle(s, "One turn, with a time limit on every slow step");
  card(s, M, 1.55, W - 2 * M, 3.75);
  const T2 = N.latency, x0 = 3.55, scale = 0.88, y0 = 1.85, rh = 0.62;
  legend(s, 9.6, 1.75);
  [["Find job-description excerpts", 0, T2.retrieval_s, "code", `${T2.retrieval_s} s  (limit 3 s)`],
   ["Score the answer", T2.retrieval_s, T2.scorer_s, "model", `${T2.scorer_s} s typical  (limit ${T2.limit_s} s)`],
   ["Pick strategy, write note", T2.retrieval_s + T2.scorer_s, 0.06, "code", "milliseconds"],
   ["First word of the reply", T2.retrieval_s + T2.scorer_s + 0.06, T2.ttft_s, "model", `${T2.ttft_s} s`]].forEach(([label, start, dur, kind, cap], i) => {
    const y = y0 + 0.3 + i * (rh + 0.1), col = kind === "model" ? C.violetLine : C.tealLine;
    T(s, label, { x: M + 0.4, y, w: 2.5, h: rh, fontFace: F.medium, fontSize: 14, color: C.ink, valign: "middle" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x0 + start * scale, y: y + 0.17, w: Math.max(dur * scale, 0.08), h: rh - 0.34, rectRadius: 0.08, fill: { color: col }, line: { color: col, width: 0.5 } });
    T(s, cap, { x: x0 + (start + dur) * scale + 0.15, y, w: 2.8, h: rh, fontFace: F.mono, fontSize: 10.5, color: C.muted, valign: "middle" });
  });
  const ya = y0 + 0.3 + 4 * (rh + 0.1) + 0.05;
  s.addShape(pres.shapes.LINE, { x: x0, y: ya, w: 9 * scale, h: 0, line: { color: C.line, width: 1 } });
  for (let t = 0; t <= 9; t++) T(s, `${t}s`, { x: x0 + t * scale - 0.3, y: ya + 0.06, w: 0.6, h: 0.25, fontFace: F.mono, fontSize: 9, color: C.muted, align: "center" });
  card(s, M, 5.5, W - 2 * M, 1.1, { fill: C.navy });
  T(s, `${T2.blocking_median_s} s`, { x: M + 0.4, y: 5.5, w: 2.2, h: 1.1, fontFace: F.display, fontSize: 40, bold: true, color: C.white, valign: "middle" });
  T(s, `median wait for the first word after a scored answer (${T2.n_scored} rehearsal turns, worst ${T2.worst_s} s).\nThe wait ends as soon as the score arrives.`, { x: M + 2.7, y: 5.5, w: 9, h: 1.1, fontSize: 15, color: C.onDark, valign: "middle" });
  source(s, "Server timing log, rehearsal interviews, 2 Dec 2026");
}
{
  const s = slide();
  backupTitle(s, "Scoring accuracy by round type");
  card(s, M, 1.55, 7.75, 4.6);
  kicker(s, "ANSWERS IN THEIR EXPECTED BAND", M + 0.4, 1.85, C.muted);
  N.scoring.by_round.forEach(([name, v], i) => {
    const y = 2.3 + i * 0.6;
    T(s, name, { x: M + 0.4, y, w: 2.2, h: 0.4, fontFace: F.medium, fontSize: 14, color: C.ink, valign: "middle" });
    bar(s, M + 2.65, y + 0.11, 3.9, 0.18, v / 100, v === 100 ? C.blue : v >= 60 ? C.sky : C.grey);
    T(s, `${v}%`, { x: M + 6.7, y, w: 0.8, h: 0.4, fontFace: F.mono, fontSize: 11.5, color: C.ink, valign: "middle" });
  });
  card(s, 8.6, 1.55, W - M - 8.6, 4.6);
  kicker(s, "HOW TO READ IT", 8.95, 1.85, C.muted);
  T(s, [{ text: "18 hand-written answers, each scored 5 times.", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "Strong > middling > weak in every round type.", options: { fontFace: F.semi, color: C.ink, breakLine: true, paraSpaceAfter: 10 } },
    { text: "Every miss was too generous, never too harsh.", options: { breakLine: true, paraSpaceAfter: 10 } },
    { text: "The bands are my own labels; human raters are next.", options: {} }],
    { x: 8.95, y: 2.3, w: W - M - 9.3, h: 3.6, fontSize: 15 });
  source(s, "npm run eval, 18 answers \u00D7 5 runs, current prompt and models, 2 Dec 2026");
}
{
  const s = slide();
  backupTitle(s, "Does each persona dial change the interview?");
  tableCard(s, ["Dial moved 2 \u2192 9", "Measured on", "Effect (1\u201310)", "95% interval", "As predicted?"], N.persona.rows, [2.0, 2.4, 2.4, 1.8, 3.13], 1.55, 0.55, 14);
  source(s, "npm run eval:persona, live, 14 settings \u00D7 51 follow-ups, blind judge, 3 Dec 2026");
}
{
  const s = slide();
  backupTitle(s, "Which model does which job, and why");
  tableCard(s, ["Job", "Model", "Why this one", "How it was checked"], [
    ["Interviewer (talks)", "gpt-5.6-luna, reasoning off", "Plays the persona well; streams, so the first word arrives in about 0.8 s", "Persona eval: all 6 dials work as designed"],
    ["Scorer", "gpt-6-luna, temperature 0.1, fixed JSON", "Same answer, same score (average spread 1.15 points); the cheaper of the two", "Scoring eval: 18 answers \u00D7 5 runs"],
    ["Coach (stronger answer)", "gpt-5.6-luna, low reasoning", "Read word for word, so it may plan before writing", "Coach eval"],
    ["Summary, job-text tidy-up", "gpt-6-luna", "Compression and extraction; cheap", "Spot-checked against known facts"],
    ["Job-description search", "text-embedding-3-small", "Every stored vector depends on it, so it is fixed", "\u2014"],
    ["Evaluation judge", "gpt-6-luna", "A different family from the interviewer: no model grades its own family", "\u2014"],
    ["Voice", "Azure Speech", "Speech-to-text and text-to-speech; key stays on the server", "\u2014"],
  ], [2.3, 2.6, 4.5, 2.33], 1.5, 0.6, 12);
  source(s, "Defaults in src/lib/models.ts; each can be swapped by a setting and checked first with npm run eval:models");
}

pres.writeFile({ fileName: path.join(__dirname, "ConvoTrainer-FYP-Presentation.pptx") }).then((f) => console.log("wrote", f));
