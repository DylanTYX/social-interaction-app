/** Summarises the scoring runs and prints them. */

import { scoreAnswerHeuristically } from "@/modules/assessment/domain/answer-heuristics";
import { formatExactUsd, summariseCost } from "@/modules/usage/domain/pricing";
import { ANALYZER_MODEL } from "@/shared/llm/models";
import type { UsageCollector } from "@/shared/llm/token-usage";

import {
  BAND_RANGES,
  BANDS,
  type EvalFixture,
  type QualityBand,
} from "./fixtures";
import { formatNumber as num, reportFailedCalls } from "../lib/report";
import { mean, stdDev } from "../lib/stats";

export interface RunResult {
  fixture: EvalFixture;
  scores: number[];
  /** Parts the model left unmarked, per run. */
  missingFields: string[][];
  /** Every mark it gave, from 1 to 5. */
  marks: number[];
  errors: string[];
}

export function inBand(score: number, { band }: EvalFixture): boolean {
  const [low, high] = BAND_RANGES[band];
  return score >= low && score <= high;
}

const countInBand = ({ scores, fixture }: RunResult) =>
  scores.filter((score) => inBand(score, fixture)).length;

const scoresOf = (results: RunResult[]) => results.flatMap((r) => r.scores);

/** How far apart strong and weak answers score. */
function bandMeans(rows: { band: QualityBand; score: number }[]) {
  const meanOf = (band: QualityBand) =>
    mean(rows.filter((row) => row.band === band).map((row) => row.score));
  const strong = meanOf("strong");
  const weak = meanOf("weak");
  return { strong, weak, separation: strong - weak };
}

/** Accuracy per round type, worst first. */
function accuracyByRoundType(results: RunResult[]) {
  return [...new Set(results.map((r) => r.fixture.roundType))]
    .map((roundType) => {
      const rows = results.filter((r) => r.fixture.roundType === roundType);
      const runs = scoresOf(rows).length;
      const hits = rows.reduce((total, row) => total + countInBand(row), 0);
      return { roundType, runs, accuracy: runs ? hits / runs : Number.NaN };
    })
    .sort((a, b) => a.accuracy - b.accuracy);
}

/** The range each band's scores really cover. */
function observedRanges(results: RunResult[]) {
  return BANDS.map((band) => {
    const scores = scoresOf(results.filter((r) => r.fixture.band === band));
    const min = scores.length ? Math.min(...scores) : Number.NaN;
    const max = scores.length ? Math.max(...scores) : Number.NaN;
    return { band, min, max, spread: max - min };
  });
}

/** The same fixtures through the free keyword heuristic, as a control. */
function baseline(fixtures: EvalFixture[]) {
  const rows = fixtures.map((fixture) => ({
    fixture,
    band: fixture.band,
    score: scoreAnswerHeuristically(fixture.answer).score,
  }));
  const hits = rows.filter((row) => inBand(row.score, row.fixture)).length;
  return {
    accuracy: hits / rows.length,
    separation: bandMeans(rows).separation,
  };
}

export function summarise(
  results: RunResult[],
  runsPerFixture: number,
  usage: UsageCollector,
) {
  const totalRuns = scoresOf(results).length;
  const bandHits = results.reduce((total, row) => total + countInBand(row), 0);
  const missing = results.flatMap((r) => r.missingFields);
  const incomplete = missing.filter((fields) => fields.length > 0).length;
  const marks = results.flatMap((r) => r.marks);
  const deviations = results.map((r) => stdDev(r.scores));
  const analyzer = bandMeans(
    results.flatMap(({ fixture, scores }) =>
      scores.map((score) => ({ band: fixture.band, score })),
    ),
  );
  const control = baseline(results.map((r) => r.fixture));
  const cost = summariseCost(usage.all());

  const countScores = (
    isMiss: (score: number, range: [number, number]) => boolean,
  ) =>
    results.reduce(
      (total, { fixture, scores }) =>
        total +
        scores.filter((score) => isMiss(score, BAND_RANGES[fixture.band]))
          .length,
      0,
    );

  return {
    model: ANALYZER_MODEL,
    fixtures: results.length,
    runsPerFixture,
    totalRuns,
    bandAccuracy: totalRuns ? bandHits / totalRuns : 0,
    meanStdDev: mean(deviations),
    maxStdDev: Math.max(...deviations),
    strongMean: analyzer.strong,
    weakMean: analyzer.weak,
    separation: analyzer.separation,
    byRoundType: accuracyByRoundType(results),
    scoredTooHigh: countScores((score, [, high]) => score > high),
    scoredTooLow: countScores((score, [low]) => score < low),
    bandSpread: observedRanges(results),
    baselineAccuracy: control.accuracy,
    baselineSeparation: control.separation,
    fieldCompleteness: totalRuns ? 1 - incomplete / missing.length : 0,
    /** Zero when the model does not report token likelihoods. */
    marksBetweenLevels: marks.length
      ? marks.filter((mark) => !Number.isInteger(mark)).length / marks.length
      : 0,
    errors: results.flatMap((r) => r.errors),
    cost: {
      totalUsd: cost.totalUsd,
      promptTokens: cost.promptTokens,
      completionTokens: cost.completionTokens,
      avgPromptTokensPerCall: totalRuns ? cost.promptTokens / totalRuns : 0,
      unpricedModels: cost.unpricedModels,
    },
  };
}

export function printSummary(summary: ReturnType<typeof summarise>): void {
  console.log("\n--- summary ---");
  console.log(
    `Separation         ${num(summary.separation)} points  (strong ${num(summary.strongMean)} vs weak ${num(summary.weakMean)})`,
  );
  console.log(`Band accuracy      ${(summary.bandAccuracy * 100).toFixed(1)}%`);
  console.log(`Mean std dev       ${num(summary.meanStdDev, 2)} points`);
  console.log(`Worst std dev      ${num(summary.maxStdDev, 2)} points`);
  console.log(
    `Field completeness ${(summary.fieldCompleteness * 100).toFixed(1)}%`,
  );

  console.log(
    `Between two levels ${(summary.marksBetweenLevels * 100).toFixed(1)}% of marks`,
  );

  if (summary.scoredTooHigh || summary.scoredTooLow) {
    console.log(
      `Misses             ${summary.scoredTooHigh} scored too high, ${summary.scoredTooLow} too low`,
    );
  }

  console.log("\nBand accuracy by round type");
  for (const row of summary.byRoundType) {
    const bar = "#"
      .repeat(Math.round((row.accuracy || 0) * 20))
      .padEnd(20, ".");
    console.log(
      `  ${row.roundType.padEnd(16)} ${bar} ${(row.accuracy * 100).toFixed(0).padStart(3)}%  (${row.runs} runs)`,
    );
  }

  console.log("\nObserved range per band");
  for (const row of summary.bandSpread) {
    const [lo, hi] = BAND_RANGES[row.band];
    console.log(
      `  ${row.band.padEnd(9)} expected ${String(lo).padStart(3)}-${String(hi).padEnd(3)}  observed ${num(row.min, 0).padStart(3)}-${num(row.max, 0).padEnd(3)}  (spread ${num(row.spread, 0)})`,
    );
  }

  console.log("\nAgainst a keyword-heuristic baseline (no API calls)");
  console.log(
    `  separation      analyzer ${num(summary.separation)}  vs baseline ${num(summary.baselineSeparation)}  (${num(summary.separation / summary.baselineSeparation, 1)}x)`,
  );
  console.log(
    `  band accuracy   analyzer ${(summary.bandAccuracy * 100).toFixed(1)}%  vs baseline ${(summary.baselineAccuracy * 100).toFixed(1)}%`,
  );
  console.log(
    `\nAvg prompt tokens  ${num(summary.cost.avgPromptTokensPerCall, 0)} per analyzer call`,
  );
  console.log(
    `Total tokens       ${summary.cost.promptTokens} in / ${summary.cost.completionTokens} out`,
  );
  console.log(`Cost of this run   ${formatExactUsd(summary.cost.totalUsd)}`);
  if (summary.cost.unpricedModels.length) {
    console.log(
      `  (unpriced: ${summary.cost.unpricedModels.join(", ")} — add to src/modules/usage/domain/pricing.ts)`,
    );
  }
  reportFailedCalls(summary.errors);
}
