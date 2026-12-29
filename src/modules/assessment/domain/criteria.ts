import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import {
  type Criterion,
  HIGHEST_LEVEL,
  LOWEST_LEVEL,
  rubricFor,
} from "./rubrics";

/** Level per criterion key; null when the question did not call for it. */
export type CriterionLevels = Record<string, number | null>;

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function clampLevel(value: number): number {
  return Math.min(HIGHEST_LEVEL, Math.max(LOWEST_LEVEL, value));
}

function numberAt(source: unknown, path: string): number | null {
  const value = path
    .split(".")
    .reduce<unknown>(
      (node, key) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[key]
          : undefined,
      source,
    );
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Turns a 0-10 judgement from an older analysis into a level. */
function legacyLevel(criterion: Criterion, analysis: unknown): number | null {
  const values = (criterion.legacy ?? []).flatMap((path) => {
    const value = numberAt(analysis, path);
    return value === null ? [] : [value];
  });
  return values.length > 0 ? clampLevel(average(values) / 2) : null;
}

/** The levels in a stored analysis, whichever version of the app wrote it. */
export function readCriteria(
  roundType: InterviewRoundType | null | undefined,
  analysis: unknown,
): CriterionLevels {
  const rubric = rubricFor(roundType);
  const stored = (analysis as { criteria?: unknown } | null | undefined)
    ?.criteria;
  if (stored && typeof stored === "object") {
    return Object.fromEntries(
      rubric.map(({ key }) => {
        const level = numberAt(stored, key);
        return [key, level === null ? null : clampLevel(level)];
      }),
    );
  }

  const levels = rubric.map(
    (criterion) => [criterion.key, legacyLevel(criterion, analysis)] as const,
  );
  // An older analysis that left the rubric out was stored as all zeros.
  const judged = levels.some(
    ([, level]) => level !== null && level > LOWEST_LEVEL,
  );
  return Object.fromEntries(
    levels.map(([key, level]) => [key, judged ? level : null]),
  );
}

/** The mean of the criteria that applied, on the stored 0-100 scale. */
export function overallScore(levels: CriterionLevels): number | null {
  const judged = Object.values(levels).filter(
    (level): level is number => level !== null,
  );
  return judged.length > 0 ? Math.round(average(judged) * 20) : null;
}

export interface CriterionAverage {
  key: string;
  label: string;
  advice: string;
  /** From 1 to 5. */
  average: number;
  /** How many answers were judged on it. */
  answers: number;
}

/** In rubric order, leaving out criteria no answer was judged on. */
export function averageCriteria(
  roundType: InterviewRoundType | null | undefined,
  answers: readonly CriterionLevels[],
): CriterionAverage[] {
  return rubricFor(roundType).flatMap(({ key, label, advice }) => {
    const levels = answers.flatMap((answer) => {
      const level = answer[key];
      return typeof level === "number" ? [level] : [];
    });
    return levels.length > 0
      ? [
          {
            key,
            label,
            advice,
            average: average(levels),
            answers: levels.length,
          },
        ]
      : [];
  });
}

/** Null when nothing was judged or two criteria tie for lowest. */
export function weakestCriterion<T extends { average: number }>(
  criteria: readonly T[],
): T | null {
  const [lowest, next] = [...criteria].sort((a, b) => a.average - b.average);
  if (!lowest || (next && next.average === lowest.average)) return null;
  return lowest;
}
