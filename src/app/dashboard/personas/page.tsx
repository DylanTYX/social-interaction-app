"use client";

import { type ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";

import { PersonaCard } from "@/modules/personas/components/persona-card";
import { describeStyle } from "@/modules/personas/domain/interviewer-behaviour";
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
  return [
    config.name,
    config.seniority,
    config.industry,
    config.nationality,
    describeStyle(config),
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
      toast.success(id === null ? "Interviewer added" : "Interviewer updated");
      setDraft(null);
    } else {
      toast.error(error ?? "Couldn't save the interviewer. Try again.");
    }
  };

  const handleAddRandom = async () => {
    setIsAddingRandom(true);
    try {
      if (await createEntry(generateRandomPersonaConfig())) {
        toast.success("Interviewer added");
      } else {
        toast.error(error ?? "Couldn't add the interviewer. Try again.");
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
        toast.success(`Duplicated as "${copy.config.name}"`);
      } else {
        toast.error(error ?? "Couldn't duplicate the interviewer. Try again.");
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
      toast.error(error ?? "Couldn't delete the interviewer. Try again.");
    }
  };

  let content: ReactNode;
  if (status === "loading" && library.length === 0) {
    content = <PersonaGridSkeleton />;
  } else if (status === "error") {
    content = (
      <ErrorStateCard
        title="Couldn't load your interviewers"
        description={error}
        onRetry={() => void refresh()}
      />
    );
  } else if (sortedLibrary.length === 0) {
    content = (
      <EmptyStateCard
        title="No interviewers yet"
        description="Create an interviewer from scratch, or start from a random one."
        primaryAction={{ label: "Create an interviewer", onClick: openCreate }}
        secondaryAction={{
          label: "Add a random one",
          onClick: () => void handleAddRandom(),
        }}
      />
    );
  } else if (visibleLibrary.length === 0) {
    content = (
      <EmptyStateCard
        title="No interviewers match that search"
        description="Try a name, a job title or an industry."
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
            onOpen={() => openEdit(entry)}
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
        title="Interviewers"
        description="The people you practise with. Open one to change how they behave."
      />

      {(sortedLibrary.length > 0 || query.trim()) && (
        <LibraryToolbar
          search={{
            value: query,
            onChange: setQuery,
            placeholder: "Search name, job title or industry…",
            "aria-label": "Search interviewers",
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
        title="Restore preset interviewers?"
        description="This puts back the built-in interviewers. The ones you made are not touched."
        confirmLabel="Restore presets"
        pendingLabel="Restoring…"
        onConfirm={async () => {
          await resetLibrary();
          toast.success("Preset interviewers restored");
        }}
      />

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this interviewer?"
        description="Interviews already run with this interviewer keep their saved copy of it."
        onConfirm={async () => {
          if (pendingDelete) await handleDelete(pendingDelete);
        }}
      />
    </PageContainer>
  );
}
