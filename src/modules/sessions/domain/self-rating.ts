import {
  readLocalStorage,
  writeLocalStorage,
} from "@/shared/lib/local-storage";

/** How well someone thought an interview went, before seeing the score. */
export const SELF_RATINGS = [
  { value: 1, label: "Needs work" },
  { value: 2, label: "Shaky" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Excellent" },
] as const;

const storageKey = (sessionId: string) =>
  `convotrainer.self-rating.${sessionId}`;

/** Kept in this browser only: it is a note to self, not part of the record. */
export function saveSelfRating(sessionId: string, rating: number): void {
  writeLocalStorage(storageKey(sessionId), String(rating));
}

export function readSelfRating(sessionId: string): number | null {
  const rating = Number(readLocalStorage(storageKey(sessionId)));
  return SELF_RATINGS.some(({ value }) => value === rating) ? rating : null;
}
