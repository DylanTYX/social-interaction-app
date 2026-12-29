"use client";

import { useEffect, useState } from "react";

import type {
  ReportSession,
  SessionReport,
} from "@/modules/reports/domain/session-report";
import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

/** One session's report, and a way to reflect a change the server accepted. */
export function useSessionReport(id: string) {
  const [report, setReport] = useState<SessionReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch(`/api/sessions/${id}/report`, {
          cache: "no-store",
        });
        const payload = await readJson<SessionReport>(response);
        if (!cancelled) setReport(payload);
      } catch (err) {
        if (!cancelled) setError(toUserMessage(err, GENERIC_ERROR_MESSAGE));
      }
    };

    // Deferred so a mount that is undone at once sends no request.
    queueMicrotask(() => {
      if (!cancelled) void run();
    });

    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const retry = () => {
    setError(null);
    setAttempt((count) => count + 1);
  };

  const patchSession = (patch: Partial<ReportSession>) =>
    setReport((current) =>
      current
        ? { ...current, session: { ...current.session, ...patch } }
        : current,
    );

  return { report, error, retry, patchSession };
}
