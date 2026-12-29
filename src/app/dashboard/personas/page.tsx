"use client";

import { type ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";

import { NewInterviewButton } from "@/app/dashboard/_components/new-interview-button";
import { PersonaCard } from "@/modules/personas/components/persona-card";
import { QUESTIONING_STYLE_META } from "@/modules/personas/domain/persona-engine";
import {
  createBlankPersonaConfig,
  generateRandomPersonaConfig,
  type PersonaLibraryEntry,
  sortPersonaLibrary,
} from "@/modules/personas/domain/persona-library";
import { usePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { LibraryToolbar } from "@/shared/components/library-toolbar";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { PersonaGridSkeleton } from "@/shared/components/page-skeletons";
import {
  CONTENT_ENTER,
  ROW_ENTER,
  ROW_EXIT,
  staggerDelay,
} from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

import { PersonaActionsMenu } from "./_components/persona-actions-menu";
import {
  type PersonaDraft,
  PersonaEditorDialog,
} from "./_components/persona-editor-dialog";
import { PersonaLibraryActions } from "./_components/persona-library-actions";

function matchesQuery({ config }: PersonaLibraryEntry, query: string) {
  const style =
    QUESTIONING_STYLE_META[config.questioningStyle ?? "conversational"].label;
  return [
    config.name,
    config.seniority,
    config.industry,
    config.nationality,
    style,
  ]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}

/** The persona library. */
export default function PersonasPage() {
  const {
    library,
    status,
    error,
    refresh,
    createEntry,
    deleteEntry,
    duplicateEntry,
    resetLibrary,
    updateEntry,
  } = usePersonaLibrary();

  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<PersonaDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingRandom, setIsAddingRandom] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  /** The card being animated out of the grid. */
  const [exitingId, setExitingId] = useState<string | null>(null);

  const sortedLibrary = useMemo(() => sortPersonaLibrary(library), [library]);
  const visibleLibrary = useMemo(
    () => sortedLibrary.filter((entry) => matchesQuery(entry, query)),
    [query, sortedLibrary],
  );

  const openCreate = () =>
    setDraft({ id: null, config: createBlankPersonaConfig() });
  const openEdit = ({ id, config }: PersonaLibraryEntry) =>
    setDraft({ id, config: { ...config } });

  const handleSave = async () => {
    if (!draft) return;
    const { id, config } = draft;
    setIsSaving(true);
    const saved =
      id === null ? await createEntry(config) : await updateEntry(id, config);
    setIsSaving(false);
    if (saved) {
      toast.success(id === null ? "Persona created." : "Persona updated.");
      setDraft(null);
    } else {
      toast.error(error ?? "Could not save persona.");
    }
  };

  const handleAddRandom = async () => {
    setIsAddingRandom(true);
    try {
      if (await createEntry(generateRandomPersonaConfig())) {
        toast.success("Persona added.");
      } else {
        toast.error(error ?? "Could not add persona.");
      }
    } finally {
      setIsAddingRandom(false);
    }
  };

  const handleDuplicate = async (entry: PersonaLibraryEntry) => {
    setDuplicatingId(entry.id);
    try {
      const copy = await duplicateEntry(entry);
      if (copy) {
        toast.success(`Duplicated as "${copy.config.name}".`);
      } else {
        toast.error(error ?? "Could not duplicate persona.");
      }
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    // Before the request, so the grid responds as soon as the user confirms.
    setExitingId(id);
    if (!(await deleteEntry(id))) {
      setExitingId(null);
      toast.error(error ?? "Could not delete persona.");
    }
  };

  let content: ReactNode;
  if (status === "loading" && library.length === 0) {
    content = <PersonaGridSkeleton />;
  } else if (status === "error") {
    content = (
      <ErrorStateCard
        title="Couldn't load your personas"
        description={error ?? "Something went wrong."}
        onRetry={() => void refresh()}
      />
    );
  } else if (sortedLibrary.length === 0) {
    content = (
      <EmptyStateCard
        title="Build your interviewer roster"
        description="Create an interviewer from scratch, or spin up a random one in a click and edit from there."
        primaryAction={{ label: "Create a persona", onClick: openCreate }}
        secondaryAction={{
          label: "Generate random persona",
          onClick: () => void handleAddRandom(),
        }}
      />
    );
  } else if (visibleLibrary.length === 0) {
    content = (
      <EmptyStateCard
        title="No personas match that search"
        description="Try a name, a seniority, an industry, or a questioning style."
        primaryAction={{ label: "Clear search", onClick: () => setQuery("") }}
      />
    );
  } else {
    content = (
      <div
        className={cn(
          "grid gap-6 md:grid-cols-2 lg:grid-cols-3",
          CONTENT_ENTER,
        )}
      >
        {visibleLibrary.map((entry, index) => (
          <PersonaCard
            key={entry.id}
            entry={entry}
            onSelect={() => openEdit(entry)}
            className={exitingId === entry.id ? ROW_EXIT : ROW_ENTER}
            style={exitingId === entry.id ? undefined : staggerDelay(index)}
            menu={
              <PersonaActionsMenu
                name={entry.config.name}
                isDuplicating={duplicatingId === entry.id}
                onEdit={() => openEdit(entry)}
                onDuplicate={() => void handleDuplicate(entry)}
                onDelete={() => setPendingDelete(entry.id)}
              />
            }
          />
        ))}
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Personas"
        description="The interviewers you practice with: their seniority, style and how hard they push. Your library is reused across every interview."
        actions={<NewInterviewButton />}
      />

      {(sortedLibrary.length > 0 || query.trim()) && (
        <LibraryToolbar
          search={{
            value: query,
            onChange: setQuery,
            placeholder: "Search name, seniority, industry, or style…",
            "aria-label": "Search personas",
          }}
          actions={
            <PersonaLibraryActions
              isAddingRandom={isAddingRandom}
              onCreate={openCreate}
              onAddRandom={() => void handleAddRandom()}
              onRestorePresets={() => setIsConfirmingReset(true)}
            />
          }
        />
      )}

      {content}

      <PersonaEditorDialog
        draft={draft}
        isSaving={isSaving}
        onChange={(patch) =>
          setDraft(
            (current) =>
              current && {
                ...current,
                config: { ...current.config, ...patch },
              },
          )
        }
        onClose={() => setDraft(null)}
        onSave={() => void handleSave()}
      />

      <ConfirmDialog
        open={isConfirmingReset}
        onOpenChange={setIsConfirmingReset}
        title="Restore preset personas?"
        description="This re-seeds the built-in personas. Your custom personas are not touched."
        confirmLabel="Restore presets"
        pendingLabel="Restoring…"
        onConfirm={async () => {
          await resetLibrary();
          toast.success("Preset personas restored.");
        }}
      />

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this persona?"
        description="Interviews already run with this persona keep their saved copy of it."
        onConfirm={async () => {
          if (pendingDelete) await handleDelete(pendingDelete);
        }}
      />
    </PageContainer>
  );
}
