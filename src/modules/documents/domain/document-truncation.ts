export type TruncatedDocumentKind = "resume" | "jobDescription";

/** A dense page of extracted PDF text. */
const CHARS_PER_PAGE = 4_000;

const NOUN: Record<TruncatedDocumentKind, string> = {
  resume: "resume",
  jobDescription: "job description",
};

const ADVICE: Record<TruncatedDocumentKind, string> = {
  resume:
    "If the experience you most want to be asked about is further down, trim the resume yourself and upload again so those parts are the ones that survive.",
  jobDescription:
    "Most over-length pastes are mostly page furniture — Tidy this up strips the navigation and boilerplate, which usually brings it under on its own.",
};

/** Shown once, at upload. */
export function describeTruncation(input: {
  kind: TruncatedDocumentKind;
  kept: number;
  original: number;
}): string | null {
  if (input.original <= input.kept) return null;

  const pages = Math.round(input.kept / CHARS_PER_PAGE);
  return (
    `Saved, but shortened. Your ${NOUN[input.kind]} is ${input.original.toLocaleString()} characters; ` +
    `we've kept the first ${input.kept.toLocaleString()} — about ${pages} pages. ` +
    `The rest won't reach the interviewer. ${ADVICE[input.kind]}`
  );
}

/** Shown for as long as the document is in the library. */
export function describeTruncationBadge(
  truncatedFrom: number | null | undefined,
): string | null {
  if (!truncatedFrom) return null;
  return `Shortened from ${truncatedFrom.toLocaleString()} characters`;
}
