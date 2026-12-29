"use client";

import { useState } from "react";

import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  findEntryMatchingConfig,
  type PersonaLibraryEntry,
} from "@/modules/personas/domain/persona-library";
import type { UsePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";

import { PersonaCustomiseCard } from "./persona-customise-card";
import { PersonaLibraryCard } from "./persona-library-card";

/** Pick a saved interviewer, or shape one for this session. */
export function PersonaStep({
  value,
  activeLibraryId,
  library,
  onPatch,
  onPick,
  onRandomize,
  onSaveAsNew,
  onUpdateLibraryEntry,
  onDuplicate,
}: {
  value: PersonaConfig;
  activeLibraryId: string | undefined;
  library: UsePersonaLibrary;
  onPatch: (patch: Partial<PersonaConfig>) => void;
  onPick: (entry: PersonaLibraryEntry) => void;
  onRandomize: () => void;
  onSaveAsNew: (name: string) => void;
  onUpdateLibraryEntry: (entryId: string) => void;
  onDuplicate: (entryId: string) => void;
}) {
  const [isNaming, setIsNaming] = useState(false);

  const entries = library.library;
  const activeEntry =
    entries.find((entry) => entry.id === activeLibraryId) ?? null;
  const selectedId =
    activeLibraryId ?? findEntryMatchingConfig(value, entries)?.id ?? null;

  return (
    <div className="space-y-6">
      <PersonaLibraryCard
        library={library}
        selectedId={selectedId}
        onPick={(entry) => {
          onPick(entry);
          setIsNaming(false);
        }}
        onRandomize={onRandomize}
        onDuplicate={onDuplicate}
      />
      <PersonaCustomiseCard
        value={value}
        savedEntry={activeEntry}
        isNaming={isNaming}
        onNamingChange={setIsNaming}
        onPatch={onPatch}
        onSaveAsNew={onSaveAsNew}
        onUpdateLibraryEntry={onUpdateLibraryEntry}
      />
    </div>
  );
}
