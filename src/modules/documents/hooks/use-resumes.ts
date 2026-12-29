"use client";

import {
  type DocumentLibrary,
  type DocumentLibraryConfig,
  useDocumentLibrary,
} from "./use-document-library";

/** "Backend version": a label for the user, never sent to a prompt. */
export type ResumeField = "variant";
export type UseResumes = DocumentLibrary<ResumeField>;

const LIBRARY: DocumentLibraryConfig = {
  endpoint: "/api/resumes",
  listKey: "resumes",
  itemKey: "resume",
  noun: "resume",
};

/** The user's saved resumes. */
export function useResumes({ query }: { query?: string } = {}): UseResumes {
  return useDocumentLibrary<ResumeField>(LIBRARY, query);
}
