import { NextResponse } from "next/server";

import { startNextRound } from "@/modules/interview/server/next-round";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = authenticatedRoute<{ id: string }>(
  {
    name: "POST /api/sessions/[id]/next-round",
    bucket: "next-round",
    limit: "nextRound",
  },
  async ({ params, supabase, user }) => {
    const id = parseUuid(params.id, "session id");
    const { session, launchMeta, created } = await startNextRound(
      supabase,
      user.id,
      id,
    );
    return NextResponse.json(
      { session, launchMeta },
      { status: created ? 201 : 200 },
    );
  },
);
