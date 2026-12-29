import type { SupabaseClient } from "@supabase/supabase-js";

import { normalizeTags } from "@/modules/sessions/domain/session-organisation";
import {
  MAX_SESSION_NOTES_CHARS,
  MAX_SESSION_TAGS,
  MAX_SESSION_TITLE_CHARS,
  MAX_SUMMARY_CHARS,
} from "@/shared/lib/input-limits";
import { ClientVisibleError, malformedRequest } from "@/shared/server/errors";
import { parseBoundedString } from "@/shared/server/query";

import type { SessionRecord, SessionStatus } from "./session-record";
import {
  getSession,
  getSessionActiveSeconds,
  updateSession,
} from "./session-repository";

const MAX_DURATION_MINUTES = 24 * 60;

/** Metrics keys the server used to own, which a client must not write back. */
const LEGACY_SERVER_OWNED_KEYS = ["launch", "loop", "competencyCoverage"];

/** A PATCH body as received. A missing key leaves its field alone. */
export interface SessionPatchBody {
  status?: unknown;
  summary?: unknown;
  metrics?: Record<string, unknown> | null;
  averageScore?: unknown;
  durationMinutes?: unknown;
  endedAt?: unknown;
  title?: unknown;
  tags?: unknown;
  pinned?: unknown;
  notes?: unknown;
  archived?: unknown;
}

/** Validate a client's changes to a session and store them. */
export async function applySessionPatch(
  supabase: SupabaseClient,
  id: string,
  body: SessionPatchBody,
): Promise<SessionRecord> {
  const title = parseText(body.title, "The title", MAX_SESSION_TITLE_CHARS);
  const notes = parseText(
    body.notes,
    "Your takeaways",
    MAX_SESSION_NOTES_CHARS,
  );
  const tags = parseTags(body.tags);
  const status = parseStatus(body.status);

  // The server's own reading of a finished session outranks the client's.
  let durationMinutes = parseClamped(
    body.durationMinutes,
    MAX_DURATION_MINUTES,
  );
  if (status === "completed") {
    durationMinutes =
      (await measureDurationMinutes(supabase, id)) ?? durationMinutes;
  }

  return updateSession(supabase, id, {
    status,
    summary: parseText(body.summary, "The summary", MAX_SUMMARY_CHARS),
    metrics: withoutServerOwnedKeys(body.metrics),
    averageScore: parseClamped(body.averageScore, 100),
    durationMinutes,
    endedAt: parseTimestamp(body.endedAt),
    title,
    notes,
    tags,
    pinned: typeof body.pinned === "boolean" ? body.pinned : undefined,
    archivedAt: parseArchivedAt(body.archived),
  });
}

/** On-screen time when it was recorded, else the time since the start. */
async function measureDurationMinutes(
  supabase: SupabaseClient,
  id: string,
): Promise<number | undefined> {
  const activeSeconds = await getSessionActiveSeconds(supabase, id);
  if (activeSeconds !== null && activeSeconds > 0) {
    return toMinutes(activeSeconds);
  }

  const session = await getSession(supabase, id);
  const startedAt = session ? Date.parse(session.startedAt) : Number.NaN;
  if (!Number.isFinite(startedAt)) return undefined;
  return toMinutes((Date.now() - startedAt) / 1000);
}

/** Whole minutes; anything under a minute still counts as one. */
function toMinutes(seconds: number): number {
  return Math.min(MAX_DURATION_MINUTES, Math.max(1, Math.round(seconds / 60)));
}

function parseStatus(value: unknown): SessionStatus | undefined {
  return value === "completed" ||
    value === "abandoned" ||
    value === "in_progress"
    ? value
    : undefined;
}

/** Blank clears the field. */
function parseText(
  value: unknown,
  field: string,
  max: number,
): string | null | undefined {
  return value === undefined
    ? undefined
    : parseBoundedString(value, { field, max });
}

function parseTags(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw malformedRequest("tags must be a list of labels.");
  }
  const tags = normalizeTags(value);
  if (tags.length > MAX_SESSION_TAGS) {
    throw new ClientVisibleError(
      `An interview can have up to ${MAX_SESSION_TAGS} tags.`,
    );
  }
  return tags;
}

/** A whole number from 0 to `max`. */
function parseClamped(value: unknown, max: number): number | null | undefined {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(max, Math.round(value)));
}

function parseTimestamp(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  return Number.isFinite(Date.parse(value)) ? value : undefined;
}

/** The server stamps the time; the client only says archived or not. */
function parseArchivedAt(archived: unknown): string | null | undefined {
  if (typeof archived !== "boolean") return undefined;
  return archived ? new Date().toISOString() : null;
}

function withoutServerOwnedKeys(
  metrics: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null | undefined {
  if (!metrics || typeof metrics !== "object") return metrics;
  return Object.fromEntries(
    Object.entries(metrics).filter(
      ([key]) => !LEGACY_SERVER_OWNED_KEYS.includes(key),
    ),
  );
}
