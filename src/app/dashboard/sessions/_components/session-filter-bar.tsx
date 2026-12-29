"use client";

import type { ReactNode } from "react";

import type { SessionFilters } from "@/app/dashboard/sessions/_hooks/use-session-filters";
import {
  SESSION_SORTS,
  type SessionSort,
} from "@/modules/sessions/domain/session-organisation";
import { SearchInput } from "@/shared/components/search-input";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { UnderlineToggle } from "@/shared/components/underline-toggle";
import { cn } from "@/shared/lib/utils";

/** Two to a row on a phone, sized to their content from `sm` up. */
const TILE = "flex-1 basis-[calc(50%-0.25rem)] sm:flex-none sm:basis-auto";

const MODES = [
  { value: "all", label: "All modes" },
  { value: "text", label: "Typed" },
  { value: "voice", label: "Spoken" },
] as const;

const STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "completed", label: "Completed" },
  { value: "in_progress", label: "Not finished" },
  { value: "abandoned", label: "Finished early" },
] as const;

function FilterSelect<TValue extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: TValue;
  onChange: (next: TValue) => void;
  options: ReadonlyArray<{ value: TValue; label: ReactNode }>;
  className: string;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as TValue)}>
      <SelectTrigger className={cn("w-auto", className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Which sessions to list, and in what order. */
export function SessionFilterBar({
  filters,
  tags,
}: {
  filters: SessionFilters;
  tags: Array<{ tag: string; count: number }>;
}) {
  const { values, update } = filters;

  return (
    <div className="space-y-4">
      <UnderlineToggle
        aria-label="Which interviews"
        value={filters.showArchived ? "archived" : "active"}
        onValueChange={(next) => filters.setShowArchived(next === "archived")}
        options={[
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={values.query}
          onChange={(query) => update({ query })}
          placeholder="Search title, scenario or interviewer…"
          aria-label="Search interviews"
          className="w-full sm:w-72"
        />
        <FilterSelect
          label="Mode"
          value={values.mode}
          onChange={(mode) => update({ mode })}
          options={MODES}
          className={cn(TILE, "min-w-32")}
        />
        <FilterSelect
          label="Status"
          value={values.status}
          onChange={(status) => update({ status })}
          options={STATUSES}
          className={cn(TILE, "min-w-36")}
        />
        {tags.length > 0 && (
          <FilterSelect
            label="Tag"
            value={values.tag}
            onChange={(tag) => update({ tag })}
            options={[
              { value: "all", label: "All tags" },
              ...tags.map(({ tag, count }) => ({
                value: tag,
                label: `${tag} (${count})`,
              })),
            ]}
            className={cn(TILE, "min-w-32")}
          />
        )}

        {filters.isNarrowed && (
          <Button variant="ghost" size="sm" onClick={filters.clearNarrowing}>
            Clear
          </Button>
        )}

        <div className={cn(TILE, "flex items-center gap-2 sm:ml-auto")}>
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Sort
          </span>
          <FilterSelect<SessionSort>
            label="Sort"
            value={filters.sort}
            onChange={filters.setSort}
            options={SESSION_SORTS}
            className="min-w-36 flex-1 sm:flex-none"
          />
        </div>
      </div>
    </div>
  );
}
