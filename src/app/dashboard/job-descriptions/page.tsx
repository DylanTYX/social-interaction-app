"use client";

import { useMemo, useState } from "react";

import { NewInterviewButton } from "@/app/dashboard/_components/new-interview-button";
import {
  emptyDraft,
  JobDescriptionAddForm,
  type JobDescriptionDraft,
  useJobDescriptionCreator,
} from "@/modules/documents/components/job-description-add-form";
import { JobDescriptionEditDialog } from "@/modules/documents/components/job-description-edit-dialog";
import { JobDescriptionPreviewDialog } from "@/modules/documents/components/job-description-preview-dialog";
import {
  SavedDocumentsCard,
  type SavedDocumentsConfig,
} from "@/modules/documents/components/saved-documents-card";
import { distinctCompanies } from "@/modules/documents/domain/distinct-companies";
import {
  describeDocumentDelete,
  type DocumentUsage,
} from "@/modules/documents/domain/document-usage";
import {
  type JobDescriptionField,
  useJobDescriptions,
} from "@/modules/documents/hooks/use-job-descriptions";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

const SAVED: SavedDocumentsConfig<JobDescriptionField> = {
  title: "Saved job descriptions",
  searchPlaceholder: "Search title, role, or company…",
  searchLabel: "Search job descriptions",
  loadErrorTitle: "Couldn't load your job descriptions",
  noMatchTitle: "No job descriptions match those filters",
  clearLabel: "Clear filters",
  emptyTitle: "No saved job descriptions yet",
  deleteLabel: "Delete job description",
  deleteTitle: "Delete this job description?",
  describeDelete: (usage: DocumentUsage | null | undefined) =>
    describeDocumentDelete(
      "This also deletes its embedded chunks, so interviews can no longer retrieve context from it.",
      usage,
    ),
  describeItem: (item) => [item.company, item.roleTitle],
  sourceUrl: (item) => item.sourceUrl,
  PreviewDialog: JobDescriptionPreviewDialog,
  EditDialog: JobDescriptionEditDialog,
};

export default function JobDescriptionsPage() {
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState("all");
  const debouncedQuery = useDebouncedValue(query);
  const library = useJobDescriptions({ query: debouncedQuery });
  const { items } = library;

  const [draft, setDraft] = useState<JobDescriptionDraft>(emptyDraft);
  const creator = useJobDescriptionCreator(library);

  const companies = useMemo(() => distinctCompanies(items), [items]);
  const visibleItems = useMemo(
    () => items.filter((item) => company === "all" || item.company === company),
    [items, company],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Job descriptions"
        description="Save the postings you're preparing for, and reuse them across interviews. The interviewer draws its questions from the one you pick."
        actions={<NewInterviewButton />}
      />

      <SectionCard
        title="Add a job description"
        description="Paste the posting or upload it as a PDF. The text is sent to OpenAI to generate questions, so don't include anything you wouldn't want sent to a third party."
      >
        <JobDescriptionAddForm
          draft={draft}
          onDraftChange={setDraft}
          busy={creator.busy}
          error={creator.error ?? library.error}
          onSubmitText={async () => {
            if (await creator.submitText(draft)) setDraft(emptyDraft());
          }}
          onSubmitFile={async (file) => {
            if (await creator.submitFile(draft, file)) setDraft(emptyDraft());
          }}
        />
      </SectionCard>

      <SavedDocumentsCard
        config={SAVED}
        library={library}
        items={visibleItems}
        query={query}
        onQueryChange={setQuery}
        // The debounced value, so it agrees with the list that was fetched.
        hasFilters={debouncedQuery.trim() !== "" || company !== "all"}
        onClearFilters={() => {
          setQuery("");
          setCompany("all");
        }}
        filters={
          companies.length > 1 && (
            <Select value={company} onValueChange={setCompany}>
              <SelectTrigger
                className="w-full sm:w-50"
                aria-label="Filter by company"
              >
                <SelectValue placeholder="Company" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All companies</SelectItem>
                {companies.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />
    </PageContainer>
  );
}
