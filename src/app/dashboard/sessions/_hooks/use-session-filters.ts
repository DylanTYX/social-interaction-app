"use client";

import { useState } from "react";

import type { SessionSort } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

interface NarrowingFilters {
  query: string;
  mode: "all" | InterviewSessionSummary["practiceMode"];
  status: "all" | InterviewSessionSummary["status"];
  tag: string;
}

const NO_NARROWING: NarrowingFilters = {
  query: "",
  mode: "all",
  status: "all",
  tag: "all",
};

function isNarrowing({ query, mode, status, tag }: NarrowingFilters): boolean {
  return (
    query.trim() !== "" || mode !== "all" || status !== "all" || tag !== "all"
  );
}

const unlessAll = <T extends string>(value: T) =>
  value === "all" ? undefined : (value as Exclude<T, "all">);

/** What the sessions page is showing, and the request that fetches it. */
export function useSessionFilters() {
  const [values, setValues] = useState(NO_NARROWING);
  const [sort, setSort] = useState<SessionSort>("newest");
  const [showArchived, setShowArchived] = useState(false);
  const debouncedQuery = useDebouncedValue(values.query);

  const { mode, status, tag } = values;

  return {
    values,
    update: (patch: Partial<NarrowingFilters>) =>
      setValues((current) => ({ ...current, ...patch })),
    sort,
    setSort,
    showArchived,
    setShowArchived,
    /** How many choices behind the Filters button are hiding interviews. */
    activeFilters: [mode, status, tag].filter((value) => value !== "all")
      .length,
    /** Leaves the search and the Archived tab alone: both are on show. */
    clearChoices: () => setValues({ ...NO_NARROWING, query: values.query }),
    clearAll: () => {
      setValues(NO_NARROWING);
      setShowArchived(false);
    },
    /** Uses the debounced query, so it describes the list on screen. */
    hasFilters:
      showArchived || isNarrowing({ ...values, query: debouncedQuery }),
    request: {
      query: debouncedQuery,
      mode: unlessAll(mode),
      status: unlessAll(status),
      tag: unlessAll(tag),
      sort,
      archived: showArchived ? ("archived" as const) : ("active" as const),
    },
  };
}

export type SessionFilters = ReturnType<typeof useSessionFilters>;
