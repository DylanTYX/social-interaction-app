import { NextResponse } from "next/server";

import {
  deleteSession,
  getSession,
} from "@/modules/sessions/server/session-repository";
import {
  applySessionPatch,
  type SessionPatchBody,
} from "@/modules/sessions/server/session-update";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { notFound } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";
export const maxDuration = 60;

export const GET = authenticatedRoute<{ id: string }>(
  { name: "GET /api/sessions/[id]", bucket: "session" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    const session = await getSession(supabase, id);
    return session ? NextResponse.json({ session }) : notFound();
  },
);

export const PATCH = authenticatedRoute<{ id: string }>(
  { name: "PATCH /api/sessions/[id]", bucket: "session" },
  async ({ request, params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    const body = await readJsonBody<SessionPatchBody>(request);
    const session = await applySessionPatch(supabase, id, body);
    return NextResponse.json({ session });
  },
);

export const DELETE = authenticatedRoute<{ id: string }>(
  { name: "DELETE /api/sessions/[id]", bucket: "session" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    await deleteSession(supabase, id);
    return NextResponse.json({ ok: true });
  },
);
