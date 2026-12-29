import {
  type InterviewStrategy,
  isInterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

import type { PersonaDialKey } from "./persona-dials";
import type { PersonaConfig } from "./persona-engine";

/** Each end of each dial, as the candidate experiences it. */
const ENDS: Record<PersonaDialKey, { high: string; low: string }> = {
  strictness: {
    high: "Holds a high bar: wants numbers, names and dates before moving on",
    low: "Accepts a reasonable answer and moves on",
  },
  warmth: {
    high: "Friendly: puts you at ease, but never says whether an answer was good",
    low: "Formal: no small talk, straight to the question",
  },
  pace: {
    high: "Fast: short questions, little pause between them",
    low: "Patient: longer questions and room to think",
  },
  pushback: {
    high: "Challenges your claims and asks for the evidence",
    low: "Takes your answers at face value",
  },
  probingDepth: {
    high: "Picks up your exact words and digs into them",
    low: "Stays broad and rarely digs into one answer",
  },
  unpredictability: {
    high: "Throws curveballs and changes topic without warning",
    low: "Follows one thread, with few surprises",
  },
};

/** Equally distinctive dials are listed in this order. */
const ORDER: PersonaDialKey[] = [
  "pushback",
  "probingDepth",
  "unpredictability",
  "strictness",
  "warmth",
  "pace",
];

/** How far from the middle a dial must be to be worth mentioning. */
const DISTINCT_FROM_MIDDLE = 3;

export function personaSignature(
  config: Pick<PersonaConfig, PersonaDialKey>,
  max = 3,
): string[] {
  const distinct = ORDER.map((dial) => ({ dial, value: config[dial] ?? 5 }))
    .filter(({ value }) => Math.abs(value - 5) >= DISTINCT_FROM_MIDDLE)
    .sort((a, b) => Math.abs(b.value - 5) - Math.abs(a.value - 5));
  if (distinct.length === 0) {
    return ["A typical interviewer: nothing about their style is extreme"];
  }
  return distinct
    .slice(0, max)
    .map(({ dial, value }) => (value > 5 ? ENDS[dial].high : ENDS[dial].low));
}

const MOVE_WORDS: Record<InterviewStrategy, string> = {
  DRILL_SPECIFICITY: "pushed for specifics",
  PROBE_ACTION: "picked up a phrase of yours and asked about it",
  CHALLENGE_OWNERSHIP: "asked what you did yourself",
  CLARIFY_SITUATION: "asked you to set the scene",
  EXPLORE_RESULT: "asked about the outcome",
  ACKNOWLEDGE_STRENGTH: "raised the bar after a strong answer",
  ASSESS_THINKING: "tested your reasoning",
  PIVOT_TOPIC: "changed topic",
  HYPOTHETICAL_TWIST: "posed a what-if",
};

interface MoveCount {
  strategy: InterviewStrategy;
  words: string;
  count: number;
}

/** Most frequent first; unknown strategies from old sessions are skipped. */
export function summariseMoves(
  strategies: readonly (string | null)[],
): MoveCount[] {
  const counts = new Map<InterviewStrategy, number>();
  for (const value of strategies) {
    if (!isInterviewStrategy(value)) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([strategy, count]) => ({
      strategy,
      words: MOVE_WORDS[strategy],
      count,
    }))
    .sort((a, b) => b.count - a.count || a.words.localeCompare(b.words));
}

const times = (n: number) =>
  n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;

/** "Pushed for specifics 3 times and changed topic twice." */
export function describeMoves(
  moves: readonly MoveCount[],
  max = 4,
): string | null {
  const shown = moves.slice(0, max).map((m) => `${m.words} ${times(m.count)}`);
  if (shown.length === 0) return null;
  const text =
    shown.length === 1
      ? shown[0]
      : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}
