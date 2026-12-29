import { NextResponse } from "next/server";

import { parseNamedPersona } from "@/modules/personas/domain/persona-schema";
import {
  deletePersona,
  updatePersona,
} from "@/modules/personas/server/persona-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { parseUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const PATCH = authenticatedRoute<{ id: string }>(
  { name: "PATCH /api/personas/[id]", bucket: "persona" },
  async ({ request, params, supabase }) => {
    const id = parseUuid(params.id, "id");
    const input = parseNamedPersona(await readJsonBody<unknown>(request));
    if (!input) {
      return NextResponse.json(
        { error: "Missing required fields. Expected `name` and `config`." },
        { status: 400 },
      );
    }

    const persona = await updatePersona(supabase, id, input);

    return NextResponse.json({ persona });
  },
);

export const DELETE = authenticatedRoute<{ id: string }>(
  { name: "DELETE /api/personas/[id]", bucket: "persona" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "id");
    await deletePersona(supabase, id);
    return NextResponse.json({ ok: true });
  },
);
