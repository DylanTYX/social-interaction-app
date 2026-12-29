"use client";

import { useMemo, useState } from "react";

import {
  DocumentLibraryView,
  type DocumentLibraryConfig,
} from "@/modules/documents/components/document-library-view";
import {
  ADD_JOB_DESCRIPTION,
  type JobDescriptionDraft,
  useJobDescriptionCreator,
} from "@/modules/documents/components/job-description-add-form";
import { JobDescriptionEditDialog } from "@/modules/documents/components/job-description-edit-dialog";
import { JobDescriptionPreviewDialog } from "@/modules/documents/components/job-description-preview-dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

const LIBRARY: DocumentLibraryConfig<JobDescriptionField, JobDescriptionDraft> =
  {
    add: ADD_JOB_DESCRIPTION,
    searchPlaceholder: "Search title, role, or company…",
    searchLabel: "Search job descriptions",
    loadErrorTitle: "Couldn't load your job descriptions",
    noMatchTitle: "No job descriptions match those filters",
    clearLabel: "Clear filters",
    emptyTitle: "No job descriptions yet",
    emptyDescription:
      "Add the advert for a job you want. The interviewer then asks about that job.",
    deleteLabel: "Delete job description",
    deleteTitle: "Delete this job description?",
    describeDelete: (usage: DocumentUsage | null | undefined) =>
      describeDocumentDelete(
        "The stored text is removed permanently, so interviews can no longer use it.",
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

  const companies = useMemo(() => distinctCompanies(items), [items]);
  const visibleItems = useMemo(
    () => items.filter((item) => company === "all" || item.company === company),
    [items, company],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Job descriptions"
        description="Pick one when you set up an interview, and the questions are about that job."
      />

      <DocumentLibraryView
        config={LIBRARY}
        library={library}
        creator={useJobDescriptionCreator(library)}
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
