/** The `--live` arm: one dial at a time, blind-judged. */

import { DIAL_LEVELS } from "@/modules/personas/domain/dials";
import { summariseCost } from "@/modules/usage/domain/pricing";

import { runExperiment } from "./experiment";
import type { DialResult } from "./experiment-analysis";
import { buildCells, isFromArm, JUDGED_DIALS } from "./experiment-design";
import {
  formatNumber,
  formatRunCost,
  printBanner,
  reportFailedCalls,
} from "../lib/report";
import { mean } from "../lib/stats";

/** `print` is false for `--json`, where only the data may reach stdout. */
export async function runDialExperiment(
  runs: number,
  apiKey: string,
  print: boolean,
) {
  if (print) {
    console.log("");
    printBanner(
      `LIVE — ${buildCells().length} arms x ${runs} runs, one dial at a time, blind-judged`,
    );
  }

  const { usage, ...result } = await runExperiment(runs, apiKey, (line) => {
    if (print) console.log(line);
  });
  const { totalUsd, promptTokens, completionTokens } = summariseCost(
    usage.all(),
  );
  const report = {
    ...result,
    costUsd: totalUsd,
    promptTokens,
    completionTokens,
  };
  if (print) printReport(report);
  return report;
}

export type DialExperimentReport = Awaited<
  ReturnType<typeof runDialExperiment>
>;

function printReport(report: DialExperimentReport) {
  console.log("\n--- control: no persona at all ---");
  for (const axis of report.control) {
    console.log(
      `  ${axis.axis.padEnd(15)} mean ${formatNumber(axis.mean)}  sd ${formatNumber(axis.stdDev)}`,
    );
  }

  console.log(
    `\n  Every axis is rated for every follow-up, so a dial that moves an axis`,
  );
  console.log(
    `  it was not designed to move shows up as a failure of orthogonality.`,
  );
  console.log(`  * = the 95% interval for high-low excludes zero.`);

  for (const dial of report.dials) printDialResult(dial);

  const held = report.dials.filter((dial) => dial.expectationHeld).length;
  console.log(
    `\n  ${held} of ${report.dials.length} pre-registered expectations held.`,
  );

  printFollowupShapes(report);

  console.log(`\n  cost of this run       ${formatRunCost(report)}`);
  reportFailedCalls(report.errors);
}

/** Every axis is printed, so an unintended effect shows as well. */
function printDialResult(result: DialResult) {
  const { expectation } = result;
  const verdict = result.expectationHeld ? "HELD" : "NOT SHOWN";

  console.log(`\n--- ${result.dial} ---`);
  console.log(`  expected: ${expectation.axis} increases`);
  console.log(`  because:  ${expectation.why}`);
  console.log(
    `  verdict:  ${verdict}   largest effect: ${result.largestEffect}`,
  );
  console.log("      axis              low   med  high   high-low   95% CI");

  for (const axis of result.axes) {
    const flag = axis.separates ? "*" : " ";
    const intended = axis.axis === expectation.axis ? "<-" : "  ";
    console.log(
      `   ${intended} ${axis.axis.padEnd(15)}` +
        `${formatNumber(axis.lowMean).padStart(4)}  ` +
        `${formatNumber(axis.mediumMean).padStart(4)}  ` +
        `${formatNumber(axis.highMean).padStart(4)}   ` +
        `${formatNumber(axis.difference).padStart(6)}${flag}  ` +
        `[${formatNumber(axis.ci[0])}, ${formatNumber(axis.ci[1])}]` +
        `${axis.monotonic ? "  monotonic" : ""}`,
    );
  }
}

function printFollowupShapes({ followups }: DialExperimentReport) {
  console.log("\n--- what the follow-ups looked like ---");
  for (const dial of JUDGED_DIALS) {
    for (const level of DIAL_LEVELS) {
      const rows = followups.filter((row) => isFromArm(row, dial, level));
      if (!rows.length) continue;
      const echoes = rows.filter((row) => row.shape.echoesCandidate).length;
      console.log(
        `  ${`${dial} ${level}`.padEnd(24)} ` +
          `${formatNumber(mean(rows.map((r) => r.shape.words)), 0).padStart(3)} words  ` +
          `${formatNumber(mean(rows.map((r) => r.shape.questions)))} questions  ` +
          `${formatNumber(mean(rows.map((r) => r.shape.hedges)))} hedges  ` +
          `echoes the answer ${echoes}/${rows.length}`,
      );
    }
  }
}
