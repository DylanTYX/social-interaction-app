import { drillCategoryForRoundType } from "@/modules/question-bank";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

/** A drill for a type of round, working on one part of its rubric if given. */
export function drillHref(
  roundType: InterviewRoundType,
  criterionKey?: string,
): string {
  const params = new URLSearchParams({
    topic: drillCategoryForRoundType(roundType),
  });
  if (criterionKey) params.set("focus", criterionKey);
  return `/dashboard/drills?${params}`;
}
