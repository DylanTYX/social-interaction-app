import { NextResponse } from "next/server";

import { cleanJobDescription } from "@/modules/documents/server/job-description-cleanup";
import { MAX_JOB_DESCRIPTION_CHARS } from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { badRequest } from "@/shared/server/errors";
import { parseBoundedString } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";
// Calls a model, which can outlast the platform default.
export const maxDuration = 60;

/** Below this there is nothing to strip and the call would be pure cost. */
const MIN_CLEANABLE_CHARS = 400;

export const POST = authenticatedRoute(
  {
    name: "POST /api/job-descriptions/clean",
    bucket: "jd-clean",
    limit: "documentUpload",
  },
  async ({ request, supabase }) => {
    const body = await readJsonBody<Record<string, unknown>>(request);
    const rawText =
      parseBoundedString(body.rawText, {
        field: "The job description",
        max: MAX_JOB_DESCRIPTION_CHARS,
      }) ?? "";

    if (rawText.length < MIN_CLEANABLE_CHARS) {
      return badRequest(
        `Paste at least ${MIN_CLEANABLE_CHARS} characters before tidying up.`,
      );
    }

    return NextResponse.json(await cleanJobDescription(supabase, rawText));
  },
);
