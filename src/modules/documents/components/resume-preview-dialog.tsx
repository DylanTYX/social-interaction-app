import type { ResumeField } from "@/modules/documents/hooks/use-resumes";

import {
  DocumentPreviewDialog,
  type DocumentPreviewDialogProps,
} from "./document-preview-dialog";

/** Read a stored resume. */
export function ResumePreviewDialog({
  item,
  onOpenChange,
}: DocumentPreviewDialogProps<ResumeField>) {
  return (
    <DocumentPreviewDialog
      item={item}
      onOpenChange={onOpenChange}
      fallbackTitle="Resume"
      details={[item?.variant]}
      footer={
        item?.notes && (
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            {item.notes}
          </p>
        )
      }
    />
  );
}
