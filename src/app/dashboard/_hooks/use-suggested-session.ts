"use client";

import { useMemo } from "react";

import { useJobDescriptions } from "@/modules/documents/hooks/use-job-descriptions";
import { getSuggestedNextSession } from "@/modules/progress/domain/recommendations";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

/** What to practise next, given the user's sessions and saved documents. */
export function useSuggestedSession(sessions: InterviewSessionSummary[]) {
  const { items, status } = useJobDescriptions();
  // Undefined until the library has loaded, so nothing is suggested on a guess.
  const hasJobDescriptions = status === "ready" ? items.length > 0 : undefined;

  return useMemo(
    () =>
      getSuggestedNextSession(sessions, {
        hasJobDescriptions,
        hasVoiceSessions: sessions.some(
          (session) => session.practiceMode === "voice",
        ),
      }),
    [sessions, hasJobDescriptions],
  );
}
