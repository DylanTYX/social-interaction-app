"use client";

import { useState } from "react";

import {
  DocumentLibraryView,
  type DocumentLibraryConfig,
} from "@/modules/documents/components/document-library-view";
import {
  ADD_RESUME,
  type ResumeDraft,
  useResumeCreator,
} from "@/modules/documents/components/resume-add-form";
import { ResumeEditDialog } from "@/modules/documents/components/resume-edit-dialog";
import { ResumePreviewDialog } from "@/modules/documents/components/resume-preview-dialog";
import {
  describeDocumentDelete,
  type DocumentUsage,
} from "@/modules/documents/domain/document-usage";
import {
  type ResumeField,
  useResumes,
} from "@/modules/documents/hooks/use-resumes";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

const LIBRARY: DocumentLibraryConfig<ResumeField, ResumeDraft> = {
  add: ADD_RESUME,
  searchPlaceholder: "Search title or version…",
  searchLabel: "Search resumes",
  loadErrorTitle: "Couldn't load your resumes",
  noMatchTitle: "No resumes match that search",
  clearLabel: "Clear search",
  emptyTitle: "No resumes yet",
  emptyDescription:
    "Add the one you apply with. The interviewer can then ask about your own work.",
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

  return (
    <PageContainer>
      <PageHeader
        title="Resumes"
        description="Pick one when you set up an interview, and you are asked about what is on it."
      />

      <DocumentLibraryView
        config={LIBRARY}
        library={library}
        creator={useResumeCreator(library)}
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
