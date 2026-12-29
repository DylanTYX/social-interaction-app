"use client";

import { AlertCircle, Eye, Plus } from "lucide-react";
import { type ComponentType, useState } from "react";

import {
  AddDocumentDialog,
  type AddDocumentDialogConfig,
  type DocumentCreator,
} from "@/modules/documents/components/add-document-dialog";
import type { DocumentPreviewDialogProps } from "@/modules/documents/components/document-preview-dialog";
import { describeTruncationBadge } from "@/modules/documents/domain/document-truncation";
import type {
  DocumentLibrary,
  StoredDocument,
} from "@/modules/documents/hooks/use-document-library";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { InlineError } from "@/shared/components/inline-error";
import { SearchInput } from "@/shared/components/search-input";
import { SectionCard } from "@/shared/components/section-card";
import { Alert } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Switch } from "@/shared/components/ui/switch";
import { cn } from "@/shared/lib/utils";

import { LibraryLink } from "./library-link";
import { RadioMark } from "./radio-mark";

/** A list this short is quicker to read than to search. */
const SEARCH_FROM_ITEMS = 6;

/** The wording and the dialogs of one kind of document. */
export interface DocumentPickerConfig<
  TField extends string,
  TDraft,
> extends AddDocumentDialogConfig<TDraft> {
  title: string;
  description: string;
  switchId: string;
  libraryHref: string;
  searchPlaceholder: string;
  /** What tells two documents with similar titles apart. Also searched. */
  details: (item: StoredDocument<TField>) => ReadonlyArray<string | null>;
  PreviewDialog: ComponentType<DocumentPreviewDialogProps<TField>>;
}

/** Choose a saved document for this interview, or add one. */
export function DocumentPicker<
  TField extends string,
  TDraft extends { text: string },
>({
  config,
  library,
  creator,
  enabled,
  selectedId,
  onEnabledChange,
  onSelect,
  onClear,
}: {
  config: DocumentPickerConfig<TField, TDraft>;
  library: DocumentLibrary<TField>;
  creator: DocumentCreator<StoredDocument<TField>, TDraft>;
  enabled: boolean;
  selectedId: string | null;
  onEnabledChange: (enabled: boolean) => void;
  onSelect: (item: StoredDocument<TField>) => void;
  onClear: () => void;
}) {
  const { noun, details, PreviewDialog } = config;
  const { items, status, error, refresh } = library;

  const [query, setQuery] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [previewing, setPreviewing] = useState<StoredDocument<TField> | null>(
    null,
  );

  const search = query.trim().toLowerCase();
  const visibleItems = items.filter((item) =>
    [item.title, ...details(item)]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search),
  );
  // The saved setup can outlive the document it points at.
  const isSelectionMissing =
    status === "ready" &&
    Boolean(selectedId) &&
    !items.some((item) => item.id === selectedId);

  const renderList = () => {
    if (status === "error") {
      return (
        <ErrorStateCard
          title={`Couldn't load your ${noun}s`}
          description={error}
          onRetry={() => void refresh()}
        />
      );
    }
    if (status === "loading" && items.length === 0) {
      return (
        <div className="space-y-2">
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
      );
    }
    if (items.length === 0) {
      return (
        <EmptyStateCard
          title={`No saved ${noun}s yet`}
          primaryAction={{
            label: `Add a ${noun}`,
            onClick: () => setIsAdding(true),
          }}
        />
      );
    }
    return (
      <>
        {items.length >= SEARCH_FROM_ITEMS && (
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={config.searchPlaceholder}
            aria-label={`Search saved ${noun}s`}
          />
        )}
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {visibleItems.map((item) => (
            <DocumentRow
              key={item.id}
              item={item}
              details={details(item)}
              isSelected={item.id === selectedId}
              onSelect={() => onSelect(item)}
              onPreview={() => setPreviewing(item)}
            />
          ))}
          {visibleItems.length === 0 && (
            <p className="px-1 py-3 text-center text-xs text-muted-foreground">
              Nothing matches that search.
            </p>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            {config.title}
            <Badge
              variant="outline"
              className="font-sans font-normal tracking-normal"
            >
              Optional
            </Badge>
          </span>
        }
        description={config.description}
        action={
          <Switch
            id={config.switchId}
            aria-label={`Use a ${noun}`}
            checked={enabled}
            onCheckedChange={onEnabledChange}
          />
        }
        contentClassName="space-y-4"
      >
        {enabled && (
          <>
            {isSelectionMissing && (
              <Alert
                variant="warning"
                className="flex flex-wrap items-center gap-3 p-3 [&>svg]:size-5 [&>svg]:translate-y-0 [&>svg]:text-warning"
              >
                <AlertCircle className="shrink-0" />
                <p className="flex-1 text-xs">
                  The {noun} you had chosen is no longer in your library. Pick
                  another one, or turn this off.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="hover:bg-warning-muted"
                  onClick={onClear}
                >
                  Dismiss
                </Button>
              </Alert>
            )}

            {renderList()}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {items.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAdding(true)}
                >
                  <Plus />
                  Add a {noun}
                </Button>
              )}
              <span className="ml-auto">
                <LibraryLink href={config.libraryHref} />
              </span>
            </div>

            {status !== "error" && error && !isAdding && (
              <InlineError>{error}</InlineError>
            )}
          </>
        )}
      </SectionCard>

      <AddDocumentDialog
        config={config}
        creator={creator}
        libraryError={error}
        submitLabel="Save and use"
        open={isAdding}
        onOpenChange={setIsAdding}
        onCreated={onSelect}
      />
      <PreviewDialog
        item={previewing}
        onOpenChange={(open) => {
          if (!open) setPreviewing(null);
        }}
      />
    </>
  );
}

function DocumentRow({
  item,
  details,
  isSelected,
  onSelect,
  onPreview,
}: {
  item: StoredDocument<string>;
  details: ReadonlyArray<string | null>;
  isSelected: boolean;
  onSelect: () => void;
  onPreview: () => void;
}) {
  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-xl border p-3 transition-colors duration-150",
        isSelected
          ? "border-primary-border bg-primary-subtle"
          : "border-border bg-card hover:bg-muted/50",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="inline"
        aria-pressed={isSelected}
        onClick={onSelect}
        className="min-w-0 flex-1 justify-start gap-3 text-left font-normal hover:bg-transparent"
      >
        <RadioMark checked={isSelected} />
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-sm",
              isSelected
                ? "font-medium text-primary-emphasis"
                : "text-foreground",
            )}
          >
            {item.title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {[
              details.filter(Boolean).join(" · ") ||
                new Date(item.createdAt).toLocaleDateString(),
              describeTruncationBadge(item.truncatedFrom),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 hover:text-muted-foreground focus-visible:opacity-100"
        onClick={onPreview}
        aria-label={`Preview ${item.title}`}
      >
        <Eye />
      </Button>
    </div>
  );
}
