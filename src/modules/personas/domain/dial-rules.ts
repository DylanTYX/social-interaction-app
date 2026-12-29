/** What each persona dial setting allows or demands. */

export type DialValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

const DIAL_DEFAULT: DialValue = 5;

function bounded(value: number): number {
  const finite = Number.isFinite(value) ? value : DIAL_DEFAULT;
  return Math.min(10, Math.max(1, finite));
}

/** Coerces untrusted input to a whole dial setting. */
export function clampDial(value: unknown): DialValue {
  return typeof value === "number"
    ? (Math.round(bounded(value)) as DialValue)
    : DIAL_DEFAULT;
}

/** Words of acknowledgement allowed before the question. */
export function acknowledgementWords(warmth: number): number {
  return Math.round((bounded(warmth) - 1) * 2);
}

/** The 0-100 score treated as good enough: 32 at strictness 1, 95 at 10. */
export function acceptanceBar(strictness: number): number {
  return 25 + 7 * bounded(strictness);
}

/** Concrete specifics an answer must carry before moving on. */
export function specificsRequired(strictness: number): number {
  return Math.round(bounded(strictness) / 2);
}

/** Times a missing detail is asked for again before moving on. */
export function reAskAllowance(strictness: number): number {
  const setting = bounded(strictness);
  if (setting >= 8) return 4;
  if (setting >= 5) return 3;
  if (setting >= 2) return 2;
  return 1;
}

export function followupsBeforeMoving(probingDepth: number): number {
  // 2.2 rather than 2, so these steps fall between those of the decision
  // engine's probe tiers and more settings feel different.
  return Math.max(1, Math.round(bounded(probingDepth) / 2.2));
}

/** Words allowed in one question: 61 at pace 1, 16 at pace 10. */
export function paceWordBudget(pace: number): number {
  return 66 - 5 * Math.round(bounded(pace));
}

/**
 * How claims are challenged, from least to most. Each rung asks for a single
 * question because the interviewer's standing rules forbid stacking them.
 */
export const PUSHBACK_DIRECTIVES = [
  "Take their account at face value this turn; do not contest a claim.",
  "Question a claim only where the answer is plainly inconsistent with itself.",
  "Build your question around one claim of theirs you are not yet convinced by.",
  "Name one claim of theirs you doubt and ask what evidence supports it.",
  "Name two claims of theirs you doubt, ask what evidence supports them, and say plainly that you are not convinced yet.",
] as const;

/** Index into `PUSHBACK_DIRECTIVES`. */
export function contestCount(pushback: number): number {
  const setting = bounded(pushback);
  if (setting >= 9) return 4;
  if (setting >= 7) return 3;
  if (setting >= 5) return 2;
  if (setting >= 3) return 1;
  return 0;
}

/** Unsupported claims let pass in a round: five at pushback 1, none at 10. */
export function unchallengedAllowed(pushback: number): number {
  return Math.round((10 - bounded(pushback)) / 2);
}
