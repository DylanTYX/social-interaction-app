"use client";

import {
  Archive,
  ArchiveRestore,
  GitCompareArrows,
  Pin,
  PinOff,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

import { BulkTagDialog } from "./bulk-tag-dialog";

/** What to do with the sessions ticked on the list. */
export function BulkActionBar({
  count,
  tagSuggestions,
  showingArchived,
  busy,
  onClear,
  onArchive,
  onPin,
  onAddTag,
  onDelete,
  onCompare,
}: {
  count: number;
  tagSuggestions: string[];
  showingArchived: boolean;
  busy: boolean;
  onClear: () => void;
  onArchive: (archive: boolean) => void;
  onPin: (pin: boolean) => void;
  onAddTag: (tag: string) => void;
  onDelete: () => void;
  /** Present only when exactly two sessions are selected. */
  onCompare: (() => void) | null;
}) {
  const [tagging, setTagging] = useState(false);

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center gap-2 py-1.5 pr-3 pl-12">
        <span className="text-sm font-medium text-primary-emphasis">
          {count} selected
        </span>
        {count === 1 && (
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Tick one more to compare
          </span>
        )}

        {onCompare && (
          <Button size="sm" onClick={onCompare} disabled={busy}>
            <GitCompareArrows />
            Compare
          </Button>
        )}

        <Button
          size="sm"
          variant="outline"
          onClick={() => setTagging(true)}
          disabled={busy}
        >
          <Tag />
          Add tag
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline" disabled={busy}>
              <Pin />
              Pin
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => onPin(true)}>
              <Pin className="h-4 w-4" /> Pin to top
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onPin(false)}>
              <PinOff className="h-4 w-4" /> Unpin
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          size="sm"
          variant="outline"
          onClick={() => onArchive(!showingArchived)}
          disabled={busy}
        >
          {showingArchived ? <ArchiveRestore /> : <Archive />}
          {showingArchived ? "Unarchive" : "Archive"}
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
          disabled={busy}
        >
          <Trash2 />
          Delete
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={onClear}
          aria-label="Clear selection"
        >
          <X />
          Clear
        </Button>
      </div>

      <BulkTagDialog
        open={tagging}
        onOpenChange={setTagging}
        count={count}
        suggestions={tagSuggestions}
        onAddTag={onAddTag}
      />
    </>
  );
}
