"use client";

import { Dice5, MoreHorizontal } from "lucide-react";
import { useMemo } from "react";

import { PersonaCard } from "@/modules/personas/components/persona-card";
import {
  type PersonaLibraryEntry,
  sortPersonaLibrary,
} from "@/modules/personas/domain/persona-library";
import type { UsePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PersonaGridSkeleton } from "@/shared/components/page-skeletons";
import { SectionCard } from "@/shared/components/section-card";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

import { LibraryLink } from "./library-link";

const LIBRARY_HREF = "/dashboard/personas";

/** The saved interviewers, to pick from. */
export function PersonaLibraryCard({
  library: { library, status, error, refresh },
  selectedId,
  onPick,
  onRandomize,
  onDuplicate,
}: {
  library: UsePersonaLibrary;
  selectedId: string | null;
  onPick: (entry: PersonaLibraryEntry) => void;
  onRandomize: () => void;
  onDuplicate: (entryId: string) => void;
}) {
  const entries = useMemo(() => sortPersonaLibrary(library), [library]);

  const renderEntries = () => {
    if (status === "loading" && entries.length === 0) {
      return <PersonaGridSkeleton count={6} />;
    }
    if (status === "error") {
      return (
        <ErrorStateCard
          title="Couldn't load your personas"
          description={error ?? "Something went wrong."}
          onRetry={() => void refresh()}
        />
      );
    }
    if (entries.length === 0) {
      return (
        <EmptyStateCard
          title="No personas yet"
          description="Randomize one to start from, or build your roster in the library."
          primaryAction={{ label: "Randomize one", onClick: onRandomize }}
          secondaryAction={{ label: "Manage in library", href: LIBRARY_HREF }}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {entries.map((entry) => (
          <PersonaCard
            key={entry.id}
            entry={entry}
            selected={selectedId === entry.id}
            onSelect={() => onPick(entry)}
            menu={
              <EntryMenu
                name={entry.config.name}
                onDuplicate={() => onDuplicate(entry.id)}
              />
            }
          />
        ))}
      </div>
    );
  };

  return (
    <SectionCard
      title="Pick an interviewer"
      description="Your library, as it is on the personas page. Pick one to use as-is, or tweak it below for this session."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRandomize}
          >
            <Dice5 />
            Randomize
          </Button>
          <LibraryLink href={LIBRARY_HREF} />
        </div>
      }
    >
      {renderEntries()}
    </SectionCard>
  );
}

/** Stops its own events, because the whole card behind it is a button. */
function EntryMenu({
  name,
  onDuplicate,
}: {
  name: string;
  onDuplicate: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`Actions for ${name}`}
          onClick={(event) => event.stopPropagation()}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <DropdownMenuItem onSelect={onDuplicate}>Duplicate</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
