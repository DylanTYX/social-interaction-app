/** Turns the judged follow-ups into one result per dial. */

import type { DialLevel } from "@/modules/personas/domain/dials";

import {
  type Expectation,
  EXPECTATIONS,
  HELD_CONSTANT,
  isFromArm,
  JUDGE_AXES,
  type JudgeAxis,
  type JudgedDial,
} from "./experiment-design";
import { bootstrapDiffCI, mean } from "../lib/stats";

export interface Followup {
  cell: string;
  dial: JudgedDial | null;
  level: DialLevel | null;
  run: number;
  /** The move the app chose for this run, or null for the control. */
  strategy: string | null;
  text: string;
  scores: Record<JudgeAxis, number>;
  shape: TextShape;
  reasoning: string;
}

interface TextShape {
  words: number;
  sentences: number;
  questions: number;
  hedges: number;
  /** Whether the follow-up quotes the candidate's own wording back at them. */
  echoesCandidate: boolean;
}

const HEDGES =
  /\b(maybe|perhaps|possibly|might|could|somewhat|a bit|sort of|kind of|if you don't mind|feel free|no worries|take your time)\b/gi;

/** Words in the answer long enough to be distinctive. */
const ANSWER_WORDS = new Set(
  HELD_CONSTANT.answer
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 6),
);

export function describeShape(text: string): TextShape {
  const words = text.split(/\s+/).filter(Boolean);
  const echoed = words.filter((word) =>
    ANSWER_WORDS.has(word.toLowerCase().replace(/[^a-z]/g, "")),
  );
  return {
    words: words.length,
    sentences: (text.match(/[.!?]+/g) ?? []).length,
    questions: (text.match(/\?/g) ?? []).length,
    hedges: (text.match(HEDGES) ?? []).length,
    // Two, so one incidental "stakeholders" does not count as an echo.
    echoesCandidate: echoed.length >= 2,
  };
}

interface AxisResult {
  axis: JudgeAxis;
  lowMean: number;
  mediumMean: number;
  highMean: number;
  /** high minus low, the effect of turning the dial up. */
  difference: number;
  ci: [number, number];
  /** True when low ≤ medium ≤ high, or the reverse. */
  monotonic: boolean;
  /** True when the 95% interval for the difference excludes zero. */
  separates: boolean;
}

export interface DialResult {
  dial: JudgedDial;
  expectation: Expectation;
  axes: AxisResult[];
  /** The axis the dial moved most, which may not be the one expected. */
  largestEffect: JudgeAxis;
  expectationHeld: boolean;
}

function axisResult(
  axis: JudgeAxis,
  low: number[],
  medium: number[],
  high: number[],
): AxisResult {
  const lowMean = mean(low);
  const highMean = mean(high);
  const mediumMean = mean(medium);
  const difference = highMean - lowMean;

  // The samples are independent, so the interval resamples each group.
  const ci = bootstrapDiffCI(low, high);

  return {
    axis,
    lowMean,
    mediumMean,
    highMean,
    difference,
    ci,
    monotonic:
      (lowMean <= mediumMean && mediumMean <= highMean) ||
      (lowMean >= mediumMean && mediumMean >= highMean),
    separates: (ci[0] > 0 && ci[1] > 0) || (ci[0] < 0 && ci[1] < 0),
  };
}

/** Scores on one axis, leaving out failed ratings. */
export function scoresOn(axis: JudgeAxis, followups: Followup[]): number[] {
  return followups.map((row) => row.scores[axis]).filter(Number.isFinite);
}

export function analyseDial(
  dial: JudgedDial,
  followups: Followup[],
): DialResult {
  const expectation = EXPECTATIONS[dial];
  const at = (level: DialLevel, axis: JudgeAxis) =>
    scoresOn(
      axis,
      followups.filter((row) => isFromArm(row, dial, level)),
    );
  const axes = JUDGE_AXES.map((axis) =>
    axisResult(axis, at("low", axis), at("medium", axis), at("high", axis)),
  );
  const largest = axes.reduce((best, row) =>
    Math.abs(row.difference) > Math.abs(best.difference) ? row : best,
  );
  const intended = axes.find((row) => row.axis === expectation.axis);

  return {
    dial,
    expectation,
    axes,
    largestEffect: largest.axis,
    expectationHeld: Boolean(intended?.separates && intended.difference > 0),
  };
}
