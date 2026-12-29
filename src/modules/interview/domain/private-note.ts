/** The note that tells the interviewer how to take its next turn. */

import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import {
  DELIVERY_INSTRUCTIONS,
  type InterviewerDials,
} from "@/modules/personas/domain/dials";

import type { InterviewProgress } from "./interview-progress";
import type { NextMove } from "./next-move";

export const NOTE_HEADER =
  "Private notes for your next turn (never read out or refer to):";

interface PrivateNoteInput {
  dials: InterviewerDials;
  /** Null when the last answer was not scored in time. */
  verdict: { analysis: AnalysisResult; move: NextMove } | null;
  progress: InterviewProgress;
}

export function buildPrivateNote({
  dials,
  verdict,
  progress,
}: PrivateNoteInput): string {
  const lines: string[] = [];
  const isNewTopic = verdict?.move.strategy === "PIVOT_TOPIC";

  if (verdict) {
    const { analysis, move } = verdict;
    lines.push(`Next move: ${move.instruction}`);
    if (!isNewTopic) {
      if (analysis.gaps[0]) lines.push(`Main gap: ${analysis.gaps[0]}`);
      if (analysis.followupTopics[0]) {
        lines.push(`Topic to pick up: ${analysis.followupTopics[0]}`);
      }
    }
  } else {
    lines.push(
      "Next move: ask the one question that would tell you most about their last answer.",
    );
  }
  if (progress.answered === progress.total - 1) {
    lines.push("This is your last question, so make it count.");
  }

  // Last, because models follow the end of a prompt most reliably.
  if (!isNewTopic) lines.push(DELIVERY_INSTRUCTIONS.challenge[dials.challenge]);
  lines.push(DELIVERY_INSTRUCTIONS.warmth[dials.warmth]);

  return [NOTE_HEADER, ...lines.map((line) => `- ${line}`)].join("\n");
}

/** The note for the turn that ends the interview. */
export function buildClosingNote({
  dials,
  nextRoundTitle,
}: {
  dials: InterviewerDials;
  /** The next interview of the same day, if there is one. */
  nextRoundTitle: string | null;
}): string {
  const next = nextRoundTitle
    ? `they will meet their next interviewer shortly, for "${nextRoundTitle}"`
    : "the team will be in touch about the next steps";
  const tone =
    dials.warmth === "high"
      ? "Be warm about it."
      : dials.warmth === "low"
        ? "Keep it brief and formal."
        : "Keep it polite and simple.";
  return [
    NOTE_HEADER,
    "- That was their last answer, so close the interview now. Do not ask another question.",
    `- Thank them for their time, by name if you know it, and say that ${next}. Do not say how they did.`,
    `- Two or three short sentences. ${tone}`,
  ].join("\n");
}
