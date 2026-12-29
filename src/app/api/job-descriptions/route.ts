import { NextResponse } from "next/server";

import {
  createJobDescription,
  listJobDescriptions,
} from "@/modules/documents/server/job-description-repository";
import { parsePdfUpload } from "@/modules/documents/server/uploads";
import { MIN_JOB_DESCRIPTION_CHARS } from "@/shared/lib/input-limits";
import { UsageCollector } from "@/shared/llm/token-usage";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { badRequest, ClientVisibleError } from "@/shared/server/errors";
import { parseLimit } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  { name: "GET /api/job-descriptions", bucket: "jobDescription" },
  async ({ request, supabase }) => {
    const { searchParams } = new URL(request.url);
    const limit = parseLimit(searchParams, { fallback: 20, max: 50 });

    const jobDescriptions = await listJobDescriptions(supabase, {
      limit,
      query: searchParams.get("query")?.slice(0, 200) ?? undefined,
    });
    return NextResponse.json({ jobDescriptions });
  },
);

interface ParsedJobDescriptionPayload {
  rawText: string;
  roleTitle: string | null;
  company: string | null;
  sourceUrl: string | null;
}

async function parsePayload(
  request: Request,
): Promise<ParsedJobDescriptionPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const { rawText, fields } = await parsePdfUpload(request, {
      textFields: ["roleTitle", "company", "sourceUrl"],
      minChars: MIN_JOB_DESCRIPTION_CHARS,
      tooLittleTextMessage:
        "Could not extract enough text from the PDF. The file may be image-only or scanned; paste the description as text instead.",
    });
    return {
      rawText,
      roleTitle: fields.roleTitle ?? null,
      company: fields.company ?? null,
      sourceUrl: fields.sourceUrl ?? null,
    };
  }

  const body = await readJsonBody<{
    rawText?: unknown;
    roleTitle?: unknown;
    company?: unknown;
    sourceUrl?: unknown;
  }>(request);

  const readText = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;

  const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";

  if (!rawText) {
    throw new ClientVisibleError("Missing rawText.");
  }

  return {
    rawText,
    roleTitle: readText(body.roleTitle),
    company: readText(body.company),
    sourceUrl: readText(body.sourceUrl),
  };
}

export const POST = authenticatedRoute(
  {
    name: "POST /api/job-descriptions",
    bucket: "jd-upload",
    limit: "documentUpload",
  },
  async ({ request, supabase, user }) => {
    const { rawText, roleTitle, company, sourceUrl } =
      await parsePayload(request);

    if (rawText.length < MIN_JOB_DESCRIPTION_CHARS) {
      return badRequest(
        `Job description must contain at least ${MIN_JOB_DESCRIPTION_CHARS} characters of text.`,
      );
    }

    const usage = new UsageCollector();
    const jobDescription = await createJobDescription({
      supabase,
      userId: user.id,
      rawText,
      roleTitle,
      company,
      sourceUrl,
      usage,
    });
    await usage.flush(supabase);

    return NextResponse.json({ jobDescription }, { status: 201 });
  },
);
