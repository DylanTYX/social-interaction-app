import type { SupabaseClient } from "@supabase/supabase-js";

import {
  addTag,
  normalizeTag,
  removeTag,
} from "@/modules/sessions/domain/session-organisation";
import { MAX_SESSION_TAGS } from "@/shared/lib/input-limits";
import { ClientVisibleError, malformedRequest } from "@/shared/server/errors";

import {
  deleteSession,
  getSessionTags,
  patchSession,
} from "./session-repository";

const BULK_ACTIONS = [
  "archive",
  "unarchive",
  "pin",
  "unpin",
  "add_tag",
  "remove_tag",
  "delete",
] as const;
type BulkAction = (typeof BULK_ACTIONS)[number];

/** Each write is its own database round trip, so they run in small batches. */
const CONCURRENCY = 10;

interface BulkResult {
  updated: number;
  failed: number;
}

export function parseBulkAction(value: unknown): BulkAction {
  const action = BULK_ACTIONS.find((candidate) => candidate === value);
  if (!action) throw malformedRequest("Unknown bulk action.");
  return action;
}

/** Apply one action to each session, counting failures rather than stopping. */
export async function applyBulkAction(
  supabase: SupabaseClient,
  ids: string[],
  action: BulkAction,
  tag: unknown,
): Promise<BulkResult> {
  switch (action) {
    case "delete":
      return settle(ids, (id) => deleteSession(supabase, id));

    case "archive":
    case "unarchive": {
      const archivedAt = action === "archive" ? new Date().toISOString() : null;
      return settle(ids, (id) => patchSession(supabase, id, { archivedAt }));
    }

    case "pin":
    case "unpin": {
      const pinned = action === "pin";
      return settle(ids, (id) => patchSession(supabase, id, { pinned }));
    }

    case "add_tag":
    case "remove_tag":
      return changeTag(
        supabase,
        ids,
        action === "add_tag" ? addTag : removeTag,
        tag,
      );
  }
}

async function changeTag(
  supabase: SupabaseClient,
  ids: string[],
  change: typeof addTag | typeof removeTag,
  value: unknown,
): Promise<BulkResult> {
  const tag = normalizeTag(value);
  if (!tag) throw new ClientVisibleError("Enter a tag.");

  const current = await getSessionTags(supabase, ids);
  return settle(ids, async (id) => {
    const tags = current.get(id);
    if (!tags) throw new Error("Session not found.");

    const next = change(tags, tag);
    if (next.length > MAX_SESSION_TAGS) throw new Error("Tag limit reached.");

    const unchanged =
      next.length === tags.length &&
      next.every((value, index) => value === tags[index]);
    if (!unchanged) await patchSession(supabase, id, { tags: next });
  });
}

async function settle(
  ids: string[],
  run: (id: string) => Promise<void>,
): Promise<BulkResult> {
  let updated = 0;
  let failed = 0;
  for (let i = 0; i < ids.length; i += CONCURRENCY) {
    const results = await Promise.allSettled(
      ids.slice(i, i + CONCURRENCY).map(run),
    );
    for (const result of results) {
      if (result.status === "fulfilled") updated += 1;
      else failed += 1;
    }
  }
  if (failed > 0) {
    console.warn(`[POST /api/sessions/bulk] ${failed} of ${ids.length} failed`);
  }
  return { updated, failed };
}
