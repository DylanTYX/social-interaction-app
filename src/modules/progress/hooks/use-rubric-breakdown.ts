"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { RoundBreakdown } from "@/modules/progress/domain/progress-insights";
import { readJson } from "@/shared/lib/fetch-json";

export interface UseRubricBreakdown {
  rounds: RoundBreakdown[];
  status: "loading" | "ready" | "error";
  refresh: () => Promise<void>;
}

/** The user's recent answers, summarised by round type. */
export function useRubricBreakdown(): UseRubricBreakdown {
  const [rounds, setRounds] = useState<RoundBreakdown[]>([]);
  const [status, setStatus] = useState<UseRubricBreakdown["status"]>("loading");
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setStatus("loading");
    try {
      const response = await fetch("/api/analytics/rubric", {
        cache: "no-store",
      });
      const payload = await readJson<{ rounds: RoundBreakdown[] }>(response);
      if (requestId !== requestIdRef.current) return;
      setRounds(payload.rounds ?? []);
      setStatus("ready");
    } catch {
      if (requestId !== requestIdRef.current) return;
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    // `refresh` marks itself as loading before it fetches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  return { rounds, status, refresh };
}
