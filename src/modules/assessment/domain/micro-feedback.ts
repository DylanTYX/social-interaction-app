import type { AnalysisResult } from "./response-analyzer";

export type MicroFeedbackTone = "positive" | "constructive" | "neutral";

export interface MicroFeedbackResult {
  hint: string;
  tone: MicroFeedbackTone;
}

/** The coaching hint shown under each answer. */
export function deriveMicroFeedback(
  analysis: AnalysisResult,
): MicroFeedbackResult {
  const strength = firstUseful(analysis.strengths);
  const gap = firstUseful(analysis.gaps);
  const score = Number.isFinite(analysis.overallScore)
    ? analysis.overallScore
    : 0;

  if (score >= 75 && strength && !gap) {
    return { hint: sentence(strength), tone: "positive" };
  }

  if (strength && gap) {
    return {
      hint: sentence(`${strength} — next, ${lowerFirst(gap)}`),
      tone: score >= 65 ? "positive" : "constructive",
    };
  }

  if (gap) {
    return { hint: sentence(gap), tone: "constructive" };
  }

  if (strength) {
    return { hint: sentence(strength), tone: "positive" };
  }

  return {
    hint: "Keep going — add one concrete example next.",
    tone: "neutral",
  };
}

function firstUseful(items: string[] | undefined): string | null {
  if (!Array.isArray(items)) return null;
  for (const item of items) {
    if (typeof item === "string" && item.trim()) return item.trim();
  }
  return null;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function sentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const clipped =
    clean.length > 140 ? `${clean.slice(0, 137).trimEnd()}…` : clean;
  return /[.!?…]$/.test(clipped) ? clipped : `${clipped}.`;
}
