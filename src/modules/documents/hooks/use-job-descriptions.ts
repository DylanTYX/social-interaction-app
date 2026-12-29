"use client";

import {
  type DocumentLibrary,
  type DocumentLibraryConfig,
  useDocumentLibrary,
} from "./use-document-library";

export type JobDescriptionField = "roleTitle" | "company" | "sourceUrl";
export type UseJobDescriptions = DocumentLibrary<JobDescriptionField>;

const LIBRARY: DocumentLibraryConfig = {
  endpoint: "/api/job-descriptions",
  listKey: "jobDescriptions",
  itemKey: "jobDescription",
  noun: "job description",
};

/** The user's saved job descriptions. */
export function useJobDescriptions({
  query,
}: { query?: string } = {}): UseJobDescriptions {
  return useDocumentLibrary<JobDescriptionField>(LIBRARY, query);
}
