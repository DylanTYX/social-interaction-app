/**
 * Measures how accurate, stable and complete the answer scoring is.
 *
 *   npm run eval:scoring              # 3 runs per fixture
 *   npm run eval:scoring -- --runs=5
 *   npm run eval:scoring -- --only=hr
 *   npm run eval:scoring -- --json
 *
 * Every run calls OpenAI: it costs money and needs OPENAI_API_KEY.
 */

import {
  type AnalysisResult,
  analyzeResponse,
} from "@/modules/assessment/domain/response-analyzer";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";
import { ANALYZER_MODEL, retirementNotice } from "@/shared/llm/models";
import { UsageCollector } from "@/shared/llm/token-usage";

import { type EvalFixture, FIXTURES, selectFixtures } from "./fixtures";
import { inBand, printSummary, type RunResult, summarise } from "./report";
import { flagValue, hasFlag } from "../../lib/args";
import { type OpenAIAccess, readApiKey } from "../lib/openai";
import { errorMessage } from "../lib/report";
import { mean, stdDev } from "../lib/stats";

const REQUIRED_FIELDS = [
  "overallScore",
  "strengths",
  "gaps",
  "followupTopics",
] as const;

/**
 * Fields the model left out. The analyzer fills the gaps with defaults, so most
 * of them only show in `omittedFields`.
 */
function missingFrom(analysis: AnalysisResult): string[] {
  const missing: string[] = REQUIRED_FIELDS.filter(
    (field) => analysis[field] === undefined || analysis[field] === null,
  );
  missing.push(...(analysis.omittedFields ?? []));
  if (isTechnicalRound(analysis.roundType) && !analysis.technicalScores) {
    missing.push("technicalScores");
  }
  return missing;
}

async function runFixture(
  fixture: EvalFixture,
  runs: number,
  { apiKey, usage }: OpenAIAccess,
): Promise<RunResult> {
  const result: RunResult = {
    fixture,
    scores: [],
    missingFields: [],
    errors: [],
  };
  for (let i = 0; i < runs; i += 1) {
    try {
      const analysis = await analyzeResponse(
        fixture.answer,
        fixture.question,
        apiKey,
        { roundType: fixture.roundType, usage },
      );
      result.scores.push(analysis.overallScore);
      result.missingFields.push(missingFrom(analysis));
    } catch (error) {
      result.errors.push(errorMessage(error));
    }
  }
  return result;
}

function printFixture({ fixture, scores }: RunResult) {
  const hits = scores.filter((score) => inBand(score, fixture)).length;
  const mark =
    scores.length === 0
      ? "ERROR"
      : hits === scores.length
        ? "PASS"
        : hits === 0
          ? "FAIL"
          : "MIXED";
  console.log(
    `${mark.padEnd(5)} ${fixture.id.padEnd(22)} ` +
      `expected ${fixture.band.padEnd(9)} ` +
      `got ${mean(scores).toFixed(1).padStart(5)} (sd ${stdDev(scores).toFixed(1)}) ` +
      `[${scores.join(", ")}]`,
  );
}

async function main() {
  const apiKey = readApiKey();
  if (!apiKey) return;

  const runs = Math.max(1, Number(flagValue("runs")) || 3);
  const json = hasFlag("json");
  const only = flagValue("only");
  const fixtures = selectFixtures(FIXTURES, only);
  if (fixtures.length === 0) {
    console.error(`No fixtures matched "${only}".`);
    process.exitCode = 1;
    return;
  }

  if (!json) {
    console.log(
      `Scoring ${fixtures.length} fixtures x ${runs} runs = ${
        fixtures.length * runs
      } analyzer calls on ${ANALYZER_MODEL}`,
    );
    const notice = retirementNotice(ANALYZER_MODEL);
    if (notice) console.log(`note: ${notice}`);
    console.log("");
  }

  const usage = new UsageCollector();
  const results: RunResult[] = [];
  for (const fixture of fixtures) {
    const result = await runFixture(fixture, runs, { apiKey, usage });
    results.push(result);
    if (!json) printFixture(result);
  }

  const summary = summarise(results, runs, usage);
  // Failed calls measured nothing, so the run must not look successful.
  if (summary.errors.length) process.exitCode = 1;

  if (!json) {
    printSummary(summary);
    return;
  }
  console.log(
    JSON.stringify(
      {
        summary,
        results: results.map(({ fixture, scores, missingFields, errors }) => ({
          id: fixture.id,
          roundType: fixture.roundType,
          band: fixture.band,
          scores,
          mean: mean(scores),
          stdDev: stdDev(scores),
          inBand: scores.filter((score) => inBand(score, fixture)).length,
          missingFields,
          errors,
        })),
      },
      null,
      2,
    ),
  );
}

void main();
