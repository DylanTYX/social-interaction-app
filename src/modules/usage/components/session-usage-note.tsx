"use client";

import { useTokenUsage } from "@/modules/usage/hooks/use-token-usage";
import { formatTokens, formatUsd } from "@/shared/lib/format";

/** What one interview cost to run. */
export function SessionUsageNote({ sessionId }: { sessionId: string }) {
  const { usage } = useTokenUsage({ sessionId });
  if (!usage || usage.totalTokens === 0) return null;

  return (
    <p className="text-xs text-muted-foreground tabular-nums print:hidden">
      This interview used {formatTokens(usage.totalTokens)} AI tokens
      {usage.costUsd !== null && `, about ${formatUsd(usage.costUsd)}`}.
    </p>
  );
}
