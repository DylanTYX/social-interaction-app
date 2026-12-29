"use client";

import { useState } from "react";

import { NewInterviewButton } from "@/app/dashboard/_components/new-interview-button";
import {
  emptyResumeDraft,
  ResumeAddForm,
  type ResumeDraft,
  useResumeCreator,
} from "@/modules/documents/components/resume-add-form";
import { ResumeEditDialog } from "@/modules/documents/components/resume-edit-dialog";
import { ResumePreviewDialog } from "@/modules/documents/components/resume-preview-dialog";
import {
  SavedDocumentsCard,
  type SavedDocumentsConfig,
} from "@/modules/documents/components/saved-documents-card";
import {
  describeDocumentDelete,
  type DocumentUsage,
} from "@/modules/documents/domain/document-usage";
import {
  type ResumeField,
  useResumes,
} from "@/modules/documents/hooks/use-resumes";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

const SAVED: SavedDocumentsConfig<ResumeField> = {
  title: "Saved resumes",
  searchPlaceholder: "Search title or version…",
  searchLabel: "Search resumes",
  loadErrorTitle: "Couldn't load your resumes",
  noMatchTitle: "No resumes match that search",
  clearLabel: "Clear search",
  emptyTitle: "No saved resumes yet",
  deleteLabel: "Delete resume",
  deleteTitle: "Delete this resume?",
  describeDelete: (usage: DocumentUsage | null | undefined) =>
    describeDocumentDelete(
      "The stored text is removed permanently, so interviews can no longer ask about your background from it.",
      usage,
    ),
  describeItem: (item) => [item.variant],
  PreviewDialog: ResumePreviewDialog,
  EditDialog: ResumeEditDialog,
};

export default function ResumesPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query);
  const library = useResumes({ query: debouncedQuery });

  const [draft, setDraft] = useState<ResumeDraft>(emptyResumeDraft);
  const creator = useResumeCreator(library);

  return (
    <PageContainer>
      <PageHeader
        title="Resumes"
        description="Save the resume you're applying with, and reuse it across interviews. The interviewer reads the one you pick and asks about what's actually on it."
        actions={<NewInterviewButton />}
      />

      <SectionCard
        title="Add a resume"
        description="Paste it or upload it as a PDF. The text is sent to OpenAI to generate questions, so don't include anything you wouldn't want sent to a third party."
      >
        <ResumeAddForm
          draft={draft}
          onDraftChange={setDraft}
          busy={creator.busy}
          error={creator.error ?? library.error}
          onSubmitText={async () => {
            if (await creator.submitText(draft)) setDraft(emptyResumeDraft());
          }}
          onSubmitFile={async (file) => {
            if (await creator.submitFile(draft, file))
              setDraft(emptyResumeDraft());
          }}
        />
      </SectionCard>

      <SavedDocumentsCard
        config={SAVED}
        library={library}
        items={library.items}
        query={query}
        onQueryChange={setQuery}
        // The debounced value, so it agrees with the list that was fetched.
        hasFilters={debouncedQuery.trim() !== ""}
        onClearFilters={() => setQuery("")}
      />
    </PageContainer>
  );
}
