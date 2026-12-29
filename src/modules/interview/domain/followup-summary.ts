import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

function excerpt(text: string, wordLimit = 3): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, wordLimit).join(" ");
}

export function summarizeFollowup(
  strategy: InterviewStrategy,
  analysis: AnalysisResult,
): string {
  const topic = analysis.followupTopics[0] ?? "the response";
  const actionSnippet = excerpt(analysis.starAnalysis.action.summary || "", 4);

  if (strategy === "ACKNOWLEDGE_STRENGTH") {
    return `Strong response on ${topic}. Raise the bar with a harder follow-up on the reasoning.`;
  }

  if (strategy === "DRILL_SPECIFICITY" && actionSnippet) {
    return `Ask for a concrete example of ${actionSnippet}.`;
  }

  return `Focus on ${topic}.`;
}
