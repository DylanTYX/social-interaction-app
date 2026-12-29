import { NextResponse } from "next/server";

import { listSessionTags } from "@/modules/sessions/server/session-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  { name: "GET /api/sessions/tags", bucket: "sessions" },
  async ({ supabase }) => {
    return NextResponse.json({ tags: await listSessionTags(supabase) });
  },
);
