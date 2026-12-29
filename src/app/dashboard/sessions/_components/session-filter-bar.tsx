"use client";

import { SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

import type { SessionFilters } from "@/app/dashboard/sessions/_hooks/use-session-filters";
import {
  SESSION_SORTS,
  type SessionSort,
} from "@/modules/sessions/domain/session-organisation";
import { LibraryToolbar } from "@/shared/components/library-toolbar";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { UnderlineToggle } from "@/shared/components/underline-toggle";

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
}: {
  label: string;
  value: TValue;
  onChange: (next: TValue) => void;
  options: ReadonlyArray<{ value: TValue; label: string }>;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as TValue)}>
      <SelectTrigger className="w-full" aria-label={label}>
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

function LabelledFilter({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium" aria-hidden>
        {label}
      </p>
      {children}
    </div>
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
  const { values, update, activeFilters } = filters;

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

      <LibraryToolbar
        search={{
          value: values.query,
          onChange: (query) => update({ query }),
          placeholder: "Search interviews…",
          "aria-label": "Search interviews",
        }}
        filters={
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <SlidersHorizontal />
                Filters
                {activeFilters > 0 && (
                  <Badge className="tabular-nums">
                    {activeFilters}
                    <span className="sr-only"> on</span>
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              aria-label="Filters"
              className="space-y-4"
            >
              <LabelledFilter label="Sort">
                <FilterSelect<SessionSort>
                  label="Sort"
                  value={filters.sort}
                  onChange={filters.setSort}
                  options={SESSION_SORTS}
                />
              </LabelledFilter>
              <LabelledFilter label="Mode">
                <FilterSelect
                  label="Mode"
                  value={values.mode}
                  onChange={(mode) => update({ mode })}
                  options={MODES}
                />
              </LabelledFilter>
              <LabelledFilter label="Status">
                <FilterSelect
                  label="Status"
                  value={values.status}
                  onChange={(status) => update({ status })}
                  options={STATUSES}
                />
              </LabelledFilter>
              {tags.length > 0 && (
                <LabelledFilter label="Tag">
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
                  />
                </LabelledFilter>
              )}
              {activeFilters > 0 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={filters.clearChoices}
                >
                  Clear filters
                </Button>
              )}
            </PopoverContent>
          </Popover>
        }
      />
    </div>
  );
}
