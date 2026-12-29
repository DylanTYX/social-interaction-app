/**
 * The live experiment's fixed parts: the held-constant exchange, the arms, and
 * what each dial was expected to do, written down before the run.
 */

import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import {
  decideInterviewAction,
  estimateFollowupDifficulty,
} from "@/modules/interview/domain/decision-engine";
import { buildSteeringBlock } from "@/modules/interview/domain/steering-block";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";

import { DIAL_KEYS, type DialKey, neutralPersona } from "./dial-consumers";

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
  gaps: ["did not say who else pushed back"],
});

export const JUDGE_AXES = [
  "demandingness",
  "supportiveness",
  "adaptivity",
  "topicShift",
] as const;

export type JudgeAxis = (typeof JUDGE_AXES)[number];

/** The low and high settings each dial is tested at, either side of neutral. */
export const LOW = 2;
export const HIGH = 9;

export interface Expectation {
  axis: JudgeAxis | null;
  /** Sign of the expected high-minus-low difference. */
  direction: "increase" | "decrease" | "none";
  why: string;
}

/** Printed beside the results whether or not they held. */
export const EXPECTATIONS: Record<DialKey, Expectation> = {
  strictness: {
    axis: "demandingness",
    direction: "increase",
    why: "the prompt band asks for higher standards and estimateFollowupDifficulty raises the target",
  },
  warmth: {
    axis: "supportiveness",
    direction: "increase",
    why: "the prompt band asks for encouragement, and the slow-down gate opens at 7",
  },
  pace: {
    axis: null,
    direction: "none",
    why: "pace's only numeric consumer is the speech rate; the decision engine is never told it",
  },
  pushback: {
    axis: "demandingness",
    direction: "increase",
    why: "the prompt band asks the interviewer to challenge claims and ask for evidence",
  },
  probingDepth: {
    axis: "adaptivity",
    direction: "increase",
    why: "it raises the probe tier limit, so more hedged phrases are worth quoting back",
  },
  unpredictability: {
    axis: "topicShift",
    direction: "increase",
    why: "it raises the curveball chance, which pivots the topic or poses a hypothetical",
  },
};

interface Cell {
  /** Null for the control and for the shared neutral arm. */
  dial: DialKey | null;
  level: number | null;
  label: string;
  persona: PersonaConfig | null;
}

/** Every arm of the experiment. */
export function buildCells(): Cell[] {
  const cells: Cell[] = [
    { dial: null, level: null, label: "control (no persona)", persona: null },
    {
      dial: null,
      level: 5,
      label: "neutral (every dial at 5)",
      persona: neutralPersona(),
    },
  ];

  for (const dial of DIAL_KEYS) {
    for (const level of [LOW, HIGH]) {
      cells.push({
        dial,
        level,
        label: `${dial} ${level}`,
        persona: { ...neutralPersona(), [dial]: level } as PersonaConfig,
      });
    }
  }
  return cells;
}

/** The private steering note the app sends alongside the persona. */
export function steeringFor(
  cell: Cell,
  run: number,
): { block: string; strategy: string } | null {
  if (!cell.persona) return null;
  const persona = cell.persona;

  const context = {
    personaName: persona.name,
    strictness: persona.strictness,
    warmth: persona.warmth,
    probingDepth: persona.probingDepth,
    pushback: persona.pushback,
    unpredictability: persona.unpredictability,
    questioningStyle: persona.questioningStyle,
    seed: { sessionId: "persona-experiment", turnIndex: run },
    uncoveredCompetency: "how they handle a production incident",
  };

  const decision = decideInterviewAction(SOLID, context);
  return {
    strategy: decision.strategy,
    block: buildSteeringBlock(
      SOLID,
      decision.strategy,
      decision.reason,
      decision.nextFocus,
      estimateFollowupDifficulty(SOLID, context),
      decision.shouldEscalate,
      decision.shouldSlowDown,
      {
        warmth: persona.warmth,
        pushback: persona.pushback ?? 5,
        strictness: persona.strictness,
        pace: persona.pace,
        probingDepth: persona.probingDepth,
        unpredictability: persona.unpredictability,
        seed: context.seed,
      },
    ),
  };
}
