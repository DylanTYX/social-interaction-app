/**
 * Measures whether different interviewer personas really interview differently.
 *
 *   npm run eval:personas                       # prompts and dials: free, offline
 *   npm run eval:personas -- --live             # + the per-dial experiment
 *   npm run eval:personas -- --live --runs=5
 *   npm run eval:personas -- --live --presets   # compares two presets instead
 *   npm run eval:personas -- --json
 *
 * `--live` calls OpenAI: it costs money and needs OPENAI_API_KEY.
 */

import { INTERVIEWER_MODEL, judgeWarning } from "@/shared/llm/models";

import { runDialExperiment } from "./live-report";
import { measureOffline, printOffline } from "./offline-report";
import { comparePresets, printPresetComparison } from "./preset-comparison";
import { flagValue, hasFlag } from "../../lib/args";
import { readApiKey } from "../lib/openai";

/** The key for a live run, or null after reporting why it cannot start. */
function prepareLiveRun(): string | null {
  const apiKey = readApiKey();
  const warning = apiKey && judgeWarning(INTERVIEWER_MODEL, "interviewer");
  if (warning) console.warn(warning);
  return apiKey;
}

async function main() {
  const runs = Math.max(1, Number(flagValue("runs")) || 3);
  const json = hasFlag("json");
  const live = hasFlag("live");

  const deterministic = measureOffline();
  if (!json) printOffline(deterministic);

  if (!live) {
    console.log(
      json
        ? JSON.stringify({ deterministic }, null, 2)
        : "\nRun with --live to generate and judge real follow-ups (costs money).",
    );
    return;
  }

  const apiKey = prepareLiveRun();
  if (!apiKey) return;

  let empirical;
  if (hasFlag("presets")) {
    empirical = await comparePresets(runs, apiKey);
    if (!json) printPresetComparison(empirical);
  } else {
    empirical = await runDialExperiment(runs, apiKey, !json);
  }
  if (json) console.log(JSON.stringify({ deterministic, empirical }, null, 2));
}

void main();
