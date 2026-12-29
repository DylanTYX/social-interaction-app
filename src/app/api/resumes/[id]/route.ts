import { NextResponse } from "next/server";

import {
  deleteResume,
  getResume,
  updateResume,
} from "@/modules/documents/server/resume-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import {
  ClientVisibleError,
  malformedRequest,
  notFound,
} from "@/shared/server/errors";
import {
  parseUuid,
  readOptionalString,
  readRequiredLabel,
} from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute<{ id: string }>(
  { name: "GET /api/resumes/[id]", bucket: "resumeDoc" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id);
    const resume = await getResume(supabase, id);
    return resume ? NextResponse.json({ resume }) : notFound();
  },
);

const MAX_LABEL_CHARS = 200;
const MAX_NOTES_CHARS = 2000;

/** Over-length text passes: `updateResume` shortens it and records by how much. */
function parseResumeText(value: unknown): { rawText?: string } {
  if (value === undefined) return {};
  if (typeof value !== "string") {
    throw malformedRequest("rawText must be a string.");
  }
  if (!value.trim())
    throw new ClientVisibleError("The resume cannot be empty.");
  return { rawText: value };
}

export const PATCH = authenticatedRoute<{ id: string }>(
  { name: "PATCH /api/resumes/[id]", bucket: "resumeDoc" },
  async ({ request, params, supabase }) => {
    const id = parseUuid(params.id);
    const body = await readJsonBody<Record<string, unknown>>(request);

    if (!(await getResume(supabase, id))) return notFound();

    const resume = await updateResume(supabase, id, {
      title: readRequiredLabel(body, "title", MAX_LABEL_CHARS),
      ...parseResumeText(body.rawText),
      variant: readOptionalString(body, "variant", MAX_LABEL_CHARS),
      notes: readOptionalString(body, "notes", MAX_NOTES_CHARS),
    });
    return resume ? NextResponse.json({ resume }) : notFound();
  },
);

export const DELETE = authenticatedRoute<{ id: string }>(
  { name: "DELETE /api/resumes/[id]", bucket: "resumeDoc" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id);
    await deleteResume(supabase, id);
    return NextResponse.json({ ok: true });
  },
);
