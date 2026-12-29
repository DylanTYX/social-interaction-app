import { NextResponse } from "next/server";

import { countSessionsForJobDescription } from "@/modules/sessions/server/session-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";

/** How many sessions use this job description, for the delete warning. */
export const GET = authenticatedRoute<{ id: string }>(
  { name: "GET /api/job-descriptions/[id]/usage", bucket: "jobDescription" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "id");

    const [inProgress, completed] = await Promise.all([
      countSessionsForJobDescription(supabase, id, { status: "in_progress" }),
      countSessionsForJobDescription(supabase, id, { status: "completed" }),
    ]);

    return NextResponse.json({ inProgress, completed });
  },
);
