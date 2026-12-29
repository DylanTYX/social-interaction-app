import { NextResponse } from "next/server";

import { resetPersonaPresets } from "@/modules/personas/server/persona-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

export const POST = authenticatedRoute(
  { name: "POST /api/personas/reset", bucket: "personaReset" },
  async ({ supabase, user }) => {
    const personas = await resetPersonaPresets(supabase, user.id);
    return NextResponse.json({ personas });
  },
);
