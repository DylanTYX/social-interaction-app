"use client";

import { type ComponentType, type ReactNode, useMemo, useState } from "react";

import { describeTruncationBadge } from "@/modules/documents/domain/document-truncation";
import type { DocumentUsage } from "@/modules/documents/domain/document-usage";
import { useDocumentDeletion } from "@/modules/documents/hooks/use-document-deletion";
import type {
  DocumentLibrary,
  StoredDocument,
} from "@/modules/documents/hooks/use-document-library";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { LibraryToolbar } from "@/shared/components/library-toolbar";
import { DocumentListSkeleton } from "@/shared/components/page-skeletons";
import { SectionCard } from "@/shared/components/section-card";
import { formatDateTime } from "@/shared/lib/format";

import type { DocumentEditDialogProps } from "./document-edit-dialog";
import type { DocumentPreviewDialogProps } from "./document-preview-dialog";
import { SavedDocumentRow } from "./saved-document-row";

/** The wording and the dialogs of one kind of document. */
export interface SavedDocumentsConfig<TField extends string> {
  title: string;
  searchPlaceholder: string;
  searchLabel: string;
  loadErrorTitle: string;
  noMatchTitle: string;
  clearLabel: string;
  emptyTitle: string;
  deleteLabel: string;
  deleteTitle: string;
  describeDelete: (usage: DocumentUsage | null | undefined) => string;
  /** What tells two documents with similar titles apart. */
  describeItem: (
    item: StoredDocument<TField>,
  ) => ReadonlyArray<string | null | undefined>;
  sourceUrl?: (item: StoredDocument<TField>) => string | null;
  PreviewDialog: ComponentType<DocumentPreviewDialogProps<TField>>;
  EditDialog: ComponentType<DocumentEditDialogProps<TField>>;
}

/** The saved half of a document library: search, list, preview, edit, delete. */
export function SavedDocumentsCard<TField extends string>({
  config,
  library,
  items,
  query,
  onQueryChange,
  filters,
  hasFilters,
  onClearFilters,
}: {
  config: SavedDocumentsConfig<TField>;
  library: DocumentLibrary<TField>;
  /** `library.items` after the page's own filters. */
  items: StoredDocument<TField>[];
  query: string;
  onQueryChange: (next: string) => void;
  filters?: ReactNode;
  /** Whether the list on screen was narrowed by a search or a filter. */
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const { status, error, refresh } = library;
  const { PreviewDialog, EditDialog } = config;
  const deletion = useDocumentDeletion(library);
  const [previewing, setPreviewing] = useState<StoredDocument<TField> | null>(
    null,
  );
  const [editing, setEditing] = useState<StoredDocument<TField> | null>(null);

  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      ),
    [items],
  );

  const renderList = () => {
    if (status === "loading" && sortedItems.length === 0) {
      return <DocumentListSkeleton />;
    }
    if (status === "error") {
      return (
        <ErrorStateCard
          title={config.loadErrorTitle}
          description={error ?? "Something went wrong."}
          onRetry={() => void refresh()}
        />
      );
    }
    if (sortedItems.length === 0) {
      return hasFilters ? (
        <EmptyStateCard
          title={config.noMatchTitle}
          primaryAction={{ label: config.clearLabel, onClick: onClearFilters }}
        />
      ) : (
        <EmptyStateCard
          title={config.emptyTitle}
          description="Anything you add above is saved here, ready to reuse in any interview."
        />
      );
    }
    return sortedItems.map((item, index) => (
      <SavedDocumentRow
        key={item.id}
        title={item.title}
        details={[
          ...config.describeItem(item),
          formatDateTime(item.createdAt),
          describeTruncationBadge(item.truncatedFrom),
        ]}
        sourceUrl={config.sourceUrl?.(item)}
        deleteLabel={config.deleteLabel}
        index={index}
        exiting={deletion.exitingId === item.id}
        onPreview={() => setPreviewing(item)}
        onEdit={() => setEditing(item)}
        onDelete={() => deletion.request(item.id)}
      />
    ));
  };

  return (
    <>
      <SectionCard
        title={config.title}
        description="Pick any of these inside the interview setup wizard."
        contentClassName="space-y-4"
      >
        {(library.items.length > 0 || hasFilters) && (
          <LibraryToolbar
            search={{
              value: query,
              onChange: onQueryChange,
              placeholder: config.searchPlaceholder,
              "aria-label": config.searchLabel,
            }}
            filters={filters}
          />
        )}
        {renderList()}
      </SectionCard>

      <PreviewDialog
        item={previewing}
        onOpenChange={(open) => {
          if (!open) setPreviewing(null);
        }}
      />
      <EditDialog
        item={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onSave={library.update}
      />
      <ConfirmDeleteDialog
        open={deletion.pendingId !== null}
        onOpenChange={(open) => {
          if (!open) deletion.cancel();
        }}
        title={config.deleteTitle}
        description={config.describeDelete(deletion.usage)}
        onConfirm={deletion.confirm}
      />
    </>
  );
}
