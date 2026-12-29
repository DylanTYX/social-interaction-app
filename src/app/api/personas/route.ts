import { NextResponse } from "next/server";

import { parseNamedPersona } from "@/modules/personas/domain/persona-schema";
import {
  createPersona,
  listPersonas,
} from "@/modules/personas/server/persona-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { malformedRequest } from "@/shared/server/errors";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  { name: "GET /api/personas", bucket: "personas" },
  async ({ supabase, user }) => {
    const personas = await listPersonas(supabase, user.id);
    return NextResponse.json({ personas });
  },
);

export const POST = authenticatedRoute(
  { name: "POST /api/personas", bucket: "personas" },
  async ({ request, supabase, user }) => {
    const input = parseNamedPersona(await readJsonBody<unknown>(request));
    if (!input) {
      throw malformedRequest("Expected a name and a config.");
    }

    const persona = await createPersona(supabase, user.id, input);

    return NextResponse.json({ persona }, { status: 201 });
  },
);
