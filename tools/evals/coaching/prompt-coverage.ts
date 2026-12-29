/** The free part of the eval: does each round's prompt name its own rubric? */

import { rubricFor } from "@/modules/assessment/domain/rubrics";
import { buildCoachSystemPrompt } from "@/modules/coaching/domain/coach-prompt";
import {
  type InterviewRoundType,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";

import { printBanner } from "../lib/report";
import { mean } from "../lib/stats";

interface RubricCoverage {
  roundType: InterviewRoundType;
  stated: number;
  total: number;
  missing: string[];
}

/** How many of the criteria a round is scored on its coach prompt names. */
function rubricCoverage(): RubricCoverage[] {
  return ROUND_TYPES.map((roundType) => {
    const prompt = buildCoachSystemPrompt(roundType).toLowerCase();
    const criteria = rubricFor(roundType).map(({ label }) => label);
    const missing = criteria.filter(
      (criterion) => !prompt.includes(criterion.toLowerCase()),
    );
    return {
      roundType,
      stated: criteria.length - missing.length,
      total: criteria.length,
      missing,
    };
  });
}

export function measurePrompts() {
  const prompts = ROUND_TYPES.map((roundType) => ({
    roundType,
    prompt: buildCoachSystemPrompt(roundType),
  }));

  // Lines unique to one round show how much its rubric adds.
  const allLines = prompts.map((p) => p.prompt.split("\n").filter(Boolean));
  const shared = allLines[0].filter((line) =>
    allLines.every((lines) => lines.includes(line)),
  );
  const unique = prompts.map((p, i) => ({
    roundType: p.roundType,
    lines: allLines[i].filter((line) => !shared.includes(line)).length,
  }));

  return {
    distinct: new Set(prompts.map((p) => p.prompt)).size,
    total: ROUND_TYPES.length,
    coverage: rubricCoverage(),
    unique,
    shared: shared.length,
    // About four characters to a token.
    estimatedTokens: Math.round(mean(prompts.map((p) => p.prompt.length / 4))),
  };
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function printPrompts({
  distinct,
  total,
  coverage,
  unique,
  shared,
  estimatedTokens,
}: ReturnType<typeof measurePrompts>): void {
  const statedNow = sum(coverage.map((c) => c.stated));
  const criteriaTotal = sum(coverage.map((c) => c.total));

  printBanner("DETERMINISTIC — no API calls, identical on every run");

  console.log("\nPrompt differentiation across round types");
  console.log(`  distinct system prompts     ${distinct} of ${total}`);
  console.log(`  lines shared by all six     ${shared}`);
  for (const entry of unique) {
    console.log(
      `  lines unique to ${entry.roundType.padEnd(14)} ${entry.lines}`,
    );
  }

  console.log(
    "\nRubric coverage — criteria from the rubric named in the prompt",
  );
  console.log(
    "  (the criteria the analyzer will actually score the answer on)",
  );
  console.log("");
  for (const { roundType, stated, total: criteria } of coverage) {
    const flag = stated === criteria ? " " : "!";
    console.log(`${flag} ${roundType.padEnd(15)} ${stated}/${criteria}`);
  }
  console.log(`\n  total                 ${statedNow}/${criteriaTotal}`);

  console.log(
    `\nEstimated system-prompt size  ~${estimatedTokens} tokens, cached per round type`,
  );
}
