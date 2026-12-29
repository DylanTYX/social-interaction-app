/** The free part of the eval: does each round's prompt name its own rubric? */

import { buildCoachSystemPrompt } from "@/modules/coaching/domain/coach-prompt";
import {
  type InterviewRoundType,
  ROUND_RUBRIC_LABELS,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import {
  isTechnicalRound,
  rubricCriteria,
} from "@/modules/rounds/domain/round-types";

import { printBanner } from "../lib/report";
import { mean } from "../lib/stats";

/** The prompt used before round-specific rubrics, kept as a baseline. */
function legacyCoachSystemPrompt(roundType: InterviewRoundType): string {
  const guidance = isTechnicalRound(roundType)
    ? `This is a ${ROUND_RUBRIC_LABELS[roundType]} question. A strong answer is structured: clarify the problem, state assumptions, reason through tradeoffs out loud, and land on a concrete approach with complexity/impact.`
    : "This is a behavioral question. A strong answer uses the STAR structure (Situation, Task, Action, Result) with a specific, first-person example and a quantified outcome.";

  return [
    "You are an expert interview coach. Given an interview question and the candidate's actual answer, produce concrete, instructive feedback.",
    guidance,
    "Return ONLY a JSON object with this exact shape:",
    '{"suggestedAnswer": string, "rewrite": string, "tips": string[]}',
    "- suggestedAnswer: an exemplary answer to the question (concise, realistic, first-person, 4-8 sentences). Invent plausible specifics where needed.",
    "- rewrite: the candidate's OWN answer improved — keep their facts and example, but tighten structure, add specificity, and fix weak spots. Do not fabricate major new achievements.",
    "- tips: 2-4 short, specific, actionable improvements (max ~12 words each).",
    "No markdown, no commentary outside the JSON.",
  ].join("\n");
}

interface RubricCoverage {
  roundType: InterviewRoundType;
  stated: number;
  total: number;
  missing: string[];
}

/** How many of the criteria a round is scored on its coach prompt names. */
function rubricCoverage(
  build: (type: InterviewRoundType) => string,
): RubricCoverage[] {
  return ROUND_TYPES.map((roundType) => {
    const prompt = build(roundType).toLowerCase();
    const criteria = rubricCriteria(roundType);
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
    coverage: rubricCoverage(buildCoachSystemPrompt),
    unique,
    shared: shared.length,
    // About four characters to a token.
    estimatedTokens: Math.round(mean(prompts.map((p) => p.prompt.length / 4))),
    legacy: {
      distinct: new Set(ROUND_TYPES.map(legacyCoachSystemPrompt)).size,
      coverage: rubricCoverage(legacyCoachSystemPrompt),
    },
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
  legacy,
}: ReturnType<typeof measurePrompts>): void {
  const statedNow = sum(coverage.map((c) => c.stated));
  const statedBefore = sum(legacy.coverage.map((c) => c.stated));
  const criteriaTotal = sum(coverage.map((c) => c.total));

  printBanner("DETERMINISTIC — no API calls, identical on every run");
  console.log(
    "\n'before' is the two-branch prompt this replaced, reproduced verbatim in",
  );
  console.log("this file as a control. No checkout needed.");

  console.log("\nPrompt differentiation across round types");
  console.log(
    `  distinct system prompts     ${distinct} of ${total}        (before: ${legacy.distinct} of ${total})`,
  );
  console.log(`  lines shared by all six     ${shared}`);
  for (const entry of unique) {
    console.log(
      `  lines unique to ${entry.roundType.padEnd(14)} ${entry.lines}`,
    );
  }

  console.log(
    "\nRubric coverage — criteria from ROUND_TYPE_SPECS.rubric named in the prompt",
  );
  console.log(
    "  (the criteria the analyzer will actually score the answer on)",
  );
  console.log("");
  for (let i = 0; i < coverage.length; i += 1) {
    const now = coverage[i];
    const before = legacy.coverage[i];
    const flag = now.stated === now.total ? " " : "!";
    const moved = now.stated !== before.stated ? "  <-- was silent here" : "";
    console.log(
      `${flag} ${now.roundType.padEnd(15)} ${now.stated}/${now.total}` +
        `   (before ${before.stated}/${before.total})${moved}`,
    );
  }
  console.log(
    `\n  total                 ${statedNow}/${criteriaTotal}   (before ${statedBefore}/${criteriaTotal})`,
  );

  console.log(
    `\nEstimated system-prompt size  ~${estimatedTokens} tokens, cached per round type`,
  );
}
