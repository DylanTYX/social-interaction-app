"use client";

import {
  emptyResumeDraft,
  ResumeAddForm,
  type ResumeDraft,
  useResumeCreator,
} from "@/modules/documents/components/resume-add-form";
import { ResumePreviewDialog } from "@/modules/documents/components/resume-preview-dialog";
import type {
  ResumeField,
  UseResumes,
} from "@/modules/documents/hooks/use-resumes";
import type { ResumeSetupConfig } from "@/modules/sessions/domain/setup-config";

import { DocumentPicker, type DocumentPickerConfig } from "./document-picker";

const CONFIG: DocumentPickerConfig<ResumeField, ResumeDraft> = {
  noun: "resume",
  title: "Resume",
  description:
    "Lets the interviewer ask about your actual experience and projects.",
  switchId: "use-resume",
  libraryHref: "/dashboard/resumes",
  searchPlaceholder: "Search title or version…",
  details: (item) => [item.variant],
  emptyDraft: emptyResumeDraft,
  hasDetails: ({ label }) => Boolean(label.trim()),
  AddForm: ResumeAddForm,
  PreviewDialog: ResumePreviewDialog,
};

/** Choose the resume this interview runs against. */
export function ResumePicker({
  value,
  onChange,
  library,
}: {
  value: ResumeSetupConfig;
  onChange: (next: ResumeSetupConfig) => void;
  library: UseResumes;
}) {
  return (
    <DocumentPicker
      config={CONFIG}
      library={library}
      creator={useResumeCreator(library)}
      enabled={value.enabled}
      selectedId={value.savedId}
      onEnabledChange={(enabled) => onChange({ ...value, enabled })}
      onSelect={(item) =>
        onChange({
          ...value,
          mode: "saved",
          savedId: item.id,
          savedTitle: item.title,
          rawText: "",
        })
      }
      onClear={() =>
        onChange({ ...value, savedId: null, savedTitle: null, rawText: "" })
      }
    />
  );
}
