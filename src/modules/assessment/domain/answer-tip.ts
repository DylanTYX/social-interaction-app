import type { AnalysisResult } from "./response-analyzer";

export interface AnswerTip {
  /** What worked, when something did. */
  strength: string | null;
  /** The one thing to do next. */
  nextStep: string;
}

/** The single piece of coaching shown after an answer. */
export function deriveTip(
  analysis: Pick<AnalysisResult, "strengths" | "gaps" | "nextStep">,
): AnswerTip | null {
  const nextStep = analysis.nextStep ?? analysis.gaps[0];
  if (!nextStep) return null;
  return {
    strength: analysis.strengths[0] ? sentence(analysis.strengths[0]) : null,
    nextStep: sentence(nextStep),
  };
}

function sentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}
