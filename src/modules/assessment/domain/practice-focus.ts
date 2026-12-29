import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import {
  averageCriteria,
  type CriterionAverage,
  readCriteria,
} from "./criteria";
import { sanitizeNotes } from "./response-analyzer";
import { rubricFor } from "./rubrics";

export interface MarkedCriterion extends CriterionAverage {
  /** What answers at about this level look like. */
  description: string;
}

/** The one thing to work on next. */
export interface PracticeFocus {
  criterion: MarkedCriterion;
  /** The analyzer's advice on the answer that did worst on it. */
  nextStep: string | null;
}

type StoredAnalysis = Record<string, unknown> | null;

/** Nothing is worth fixing once every part is about this good. */
const NOTHING_TO_FIX_FROM = 4.5;

export function readNextStep(analysis: StoredAnalysis): string | null {
  return sanitizeNotes([analysis?.nextStep])[0] ?? null;
}

/** The marks for each part of an interview, and the one to work on. */
export function readMarks(
  roundType: InterviewRoundType | null | undefined,
  analyses: readonly StoredAnalysis[],
): { criteria: MarkedCriterion[]; focus: PracticeFocus | null } {
  const marked = analyses.map((analysis) => ({
    analysis,
    levels: readCriteria(roundType, analysis),
  }));
  const rubric = rubricFor(roundType);
  const criteria = averageCriteria(
    roundType,
    marked.map(({ levels }) => levels),
  ).map((criterion) => ({
    ...criterion,
    description:
      rubric.find(({ key }) => key === criterion.key)?.anchors[
        Math.round(criterion.average) - 1
      ] ?? "",
  }));

  if (criteria.length === 0) return { criteria, focus: null };
  // The first of equals wins: a rubric lists its most important part first.
  const criterion = criteria.reduce((a, b) => (b.average < a.average ? b : a));
  if (criterion.average >= NOTHING_TO_FIX_FROM) {
    return { criteria, focus: null };
  }

  const level = ({ levels }: (typeof marked)[number]) =>
    levels[criterion.key] ?? Infinity;
  const worst = marked.reduce((a, b) => (level(b) < level(a) ? b : a));
  return {
    criteria,
    focus: { criterion, nextStep: readNextStep(worst.analysis) },
  };
}
