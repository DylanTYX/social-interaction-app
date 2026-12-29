"use client";

import { useDocumentCreator } from "@/modules/documents/hooks/use-document-creator";
import type {
  ResumeField,
  UseResumes,
} from "@/modules/documents/hooks/use-resumes";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { MIN_RESUME_CHARS } from "@/shared/lib/input-limits";

import type { AddDocumentDialogConfig } from "./add-document-dialog";
import {
  DocumentAddForm,
  type DocumentAddFormProps,
} from "./document-add-form";

export interface ResumeDraft {
  /** Saved as `variant`; the server takes the title from the document. */
  label: string;
  text: string;
}

function emptyDraft(): ResumeDraft {
  return { label: "", text: "" };
}

/** Everything needed to add a resume. */
function ResumeAddForm({
  draft,
  onDraftChange,
  ...props
}: DocumentAddFormProps<ResumeDraft>) {
  return (
    <DocumentAddForm
      {...props}
      textId="resume-text"
      label="Resume"
      hint="Paste it, or upload it as a PDF. Scanned or image-only PDFs won't work; only PDFs with selectable text can be read."
      placeholder="Paste your experience, skills, education and projects…"
      minChars={MIN_RESUME_CHARS}
      text={draft.text}
      onTextChange={(text) => onDraftChange({ ...draft, text })}
      fields={
        <Field
          label="Version label (optional)"
          htmlFor="resume-label"
          hint="Only you see this. The title comes from the resume itself."
        >
          <Input
            id="resume-label"
            placeholder="e.g. Backend version"
            value={draft.label}
            onChange={(event) =>
              onDraftChange({ ...draft, label: event.target.value })
            }
          />
        </Field>
      }
    />
  );
}

/** Saves a resume draft. */
export function useResumeCreator(
  library: Pick<UseResumes, "uploadText" | "uploadPdf">,
) {
  return useDocumentCreator<ResumeField, ResumeDraft>(library, {
    kind: "resume",
    noun: "resume",
    minChars: MIN_RESUME_CHARS,
    readFields: (draft) => ({ variant: draft.label.trim() || null }),
  });
}

export const ADD_RESUME: AddDocumentDialogConfig<ResumeDraft> = {
  noun: "resume",
  emptyDraft,
  hasDetails: ({ label }) => Boolean(label.trim()),
  AddForm: ResumeAddForm,
};
