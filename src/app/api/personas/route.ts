import { NextResponse } from "next/server";

import { parsePersonaConfig } from "@/modules/personas/domain/persona-schema";
import {
  createPersona,
  listPersonas,
} from "@/modules/personas/server/persona-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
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
    const body = await readJsonBody<{
      name?: string;
      config?: unknown;
      kind?: string;
    }>(request);
    const config = parsePersonaConfig(body.config);
    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : config?.name?.trim();

    if (!config || !name) {
      return NextResponse.json(
        {
          error:
            "Missing required fields. Expected `name` and `config` (PersonaConfig).",
        },
        { status: 400 },
      );
    }

    const persona = await createPersona(supabase, user.id, {
      name,
      config: { ...config, name },
    });

    return NextResponse.json({ persona }, { status: 201 });
  },
);
