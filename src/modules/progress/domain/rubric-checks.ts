import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";
import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";

import type { MissingItem } from "./progress-insights";
import {
  asObject,
  finiteNumber,
  starJudged,
  starPart,
} from "./stored-analysis";

function omittedSet(row: AnswerScoreRow): Set<string> {
  return new Set(
    Array.isArray(row.omitted)
      ? row.omitted.filter(
          (field): field is string => typeof field === "string",
        )
      : [],
  );
}

interface Check {
  id: string;
  label: string;
  advice: string;
  /** True when missing, false when present, null when not judged. */
  test: (row: AnswerScoreRow, omitted: Set<string>) => boolean | null;
}

const CHECK_OFF_QUESTION: Check = {
  id: "off_question",
  label: "Drifted from the question",
  advice: "answer the question in your first sentence",
  test: (row, omitted) => {
    if (omitted.has("responseQuality.addressesExplicitly")) return null;
    const value = asObject(row.quality)?.addressesExplicitly;
    return typeof value === "boolean" ? !value : null;
  },
};

const CHECK_NO_EXAMPLE: Check = {
  id: "no_example",
  label: "No concrete example",
  advice: "anchor the answer in one real situation",
  test: (row, omitted) => {
    if (omitted.has("specificityMetrics.concreteExamples")) return null;
    const value = finiteNumber(asObject(row.specificity)?.concreteExamples);
    return value === null ? null : value === 0;
  },
};

const BEHAVIOURAL_CHECKS: Check[] = [
  {
    id: "no_result",
    label: "No outcome stated",
    advice: "end on what changed",
    test: (row) =>
      starJudged(row.star)
        ? starPart(row.star, "result")?.present === false
        : null,
  },
  {
    id: "result_unquantified",
    label: "Outcome without a number",
    advice: "put a number on the result",
    test: (row) => {
      const result = starPart(row.star, "result");
      if (!starJudged(row.star) || result?.present !== true) return null;
      return typeof result.quantified === "boolean" ? !result.quantified : null;
    },
  },
  {
    id: "ownership",
    label: "Your own part unclear",
    advice: "say what you did, not what the team did",
    test: (row) => {
      const action = starPart(row.star, "action");
      const ownership = finiteNumber(action?.ownership);
      if (!starJudged(row.star) || action?.present !== true) return null;
      return ownership === null ? null : ownership < 5;
    },
  },
  {
    id: "action_vague",
    label: "Actions stayed general",
    advice: "name the specific steps you took",
    test: (row) => {
      const action = starPart(row.star, "action");
      const specificity = finiteNumber(action?.specificity);
      if (!starJudged(row.star) || action?.present !== true) return null;
      return specificity === null ? null : specificity < 5;
    },
  },
  CHECK_NO_EXAMPLE,
  CHECK_OFF_QUESTION,
];

const TECHNICAL_CHECKS: Check[] = [
  {
    id: "thinking_hidden",
    label: "Reasoning not said out loud",
    advice: "say why as well as what",
    test: (row, omitted) => {
      if (omitted.has("responseQuality.thinkingVisible")) return null;
      const value = asObject(row.quality)?.thinkingVisible;
      return typeof value === "boolean" ? !value : null;
    },
  },
  CHECK_NO_EXAMPLE,
  CHECK_OFF_QUESTION,
];

/** "Put a number on the result" is no help with "why do you want this job?" */
const CONVERSATIONAL_CHECKS: Check[] = [CHECK_NO_EXAMPLE, CHECK_OFF_QUESTION];

function checksFor(type: InterviewRoundType): Check[] {
  if (isTechnicalRound(type)) return TECHNICAL_CHECKS;
  return type === "behavioral" ? BEHAVIOURAL_CHECKS : CONVERSATIONAL_CHECKS;
}

/** Most often missing first; only checks that were judged at least once. */
export function findMissing(
  type: InterviewRoundType,
  rows: readonly AnswerScoreRow[],
): MissingItem[] {
  return checksFor(type)
    .map((check) => {
      let answers = 0;
      let checked = 0;
      for (const row of rows) {
        const verdict = check.test(row, omittedSet(row));
        if (verdict === null) continue;
        checked += 1;
        if (verdict) answers += 1;
      }
      return {
        id: check.id,
        label: check.label,
        advice: check.advice,
        answers,
        checked,
      };
    })
    .filter((item) => item.checked > 0)
    .sort((a, b) => b.answers / b.checked - a.answers / a.checked);
}
