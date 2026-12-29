"use client";

import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";

import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { cn } from "@/shared/lib/utils";

/** How this score compares with the last completed session before it. */
export function ScoreComparison({
  sessionId,
  currentScore,
  currentStartedAt,
}: {
  sessionId: string;
  currentScore: number | null;
  currentStartedAt: string;
}) {
  const [delta, setDelta] = useState<number | null>(null);

  useEffect(() => {
    if (currentScore === null) return;
    let cancelled = false;
    const run = async () => {
      try {
        const response = await fetch("/api/sessions?limit=50", {
          cache: "no-store",
        });
        if (!response.ok) return;
        const payload = (await response.json()) as {
          sessions?: InterviewSessionSummary[];
        };
        if (cancelled) return;
        const currentTs = Date.parse(currentStartedAt);
        const prior = (payload.sessions ?? [])
          .filter(
            (s) =>
              s.id !== sessionId &&
              s.status === "completed" &&
              typeof s.averageScore === "number" &&
              Date.parse(s.startedAt) < currentTs,
          )
          .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
        if (prior.length > 0 && typeof prior[0].averageScore === "number") {
          setDelta(Math.round(currentScore - prior[0].averageScore));
        }
      } catch (err) {
        console.warn("Score comparison unavailable:", err);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [sessionId, currentScore, currentStartedAt]);

  if (delta === null) return null;

  const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const tone =
    delta > 0
      ? "text-success-emphasis"
      : delta < 0
        ? "text-warning-emphasis"
        : "text-muted-foreground";
  const label =
    delta > 0
      ? `+${delta} vs last session`
      : delta < 0
        ? `${delta} vs last session`
        : "Same as last session";

  return (
    <span
      className={cn(
        "mt-1 inline-flex animate-in items-center gap-1 text-xs font-medium fade-in-0 slide-in-from-top-1 duration-300 ease-soft",
        tone,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
