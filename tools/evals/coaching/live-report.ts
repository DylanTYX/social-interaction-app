/** Summarises the live run and prints it. */

import { ROUND_TYPES } from "@/modules/rounds/domain/interview-rounds";
import { COACH_MODEL } from "@/shared/llm/models";

import type { FixtureOutcome } from "./evaluate-fixture";
import {
  formatNumber as num,
  formatRunCost,
  formatSigned as signed,
  printBanner,
  reportFailedCalls,
} from "../lib/report";
import {
  bootstrapCI,
  mean,
  pairedCohensD,
  pearson,
  signTestP,
  stdDev,
} from "../lib/stats";
import { bandForScore, bandRank, BANDS } from "../scoring/fixtures";

export function summarise(outcomes: FixtureOutcome[], runs: number) {
  const usable = outcomes.filter((o) => Number.isFinite(o.uplift));
  const uplifts = usable.map((o) => o.uplift);
  const improved = uplifts.filter((u) => u > 0).length;
  const ties = uplifts.filter((u) => u === 0).length;

  // Ties are left out, as is standard for a sign test.
  const p = signTestP(improved, uplifts.length - ties);
  const ci = bootstrapCI(uplifts);

  // The analyzer's spread on identical text, which uplift has to exceed.
  const noiseFloor = mean(usable.map((o) => stdDev(o.originalScores)));

  const byBand = BANDS.map((band) => {
    const rows = usable.filter((o) => o.band === band);
    return { band, n: rows.length, uplift: mean(rows.map((o) => o.uplift)) };
  });

  const byRound = ROUND_TYPES.map((roundType) => {
    const rows = usable.filter((o) => o.roundType === roundType);
    return {
      roundType,
      n: rows.length,
      uplift: mean(rows.map((o) => o.uplift)),
    };
  }).filter((r) => r.n > 0);

  const wordDeltas = usable.map((o) => o.rewriteWords - o.originalWords);
  const lengthCorrelation = pearson(uplifts, wordDeltas);

  const promoted = usable.filter(
    (o) =>
      bandRank(bandForScore(o.rewriteScore)) >
      bandRank(bandForScore(mean(o.originalScores))),
  ).length;

  const modelStrong = outcomes.filter(
    (o) =>
      Number.isFinite(o.suggestedAnswerScore) &&
      bandForScore(o.suggestedAnswerScore) === "strong",
  ).length;

  const factsExpected = outcomes.reduce((s, o) => s + o.factsExpected, 0);
  const factsRetained = outcomes.reduce((s, o) => s + o.factsRetained, 0);

  return {
    fixtures: outcomes.length,
    runsPerFixture: runs,
    meanUplift: mean(uplifts),
    upliftCI: ci,
    improved,
    ties,
    signTestP: p,
    cohensDz: pairedCohensD(uplifts),
    noiseFloor,
    bandPromotions: promoted,
    suggestedAnswerStrong: modelStrong,
    byBand,
    byRound,
    meanWordDelta: mean(wordDeltas),
    lengthCorrelation,
    factRetention: factsExpected ? factsRetained / factsExpected : Number.NaN,
    novelPerRewrite: mean(outcomes.map((o) => o.novelQuantities.length)),
    unsupportedRate:
      outcomes.filter((o) => o.unsupportedClaims > 0).length /
      (outcomes.length || 1),
    coachGapCoverage: mean(
      outcomes.map((o) => o.coachGapCoverage).filter(Number.isFinite),
    ),
    heuristicGapCoverage: mean(
      outcomes.map((o) => o.heuristicGapCoverage).filter(Number.isFinite),
    ),
    fieldCompleteness:
      outcomes.filter((o) => o.omittedFields.length === 0).length /
      (outcomes.length || 1),
    repairedCount: outcomes.filter((o) => o.repaired).length,
    truncatedCount: outcomes.filter((o) => o.truncated).length,
  };
}

type CoachingSummary = ReturnType<typeof summarise>;

export function printLiveReport(
  outcomes: FixtureOutcome[],
  summary: CoachingSummary,
  cost: Parameters<typeof formatRunCost>[0],
  errors: string[],
): void {
  console.log("");
  printBanner(
    `LIVE — ${outcomes.length} fixtures, ${summary.runsPerFixture} original score(s) each, ${COACH_MODEL}`,
  );
  printUplift(outcomes, summary);
  printQualityChecks(outcomes, summary);
  console.log(`\n  cost of this run                  ${formatRunCost(cost)}`);
  reportFailedCalls(errors);
}

function printUplift(outcomes: FixtureOutcome[], summary: CoachingSummary) {
  const scored = outcomes.filter((o) => Number.isFinite(o.uplift)).length;
  const [low, high] = summary.upliftCI;

  for (const o of outcomes) {
    console.log(
      `  ${o.id.padEnd(22)} ${o.band.padEnd(9)} orig ${num(mean(o.originalScores)).padStart(5)}   ` +
        `rewrite ${num(o.rewriteScore).padStart(5)} (${signed(o.uplift).padStart(6)})   suggested ${num(o.suggestedAnswerScore).padStart(5)}`,
    );
  }

  console.log("\n--- headline ---");
  console.log(
    `  Uplift (rewrite − original)       ${signed(summary.meanUplift)} points   95% CI [${signed(low)}, ${signed(high)}]`,
  );
  console.log(
    `    improved                        ${summary.improved} of ${scored} fixtures   (exact sign test p = ${num(summary.signTestP, 4)})`,
  );
  console.log(
    `    effect size (Cohen's d_z)       ${num(summary.cohensDz, 2)}`,
  );
  console.log(
    `  Analyzer noise floor              ±${num(summary.noiseFloor, 2)} sd on identical text` +
      (summary.noiseFloor > 0
        ? `  →  uplift = ${num(Math.abs(summary.meanUplift) / summary.noiseFloor)}× noise`
        : ""),
  );
  console.log(
    `  Band promotion rate               ${summary.bandPromotions} of ${scored} rewrites moved up a band`,
  );
  console.log(
    `  Suggested answer reaches 'strong' ${summary.suggestedAnswerStrong} of ${outcomes.length}`,
  );

  console.log("\n--- uplift by band (the ceiling check) ---");
  for (const row of summary.byBand) {
    const bars = Number.isFinite(row.uplift)
      ? Math.max(0, Math.round(row.uplift))
      : 0;
    console.log(
      `  ${row.band.padEnd(10)} (n=${row.n})   ${signed(row.uplift).padStart(6)}   ${"#".repeat(Math.min(bars, 40))}`,
    );
  }

  console.log("\n--- uplift by round type ---");
  for (const row of summary.byRound) {
    console.log(
      `  ${row.roundType.padEnd(15)} ${signed(row.uplift).padStart(6)} (${row.n})`,
    );
  }
}

function printQualityChecks(
  outcomes: FixtureOutcome[],
  summary: CoachingSummary,
) {
  const sumOf = (field: "factsRetained" | "factsExpected") =>
    outcomes.reduce((total, outcome) => total + outcome[field], 0);

  console.log("\n--- or did it just make them longer? ---");
  console.log(
    `  mean word delta                   ${signed(summary.meanWordDelta, 0)} words`,
  );
  console.log(
    `  corr(uplift, word delta)          r = ${num(summary.lengthCorrelation, 2)}    <- high r means read uplift as a length effect`,
  );

  console.log("\n--- fact preservation ---");
  console.log(
    `  candidate quantities retained     ${num(summary.factRetention * 100)}%   (${sumOf("factsRetained")} of ${sumOf("factsExpected")})`,
  );
  console.log(
    `  novel quantities per rewrite      ${num(summary.novelPerRewrite, 2)}            <- proxy for fabrication, not proof`,
  );
  const offenders = outcomes.filter((o) => o.novelQuantities.length > 2);
  if (offenders.length) {
    console.log(
      `  rewrites with >2 novel            ${offenders.length}   [${offenders.map((o) => o.id).join(", ")}]`,
    );
  }
  console.log(
    `  rewrites with an unsupported claim (blind judge)   ${num(summary.unsupportedRate * 100)}%`,
  );

  console.log("\n--- do the tips name the analyzer's gaps? ---");
  console.log(
    `  coach tips        gap coverage    ${num(summary.coachGapCoverage, 2)}`,
  );
  console.log(
    `  heuristic tips    gap coverage    ${num(summary.heuristicGapCoverage, 2)}   <- control, no API call`,
  );
  console.log(
    "  (matcher is blind: which set is the coach's varies by fixture)",
  );

  console.log("\n--- contract conformance ---");
  console.log(
    `  field completeness                ${num(summary.fieldCompleteness * 100)}%`,
  );
  console.log(`  JSON repaired by jsonrepair       ${summary.repairedCount}`);
  console.log(`  truncated (finish_reason=length)  ${summary.truncatedCount}`);
  const warned = outcomes.flatMap((o) => o.contractWarnings);
  if (warned.length) {
    console.log(`  contract warnings                 ${warned.length}`);
    for (const w of [...new Set(warned)].slice(0, 5)) console.log(`    ${w}`);
  }
}
