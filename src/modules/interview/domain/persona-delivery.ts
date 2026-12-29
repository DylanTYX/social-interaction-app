import type { InterviewStrategy } from "@/modules/assessment/domain/response-analyzer";
import {
  clampDial,
  contestCount,
  paceWordBudget,
  PUSHBACK_DIRECTIVES,
} from "@/modules/personas/domain/dial-rules";
import { describeDial } from "@/modules/personas/domain/persona-dials";

import { seededRoll } from "./curveballs";

export interface DeliveryDials {
  warmth: number;
  pushback: number;
  strictness?: number;
  pace?: number;
  probingDepth?: number;
  unpredictability?: number;
  /** Makes the choice of "what if" angle reproducible for a given turn. */
  seed?: { sessionId: string; turnIndex: number };
}

type WarmthBand = "warm" | "neutral" | "reserved";

export function warmthBand(warmth: number): WarmthBand {
  const label = describeDial("warmth", warmth).label;
  return label === "Warm"
    ? "warm"
    : label === "Neutral"
      ? "neutral"
      : "reserved";
}

/** Which fifth of the scale a dial sits in: 0 for 1-2, up to 4 for 9-10. */
export function level(value: number | undefined): 0 | 1 | 2 | 3 | 4 {
  return Math.floor((clampDial(value) - 1) / 2) as 0 | 1 | 2 | 3 | 4;
}

/** Each table below is indexed by `level()`; null adds no line. */

const NO_GRADING =
  "Friendly is not grading: never say whether the answer was good.";

const DELIVERY = [
  "- Delivery: cold and formal. No greeting, no thanks and no softening words. Start straight with the question.",
  "- Delivery: reserved. No thanks or reassurance; a plain, businesslike question.",
  '- Delivery: even and professional. At most a brief "Okay" or "Thanks" before the question.',
  `- Delivery: warm. Before the question, say one short friendly thing to the person, such as thanking them or telling them there is no rush. ${NO_GRADING}`,
  `- Delivery: very warm and encouraging. Before the question, thank them and put them at ease in a sentence or two, for example that it is fine to take a moment to recall details. Phrase the question as an easy invitation ("Could you walk me through…"). ${NO_GRADING}`,
] as const;

const STANDARD = [
  "- Standard: very lenient. Ask about one thing only, in one short and easy question with no second part. Do not ask for numbers, results or proof, and accept whatever they say next before moving on.",
  "- Standard: lenient. Ask about one thing only, with no second part. Do not ask for numbers or proof; a reasonable answer is enough.",
  null,
  "- Standard: high. Ask for their own part and a concrete result, with a number if there is one. A story without both is not enough.",
  "- Standard: exacting. In this one question, require their own part, a measured result and how they know it, and say plainly what is still missing.",
] as const;

const CHALLENGE_LOW = [
  'Take their account at face value. Do not question their part or ask what they "personally" did; instead invite them to tell you more, as in "Tell me more about the testing you did." Never call anything vague or unclear.',
  "Ask with curiosity rather than doubt: invite them to say more about their part, without implying they overstated it.",
] as const;

const QUOTING = [
  "- Quoting: do not quote their words back. Ask a general question about the story. This overrides any instruction above to quote them.",
  "- Quoting: refer to their story, but do not quote exact phrases back. This overrides any instruction above to quote them.",
  null,
  "- Quoting: quote two of their vague or unowned phrases back to them, word for word{PHRASES}.",
  "- Quoting: quote every one of these phrases back to them, word for word, and make clear each one needs backing{PHRASES}.",
] as const;

/** The chance of a "what if" angle, by unpredictability level. */
const ANGLE_CHANCE = [0, 0.15, 0.3, 0.6, 0.9] as const;

const ANGLES = [
  "a failure: what if it had gone wrong halfway through",
  "a tighter constraint: what if they had had half the time or no extra help",
  "a person pushing back: what if a senior colleague or stakeholder had disagreed with the plan",
  "a role swap: what would they have done if they had been the one in charge",
  "a different listener: how would they explain their part to someone non-technical in one minute",
  "the critic's view: what would someone who disagreed with the decision say, and how would they answer",
] as const;

function angleLine(
  unpredictability: number | undefined,
  seed: DeliveryDials["seed"],
): string | null {
  const lvl = level(unpredictability);
  if (lvl <= 1) {
    return lvl === 0
      ? "- Angle: ask it straight. No hypotheticals and no new topics."
      : "- Angle: ask it straight, with no hypotheticals.";
  }
  if (!seed) return null;
  const roll = seededRoll(`${seed.sessionId}:angle`, seed.turnIndex);
  if ((roll & 0xffff) / 0x10000 >= ANGLE_CHANCE[lvl]) return null;
  const angle = ANGLES[(roll >>> 16) % ANGLES.length];
  return `- Angle (required this turn): ask about the same gap, but through ${angle}. Do not ask the obvious question.`;
}

const PACE = [
  "- Length: unhurried. You may set the question up with one sentence of context.",
  "- Length: patient; there is no need to be brief.",
  null,
  "- Length: brisk. One direct question, no preamble.",
  "- Length: rapid. One short, punchy question, no preamble. Short is not cold: keep exactly the delivery described above.",
] as const;

function paceLine(pace: number | undefined): string | null {
  const text = PACE[level(pace)];
  if (!text) return null;
  return `${text} The question itself at most ${paceWordBudget(pace ?? 5)} words; any friendly opener is not counted.`;
}

/** What to do about a weak answer. */
export function escalationLine(dials: DeliveryDials): string {
  const band = warmthBand(dials.warmth);
  if (level(dials.strictness) <= 1 && contestCount(dials.pushback) <= 1) {
    return "- The answer left gaps; ask for one of them gently.";
  }
  if (band === "warm") {
    return "- The answer was weak or repeated; push for specifics, kindly: ask for one concrete example and make it easy to give.";
  }
  if (band === "reserved" || contestCount(dials.pushback) >= 3) {
    return "- The answer was weak or repeated; be firmer, push for specifics and say plainly what is missing.";
  }
  return "- The answer was weak or repeated; be firmer and push for specifics.";
}

/** Moves that stay on the answer just given, so it can be challenged. */
const CHALLENGE_FITS: ReadonlySet<InterviewStrategy> = new Set([
  "PROBE_ACTION",
  "CHALLENGE_OWNERSHIP",
  "EXPLORE_RESULT",
  "ACKNOWLEDGE_STRENGTH",
  "DRILL_SPECIFICITY",
  "ASSESS_THINKING",
]);

/** Moves that already change direction, so no "what if" angle is added. */
const CURVEBALLS: ReadonlySet<InterviewStrategy> = new Set([
  "PIVOT_TOPIC",
  "HYPOTHETICAL_TWIST",
]);

/**
 * The persona's lines in the private note. Delivery and pace come last because
 * models follow the end of a prompt most reliably.
 */
export function deliveryLines(
  dials: DeliveryDials,
  strategy: InterviewStrategy,
  /** Vague or unowned phrases found in the answer, to quote back. */
  phrases: readonly string[] = [],
): string[] {
  const lines: string[] = [];
  const onAnswer = CHALLENGE_FITS.has(strategy);

  if (onAnswer) {
    const standard = STANDARD[level(dials.strictness)];
    if (standard) lines.push(standard);

    const quoting = QUOTING[level(dials.probingDepth)];
    const listed = phrases.length
      ? `: ${phrases.map((p) => `"${p}"`).join(", ")}`
      : "";
    if (quoting) lines.push(quoting.replace("{PHRASES}", listed));

    const rung = contestCount(dials.pushback);
    const pushbackLevel = level(dials.pushback);
    if (rung >= 3) lines.push(`- Challenge: ${PUSHBACK_DIRECTIVES[rung]}`);
    else if (pushbackLevel === 0 || pushbackLevel === 1)
      lines.push(`- Challenge: none. ${CHALLENGE_LOW[pushbackLevel]}`);
  }

  if (!CURVEBALLS.has(strategy)) {
    const angle = angleLine(dials.unpredictability, dials.seed);
    if (angle) lines.push(angle);
  }

  lines.push(DELIVERY[level(dials.warmth)]);

  const pace = paceLine(dials.pace);
  if (pace) lines.push(pace);
  return lines;
}
