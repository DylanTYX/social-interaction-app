/** Turns the judged follow-ups into one result per dial. */

import type { DialKey } from "./dial-consumers";
import {
  type Expectation,
  EXPECTATIONS,
  HELD_CONSTANT,
  HIGH,
  JUDGE_AXES,
  type JudgeAxis,
  LOW,
} from "./experiment-design";
import { bootstrapDiffCI, mean } from "../lib/stats";

export interface Followup {
  cell: string;
  dial: DialKey | null;
  level: number | null;
  run: number;
  /** The strategy the engine chose for this run, or null for the control. */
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
  /** Whether a pivot opened the subject it was told to open. */
  opensPivotTarget: boolean;
}

const HEDGES =
  /\b(maybe|perhaps|possibly|might|could|somewhat|a bit|sort of|kind of|if you don't mind|feel free|no worries|take your time)\b/gi;

/** Words from the subject a pivot is told to open, none of them in the answer. */
const PIVOT_TARGET_WORDS = [
  "incident",
  "outage",
  "production",
  "on-call",
  "oncall",
];

/** Words in the answer long enough to be distinctive. */
const ANSWER_WORDS = new Set(
  HELD_CONSTANT.answer
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 6),
);

export function describeShape(text: string): TextShape {
  const lower = text.toLowerCase();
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
    opensPivotTarget: PIVOT_TARGET_WORDS.some((word) => lower.includes(word)),
  };
}

interface AxisResult {
  axis: JudgeAxis;
  lowMean: number;
  neutralMean: number;
  highMean: number;
  /** high minus low, the effect of turning the dial up. */
  difference: number;
  ci: [number, number];
  /** True when low ≤ neutral ≤ high, or the reverse. */
  monotonic: boolean;
  /** True when the 95% interval for the difference excludes zero. */
  separates: boolean;
}

export interface DialResult {
  dial: DialKey;
  expectation: Expectation;
  axes: AxisResult[];
  /** The axis the dial moved most, which may not be the one expected. */
  largestEffect: JudgeAxis;
  expectationHeld: boolean;
}

function axisResult(
  axis: JudgeAxis,
  low: number[],
  neutral: number[],
  high: number[],
): AxisResult {
  const lowMean = mean(low);
  const highMean = mean(high);
  const neutralMean = mean(neutral);
  const difference = highMean - lowMean;

  // The samples are independent, so the interval resamples each group.
  const ci = bootstrapDiffCI(low, high);

  return {
    axis,
    lowMean,
    neutralMean,
    highMean,
    difference,
    ci,
    monotonic:
      (lowMean <= neutralMean && neutralMean <= highMean) ||
      (lowMean >= neutralMean && neutralMean >= highMean),
    separates: (ci[0] > 0 && ci[1] > 0) || (ci[0] < 0 && ci[1] < 0),
  };
}

/** Every score on one axis from one arm, leaving out failed ratings. */
export function scoresAt(
  followups: Followup[],
  dial: DialKey | null,
  level: number | null,
  axis: JudgeAxis,
): number[] {
  return followups
    .filter((row) => row.dial === dial && row.level === level)
    .map((row) => row.scores[axis])
    .filter(Number.isFinite);
}

export function analyseDial(dial: DialKey, followups: Followup[]): DialResult {
  const expectation = EXPECTATIONS[dial];
  const axes = JUDGE_AXES.map((axis) =>
    axisResult(
      axis,
      scoresAt(followups, dial, LOW, axis),
      scoresAt(followups, null, 5, axis),
      scoresAt(followups, dial, HIGH, axis),
    ),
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
    expectationHeld:
      expectation.axis === null
        ? !axes.some((row) => row.separates)
        : Boolean(
            intended?.separates &&
            (expectation.direction === "increase"
              ? intended.difference > 0
              : intended.difference < 0),
          ),
  };
}
