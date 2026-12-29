import { NextResponse } from "next/server";

import { countSessionsForResume } from "@/modules/sessions/server/session-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";

/** How many sessions use this resume, for the delete warning. */
export const GET = authenticatedRoute<{ id: string }>(
  { name: "GET /api/resumes/[id]/usage", bucket: "resumeDoc" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "id");

    const [inProgress, completed] = await Promise.all([
      countSessionsForResume(supabase, id, { status: "in_progress" }),
      countSessionsForResume(supabase, id, { status: "completed" }),
    ]);

    return NextResponse.json({ inProgress, completed });
  },
);
