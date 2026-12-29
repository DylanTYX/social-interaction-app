"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { NewInterviewButton } from "@/app/dashboard/_components/new-interview-button";
import {
  type BulkSessionAction,
  bulkSessionsRequest,
  patchSessionRequest,
  type SessionPatch,
} from "@/modules/sessions/client/session-actions";
import { BulkActionBar } from "@/modules/sessions/components/bulk-action-bar";
import {
  RenameSessionDialog,
  type RenameTarget,
} from "@/modules/sessions/components/rename-session-dialog";
import type { SessionActions } from "@/modules/sessions/components/session-actions-menu";
import {
  TagsDialog,
  type TagsTarget,
} from "@/modules/sessions/components/tags-dialog";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import { type InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { useSessionTags } from "@/modules/sessions/hooks/use-session-tags";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";
import { toUserMessage } from "@/shared/lib/user-facing-error";

import { SessionFilterBar } from "./_components/session-filter-bar";
import { SessionList, SessionListLoading } from "./_components/session-list";
import { useSessionFilters } from "./_hooks/use-session-filters";
import { useSessionSelection } from "./_hooks/use-session-selection";

const PAGE_SIZE = 25;

function describeDelete(session: InterviewSessionSummary): string {
  // A loop report averages its rounds, so losing one changes it.
  const loopWarning =
    session.status === "completed"
      ? " If it was part of an interview loop, that loop's report will lose this round."
      : "";
  return `The transcript, every score and any coaching answers for "${displayTitle(session)}" are removed permanently.${loopWarning} Archive it instead to keep the history.`;
}

/** Every session, with the tools to find, organise and compare them. */
export default function SessionsLibraryPage() {
  const router = useRouter();
  const filters = useSessionFilters();
  const { showArchived, hasFilters } = filters;
  const {
    sessions,
    status,
    loadedArchived,
    error,
    refresh,
    loadMore,
    total,
    hasMore,
    loadingMore,
    patchLocal,
  } = useInterviewHistory(PAGE_SIZE, filters.request);
  const { tags, refresh: refreshTags } = useSessionTags();
  const tagSuggestions = tags.map((entry) => entry.tag);
  const selection = useSessionSelection(sessions.map((session) => session.id));

  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
  const [tagsTarget, setTagsTarget] = useState<TagsTarget | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<InterviewSessionSummary | null>(null);
  const [confirmingBulkDelete, setConfirmingBulkDelete] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exitingId, setExitingId] = useState<string | null>(null);

  const refreshAll = () => Promise.all([refresh(), refreshTags()]);

  const applyPatch = async (
    session: InterviewSessionSummary,
    patch: SessionPatch,
    message: string,
  ) => {
    try {
      patchLocal(session.id, await patchSessionRequest(session.id, patch));
      toast.success(message);
      await refresh();
    } catch (err) {
      toast.error(toUserMessage(err, "Couldn't update that session."));
    }
  };

  const runBulk = async (action: BulkSessionAction, tag?: string) => {
    const { ids } = selection;
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const { updated, failed } = await bulkSessionsRequest({
        ids,
        action,
        tag,
      });
      const verb = action === "delete" ? "deleted" : "updated";
      toast.success(
        failed > 0
          ? `${updated} ${verb}, ${failed} couldn't be changed`
          : `${updated} session${updated === 1 ? "" : "s"} ${verb}`,
      );
      selection.clear();
      await refreshAll();
    } catch (err) {
      toast.error(toUserMessage(err, "Couldn't update those sessions."));
    } finally {
      setBulkBusy(false);
    }
  };

  /** Fades the row out before the request goes, and restores it on failure. */
  const deleteSession = async (id: string) => {
    setExitingId(id);
    try {
      const response = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete the session.");
      toast.success("Session deleted");
      selection.deselect([id]);
      await refreshAll();
    } catch {
      setExitingId(null);
      toast.error("Could not delete that session. Try again.");
    }
  };

  const actionsFor = (session: InterviewSessionSummary): SessionActions => ({
    onRename: () =>
      setRenameTarget({
        id: session.id,
        title: session.title ?? null,
        generatedTitle: session.scenarioTitle ?? session.scenarioValue,
      }),
    onEditTags: () =>
      setTagsTarget({
        id: session.id,
        title: displayTitle(session),
        tags: session.tags ?? [],
      }),
    onTogglePin: () =>
      void applyPatch(
        session,
        { pinned: !session.pinned },
        session.pinned ? "Unpinned" : "Pinned to the top",
      ),
    onToggleArchive: () =>
      void applyPatch(
        session,
        { archived: !session.archivedAt },
        session.archivedAt
          ? "Moved back to your sessions"
          : "Archived. Find it under the Archived tab.",
      ),
    onDelete: () => setPendingDelete(session),
  });

  // Rows from the other tab are not worth keeping on screen while loading.
  const switchingTab =
    loadedArchived !== undefined && loadedArchived !== filters.request.archived;
  const isLoading =
    status === "loading" && (sessions.length === 0 || switchingTab);

  const renderSessions = () => {
    if (isLoading) return <SessionListLoading />;
    if (status === "error") {
      return (
        <ErrorStateCard
          title="Couldn't load your sessions"
          description={error}
          onRetry={() => void refresh()}
        />
      );
    }
    if (sessions.length === 0) {
      return hasFilters ? (
        <EmptyStateCard
          title={
            showArchived ? "No archived sessions here" : "No matching sessions"
          }
          description={
            showArchived
              ? "Archived sessions matching these filters would show up here."
              : "Nothing matches the filters you have set."
          }
          primaryAction={{ label: "Clear filters", onClick: filters.clearAll }}
        />
      ) : (
        <EmptyStateCard
          title="Your first session will show up here"
          description="Run a voice or text interview. The transcript, scores and coaching are saved so you can compare attempts over time."
          primaryAction={{
            label: "Start a voice interview",
            href: "/simulate/setup?mode=voice",
          }}
          secondaryAction={{
            label: "Start a text interview",
            href: "/simulate/setup?mode=text",
          }}
        />
      );
    }

    const [first, second] = selection.ids;
    return (
      <SessionList
        sessions={sessions}
        selection={selection}
        exitingId={exitingId}
        refetching={status === "loading"}
        actionsFor={actionsFor}
        bulkActions={
          <BulkActionBar
            count={selection.ids.length}
            tagSuggestions={tagSuggestions}
            showingArchived={showArchived}
            busy={bulkBusy}
            onClear={selection.clear}
            onArchive={(archive) =>
              void runBulk(archive ? "archive" : "unarchive")
            }
            onPin={(pin) => void runBulk(pin ? "pin" : "unpin")}
            onAddTag={(tag) => void runBulk("add_tag", tag)}
            onDelete={() => setConfirmingBulkDelete(true)}
            onCompare={
              selection.ids.length === 2
                ? () =>
                    router.push(
                      `/dashboard/sessions/compare?a=${first}&b=${second}`,
                    )
                : null
            }
          />
        }
        footer={
          <>
            <p className="text-sm text-muted-foreground tabular-nums">
              Showing {sessions.length} of {total}
              {hasFilters ? " matching" : ""} session{total === 1 ? "" : "s"}
            </p>
            {hasMore && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading…" : `Load ${PAGE_SIZE} more`}
              </Button>
            )}
          </>
        }
      />
    );
  };

  return (
    <PageContainer>
      <PageHeader
        title="Sessions"
        description="Every interview you've run. Open one for its report, or tick two to compare."
        actions={<NewInterviewButton />}
      />

      <SessionFilterBar filters={filters} tags={tags} />

      {renderSessions()}

      <RenameSessionDialog
        target={renameTarget}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        onRenamed={(id, title) => patchLocal(id, { title })}
      />

      <TagsDialog
        target={tagsTarget}
        suggestions={tagSuggestions}
        onOpenChange={(open) => {
          if (!open) setTagsTarget(null);
        }}
        onChange={(id, tags) => {
          patchLocal(id, { tags });
          setTagsTarget((current) =>
            current?.id === id ? { ...current, tags } : current,
          );
          void refreshTags();
        }}
      />

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this session?"
        description={pendingDelete ? describeDelete(pendingDelete) : ""}
        // Not awaited: the dialog closes at once and the row shows the rest.
        onConfirm={() => {
          if (pendingDelete) void deleteSession(pendingDelete.id);
        }}
      />

      <ConfirmDeleteDialog
        open={confirmingBulkDelete}
        onOpenChange={setConfirmingBulkDelete}
        title={`Delete ${selection.ids.length} session${selection.ids.length === 1 ? "" : "s"}?`}
        description="Their transcripts, scores and coaching answers are removed permanently. Archive them instead to keep the history."
        confirmLabel="Delete sessions"
        onConfirm={async () => {
          setConfirmingBulkDelete(false);
          await runBulk("delete");
        }}
      />
    </PageContainer>
  );
}
