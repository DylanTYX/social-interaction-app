/**
 * How the persona shapes the next question, written into the private note.
 *
 * The model follows the private note that sits after the candidate's answer far
 * more closely than the persona description at the top of the prompt. Moving
 * warmth and pushback into the note was what first made them visible to a
 * blind judge, and the same finding drives this module: every dial now has a
 * line here.
 *
 * Why every dial, and why five levels each. A feel test on the demo's vague
 * answer (`src/eval/run-dial-feel.ts`) found that the decision engine picks the
 * same move for every persona — a weakness-driven move outranks the persona by
 * design — and with only warmth and high pushback in the note, strictness,
 * pace, probing depth and unpredictability produced nearly word-for-word the
 * same question at 1 and at 10. The move still belongs to the engine. What the
 * persona now decides is *how* that move is made, one separate thing per dial:
 *
 *   strictness        how much the question demands (one detail → part, result and proof)
 *   pushback          whether doubt is voiced (curiosity → "I'm not convinced")
 *   warmth            how the person is treated (cold → warm and reassuring)
 *   probing depth     how closely their words are quoted (not at all → every vague phrase)
 *   unpredictability  the angle (straight → a surprise "what if" on their story)
 *   pace              length and set-up (a sentence of context → one quick question)
 *
 * Keeping them on separate things is what stops two dials from moving the same
 * axis. Five levels (1-2, 3-4, 5-6, 7-8, 9-10) is as many as one sentence can
 * honestly express; the numeric consumers elsewhere (acceptance bar, word
 * budget, re-asks) still resolve the steps in between.
 *
 * Warmth is friendliness to the *person*, never a verdict on the *answer*:
 * grading out loud stays forbidden for every persona, because that is what the
 * report is for. The scorer never sees any of this.
 */

import {
  contestCount,
  paceWordBudget,
  PUSHBACK_DIRECTIVES,
} from "@/lib/persona-engine";
import { seededRoll } from "@/lib/decision-engine";
import { describeDial } from "@/lib/persona-dials";
import type { InterviewStrategy } from "@/lib/response-analyzer";

export interface DeliveryDials {
  warmth: number;
  pushback: number;
  /** The remaining dials. Absent ones read as 5, which adds no line. */
  strictness?: number;
  pace?: number;
  probingDepth?: number;
  unpredictability?: number;
  /**
   * The turn's seed, so whether an angle fires — and which — is decided in
   * code, reproducibly, rather than left to the model. Without one, no angle.
   */
  seed?: { sessionId: string; turnIndex: number };
}

export type WarmthBand = "warm" | "neutral" | "reserved";

/** The band the dial's label shows, so the wizard and the note never disagree. */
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
  const safe = Math.max(
    1,
    Math.min(10, Number.isFinite(value) ? Math.round(value as number) : 5),
  );
  return Math.floor((safe - 1) / 2) as 0 | 1 | 2 | 3 | 4;
}

const NO_GRADING = "Friendly is not grading: never say whether the answer was good.";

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
  'Ask with curiosity rather than doubt: invite them to say more about their part, without implying they overstated it.',
] as const;

const QUOTING = [
  "- Quoting: do not quote their words back. Ask a general question about the story. This overrides any instruction above to quote them.",
  "- Quoting: refer to their story, but do not quote exact phrases back. This overrides any instruction above to quote them.",
  null,
  "- Quoting: quote two of their vague or unowned phrases back to them, word for word{PHRASES}.",
  "- Quoting: quote every one of these phrases back to them, word for word, and make clear each one needs backing{PHRASES}.",
] as const;

/**
 * Unpredictability, decided per turn in code.
 *
 * The first version only *suggested* a "what if" and gave one example. The
 * feel test caught both failures: at 10 the model ignored the suggestion in
 * both runs, and when it did twist, it was always "what if it had failed" —
 * an unexpected question that is the same every time is not unexpected. So the
 * seeded roll decides whether this turn gets an angle (the chance rises with
 * the dial), and a second, independent roll picks which kind from a pool.
 * Every angle still asks about the same weakness, so a curveball never lets a
 * vague answer off the hook.
 */
const ANGLE_CHANCE = [0, 0.15, 0.3, 0.6, 0.9] as const;

export const ANGLES = [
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

/**
 * How the question is paced, by level. The word count comes from
 * `paceWordBudget`, the same number the persona prompt states, and covers the
 * question only: the friendly opener warmth allows is not counted, which is
 * what stopped fast interviewers reading as curt.
 */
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

/** What to say when the answer was weak, by how warm and how demanding the interviewer is. */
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

/**
 * Moves that stay on the answer just given, where contesting a claim fits.
 *
 * Left out: the two curveballs, which open something new and would stack a
 * second question on the first, and clarifying the situation, where there is
 * not yet a story to doubt.
 */
const CHALLENGE_FITS: ReadonlySet<InterviewStrategy> = new Set([
  "PROBE_ACTION",
  "CHALLENGE_OWNERSHIP",
  "EXPLORE_RESULT",
  "ACKNOWLEDGE_STRENGTH",
  "DRILL_SPECIFICITY",
  "ASSESS_THINKING",
]);

/** Moves that already open something new, so a "what if" angle would stack a second surprise. */
const CURVEBALLS: ReadonlySet<InterviewStrategy> = new Set([
  "PIVOT_TOPIC",
  "HYPOTHETICAL_TWIST",
]);

/**
 * The lines the note gains from the persona, in a fixed order with delivery
 * last-but-pace so the voice is among the freshest things the model reads.
 *
 * Low pushback never says "do not ask": a weakness-driven move such as drilling
 * for specifics still happens. It only changes the question from a challenge to
 * a curious request, which is the difference a candidate actually hears.
 */
export function deliveryLines(
  dials: DeliveryDials,
  strategy: InterviewStrategy,
  /** The vague or unowned phrases the code found in the answer, for the quoting line. */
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
    const low = level(dials.pushback);
    if (rung >= 3) lines.push(`- Challenge: ${PUSHBACK_DIRECTIVES[rung]}`);
    else if (low === 0 || low === 1)
      lines.push(`- Challenge: none. ${CHALLENGE_LOW[low]}`);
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
