import { NextResponse } from "next/server";

import { parseNamedPersona } from "@/modules/personas/domain/persona-schema";
import {
  deletePersona,
  updatePersona,
} from "@/modules/personas/server/persona-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { malformedRequest } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const PATCH = authenticatedRoute<{ id: string }>(
  { name: "PATCH /api/personas/[id]", bucket: "persona" },
  async ({ request, params, supabase }) => {
    const id = parseUuid(params.id);
    const input = parseNamedPersona(await readJsonBody<unknown>(request));
    if (!input) {
      throw malformedRequest("Expected a name and a config.");
    }

    const persona = await updatePersona(supabase, id, input);

    return NextResponse.json({ persona });
  },
);

export const DELETE = authenticatedRoute<{ id: string }>(
  { name: "DELETE /api/personas/[id]", bucket: "persona" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id);
    await deletePersona(supabase, id);
    return NextResponse.json({ ok: true });
  },
);
