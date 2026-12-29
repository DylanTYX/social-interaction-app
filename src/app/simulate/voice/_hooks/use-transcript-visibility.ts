"use client";

import { useCallback, useState } from "react";

/**
 * Which of the interviewer's messages show their words. They are hidden by
 * default, because a real interview gives the candidate nothing to read.
 */
export function useTranscriptVisibility({ forced }: { forced: boolean }) {
  const [allShown, setAllShown] = useState(false);
  /** Per-message exceptions to `allShown`. */
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(
    () => new Map(),
  );

  const showAll = useCallback(() => setAllShown(true), []);

  return {
    /** The voice is switched off, so the words cannot be hidden. */
    forced,
    allShown,
    showAll,
    toggleAll: () => {
      setAllShown((shown) => !shown);
      setOverrides(new Map());
    },
    isShown: (id: string) => overrides.get(id) ?? (allShown || forced),
    setShown: (id: string, shown: boolean) =>
      setOverrides((current) => new Map(current).set(id, shown)),
  };
}

export type TranscriptVisibility = ReturnType<typeof useTranscriptVisibility>;
