"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  describeTruncation,
  type TruncatedDocumentKind,
} from "@/modules/documents/domain/document-truncation";

import type { DocumentLibrary, StoredDocument } from "./use-document-library";

/** Saves a draft from the add form, as pasted text or as a PDF. */
export function useDocumentCreator<
  TField extends string,
  TDraft extends { text: string },
>(
  {
    uploadText,
    uploadPdf,
  }: Pick<DocumentLibrary<TField>, "uploadText" | "uploadPdf">,
  {
    kind,
    noun,
    minChars,
    readFields,
  }: {
    kind: TruncatedDocumentKind;
    /** Lower case, for messages: "job description". */
    noun: string;
    minChars: number;
    readFields: (draft: TDraft) => Record<TField, string | null>;
  },
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (upload: () => Promise<StoredDocument<TField> | null>) => {
    setBusy(true);
    const created = await upload();
    setBusy(false);
    if (created?.truncatedFrom) {
      const notice = describeTruncation({
        kind,
        kept: created.rawText.length,
        original: created.truncatedFrom,
      });
      if (notice) toast.warning(notice, { duration: 12_000 });
    }
    return created;
  };

  const submitText = async (draft: TDraft) => {
    if (draft.text.trim().length < minChars) {
      setError(`Paste at least ${minChars} characters of ${noun} text.`);
      return null;
    }
    setError(null);
    return run(() => uploadText({ rawText: draft.text, ...readFields(draft) }));
  };

  const submitFile = async (draft: TDraft, file: File) => {
    setError(null);
    return run(() => uploadPdf(file, readFields(draft)));
  };

  return { busy, error, setError, submitText, submitFile };
}
