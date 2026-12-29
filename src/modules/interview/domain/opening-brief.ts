import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";

interface OpeningBriefInput {
  /** Undefined for a session with no configured rounds. */
  roundType?: InterviewRoundType;
  /** The handover note from the previous round of a loop. */
  loopBrief?: string | null;
  /** How warm to sound. */
  delivery?: string;
}

const REAL_INTERVIEW =
  "This is a real interview for the role. Never call it practice, a mock or a simulation, and do not tell the candidate how to answer.";

export const NO_READINESS_CHECK =
  "Do not ask whether they are ready, and do not wait for permission to begin. An interview does not start twice.";

export function buildOpeningInstruction({
  roundType,
  loopBrief,
  delivery,
}: OpeningBriefInput): string {
  // The same fallback as `analyzeResponse`.
  const spec = ROUND_TYPE_SPECS[roundType ?? "behavioral"];
  const isContinuation = Boolean(loopBrief && loopBrief.trim());

  const framing = isContinuation
    ? "You are not the first interviewer this candidate has met today. Refer briefly to what the earlier round covered, using the handoff notes you were given, and say how your round differs from it."
    : "Say in one sentence what this interview is for — the role — and what you want to cover.";

  const opening = isContinuation ? spec.continuationOpening : spec.opening;

  return [
    "You are about to start the interview. This is your first turn and the candidate has not spoken yet.",
    "",
    "Open the way a real interviewer does:",
    "1. Introduce yourself by name and say what you actually do — your role, and one concrete detail about your team or your work. Use the identity you were given; do not invent a different one.",
    `2. ${framing}`,
    `3. ${opening}`,
    "",
    NO_READINESS_CHECK,
    REAL_INTERVIEW,
    "End your turn on the question itself, so the candidate knows exactly what to answer.",
    "",
    "Keep the whole thing to four or five sentences.",
    ...(delivery ? [delivery] : []),
  ].join("\n");
}
