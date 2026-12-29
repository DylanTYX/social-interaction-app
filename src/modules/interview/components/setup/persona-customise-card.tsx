"use client";

import { RefreshCw, Save } from "lucide-react";
import { useState } from "react";

import { PERSONA_DIALS } from "@/modules/personas/components/dial-field";
import { PersonaConfigEditor } from "@/modules/personas/components/persona-config-editor";
import { describeDial } from "@/modules/personas/domain/persona-dials";
import {
  type PersonaConfig,
  QUESTIONING_STYLE_META,
} from "@/modules/personas/domain/persona-engine";
import {
  personaConfigEquals,
  personaIdentityComplete,
  type PersonaLibraryEntry,
} from "@/modules/personas/domain/persona-library";
import { SectionCard } from "@/shared/components/section-card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

import { DetailsSection } from "./details-section";

/** Tweak the interviewer for this session, and save the result for later. */
export function PersonaCustomiseCard({
  value,
  savedEntry,
  isNaming,
  onNamingChange,
  onPatch,
  onSaveAsNew,
  onUpdateLibraryEntry,
}: {
  value: PersonaConfig;
  /** The library entry `value` started from. */
  savedEntry: PersonaLibraryEntry | null;
  isNaming: boolean;
  onNamingChange: (isNaming: boolean) => void;
  onPatch: (patch: Partial<PersonaConfig>) => void;
  onSaveAsNew: (name: string) => void;
  onUpdateLibraryEntry: (entryId: string) => void;
}) {
  const canSave = personaIdentityComplete(value);
  const isModified =
    savedEntry !== null && !personaConfigEquals(value, savedEntry.config);

  return (
    <SectionCard
      title={
        <span className="flex items-center gap-2">
          Customise this interviewer
          {isModified && (
            <Badge
              variant="outline"
              className="font-normal text-muted-foreground"
            >
              Unsaved changes
            </Badge>
          )}
        </span>
      }
      description="Tweaks apply to this session. Save them to reuse the interviewer."
      action={
        <div className="flex flex-wrap items-center gap-2">
          {isModified && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canSave}
              onClick={() => onUpdateLibraryEntry(savedEntry.id)}
            >
              <RefreshCw />
              Update saved
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onNamingChange(!isNaming)}
          >
            <Save />
            {isNaming ? "Cancel" : "Save as new"}
          </Button>
        </div>
      }
      contentClassName="space-y-6"
    >
      {isNaming && (
        <SaveAsNewForm
          currentName={value.name}
          canSave={canSave}
          onSave={(name) => {
            onSaveAsNew(name);
            onNamingChange(false);
          }}
        />
      )}

      <DetailsSection
        title={
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
            <span className="shrink-0">Edit details</span>
            <span className="block min-w-0 truncate text-xs font-normal text-muted-foreground">
              {summariseStyle(value)}
            </span>
          </span>
        }
      >
        <div className="mt-6">
          <PersonaConfigEditor value={value} onChange={onPatch} />
        </div>
      </DetailsSection>
    </SectionCard>
  );
}

function summariseStyle(config: PersonaConfig): string {
  return [
    QUESTIONING_STYLE_META[config.questioningStyle ?? "conversational"].label,
    ...PERSONA_DIALS.map(({ key, label }) => {
      const setting = config[key] ?? 5;
      return `${label.split(" ")[0]} ${setting} ${describeDial(key, setting).label.toLowerCase()}`;
    }),
  ].join(" · ");
}

function SaveAsNewForm({
  currentName,
  canSave,
  onSave,
}: {
  currentName: string;
  canSave: boolean;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState(currentName);

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-50 flex-1 space-y-2">
        <Label htmlFor="persona-save-name">Name your persona</Label>
        <Input
          id="persona-save-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={currentName}
        />
      </div>
      <Button
        type="button"
        onClick={() => onSave(name)}
        disabled={!name.trim() || !canSave}
      >
        Save
      </Button>
    </div>
  );
}
