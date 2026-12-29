"use client";

import { type ComponentType, useState } from "react";

import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

import {
  type DocumentAddFormProps,
  DRAFT_WORTH_KEEPING_CHARS,
} from "./document-add-form";

export interface AddDocumentDialogConfig<TDraft> {
  /** Lower case: "job description". */
  noun: string;
  emptyDraft: () => TDraft;
  /** Whether a field other than the text has been filled in. */
  hasDetails: (draft: TDraft) => boolean;
  AddForm: ComponentType<DocumentAddFormProps<TDraft>>;
}

export interface DocumentCreator<TItem, TDraft> {
  busy: boolean;
  error: string | null;
  setError: (message: string | null) => void;
  submitText: (draft: TDraft) => Promise<TItem | null>;
  submitFile: (draft: TDraft, file: File) => Promise<TItem | null>;
}

/** Add a document to the library, from its page or from setup. */
export function AddDocumentDialog<TItem, TDraft extends { text: string }>({
  config: { noun, emptyDraft, hasDetails, AddForm },
  creator,
  libraryError,
  submitLabel = "Save",
  open,
  onOpenChange,
  onCreated,
}: {
  config: AddDocumentDialogConfig<TDraft>;
  creator: DocumentCreator<TItem, TDraft>;
  /** Where a refused upload is reported. */
  libraryError: string | null;
  submitLabel?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (item: TItem) => void;
}) {
  const [draft, setDraft] = useState(emptyDraft);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);

  const close = () => {
    onOpenChange(false);
    setDraft(emptyDraft());
    creator.setError(null);
  };

  const requestClose = () => {
    const isWorthKeeping =
      draft.text.trim().length >= DRAFT_WORTH_KEEPING_CHARS ||
      hasDetails(draft);
    if (isWorthKeeping) setIsConfirmingDiscard(true);
    else close();
  };

  const finish = (created: TItem | null) => {
    if (!created) return;
    onCreated?.(created);
    close();
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose();
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader className="text-left">
            <DialogTitle>Add a {noun}</DialogTitle>
            <DialogDescription>
              Saved to your library, so you can reuse it in later interviews.
              The text is sent to OpenAI to generate questions, so don&apos;t
              include anything you wouldn&apos;t want sent to a third party.
            </DialogDescription>
          </DialogHeader>

          <AddForm
            draft={draft}
            onDraftChange={setDraft}
            busy={creator.busy}
            error={creator.error ?? libraryError}
            submitLabel={submitLabel}
            onSubmitText={async () => finish(await creator.submitText(draft))}
            onSubmitFile={async (file) =>
              finish(await creator.submitFile(draft, file))
            }
          />
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={isConfirmingDiscard}
        onOpenChange={setIsConfirmingDiscard}
        title={`Discard this ${noun}?`}
        description="You have text here that has not been saved. Closing now loses it."
        confirmLabel="Discard"
        onConfirm={close}
      />
    </>
  );
}
