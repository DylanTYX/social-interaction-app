"use client";

import {
  emptyDraft,
  JobDescriptionAddForm,
  type JobDescriptionDraft,
  useJobDescriptionCreator,
} from "@/modules/documents/components/job-description-add-form";
import { JobDescriptionPreviewDialog } from "@/modules/documents/components/job-description-preview-dialog";
import type {
  JobDescriptionField,
  UseJobDescriptions,
} from "@/modules/documents/hooks/use-job-descriptions";
import type { JobDescriptionSetupConfig } from "@/modules/sessions/domain/setup-config";

import { DocumentPicker, type DocumentPickerConfig } from "./document-picker";

const CONFIG: DocumentPickerConfig<JobDescriptionField, JobDescriptionDraft> = {
  noun: "job description",
  title: "Job description",
  description:
    "Grounds the questions in the actual role rather than a generic one.",
  switchId: "use-jd",
  libraryHref: "/dashboard/job-descriptions",
  searchPlaceholder: "Search title, role, or company…",
  details: (item) => [item.company, item.roleTitle],
  emptyDraft,
  hasDetails: ({ company, roleTitle, sourceUrl }) =>
    Boolean(company.trim() || roleTitle.trim() || sourceUrl.trim()),
  AddForm: JobDescriptionAddForm,
  PreviewDialog: JobDescriptionPreviewDialog,
};

/** Choose the job description this interview runs against. */
export function JobDescriptionPicker({
  value,
  onChange,
  library,
}: {
  value: JobDescriptionSetupConfig;
  onChange: (next: JobDescriptionSetupConfig) => void;
  library: UseJobDescriptions;
}) {
  return (
    <DocumentPicker
      config={CONFIG}
      library={library}
      creator={useJobDescriptionCreator(library)}
      enabled={value.enabled}
      selectedId={value.savedId}
      onEnabledChange={(enabled) => onChange({ ...value, enabled })}
      onSelect={(item) =>
        onChange({
          ...value,
          savedId: item.id,
          savedTitle: item.title,
          company: item.company ?? "",
          roleTitle: item.roleTitle ?? "",
          rawText: "",
        })
      }
      onClear={() =>
        onChange({
          ...value,
          savedId: null,
          savedTitle: null,
          company: "",
          roleTitle: "",
          rawText: "",
        })
      }
    />
  );
}
