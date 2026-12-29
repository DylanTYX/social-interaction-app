"use client";

import { useDocumentCreator } from "@/modules/documents/hooks/use-document-creator";
import type {
  JobDescriptionField,
  UseJobDescriptions,
} from "@/modules/documents/hooks/use-job-descriptions";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { MIN_JOB_DESCRIPTION_CHARS } from "@/shared/lib/input-limits";

import type { AddDocumentDialogConfig } from "./add-document-dialog";
import {
  DocumentAddForm,
  type DocumentAddFormProps,
} from "./document-add-form";
import { TidyJobDescription } from "./tidy-job-description";

export interface JobDescriptionDraft {
  company: string;
  roleTitle: string;
  sourceUrl: string;
  text: string;
}

function emptyDraft(): JobDescriptionDraft {
  return { company: "", roleTitle: "", sourceUrl: "", text: "" };
}

/** Everything needed to create a job description. */
function JobDescriptionAddForm({
  draft,
  onDraftChange,
  ...props
}: DocumentAddFormProps<JobDescriptionDraft>) {
  const patch = (part: Partial<JobDescriptionDraft>) =>
    onDraftChange({ ...draft, ...part });

  return (
    <DocumentAddForm
      {...props}
      textId="jd-text"
      label="Job description"
      hint="Paste the posting, or upload it as a PDF. Scanned or image-only PDFs won't work; only PDFs with selectable text can be read."
      placeholder="Paste the responsibilities, requirements and context…"
      minChars={MIN_JOB_DESCRIPTION_CHARS}
      text={draft.text}
      onTextChange={(text) => patch({ text })}
      fields={
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="Company (optional)" htmlFor="jd-company">
              <Input
                id="jd-company"
                placeholder="e.g. Monzo"
                value={draft.company}
                onChange={(event) => patch({ company: event.target.value })}
              />
            </Field>
            <Field label="Job title (optional)" htmlFor="jd-role-title">
              <Input
                id="jd-role-title"
                placeholder="e.g. Backend engineer"
                value={draft.roleTitle}
                onChange={(event) => patch({ roleTitle: event.target.value })}
              />
            </Field>
          </div>

          <Field label="Link to the posting (optional)" htmlFor="jd-source-url">
            <Input
              id="jd-source-url"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={draft.sourceUrl}
              onChange={(event) => patch({ sourceUrl: event.target.value })}
            />
          </Field>
        </>
      }
      textTools={
        <TidyJobDescription
          rawText={draft.text}
          onApply={(result) =>
            patch({
              text: result.cleanedText,
              company: draft.company || (result.company ?? ""),
              roleTitle: draft.roleTitle || (result.roleTitle ?? ""),
            })
          }
        />
      }
    />
  );
}

/** Saves a job description draft. */
export function useJobDescriptionCreator(
  library: Pick<UseJobDescriptions, "uploadText" | "uploadPdf">,
) {
  return useDocumentCreator<JobDescriptionField, JobDescriptionDraft>(library, {
    kind: "jobDescription",
    noun: "job description",
    minChars: MIN_JOB_DESCRIPTION_CHARS,
    readFields: (draft) => ({
      roleTitle: draft.roleTitle.trim() || null,
      company: draft.company.trim() || null,
      sourceUrl: draft.sourceUrl.trim() || null,
    }),
  });
}

export const ADD_JOB_DESCRIPTION: AddDocumentDialogConfig<JobDescriptionDraft> =
  {
    noun: "job description",
    emptyDraft,
    hasDetails: ({ company, roleTitle, sourceUrl }) =>
      Boolean(company.trim() || roleTitle.trim() || sourceUrl.trim()),
    AddForm: JobDescriptionAddForm,
  };
