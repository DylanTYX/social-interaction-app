/**
 * Statistics shared by the evals. The coaching samples are small, so the sign
 * test is exact and the bootstrap is seeded to give the same interval each run.
 */

import { mulberry32 } from "../../lib/random";

export function mean(values: number[]): number {
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : Number.NaN;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance =
    values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/** Cohen's d for paired samples. */
export function pairedCohensD(differences: number[]): number {
  const sd = stdDev(differences);
  return sd === 0 ? Number.NaN : mean(differences) / sd;
}

function logFactorial(n: number): number {
  let total = 0;
  for (let i = 2; i <= n; i += 1) total += Math.log(i);
  return total;
}

function binomialPmf(k: number, n: number): number {
  return Math.exp(
    // With p = 0.5, p^k (1-p)^(n-k) is 2^-n.
    logFactorial(n) - logFactorial(k) - logFactorial(n - k) - n * Math.LN2,
  );
}

/** Exact two-sided binomial sign test at p = 0.5. */
export function signTestP(successes: number, n: number): number {
  if (n === 0) return Number.NaN;

  const extreme = Math.max(successes, n - successes);
  let tail = 0;
  for (let k = extreme; k <= n; k += 1) tail += binomialPmf(k, n);

  return Math.min(1, 2 * tail);
}

/** Percentile bootstrap CI for the mean. */
export function bootstrapCI(
  values: number[],
  { draws = 5000, seed = 20260816, level = 0.95 } = {},
): [number, number] {
  if (values.length < 2) return [Number.NaN, Number.NaN];

  const random = mulberry32(seed);
  const means: number[] = [];

  for (let d = 0; d < draws; d += 1) {
    let total = 0;
    for (let i = 0; i < values.length; i += 1) {
      total += values[Math.floor(random() * values.length)];
    }
    means.push(total / values.length);
  }

  means.sort((a, b) => a - b);
  const alpha = (1 - level) / 2;
  const lo = means[Math.floor(alpha * draws)];
  const hi = means[Math.min(draws - 1, Math.ceil((1 - alpha) * draws) - 1)];
  return [lo, hi];
}

/** 95% interval for the difference between two independent groups. */
export function bootstrapDiffCI(
  low: number[],
  high: number[],
  { draws = 5000, seed = 20260816, level = 0.95 } = {},
): [number, number] {
  if (low.length < 2 || high.length < 2) return [Number.NaN, Number.NaN];

  const random = mulberry32(seed);
  const differences: number[] = [];

  for (let d = 0; d < draws; d += 1) {
    let lowTotal = 0;
    for (let i = 0; i < low.length; i += 1) {
      lowTotal += low[Math.floor(random() * low.length)];
    }
    let highTotal = 0;
    for (let i = 0; i < high.length; i += 1) {
      highTotal += high[Math.floor(random() * high.length)];
    }
    differences.push(highTotal / high.length - lowTotal / low.length);
  }

  differences.sort((a, b) => a - b);
  const alpha = (1 - level) / 2;
  return [
    differences[Math.floor(alpha * draws)],
    differences[Math.min(draws - 1, Math.ceil((1 - alpha) * draws) - 1)],
  ];
}

/** Pearson correlation. */
export function pearson(xs: number[], ys: number[]): number {
  if (xs.length !== ys.length || xs.length < 2) return Number.NaN;

  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;

  for (let i = 0; i < xs.length; i += 1) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }

  return dx === 0 || dy === 0 ? Number.NaN : num / Math.sqrt(dx * dy);
}
