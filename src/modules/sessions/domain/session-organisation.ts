import { MAX_SESSION_TAG_CHARS } from "@/shared/lib/input-limits";

export type SessionSort = "newest" | "oldest" | "score_high" | "score_low";

export const SESSION_SORTS: ReadonlyArray<{
  value: SessionSort;
  label: string;
}> = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "score_high", label: "Highest score" },
  { value: "score_low", label: "Lowest score" },
];

export function parseSessionSort(value: unknown): SessionSort | undefined {
  return SESSION_SORTS.find((sort) => sort.value === value)?.value;
}

export type ArchivedView = "active" | "archived" | "all";

export function parseArchivedView(value: unknown): ArchivedView | undefined {
  return value === "active" || value === "archived" || value === "all"
    ? value
    : undefined;
}

/** Null when nothing is left after removing the "#" and extra spaces. */
export function normalizeTag(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Trimmed first, so the "#" in " #tag" is at the start.
  const cleaned = raw
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^#+\s*/, "")
    .slice(0, MAX_SESSION_TAG_CHARS)
    .trim();
  return cleaned || null;
}

/** Duplicates are matched without regard to case. */
export function normalizeTags(values: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const value of values) {
    const tag = normalizeTag(value);
    if (!tag) continue;
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

export function addTag(tags: readonly string[], raw: unknown): string[] {
  return normalizeTags([...tags, raw]);
}

export function removeTag(tags: readonly string[], tag: string): string[] {
  const key = tag.toLocaleLowerCase();
  return tags.filter((existing) => existing.toLocaleLowerCase() !== key);
}

/** The user's own name for the session, or the generated title. */
export function displayTitle(session: {
  title?: string | null;
  scenarioTitle: string | null;
  scenarioValue: string;
}): string {
  return (
    session.title?.trim() ||
    session.scenarioTitle?.trim() ||
    session.scenarioValue
  );
}
