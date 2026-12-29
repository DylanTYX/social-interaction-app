"use client";

import { useState } from "react";

import {
  type UsageWindow,
  useTokenUsage,
} from "@/modules/usage/hooks/use-token-usage";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Figure } from "@/shared/components/figure";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatTokens, formatUsd } from "@/shared/lib/format";

const WINDOWS: { value: UsageWindow; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

/** What your practice has cost to run, in tokens and in money. */
export function TokenUsageCard() {
  const [usageWindow, setUsageWindow] = useState<UsageWindow>("30d");
  const { usage, status, error, refresh } = useTokenUsage({
    window: usageWindow,
  });

  if (status === "error") {
    return (
      <ErrorStateCard
        title="Couldn't load your usage"
        description={error ?? "Something went wrong."}
        onRetry={() => void refresh()}
      />
    );
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <p className={PANEL_LABEL}>Tokens used</p>
          {status === "loading" ? (
            <Skeleton className="mt-2 h-8 w-32" />
          ) : (
            <Figure className="mt-1">
              {formatTokens(usage?.totalTokens ?? 0)}
            </Figure>
          )}
          {status === "ready" && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {usage?.costUsd === null || usage === null
                ? "No cost to show yet"
                : `About ${formatUsd(usage.costUsd)} at list prices`}
            </p>
          )}
        </div>
        <Select
          value={usageWindow}
          onValueChange={(next) => setUsageWindow(next as UsageWindow)}
        >
          <SelectTrigger size="sm" className="w-40" aria-label="Usage period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WINDOWS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {status === "loading" ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
        </div>
      ) : !usage || usage.calls === 0 ? (
        <div className="px-5 py-4">
          <EmptyStateCard
            title="Nothing used in this period"
            description="Tokens are counted when you practise: each question asked, each answer scored, each document read."
          />
        </div>
      ) : (
        <>
          <div className="hidden grid-cols-[minmax(0,1fr)_5rem_6rem_6rem] gap-4 border-b border-border px-5 py-2 sm:grid">
            <p className={PANEL_LABEL}>What the tokens bought</p>
            <p className={`${PANEL_LABEL} text-right`}>Calls</p>
            <p className={`${PANEL_LABEL} text-right`}>Tokens</p>
            <p className={`${PANEL_LABEL} text-right`}>Cost</p>
          </div>
          <dl className="divide-y divide-border">
            {usage.purposes.map((purpose) => (
              <div
                key={purpose.callSite}
                // On phones the figures run together on one line under the
                // label; from `sm` they line up as columns.
                className="flex flex-col gap-0.5 px-5 py-3 text-sm sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_6rem_6rem] sm:gap-x-4 sm:gap-y-1"
              >
                <dt className="font-medium text-foreground">{purpose.label}</dt>
                <div className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground sm:contents">
                  <dd className="text-muted-foreground tabular-nums sm:text-right">
                    {purpose.calls.toLocaleString()}
                    <span className="sm:sr-only"> calls</span>
                  </dd>
                  <span className="sm:hidden" aria-hidden>
                    ·
                  </span>
                  <dd className="text-muted-foreground tabular-nums sm:text-right sm:text-foreground/80">
                    {formatTokens(purpose.totalTokens)}
                    <span className="sm:sr-only"> tokens</span>
                  </dd>
                  <span className="sm:hidden" aria-hidden>
                    ·
                  </span>
                  <dd className="text-muted-foreground tabular-nums sm:text-right sm:text-foreground/80">
                    {purpose.costUsd === null
                      ? "—"
                      : formatUsd(purpose.costUsd)}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          <div className="space-y-1.5 border-t border-border px-5 py-4 text-xs leading-5 text-muted-foreground">
            {usage.savedByCachingUsd !== null &&
              usage.savedByCachingUsd > 0 && (
                <p>
                  Reusing the unchanged part of each prompt saved{" "}
                  {formatUsd(usage.savedByCachingUsd)} of this.
                </p>
              )}
            <p>
              An estimate, from published prices checked on{" "}
              {usage.pricingCheckedOn}. It counts only your own practice.
            </p>
            {usage.unpricedModels.length > 0 && (
              <p>
                No published price here for {usage.unpricedModels.join(", ")},
                so those calls are counted in the tokens but not in the cost.
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
