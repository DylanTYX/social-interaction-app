"use client";

import {
  Archive,
  ArchiveRestore,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Tag,
  Trash2,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

export interface SessionActions {
  onRename: () => void;
  onEditTags: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

/** Everything that can be done to one session from the list. */
export function SessionActionsMenu({
  title,
  pinned,
  archived,
  onRename,
  onEditTags,
  onTogglePin,
  onToggleArchive,
  onDelete,
}: SessionActions & {
  title: string;
  pinned: boolean;
  archived: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label={`Actions for ${title}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onRename}>
          <Pencil className="size-4" /> Rename
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onEditTags}>
          <Tag className="size-4" /> Edit tags
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onTogglePin}>
          {pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
          {pinned ? "Unpin" : "Pin to top"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onToggleArchive}>
          {archived ? (
            <ArchiveRestore className="size-4" />
          ) : (
            <Archive className="size-4" />
          )}
          {archived ? "Unarchive" : "Archive"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 className="size-4" /> Delete interview
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
