/**
 * Measures whether the coach's rewrites score higher than the original answers.
 *
 *   npm run eval:coaching                      # prompt checks: free, offline
 *   npm run eval:coaching -- --live            # + coach and analyzer calls
 *   npm run eval:coaching -- --live --runs=3
 *   npm run eval:coaching -- --live --only=hr
 *   npm run eval:coaching -- --live --recovery # + round types told apart?
 *   npm run eval:coaching -- --live --json
 *
 * `--live` calls OpenAI: it costs money and needs OPENAI_API_KEY. The analyzer
 * marks against the same rubric the coach is given, so read the score change
 * together with the word-count and invented-fact checks.
 */

import { summariseCost } from "@/modules/usage/domain/pricing";
import { COACH_MODEL, judgeWarning } from "@/shared/llm/models";
import { UsageCollector } from "@/shared/llm/token-usage";

import {
  type CoachingFixture,
  evaluateFixture,
  type FixtureOutcome,
} from "./evaluate-fixture";
import { COACH_FIXTURES } from "./fixtures";
import { printLiveReport, summarise } from "./live-report";
import { measurePrompts, printPrompts } from "./prompt-coverage";
import { measureRubricRecovery, printRubricRecovery } from "./rubric-recovery";
import { flagValue, hasFlag } from "../../lib/args";
import { readApiKey } from "../lib/openai";
import { errorMessage } from "../lib/report";
import { FIXTURES, selectFixtures } from "../scoring/fixtures";

async function main() {
  const runs = Math.max(1, Number(flagValue("runs")) || 2);
  const only = flagValue("only");
  const json = hasFlag("json");

  const deterministic = measurePrompts();
  if (!json) printPrompts(deterministic);

  if (!hasFlag("live")) {
    console.log(
      json
        ? JSON.stringify({ deterministic }, null, 2)
        : "\nDeterministic layer only. Add --live to run the coach and the analyzer,\nwhich costs money and needs OPENAI_API_KEY.",
    );
    return;
  }

  const apiKey = readApiKey();
  if (!apiKey) return;
  const warning = judgeWarning(COACH_MODEL, "coach");
  if (warning) console.warn(warning);

  const fixtures = selectFixtures<CoachingFixture>(
    [...FIXTURES, ...COACH_FIXTURES],
    only,
  );
  if (fixtures.length === 0) {
    console.error(`--only=${only} matched no fixtures.`);
    process.exitCode = 1;
    return;
  }

  const usage = new UsageCollector();
  const outcomes: FixtureOutcome[] = [];
  const errors: string[] = [];
  for (const fixture of fixtures) {
    try {
      outcomes.push(await evaluateFixture(fixture, runs, { apiKey, usage }));
    } catch (error) {
      errors.push(`${fixture.id}: ${errorMessage(error)}`);
    }
  }

  const { totalUsd, promptTokens, completionTokens } = summariseCost(
    usage.all(),
  );
  const cost = { costUsd: totalUsd, promptTokens, completionTokens };
  const summary = summarise(outcomes, runs);
  if (!json) printLiveReport(outcomes, summary, cost, errors);

  let recovered = null;
  if (hasFlag("recovery")) {
    recovered = await measureRubricRecovery({
      apiKey,
      usage: new UsageCollector(),
    });
    if (!json) printRubricRecovery(recovered);
  }

  if (json) {
    console.log(
      JSON.stringify(
        {
          deterministic,
          summary: { ...summary, costUsd: totalUsd, errors },
          outcomes,
          recovered,
        },
        null,
        2,
      ),
    );
  }
}

void main();
