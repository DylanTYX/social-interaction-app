import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { DialLevel } from "@/modules/personas/domain/dials";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";

export interface TurnSeed {
  sessionId: string;
  turnIndex: number;
}

/** A 32-bit hash (FNV-1a), so the same turn always gets the same result. */
export function seededRoll({ sessionId, turnIndex }: TurnSeed): number {
  let hash = 0x811c9dc5;
  const input = `${sessionId}:${turnIndex}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Murmur3's finalizer: without it, consecutive turns get similar low bits and
  // so the same decision.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

/** The chance per answer that holds up, and the most in one interview. */
const SURPRISES: Record<DialLevel, { chance: number; max: number }> = {
  low: { chance: 0, max: 0 },
  medium: { chance: 0.5, max: 1 },
  high: { chance: 0.8, max: 4 },
};

const STORY_ANGLES = [
  "What would they have done if it had gone wrong halfway through?",
  "What would they have done with half the time, or with no help?",
  "How would they have handled a senior colleague who disagreed with the plan?",
  "What would they have changed if they had been the one in charge?",
  "How would they explain their part in it to someone outside the field, in one minute?",
];

const TECHNICAL_ANGLES = [
  "What breaks first with ten times the load or the input size?",
  "What happens if something it depends on goes down?",
  "What would they change if they had half the memory or half the budget?",
  "How would they explain their choice to someone who is not technical, in one minute?",
];

/**
 * An unexpected question, or null. Only asked after an answer that holds up, so
 * that it never replaces a question about a weakness.
 */
export function chooseSurprise(input: {
  level: DialLevel;
  roundType: InterviewRoundType;
  recentStrategies: readonly InterviewStrategy[];
  seed: TurnSeed;
}): string | null {
  const { chance, max } = SURPRISES[input.level];
  const asked = input.recentStrategies.filter(
    (strategy) => strategy === "HYPOTHETICAL_TWIST",
  ).length;
  if (asked >= max || input.recentStrategies[0] === "HYPOTHETICAL_TWIST") {
    return null;
  }

  // The low bits decide whether; the high bits decide which.
  const roll = seededRoll(input.seed);
  if ((roll & 0xffff) / 0x10000 >= chance) return null;
  const angles = isTechnicalRound(input.roundType)
    ? TECHNICAL_ANGLES
    : STORY_ANGLES;
  return angles[(roll >>> 16) % angles.length];
}
