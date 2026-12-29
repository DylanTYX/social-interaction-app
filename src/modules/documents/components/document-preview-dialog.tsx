import type { ReactNode } from "react";

import { describeTruncationBadge } from "@/modules/documents/domain/document-truncation";
import type { StoredDocument } from "@/modules/documents/hooks/use-document-library";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

/** What a page passes to either preview dialog. */
export interface DocumentPreviewDialogProps<TField extends string> {
  /** The document being previewed, or null when closed. */
  item: StoredDocument<TField> | null;
  onOpenChange: (open: boolean) => void;
}

/** Read a stored document. */
export function DocumentPreviewDialog({
  item,
  onOpenChange,
  fallbackTitle,
  details,
  footer,
}: DocumentPreviewDialogProps<never> & {
  fallbackTitle: string;
  /** Lead the line under the title; empty ones are left out. */
  details: ReadonlyArray<string | null | undefined>;
  footer?: ReactNode;
}) {
  const subtitle = item
    ? [
        ...details,
        `${item.rawText.length.toLocaleString()} characters`,
        describeTruncationBadge(item.truncatedFrom),
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] sm:max-w-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="pr-6">
            {item?.title ?? fallbackTitle}
          </DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>

        {/* The body scrolls, not the dialog, so the header stays in view. */}
        <div className="max-h-[60dvh] overflow-y-auto pr-1">
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">
            {item?.rawText}
          </p>
        </div>

        {footer}
      </DialogContent>
    </Dialog>
  );
}
