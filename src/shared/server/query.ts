import { ClientVisibleError, malformedRequest } from "./errors";

export function parseLimit(
  searchParams: URLSearchParams,
  options: { fallback: number; max: number },
): number {
  const raw = Number(searchParams.get("limit"));
  if (!Number.isFinite(raw) || raw <= 0) return options.fallback;
  return Math.min(Math.floor(raw), options.max);
}

/** Postgres walks every skipped row, so an unbounded offset is a full scan. */
export const MAX_OFFSET = 10_000;

export function parseOffset(searchParams: URLSearchParams): number {
  const raw = Number(searchParams.get("offset"));
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(Math.floor(raw), MAX_OFFSET);
}

/**
 * A PostgREST `or` filter matching `query` in any of `columns`, or null for a
 * blank query. The stripped characters would end the filter's own syntax.
 */
export function ilikeAny(
  columns: readonly string[],
  query: string | undefined,
): string | null {
  const trimmed = query?.trim();
  if (!trimmed) return null;
  const safe = trimmed.replace(/[%,()]/g, " ");
  return columns.map((column) => `${column}.ilike.%${safe}%`).join(",");
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Validate an id before it reaches a `uuid` column. */
export function parseUuid(value: unknown): string {
  if (typeof value === "string" && UUID_PATTERN.test(value)) return value;
  throw new ClientVisibleError("We couldn't find that.", 404);
}

/** Optional variant: absent stays absent, present must be well-formed. */
export function parseOptionalUuid(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return parseUuid(value);
}

/**
 * Trim a client-supplied string; blank or absent is null. Over `max` characters
 * is rejected, because truncating would silently change what was submitted.
 */
export function parseBoundedString(
  value: unknown,
  /** `field` starts a sentence the user reads, such as "Your answer". */
  options: { field: string; max: number },
): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.length > options.max) {
    throw new ClientVisibleError(
      `${options.field} is too long (${trimmed.length.toLocaleString()} characters). ` +
        `Keep it under ${options.max.toLocaleString()}.`,
    );
  }

  return trimmed;
}

/** "roleTitle" as "Role title". */
function labelFor(key: string): string {
  const words = key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return words[0].toUpperCase() + words.slice(1);
}

/** One field of a PATCH body, keeping "absent" and "cleared" distinct. */
export function readOptionalString(
  body: Record<string, unknown>,
  key: string,
  maxChars: number,
): string | null | undefined {
  if (!(key in body)) return undefined;
  const value = body[key];
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw malformedRequest(`${key} must be a string.`);
  }
  if (value.length > maxChars) {
    throw new ClientVisibleError(
      `${labelFor(key)} must be ${maxChars.toLocaleString()} characters or fewer.`,
    );
  }
  return value;
}

/** Like `readOptionalString`, for a field that can be changed but not cleared. */
export function readRequiredLabel(
  body: Record<string, unknown>,
  key: string,
  maxChars: number,
): string | undefined {
  const value = readOptionalString(body, key, maxChars);
  if (value === undefined) return undefined;
  if (!value?.trim()) {
    throw new ClientVisibleError(`${labelFor(key)} cannot be empty.`);
  }
  return value;
}
