import type { UsageRecord } from "@/shared/llm/token-usage";

import {
  costOf,
  type CostSummary,
  PRICING_CHECKED_ON,
  summariseCost,
} from "./pricing";

/**
 * Turns recorded model calls into figures for the usage page. Server-only, so
 * the price table never reaches the browser.
 */

const PURPOSE_LABELS: Record<string, string> = {
  interviewer: "Asking questions",
  analyzer: "Scoring your answers",
  coach: "Coaching and stronger answers",
  summary: "Keeping track of the conversation",
  embedding: "Reading your job description",
  "jd-clean": "Tidying a pasted job description",
  "resume-profile": "Reading your resume (retired)",
};

function purposeLabel(callSite: string): string {
  return PURPOSE_LABELS[callSite] ?? callSite;
}

interface UsagePurpose {
  callSite: string;
  label: string;
  calls: number;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
  /** Prompt plus completion. */
  totalTokens: number;
  /** Null when no model in this group has a price. */
  costUsd: number | null;
}

export interface UsageSummary {
  calls: number;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
  totalTokens: number;
  /** Null when nothing could be priced. */
  costUsd: number | null;
  withoutCachingUsd: number | null;
  savedByCachingUsd: number | null;
  cacheHitRate: number;
  unpricedModels: string[];
  /** ISO yyyy-mm-dd. */
  pricingCheckedOn: string;
  purposes: UsagePurpose[];
}

/** Null when no record has a price. */
function groupCost(records: UsageRecord[]): number | null {
  let total = 0;
  let priced = false;
  for (const record of records) {
    const cost = costOf(record);
    if (cost === null) continue;
    priced = true;
    total += cost.totalUsd;
  }
  return priced ? total : null;
}

export function summariseUsage(records: readonly UsageRecord[]): UsageSummary {
  const byPurpose = new Map<string, UsageRecord[]>();
  for (const record of records) {
    const existing = byPurpose.get(record.callSite);
    if (existing) existing.push(record);
    else byPurpose.set(record.callSite, [record]);
  }

  const purposes: UsagePurpose[] = [...byPurpose.entries()]
    .map(([callSite, group]) => {
      const promptTokens = group.reduce((sum, r) => sum + r.promptTokens, 0);
      const completionTokens = group.reduce(
        (sum, r) => sum + r.completionTokens,
        0,
      );
      return {
        callSite,
        label: purposeLabel(callSite),
        calls: group.length,
        promptTokens,
        completionTokens,
        cachedTokens: group.reduce((sum, r) => sum + r.cachedTokens, 0),
        totalTokens: promptTokens + completionTokens,
        costUsd: groupCost(group),
      };
    })
    .sort((a, b) => b.totalTokens - a.totalTokens);

  const cost: CostSummary = summariseCost(records);
  const priced = records.length > 0 && cost.unpricedModels.length < 1;
  const anyPriced = purposes.some((purpose) => purpose.costUsd !== null);

  return {
    calls: records.length,
    promptTokens: cost.promptTokens,
    completionTokens: cost.completionTokens,
    cachedTokens: cost.cachedTokens,
    totalTokens: cost.promptTokens + cost.completionTokens,
    costUsd: anyPriced ? cost.totalUsd : null,
    // Only comparable when every record has a price.
    withoutCachingUsd: priced ? cost.withoutCachingUsd : null,
    savedByCachingUsd: priced ? cost.savedByCachingUsd : null,
    cacheHitRate: cost.cacheHitRate,
    unpricedModels: cost.unpricedModels,
    pricingCheckedOn: PRICING_CHECKED_ON,
    purposes,
  };
}
