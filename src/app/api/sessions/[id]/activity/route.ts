import { NextResponse } from "next/server";

import { ACTIVITY_CHUNK_SECONDS } from "@/modules/interview/domain/active-time";
import { recordSessionActivity } from "@/modules/sessions/server/session-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { ClientVisibleError } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

/** Adds to the time a session page was open and on screen. */
export const POST = authenticatedRoute<{ id: string }>(
  { name: "POST /api/sessions/[id]/activity", bucket: "session-activity" },
  async ({ request, params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    const body = await readJsonBody<{ seconds?: unknown }>(request);
    const seconds = body.seconds;
    if (
      typeof seconds !== "number" ||
      !Number.isInteger(seconds) ||
      seconds < 1 ||
      seconds > ACTIVITY_CHUNK_SECONDS
    ) {
      throw new ClientVisibleError(
        `seconds must be a whole number from 1 to ${ACTIVITY_CHUNK_SECONDS}.`,
      );
    }

    const activeSeconds = await recordSessionActivity(supabase, id, seconds);
    return NextResponse.json({ activeSeconds });
  },
);
