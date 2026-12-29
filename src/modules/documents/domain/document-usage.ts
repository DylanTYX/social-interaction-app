/** How many interviews have a document attached. */
export interface DocumentUsage {
  inProgress: number;
  completed: number;
}

/** What deleting a document costs, given the interviews that still use it. */
export function describeDocumentDelete(
  consequence: string,
  usage: DocumentUsage | null | undefined,
): string {
  const base = `${consequence} Completed transcripts and their scores are unaffected.`;
  if (!usage || usage.inProgress === 0) return base;

  const count =
    usage.inProgress === 1
      ? "1 interview that is still in progress uses"
      : `${usage.inProgress} interviews that are still in progress use`;
  return `${base} ${count} it, and will carry on without it when you resume.`;
}
