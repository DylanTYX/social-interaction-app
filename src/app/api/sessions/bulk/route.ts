import { NextResponse } from "next/server";

import {
  applyBulkAction,
  parseBulkAction,
} from "@/modules/sessions/server/bulk-actions";
import { MAX_BULK_SESSIONS } from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { ClientVisibleError } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

function parseIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ClientVisibleError("Choose at least one session.");
  }
  if (value.length > MAX_BULK_SESSIONS) {
    throw new ClientVisibleError(
      `Choose up to ${MAX_BULK_SESSIONS} sessions at a time.`,
    );
  }
  return [...new Set(value.map((id) => parseUuid(id, "session id")))];
}

export const POST = authenticatedRoute(
  { name: "POST /api/sessions/bulk", bucket: "sessions" },
  async ({ request, supabase }) => {
    const body = await readJsonBody<{
      ids?: unknown;
      action?: unknown;
      tag?: unknown;
    }>(request);

    const action = parseBulkAction(body.action);
    const ids = parseIds(body.ids);
    return NextResponse.json(
      await applyBulkAction(supabase, ids, action, body.tag),
    );
  },
);
