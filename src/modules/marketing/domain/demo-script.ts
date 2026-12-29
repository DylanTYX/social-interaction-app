/** What the analyzer returned for one answer, and what the screen shows for it. */
export type DemoReading = {
  overallScore: number;
  strengths: string[];
  gaps: string[];
  assertivenessScore: number;
  isRelevant: boolean;
  vaguenessScore: number;
  actionSpecificity: number;
  resultQuantified: boolean;
  hesitationMarkers: number;
  hint: string;
  tone: "positive" | "constructive" | "neutral";
  /** The rail after this answer, in `MEASURES` order. */
  measures: [number, number, number, number];
  /** This answer's point on each measure's sparkline, in `MEASURES` order. */
  points: [number, number, number, number];
  /** "Notes on your last answer" after this one. */
  notes: DemoNote[];
};

export type DemoNote = {
  title: string;
  body: string;
  tone: "good" | "warn" | "focus";
};

/** What the rail lists before the first answer is scored. */
export const NOTES_BEFORE_ANSWERS: DemoNote[] = [
  {
    title: "Start with concrete context",
    body: "Open with situation + task in 1-2 lines before describing your action.",
    tone: "focus",
  },
  {
    title: "Use STAR pacing",
    body: "Keep the answer structured and avoid jumping straight to outcomes.",
    tone: "good",
  },
];

const STRONG_NOTE: DemoNote = {
  title: "Great structure",
  body: "Strong answer. Keep this level of specificity while tightening conciseness.",
  tone: "good",
};

export type DemoTurn =
  | { role: "ai"; content: string }
  | { role: "user"; content: string; reading: DemoReading };

/** The live coaching rail's measures in a text interview. */
export const MEASURES = [
  { label: "Confidence", unit: "%" },
  { label: "Relevance", unit: "%" },
  { label: "Answer length", unit: "words" },
  { label: "Conciseness", unit: "%" },
] as const;

/** A short exchange that loops. */
export const SCRIPT: DemoTurn[] = [
  {
    role: "ai",
    content:
      "Let's start simple. Tell me about a time you led a project under a tight deadline.",
  },
  {
    role: "user",
    content:
      "We had two weeks to ship a checkout redesign before a holiday sale. I cut the scope to the three changes that mattered most and dropped two nice-to-haves. We shipped a day early, and conversion rose 12%.",
    reading: {
      overallScore: 78,
      strengths: ["Clear result with a number"],
      gaps: ["Say how you chose what to cut"],
      assertivenessScore: 7.5,
      isRelevant: true,
      vaguenessScore: 3,
      actionSpecificity: 7,
      resultQuantified: true,
      hesitationMarkers: 1,
      hint: "Clear result with a number — next, say how you chose what to cut.",
      tone: "positive",
      measures: [75, 90, 37, 70],
      points: [75, 90, 18.5, 70],
      notes: [STRONG_NOTE],
    },
  },
  {
    role: "ai",
    content:
      "You said you dropped two nice-to-haves. How did you decide which two?",
  },
  {
    role: "user",
    content:
      "I ranked what was left by reach and effort. Saved cards would reach under 10% of the sale's buyers, and gift wrapping cost the most for the least. I checked both numbers with our analyst first.",
    reading: {
      overallScore: 86,
      strengths: [
        "Shows the reasoning behind the cut, and that you checked the numbers",
      ],
      gaps: [],
      assertivenessScore: 8.5,
      isRelevant: true,
      vaguenessScore: 2,
      actionSpecificity: 8,
      resultQuantified: true,
      hesitationMarkers: 0,
      hint: "Shows the reasoning behind the cut, and that you checked the numbers.",
      tone: "positive",
      measures: [80, 90, 36, 80],
      points: [85, 90, 18, 80],
      notes: [STRONG_NOTE],
    },
  },
];
