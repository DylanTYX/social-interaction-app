"use client";

import { Plus } from "lucide-react";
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
import { Button } from "@/shared/components/ui/button";
import { formatRelativeDate } from "@/shared/lib/format";

import {
  AddDocumentDialog,
  type AddDocumentDialogConfig,
  type DocumentCreator,
} from "./add-document-dialog";
import type { DocumentEditDialogProps } from "./document-edit-dialog";
import type { DocumentPreviewDialogProps } from "./document-preview-dialog";
import { SavedDocumentRow } from "./saved-document-row";

/** The wording and the dialogs of one kind of document. */
export interface DocumentLibraryConfig<TField extends string, TDraft> {
  add: AddDocumentDialogConfig<TDraft>;
  searchPlaceholder: string;
  searchLabel: string;
  loadErrorTitle: string;
  noMatchTitle: string;
  clearLabel: string;
  emptyTitle: string;
  emptyDescription: string;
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

/** A page of saved documents: search and add, then the list. */
export function DocumentLibraryView<
  TField extends string,
  TDraft extends { text: string },
>({
  config,
  library,
  creator,
  items,
  query,
  onQueryChange,
  filters,
  hasFilters,
  onClearFilters,
}: {
  config: DocumentLibraryConfig<TField, TDraft>;
  library: DocumentLibrary<TField>;
  creator: DocumentCreator<StoredDocument<TField>, TDraft>;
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
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<StoredDocument<TField> | null>(null);

  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      ),
    [items],
  );

  const addLabel = `Add a ${config.add.noun}`;

  const renderList = () => {
    if (status === "loading" && sortedItems.length === 0) {
      return <DocumentListSkeleton />;
    }
    if (status === "error") {
      return (
        <ErrorStateCard
          title={config.loadErrorTitle}
          description={error}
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
          description={config.emptyDescription}
          primaryAction={{ label: addLabel, onClick: () => setIsAdding(true) }}
        />
      );
    }
    return (
      <div className="space-y-2">
        {sortedItems.map((item, index) => (
          <SavedDocumentRow
            key={item.id}
            title={item.title}
            details={[
              ...config.describeItem(item),
              `Added ${formatRelativeDate(item.createdAt).toLowerCase()}`,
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
        ))}
      </div>
    );
  };

  return (
    <>
      {(library.items.length > 0 || hasFilters) && (
        <LibraryToolbar
          search={{
            value: query,
            onChange: onQueryChange,
            placeholder: config.searchPlaceholder,
            "aria-label": config.searchLabel,
          }}
          filters={filters}
          actions={
            <Button aria-label={addLabel} onClick={() => setIsAdding(true)}>
              <Plus />
              <span>
                Add
                <span className="hidden sm:inline"> a {config.add.noun}</span>
              </span>
            </Button>
          }
        />
      )}
      {renderList()}

      <AddDocumentDialog
        config={config.add}
        creator={creator}
        libraryError={error}
        open={isAdding}
        onOpenChange={setIsAdding}
      />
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
