"use client";

import { useCallback, useEffect, useState } from "react";

import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

export type UsageWindow = "7d" | "30d" | "all";

/** The parts of `GET /api/me/usage` the pages read. */
export interface UsageSummary {
  calls: number;
  totalTokens: number;
  /** Null when nothing could be priced. */
  costUsd: number | null;
  savedByCachingUsd: number | null;
  unpricedModels: string[];
  pricingCheckedOn: string;
  purposes: {
    callSite: string;
    label: string;
    calls: number;
    totalTokens: number;
    costUsd: number | null;
  }[];
}

/** The user's own token usage, over a period or for one session. */
export function useTokenUsage({
  window: usageWindow = "30d",
  sessionId,
}: {
  window?: UsageWindow;
  /** One session's whole usage, however old it is. */
  sessionId?: string;
}) {
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus((current) => (current === "ready" ? "loading" : current));
    const params = new URLSearchParams();
    if (sessionId) params.set("session", sessionId);
    else params.set("window", usageWindow);

    try {
      const response = await fetch(`/api/me/usage?${params.toString()}`, {
        cache: "no-store",
      });
      // Signed out is not an error here: the caller renders nothing.
      if (response.status === 401) {
        setUsage(null);
        setStatus("ready");
        return;
      }
      const payload = await readJson<{ usage: UsageSummary }>(response);
      setUsage(payload.usage);
      setStatus("ready");
      setError(null);
    } catch (requestError) {
      setError(toUserMessage(requestError, GENERIC_ERROR_MESSAGE));
      setStatus("error");
    }
  }, [sessionId, usageWindow]);

  useEffect(() => {
    let cancelled = false;
    // On a microtask so the effect body itself sets no state.
    queueMicrotask(() => {
      if (!cancelled) void refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  return { usage, status, error, refresh };
}
