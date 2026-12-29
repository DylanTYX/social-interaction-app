import type { InterviewStrategy } from "@/modules/assessment/domain/response-analyzer";

import type { DecisionContext } from "./decision-engine";

/** A curveball never replaces a move that addresses a weakness. */
const CURVEBALL_REPLACEABLE: ReadonlySet<InterviewStrategy> = new Set([
  "ACKNOWLEDGE_STRENGTH",
  "PROBE_ACTION",
]);

/** A 32-bit hash (FNV-1a), so the same turn always gets the same result. */
export function seededRoll(sessionId: string, turnIndex: number): number {
  let hash = 0x811c9dc5;
  const input = `${sessionId}:${turnIndex}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Murmur3's finalizer: without it, consecutive turns get similar low bits and
  // so the same curveball decision.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

/** A positive `twistBias` favours a what-if over a change of topic. */
const STYLE_CURVEBALL_WEIGHTS: Record<
  string,
  { rateFactor: number; twistBias: number }
> = {
  supportive: { rateFactor: 0.5, twistBias: -2 },
  socratic: { rateFactor: 1, twistBias: 2 },
  deep_dive: { rateFactor: 0.4, twistBias: 3 },
  bar_raiser: { rateFactor: 1.2, twistBias: 3 },
  conversational: { rateFactor: 1.2, twistBias: -2 },
  stress: { rateFactor: 1.5, twistBias: 4 },
};

/** Sometimes swaps the next move for a change of topic or a what-if. */
export function maybeCurveball(
  base: InterviewStrategy,
  context: DecisionContext,
): InterviewStrategy {
  if (!CURVEBALL_REPLACEABLE.has(base)) return base;
  if (!context.seed) return base;

  const unpredictability = context.unpredictability ?? 5;
  if (unpredictability <= 1) return base;

  const style = context.questioningStyle ?? "conversational";
  const weights = STYLE_CURVEBALL_WEIGHTS[style] ?? {
    rateFactor: 1,
    twistBias: 0,
  };

  // 40% of eligible turns at unpredictability 5 and 80% at 10, before style.
  const repeated = context.previousStrategy === base;
  const chance = Math.min(
    0.9,
    (unpredictability / 10) * 0.8 * weights.rateFactor + (repeated ? 0.25 : 0),
  );

  const roll = seededRoll(context.seed.sessionId, context.seed.turnIndex);
  if ((roll & 0xffff) / 0x10000 >= chance) return base;

  // The low bits above decide whether; the high bits below decide which.
  if (!context.uncoveredCompetency) return "HYPOTHETICAL_TWIST";
  const twistScore = (context.pushback ?? 5) - 5 + weights.twistBias;
  if (twistScore > 0) return "HYPOTHETICAL_TWIST";
  if (twistScore < 0) return "PIVOT_TOPIC";
  return ((roll >>> 16) & 1) === 0 ? "PIVOT_TOPIC" : "HYPOTHETICAL_TWIST";
}
