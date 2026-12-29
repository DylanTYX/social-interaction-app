import type { UsageRecord } from "@/shared/llm/token-usage";

/** USD per 1,000,000 tokens. */
interface ModelPrice {
  input: number;
  cachedInput: number;
  /** 0 for embedding models, which produce no output tokens. */
  output: number;
  /** GPT-5.6 and later charge extra for tokens written to the prompt cache. */
  cacheWrite?: number;
}

/** GPT-5.6 and later do not cache shorter prompts. */
const CACHE_MIN_PROMPT_TOKENS = 1024;

/** When the rates below were last compared with OpenAI's price list. */
export const PRICING_CHECKED_ON = "2026-10-20";

export const MODEL_PRICING: Record<string, ModelPrice> = {
  "gpt-6-sol": { input: 2, cachedInput: 0.2, output: 10, cacheWrite: 2.5 },
  "gpt-6-luna": {
    input: 0.1,
    cachedInput: 0.01,
    output: 0.5,
    cacheWrite: 0.125,
  },
  "gpt-5.6-terra": { input: 2, cachedInput: 0.2, output: 12, cacheWrite: 2.5 },
  "gpt-5.6-luna": {
    input: 0.2,
    cachedInput: 0.02,
    output: 1.2,
    cacheWrite: 0.25,
  },
  "gpt-5": { input: 1.25, cachedInput: 0.125, output: 10 },
  "gpt-5-mini": { input: 0.25, cachedInput: 0.025, output: 2 },
  "gpt-5-nano": { input: 0.05, cachedInput: 0.005, output: 0.4 },
  "gpt-4o-mini": { input: 0.15, cachedInput: 0.075, output: 0.6 },
  // Only used as the judge in the model comparison eval.
  "gpt-4.1": { input: 2, cachedInput: 0.5, output: 8 },
  "gpt-4o": { input: 2.5, cachedInput: 1.25, output: 10 },
  "text-embedding-3-small": { input: 0.02, cachedInput: 0.02, output: 0 },
  "text-embedding-3-large": { input: 0.13, cachedInput: 0.13, output: 0 },
};

interface CostBreakdown {
  /** Prompt tokens billed at the full rate. */
  uncachedInputUsd: number;
  cachedInputUsd: number;
  outputUsd: number;
  totalUsd: number;
}

/** Null when the model has no price listed here. */
export function costOf(record: UsageRecord): CostBreakdown | null {
  const price = MODEL_PRICING[record.model];
  if (!price) return null;

  // Prevents a negative charge if the recorded counts are inconsistent.
  const cached = Math.min(record.cachedTokens, record.promptTokens);
  const uncached = record.promptTokens - cached;

  // On these models, uncached tokens are billed at the higher cache-write rate.
  const uncachedRate =
    price.cacheWrite !== undefined &&
    record.promptTokens >= CACHE_MIN_PROMPT_TOKENS
      ? price.cacheWrite
      : price.input;
  const uncachedInputUsd = (uncached / 1_000_000) * uncachedRate;
  const cachedInputUsd = (cached / 1_000_000) * price.cachedInput;
  const outputUsd = (record.completionTokens / 1_000_000) * price.output;

  return {
    uncachedInputUsd,
    cachedInputUsd,
    outputUsd,
    totalUsd: uncachedInputUsd + cachedInputUsd + outputUsd,
  };
}

export function costWithoutCaching(record: UsageRecord): number | null {
  const price = MODEL_PRICING[record.model];
  if (!price) return null;

  return (
    (record.promptTokens / 1_000_000) * price.input +
    (record.completionTokens / 1_000_000) * price.output
  );
}

export interface CostSummary {
  totalUsd: number;
  withoutCachingUsd: number;
  savedByCachingUsd: number;
  /** Cached tokens divided by prompt tokens, including unpriced records. */
  cacheHitRate: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  unpricedModels: string[];
}

export function summariseCost(records: readonly UsageRecord[]): CostSummary {
  let totalUsd = 0;
  let withoutCachingUsd = 0;
  let promptTokens = 0;
  let cachedTokens = 0;
  let completionTokens = 0;
  const unpriced = new Set<string>();

  for (const record of records) {
    promptTokens += record.promptTokens;
    cachedTokens += Math.min(record.cachedTokens, record.promptTokens);
    completionTokens += record.completionTokens;

    const cost = costOf(record);
    const uncachedCost = costWithoutCaching(record);
    if (cost === null || uncachedCost === null) {
      unpriced.add(record.model);
      continue;
    }
    totalUsd += cost.totalUsd;
    withoutCachingUsd += uncachedCost;
  }

  return {
    totalUsd,
    withoutCachingUsd,
    savedByCachingUsd: withoutCachingUsd - totalUsd,
    cacheHitRate: promptTokens > 0 ? cachedTokens / promptTokens : 0,
    promptTokens,
    cachedTokens,
    completionTokens,
    unpricedModels: [...unpriced].sort(),
  };
}

/** Six decimal places, because one turn costs a fraction of a cent. */
export function formatExactUsd(value: number): string {
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}
