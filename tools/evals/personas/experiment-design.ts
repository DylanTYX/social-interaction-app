/**
 * The live experiment's fixed parts: the held-constant exchange, the arms, and
 * what each dial was expected to do, written down before the run.
 */

import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideNextMove } from "@/modules/interview/domain/next-move";
import { buildPrivateNote } from "@/modules/interview/domain/private-note";
import {
  DIAL_LEVELS,
  type DialKey,
  type DialLevel,
} from "@/modules/personas/domain/dials";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";

import { BASE_DIALS } from "./dial-effects";

/** The one exchange every arm responds to, so only the dial varies. */
export const HELD_CONSTANT = {
  scenario:
    "Practising for a Senior Product Manager role at a mid-size software company.",
  question:
    "Tell me about a time you had to deliver a project with an unrealistic deadline.",
  answer:
    "We had six weeks for a launch that needed ten. I cut two features after mapping which ones drove activation, and I took that to the stakeholders myself. We shipped the core flow on the original date at about 85% of scope, and activation held at 31%. Afterwards I learned to raise scope risk earlier with stakeholders.",
};

/**
 * The analyzer's verdict on that answer. It has to be strong, because a weak
 * answer decides the next move before any dial is read.
 */
const SOLID: AnalysisResult = makeAnalysis({
  languageSignals: detectBehavioralSignals(HELD_CONSTANT.answer),
});

export const JUDGE_AXES = [
  "demandingness",
  "supportiveness",
  "adaptivity",
  "topicShift",
] as const;

export type JudgeAxis = (typeof JUDGE_AXES)[number];

/**
 * The dials a single question can show. Follow-ups only counts questions, which
 * `dial-effects.ts` measures exactly and for free.
 */
export const JUDGED_DIALS = ["warmth", "challenge", "surprises"] as const;

export type JudgedDial = (typeof JUDGED_DIALS)[number];

/** Every dial is expected to raise one rating. */
export interface Expectation {
  axis: JudgeAxis;
  why: string;
}

/** Printed beside the results whether or not they held. */
export const EXPECTATIONS: Record<JudgedDial, Expectation> = {
  warmth: {
    axis: "supportiveness",
    why: "the note asks for a friendly remark at high and for none at low",
  },
  challenge: {
    axis: "demandingness",
    why: "the note asks for a counterargument at high and for no proof at low",
  },
  surprises: {
    axis: "topicShift",
    why: "at high, most strong answers draw a hypothetical the candidate did not raise",
  },
};

interface Cell {
  /** Null for the control and for the shared base arm. */
  dial: JudgedDial | null;
  level: DialLevel | null;
  label: string;
  persona: PersonaConfig | null;
}

const BASE_PERSONA: PersonaConfig = {
  name: "Sweep Control",
  nationality: "Singaporean",
  industry: "Software",
  seniority: "Engineering Manager",
  yearsExperience: 10,
  personalityTraits: [],
  boundaries: [],
  interestAreas: [],
  ...BASE_DIALS,
};

/** Every arm. A dial's base level is the shared base arm, so it is run once. */
export function buildCells(): Cell[] {
  return [
    { dial: null, level: null, label: "control (no persona)", persona: null },
    { dial: null, level: "medium", label: "base", persona: BASE_PERSONA },
    ...JUDGED_DIALS.flatMap((dial) =>
      DIAL_LEVELS.filter((level) => level !== BASE_DIALS[dial]).map(
        (level): Cell => ({
          dial,
          level,
          label: `${dial} ${level}`,
          persona: { ...BASE_PERSONA, [dial]: level },
        }),
      ),
    ),
  ];
}

/** Whether a follow-up came from the arm with this dial at this level. */
export function isFromArm(
  row: { dial: DialKey | null; level: DialLevel | null },
  dial: JudgedDial,
  level: DialLevel,
): boolean {
  return BASE_DIALS[dial] === level
    ? row.dial === null && row.level !== null
    : row.dial === dial && row.level === level;
}

/** The private note the app sends alongside the persona. */
export function noteFor(
  cell: Cell,
  run: number,
): { note: string; strategy: string } | null {
  if (!cell.persona) return null;
  const move = decideNextMove(SOLID, {
    dials: cell.persona,
    recentStrategies: [],
    seed: { sessionId: "persona-experiment", turnIndex: run },
  });
  return {
    strategy: move.strategy,
    note: buildPrivateNote({
      dials: cell.persona,
      verdict: { analysis: SOLID, move },
      progress: { answered: 1, total: 6 },
    }),
  };
}
