/**
 * Measures whether different interviewer personas really interview differently.
 *
 *   npm run eval:personas                       # prompts and dials: free, offline
 *   npm run eval:personas -- --live             # + the per-dial experiment
 *   npm run eval:personas -- --live --runs=5
 *   npm run eval:personas -- --live --presets   # compares two presets instead
 *   npm run eval:personas -- --json
 *   npm run eval:personas -- --artifacts        # saves reports to eval-output/
 *
 * `--live` calls OpenAI: it costs money and needs OPENAI_API_KEY.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { INTERVIEWER_MODEL, judgeWarning } from "@/shared/llm/models";

import { type DialExperimentReport, runDialExperiment } from "./live-report";
import { measureOffline, printOffline } from "./offline-report";
import { comparePresets, printPresetComparison } from "./preset-comparison";
import { renderHtml } from "./report-html";
import { flagValue, hasFlag } from "../../lib/args";
import { readApiKey } from "../lib/openai";
import { provenanceLine } from "../lib/provenance";

/** Git-ignored; chosen results are copied to docs/evaluation/results by hand. */
const OUTPUT_DIR = "eval-output";
const LIVE_JSON = `${OUTPUT_DIR}/persona-eval-live.json`;

/** The key for a live run, or null after reporting why it cannot start. */
function prepareLiveRun(): string | null {
  const apiKey = readApiKey();
  const warning = apiKey && judgeWarning(INTERVIEWER_MODEL, "interviewer");
  if (warning) console.warn(warning);
  return apiKey;
}

/** Collects what `run` prints; `echo` also shows it, for a run that takes long. */
async function captureOutput<T>(
  run: () => T | Promise<T>,
  { echo }: { echo: boolean },
): Promise<{ value: T; text: string }> {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => {
    lines.push(args.join(" "));
    if (echo) original(...args);
  };
  try {
    const value = await run();
    return { value, text: `${lines.join("\n")}\n` };
  } finally {
    console.log = original;
  }
}

function writeArtifact(path: string, contents: string): void {
  writeFileSync(path, contents);
  console.log(`wrote ${path}`);
}

async function writeArtifacts(live: boolean, runs: number): Promise<void> {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const offline = measureOffline();
  const { text } = await captureOutput(() => printOffline(offline), {
    echo: false,
  });
  writeArtifact(`${OUTPUT_DIR}/persona-eval.txt`, text);

  let experiment: DialExperimentReport | null = null;
  if (live) {
    const apiKey = prepareLiveRun();
    if (!apiKey) return;
    const captured = await captureOutput(
      () => runDialExperiment(runs, apiKey, true),
      { echo: true },
    );
    experiment = captured.value;
    writeArtifact(`${OUTPUT_DIR}/persona-eval-live.txt`, captured.text);
    writeArtifact(LIVE_JSON, `${JSON.stringify(experiment, null, 2)}\n`);
  } else if (existsSync(LIVE_JSON)) {
    experiment = JSON.parse(
      readFileSync(LIVE_JSON, "utf8"),
    ) as DialExperimentReport;
    console.log(`reusing ${LIVE_JSON} (run with --live to regenerate it)`);
  }

  writeArtifact(
    `${OUTPUT_DIR}/persona-eval.html`,
    renderHtml(
      offline,
      experiment,
      provenanceLine("npm run eval:personas -- --artifacts"),
    ),
  );
}

async function main() {
  const runs = Math.max(1, Number(flagValue("runs")) || 3);
  const json = hasFlag("json");
  const live = hasFlag("live");

  if (hasFlag("artifacts")) {
    await writeArtifacts(live, runs);
    return;
  }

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
