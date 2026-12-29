"use client";

import { useState } from "react";

/** Which of the listed sessions are ticked, in the order they were ticked. */
export function useSessionSelection(shownIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const shownSelectedIds = selectedIds.filter((id) => shownIds.includes(id));
  const allShownSelected =
    shownIds.length > 0 && shownSelectedIds.length === shownIds.length;

  const deselect = (ids: string[]) =>
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));

  return {
    /** Selected sessions that are on screen; bulk actions apply to these. */
    ids: shownSelectedIds,
    allShownSelected,
    isSelected: (id: string) => selectedIds.includes(id),
    toggle: (id: string) =>
      setSelectedIds((current) =>
        current.includes(id)
          ? current.filter((entry) => entry !== id)
          : [...current, id],
      ),
    toggleAllShown: () =>
      allShownSelected
        ? deselect(shownIds)
        : setSelectedIds((current) => [...new Set([...current, ...shownIds])]),
    deselect,
    clear: () => setSelectedIds([]),
  };
}

export type SessionSelection = ReturnType<typeof useSessionSelection>;
