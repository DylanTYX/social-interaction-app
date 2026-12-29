import { NextResponse } from "next/server";

import { summariseLoop } from "@/modules/sessions/server/loop-summary";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { notFound } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";

export const GET = authenticatedRoute<{ loopId: string }>(
  { name: "GET /api/loops/[loopId]", bucket: "loop", limit: "heavyRead" },
  async ({ params, supabase }) => {
    const loopId = parseUuid(params.loopId);
    const loop = await summariseLoop(supabase, loopId);
    return loop
      ? NextResponse.json(loop)
      : notFound("We couldn't find this full day.");
  },
);
