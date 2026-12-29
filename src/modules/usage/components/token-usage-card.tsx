"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";

import {
  type UsageSummary,
  type UsageWindow,
  useTokenUsage,
} from "@/modules/usage/hooks/use-token-usage";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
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
        description={error}
        onRetry={() => void refresh()}
      />
    );
  }

  const hasUsage = status === "ready" && usage !== null && usage.calls > 0;

  return (
    <Card className="gap-0 py-0">
      <Collapsible>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          {status === "loading" ? (
            <Skeleton className="h-6 w-56" />
          ) : (
            <p className="text-foreground">
              {hasUsage ? describeUsage(usage) : "Nothing used in this period."}
            </p>
          )}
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

        {hasUsage && (
          <>
            <CollapsibleTrigger className="group/usage flex w-full cursor-pointer items-center gap-1.5 rounded-b-xl border-t border-border px-5 py-3 text-left text-sm font-medium text-foreground/80 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              What it was used for
              <ChevronRight className="ml-auto size-4 transition-transform group-data-[state=open]/usage:rotate-90 motion-reduce:transition-none" />
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t border-border">
              <UsageDetails usage={usage} />
            </CollapsibleContent>
          </>
        )}
      </Collapsible>
    </Card>
  );
}

function describeUsage({ totalTokens, costUsd }: UsageSummary): string {
  const tokens = `${formatTokens(totalTokens)} tokens`;
  return costUsd === null ? tokens : `${tokens}, about ${formatUsd(costUsd)}`;
}

/** What the tokens bought, and how they are counted. */
function UsageDetails({ usage }: { usage: UsageSummary }) {
  return (
    <>
      <div className="hidden grid-cols-[minmax(0,1fr)_5rem_6rem_6rem] gap-4 border-b border-border px-5 py-2 sm:grid">
        <p className={PANEL_LABEL}>Use</p>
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
                {purpose.costUsd === null ? "—" : formatUsd(purpose.costUsd)}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="space-y-1.5 border-t border-border px-5 py-4 text-xs leading-5 text-muted-foreground">
        <p>
          A token is about three-quarters of a word. Each answer takes two
          calls: one to mark it, and one to write the next question.
        </p>
        {usage.savedByCachingUsd !== null && usage.savedByCachingUsd > 0 && (
          <p>
            Reusing the unchanged part of each prompt saved{" "}
            {formatUsd(usage.savedByCachingUsd)} of this.
          </p>
        )}
        <p>
          An estimate, from published prices checked on {usage.pricingCheckedOn}
          . It counts only your own practice.
        </p>
        {usage.unpricedModels.length > 0 && (
          <p>
            No published price here for {usage.unpricedModels.join(", ")}, so
            those calls are counted in the tokens but not in the cost.
          </p>
        )}
      </div>
    </>
  );
}
