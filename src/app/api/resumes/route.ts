import { NextResponse } from "next/server";

import {
  createResume,
  listResumes,
} from "@/modules/documents/server/resume-repository";
import { parsePdfUpload } from "@/modules/documents/server/uploads";
import { MIN_RESUME_CHARS } from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { badRequest } from "@/shared/server/errors";
import { parseLimit } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  { name: "GET /api/resumes", bucket: "resumeDoc" },
  async ({ request, supabase }) => {
    const { searchParams } = new URL(request.url);
    const limit = parseLimit(searchParams, { fallback: 20, max: 50 });

    const resumes = await listResumes(supabase, {
      limit,
      query: searchParams.get("query")?.slice(0, 200) ?? undefined,
    });
    return NextResponse.json({ resumes });
  },
);

interface ParsedResumePayload {
  rawText: string;
  title: string | null;
  variant: string | null;
}

async function parsePayload(request: Request): Promise<ParsedResumePayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const { rawText, fields } = await parsePdfUpload(request, {
      textFields: ["title", "variant"],
      minChars: MIN_RESUME_CHARS,
      tooLittleTextMessage:
        "Could not extract enough text from the PDF. The file may be image-only or scanned; paste your resume as text instead.",
    });
    return {
      rawText,
      title: fields.title ?? null,
      variant: fields.variant ?? null,
    };
  }

  const body = await readJsonBody<{
    rawText?: unknown;
    title?: unknown;
    variant?: unknown;
  }>(request);
  const rawText = typeof body.rawText === "string" ? body.rawText : "";
  const title = typeof body.title === "string" ? body.title : null;
  const variant = typeof body.variant === "string" ? body.variant : null;
  return { rawText, title, variant };
}

export const POST = authenticatedRoute(
  {
    name: "POST /api/resumes",
    bucket: "resume-upload",
    limit: "documentUpload",
  },
  async ({ request, supabase, user }) => {
    const { rawText, title, variant } = await parsePayload(request);

    if (rawText.trim().length < MIN_RESUME_CHARS) {
      return badRequest(
        `Resume must contain at least ${MIN_RESUME_CHARS} characters of text.`,
      );
    }
    const resume = await createResume({
      supabase,
      userId: user.id,
      rawText,
      title,
      variant,
    });

    return NextResponse.json({ resume }, { status: 201 });
  },
);
