import type { JobDescriptionField } from "@/modules/documents/hooks/use-job-descriptions";

import {
  DocumentPreviewDialog,
  type DocumentPreviewDialogProps,
} from "./document-preview-dialog";

/** Read a stored job description. */
export function JobDescriptionPreviewDialog({
  item,
  onOpenChange,
}: DocumentPreviewDialogProps<JobDescriptionField>) {
  return (
    <DocumentPreviewDialog
      item={item}
      onOpenChange={onOpenChange}
      fallbackTitle="Job description"
      details={[item?.company, item?.roleTitle]}
      footer={
        item?.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="truncate text-xs font-medium text-primary underline underline-offset-2 hover:text-primary-emphasis"
          >
            {item.sourceUrl}
          </a>
        )
      }
    />
  );
}
