/** Console formatting shared by the evals. */

import { formatExactUsd } from "@/modules/usage/domain/pricing";

const RULE = "=".repeat(72);

export function printBanner(title: string): void {
  console.log(RULE);
  console.log(title);
  console.log(RULE);
}

export function formatNumber(value: number, digits = 1): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "n/a";
}

export function formatSigned(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "n/a";
  return `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function formatRunCost(cost: {
  costUsd: number;
  promptTokens: number;
  completionTokens: number;
}): string {
  return `${formatExactUsd(cost.costUsd)} (${cost.promptTokens} in / ${cost.completionTokens} out)`;
}

/**
 * Lists the first failed calls and makes the process exit non-zero: a run with
 * failures measured fewer samples than its report claims.
 */
export function reportFailedCalls(errors: string[]): void {
  if (!errors.length) return;
  process.exitCode = 1;
  console.log(`\n  ${errors.length} errors:`);
  for (const error of errors.slice(0, 5)) console.log(`    ${error}`);
}
