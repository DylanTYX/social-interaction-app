import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

import {
  type DeliveryDials,
  deliveryLines,
  escalationLine,
} from "./persona-delivery";

export const STRATEGY_LABEL: Partial<Record<InterviewStrategy, string>> = {
  ACKNOWLEDGE_STRENGTH: "RAISE_THE_BAR",
};

/** A pivot leaves the current topic; every other move stays on it. */
function isPivot(strategy: InterviewStrategy): boolean {
  return strategy === "PIVOT_TOPIC";
}

export function buildSteeringBlock(
  analysis: AnalysisResult,
  strategy: InterviewStrategy,
  decisionReason: string,
  nextFocus: string,
  difficulty: number,
  escalate: boolean,
  slowDown: boolean,
  persona?: DeliveryDials,
): string {
  const pivoting = isPivot(strategy);
  const topGap = pivoting ? undefined : analysis.gaps?.[0];
  const topStrength = analysis.strengths?.[0];
  const lines = [
    "Interviewer notes for your next question (private; never read out or refer to):",
    `- Their last answer scored ${Math.round(analysis.overallScore)}/100.`,
    `- Approach: ${STRATEGY_LABEL[strategy] ?? strategy} — ${decisionReason}`,
    ...(pivoting
      ? [
          "- Do not ask anything further about the story they just told. Open the new subject instead.",
        ]
      : [`- Focus the next question on: ${nextFocus}.`]),
    `- Aim for difficulty ${difficulty}/10.`,
  ];
  if (topStrength && !pivoting) {
    lines.push(
      `- What held up: ${topStrength}. Use it to decide how far to push; do not grade it out loud.`,
    );
  }
  if (topGap) {
    lines.push(`- The main gap to test: ${topGap}.`);
  }
  if (escalate) {
    lines.push(
      persona
        ? escalationLine(persona)
        : "- The answer was weak or repeated; be firmer and push for specifics.",
    );
  } else if (slowDown) {
    lines.push(
      "- The answer was strong; go one level deeper on reasoning or tradeoffs, without grading it.",
    );
  }
  // Last, because models follow the end of a prompt most reliably.
  if (persona) {
    const phrases = [
      ...new Set(
        (analysis.languageSignals?.signals ?? []).flatMap(
          (signal) => signal.markers,
        ),
      ),
    ];
    lines.push(...deliveryLines(persona, strategy, phrases));
  }
  return lines.join("\n");
}
