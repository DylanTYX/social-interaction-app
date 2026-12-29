"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toUserMessage } from "@/shared/lib/user-facing-error";

interface LibraryList<T> {
  items: T[];
  status: "loading" | "ready" | "error";
  error: string | null;
  refresh: () => Promise<void>;
  /** For mutations that can update the list without a round trip. */
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  setError: (message: string | null) => void;
}

/** Loads a list and keeps it, for the libraries a user edits in place. */
export function useLibraryList<T>(
  /** Must be referentially stable; a new identity refetches. */
  load: () => Promise<T[]>,
  fallbackMessage: string,
): LibraryList<T> {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);

  // Only the newest request may write.
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;

    setStatus("loading");
    setError(null);
    try {
      const next = await load();
      if (!isCurrent()) return;
      setItems(next);
      setStatus("ready");
    } catch (err) {
      if (!isCurrent()) return;
      setError(toUserMessage(err, fallbackMessage));
      setStatus("error");
    }
  }, [load, fallbackMessage]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void refresh();
    });
    return () => {
      cancelled = true;
      // Anything still in flight is now stale and must not write.
      requestIdRef.current += 1;
    };
  }, [refresh]);

  return { items, status, error, refresh, setItems, setError };
}
