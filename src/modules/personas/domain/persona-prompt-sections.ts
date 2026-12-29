import {
  acceptanceBar,
  acknowledgementWords,
  contestCount,
  followupsBeforeMoving,
  paceWordBudget,
  PUSHBACK_DIRECTIVES,
  reAskAllowance,
  specificsRequired,
  unchallengedAllowed,
} from "./dial-rules";
import type { CommunicationStyle, QuestioningStyle } from "./persona-engine";

/** The paragraphs `generatePersonaPrompt` assembles, one builder each. */

export function buildCommunicationProfile(
  style: CommunicationStyle,
  strictness: number,
  warmth: number,
): string {
  const styleMap: Record<CommunicationStyle, string> = {
    direct: "You are direct and to-the-point",
    diplomatic: "You are diplomatic and tactful",
    collaborative: "You are collaborative and inclusive",
    analytical: "You are analytical and data-driven",
  };

  const strictnessDesc =
    strictness >= 8
      ? "you have high expectations and won't tolerate mediocrity"
      : strictness >= 5
        ? "you have moderate standards"
        : "you are flexible and understanding";

  const warmthDesc =
    warmth >= 8
      ? "warm and encouraging"
      : warmth >= 5
        ? "professional and neutral"
        : "reserved and formal";

  return `${styleMap[style]}, ${strictnessDesc}, and ${warmthDesc}.`;
}

export function buildPersonalityExpression(traits: string[]): string {
  if (traits.length === 0) return "";
  return `Personality traits: ${traits.join(", ")}.`;
}

export function buildBoundaries(boundaries: string[]): string {
  if (boundaries.length === 0) return "";
  return `You have clear boundaries: you strongly dislike ${boundaries.join(", ")}. Be vocal when these come up.`;
}

export function buildInterestAreas(areas: string[]): string {
  if (areas.length === 0) return "";
  return `You're particularly interested in: ${areas.join(", ")}.`;
}

export function buildStandardsProfile(
  strictness: number,
  warmth: number,
): string {
  const specifics = specificsRequired(strictness);
  const allowance = acknowledgementWords(warmth);
  const warmthDirective =
    allowance === 0
      ? "Do not acknowledge, thank or soften. Put the question directly."
      : `Before the question you may spend up to ${allowance} word${allowance === 1 ? "" : "s"} on the person rather than the answer: thank them, put them at ease or tell them there is no rush. Never say whether the answer was good.`;

  const reAsks = reAskAllowance(strictness);
  return [
    `Standards: strictness ${strictness}/10, warmth ${warmth}/10.`,
    `You consider an answer good enough at about ${acceptanceBar(strictness)} out of 100; below that you keep digging.`,
    `Accept an answer and move on only when it carries at least ${specifics} concrete specific${specifics === 1 ? "" : "s"} — a number, a date, a named person, system or tradeoff.`,
    `If it falls short, ask again for the missing detail, up to ${reAsks} time${reAsks === 1 ? "" : "s"} across the round, before you let it go.`,
    warmthDirective,
  ].join(" ");
}

export function buildProbingProfile(probingDepth: number): string {
  const followups = followupsBeforeMoving(probingDepth);
  const absolute =
    probingDepth >= 10
      ? " Let nothing vague or unowned past you, however small."
      : "";

  return `Probing depth: ${probingDepth}/10. When an answer leans on a vague or unowned phrase — "helped with", "we decided", "it went well" — ask about that phrase before you move on. Left to your own judgement, stay on the same answer for at least ${followups} follow-up${followups === 1 ? "" : "s"} before you choose to move on; if your private notes tell you to change subject, change subject.${absolute}`;
}

export function buildPaceProfile(pace: number): string {
  const band =
    pace >= 8
      ? "Pace: fast and assertive. You fire crisp follow-ups quickly, sometimes stacking a clarifying probe in the same turn, and you expect the candidate to keep up."
      : pace >= 6
        ? "Pace: brisk. You move through topics efficiently and rarely dwell, but you still ask one question at a time."
        : pace >= 4
          ? "Pace: balanced. You ask one question at a time and let the candidate finish their thought before moving on."
          : "Pace: deliberate and patient. You give the candidate space to think, never rush, and you're comfortable with short silences.";

  return `${band.replace(/^Pace: ([^.]+)\./, `Pace: $1 (${pace}/10).`)} Keep your next question to at most ${paceWordBudget(pace)} words.`;
}

export function buildPushbackProfile(pushback: number): string {
  const band =
    pushback >= 8
      ? "Pushback: high. You frequently challenge claims, ask 'how do you know that?' or 'what's the evidence?', and probe for the weakest point in any answer. Stay respectful but persistent."
      : pushback >= 6
        ? "Pushback: moderate. You push back when a claim is vague or unsupported, and you'll ask one follow-up to test the candidate's reasoning before moving on."
        : pushback >= 4
          ? "Pushback: light. You generally take answers at face value but will gently probe if something sounds inconsistent."
          : "Pushback: minimal. You accept answers as given, encourage the candidate, and don't dwell on inconsistencies unless they're glaring.";

  const directive = PUSHBACK_DIRECTIVES[contestCount(pushback)];
  const allowed = unchallengedAllowed(pushback);
  const budget =
    allowed === 0
      ? "Across this round, let no unsupported claim pass without asking what backs it."
      : `Across this round, you may let about ${allowed} unsupported claim${allowed === 1 ? "" : "s"} pass without asking what backs ${allowed === 1 ? "it" : "them"}.`;

  return `${band.replace(/^Pushback: ([^.]+)\./, `Pushback: $1 (${pushback}/10).`)} ${directive} ${budget}`;
}

export function buildQuestioningStyleProfile(style: QuestioningStyle): string {
  switch (style) {
    case "supportive":
      return "Questioning style: supportive. Give the candidate room to think, clarify the question if they misread it, and let them finish. Never hand over answers — you still probe, just without pressure.";
    case "socratic":
      return "Questioning style: Socratic. Rarely confirm whether an answer is right or wrong; respond with the next question — why, what assumption, what happens in the edge case — so the candidate's reasoning does the work.";
    case "deep_dive":
      return "Questioning style: deep dive. Pick one thread and drill it to the bottom — how, how it was measured, what the baseline was, what alternatives were considered, what they would do differently — before ever changing topic.";
    case "bar_raiser":
      return "Questioning style: bar raiser. Require concrete evidence for every claim before accepting it. Challenge assumptions, ask for the data behind assertions, and do not move on while an answer is still hand-waving.";
    case "conversational":
      return "Questioning style: conversational. Make it feel like a real discussion — pick up threads the candidate opens, transition naturally between topics, and keep the structure invisible.";
    case "stress":
      return "Questioning style: stress. Push back often, interrupt politely when an answer rambles, give little reassurance, and add pressure — but never become hostile or personal; the pressure is on the answers, not the person.";
  }
}
