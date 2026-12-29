import {
  ExternalLink,
  Eye,
  type LucideIcon,
  Pencil,
  Trash2,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { ROW_ENTER, ROW_EXIT, staggerDelay } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

const ACTION =
  "text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 focus-visible:opacity-100";

function RowAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(ACTION, "hover:text-muted-foreground")}
      onClick={onClick}
      aria-label={label}
    >
      <Icon />
    </Button>
  );
}

/** One saved document: its name, what tells it apart, and its actions. */
export function SavedDocumentRow({
  title,
  details,
  sourceUrl,
  deleteLabel,
  index,
  exiting,
  onPreview,
  onEdit,
  onDelete,
}: {
  title: string;
  /** Joined under the title; empty ones are left out. */
  details: ReadonlyArray<string | null | undefined>;
  sourceUrl?: string | null;
  deleteLabel: string;
  index: number;
  exiting: boolean;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "group flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors duration-150 hover:bg-muted/50 sm:flex-nowrap",
        exiting ? ROW_EXIT : ROW_ENTER,
      )}
      style={exiting ? undefined : staggerDelay(index)}
    >
      <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
        <p className="truncate text-sm font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {details.filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
        {sourceUrl && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              ACTION,
              "size-8 hover:bg-transparent hover:text-foreground",
            )}
            asChild
          >
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open the posting for ${title} in a new tab`}
            >
              <ExternalLink />
            </a>
          </Button>
        )}
        <RowAction icon={Eye} label={`Preview ${title}`} onClick={onPreview} />
        <RowAction icon={Pencil} label={`Edit ${title}`} onClick={onEdit} />
        <RowAction icon={Trash2} label={deleteLabel} onClick={onDelete} />
      </div>
    </div>
  );
}
