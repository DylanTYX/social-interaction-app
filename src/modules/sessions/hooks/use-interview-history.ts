"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type {
  ArchivedView,
  SessionSort,
} from "@/modules/sessions/domain/session-organisation";
import { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

interface InterviewHistoryFilters {
  /** Free text, matched server-side against scenario title and persona name. */
  query?: string;
  mode?: "text" | "voice";
  status?: InterviewSessionSummary["status"];
  tag?: string;
  archived?: ArchivedView;
  sort?: SessionSort;
}

interface UseInterviewHistory {
  sessions: InterviewSessionSummary[];
  status: "loading" | "ready" | "error";
  /** The view the rows on screen were fetched for, not the one selected. */
  loadedArchived: ArchivedView | undefined;
  error: string | null;
  refresh: () => Promise<void>;
  /** Append the next page. */
  loadMore: () => Promise<void>;
  /** Rows matching the current filters, ignoring paging. */
  total: number;
  hasMore: boolean;
  /** True only while appending, so a list can stay on screen during it. */
  loadingMore: boolean;
  /** Apply a change the server has already accepted, without a refetch. */
  patchLocal: (id: string, patch: Partial<InterviewSessionSummary>) => void;
}

/** The user's interview sessions. */
export function useInterviewHistory(
  limit = 25,
  filters: InterviewHistoryFilters = {},
): UseInterviewHistory {
  const [sessions, setSessions] = useState<InterviewSessionSummary[]>([]);
  const [loadedArchived, setLoadedArchived] = useState<
    ArchivedView | undefined
  >(undefined);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  // Destructured because callers pass a new object on every render.
  const { query, mode, status: statusFilter, tag, archived, sort } = filters;

  const buildUrl = useCallback(
    (offset: number) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (offset > 0) params.set("offset", String(offset));
      if (query?.trim()) params.set("q", query.trim());
      if (mode) params.set("mode", mode);
      if (statusFilter) params.set("status", statusFilter);
      if (tag) params.set("tag", tag);
      if (archived) params.set("archived", archived);
      if (sort) params.set("sort", sort);
      return `/api/sessions?${params.toString()}`;
    },
    [limit, query, mode, statusFilter, tag, archived, sort],
  );

  const fetchPage = useCallback(
    async (offset: number) => {
      const response = await fetch(buildUrl(offset), { cache: "no-store" });
      // Signed out shows as an empty history, not a failure.
      if (response.status === 401) return null;
      return await readJson<{
        sessions: InterviewSessionSummary[];
        total?: number;
      }>(response);
    },
    [buildUrl],
  );

  // Only the newest refresh may write.
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;

    setStatus("loading");
    setError(null);
    try {
      const payload = await fetchPage(0);
      if (!isCurrent()) return;

      const rows = payload?.sessions ?? [];
      setSessions(rows);
      setTotal(payload?.total ?? rows.length);
      setLoadedArchived(archived);
      setStatus("ready");
    } catch (err) {
      if (!isCurrent()) return;
      setError(toUserMessage(err, GENERIC_ERROR_MESSAGE));
      setStatus("error");
    }
  }, [fetchPage, archived]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const payload = await fetchPage(sessions.length);
      if (payload === null) return;
      // Two racing clicks can fetch the same page.
      setSessions((current) => {
        const seen = new Set(current.map((entry) => entry.id));
        return [
          ...current,
          ...payload.sessions.filter((entry) => !seen.has(entry.id)),
        ];
      });
      setTotal(payload.total ?? sessions.length);
    } catch (err) {
      setError(toUserMessage(err, GENERIC_ERROR_MESSAGE));
    } finally {
      setLoadingMore(false);
    }
  }, [fetchPage, loadingMore, sessions.length]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void refresh();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const patchLocal = useCallback(
    (id: string, patch: Partial<InterviewSessionSummary>) => {
      setSessions((current) =>
        current.map((entry) =>
          entry.id === id ? { ...entry, ...patch } : entry,
        ),
      );
    },
    [],
  );

  return {
    sessions,
    status,
    loadedArchived,
    error,
    refresh,
    loadMore,
    total,
    hasMore: sessions.length < total,
    loadingMore,
    patchLocal,
  };
}
