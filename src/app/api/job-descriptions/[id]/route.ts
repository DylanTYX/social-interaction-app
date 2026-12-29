import { NextResponse } from "next/server";

import {
  deleteJobDescription,
  getJobDescription,
  updateJobDescription,
} from "@/modules/documents/server/job-description-repository";
import { MAX_JOB_DESCRIPTION_CHARS } from "@/shared/lib/input-limits";
import { UsageCollector } from "@/shared/llm/token-usage";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import {
  ClientVisibleError,
  malformedRequest,
  notFound,
} from "@/shared/server/errors";
import {
  parseBoundedString,
  parseUuid,
  readOptionalString,
  readRequiredLabel,
} from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute<{ id: string }>(
  { name: "GET /api/job-descriptions/[id]", bucket: "jobDescription" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id);
    const jobDescription = await getJobDescription(supabase, id);
    return jobDescription ? NextResponse.json({ jobDescription }) : notFound();
  },
);

const MAX_LABEL_CHARS = 200;
const MAX_NOTES_CHARS = 2000;
const MAX_URL_CHARS = 2000;

/** Rendered as a link, so anything but http(s) is refused. */
function parseSourceUrl(
  body: Record<string, unknown>,
): string | null | undefined {
  const sourceUrl = readOptionalString(body, "sourceUrl", MAX_URL_CHARS);
  if (!sourceUrl) return sourceUrl;

  let protocol: string;
  try {
    ({ protocol } = new URL(sourceUrl));
  } catch {
    throw new ClientVisibleError(
      "The link to the job post must start with http:// or https://.",
    );
  }
  if (protocol !== "http:" && protocol !== "https:") {
    throw new ClientVisibleError(
      "The link to the job post must start with http:// or https://.",
    );
  }
  return sourceUrl;
}

function parseJobDescriptionText(value: unknown): { rawText?: string } {
  if (value === undefined) return {};
  if (typeof value !== "string") {
    throw malformedRequest("rawText must be a string.");
  }
  const rawText = parseBoundedString(value, {
    field: "The job description",
    max: MAX_JOB_DESCRIPTION_CHARS,
  });
  if (!rawText)
    throw new ClientVisibleError("The job description cannot be empty.");
  return { rawText };
}

export const PATCH = authenticatedRoute<{ id: string }>(
  { name: "PATCH /api/job-descriptions/[id]", bucket: "jobDescription" },
  async ({ request, params, supabase, user }) => {
    const id = parseUuid(params.id);
    const body = await readJsonBody<Record<string, unknown>>(request);

    if (!(await getJobDescription(supabase, id))) return notFound();

    const patch = {
      title: readRequiredLabel(body, "title", MAX_LABEL_CHARS),
      sourceUrl: parseSourceUrl(body),
      ...parseJobDescriptionText(body.rawText),
      roleTitle: readOptionalString(body, "roleTitle", MAX_LABEL_CHARS),
      company: readOptionalString(body, "company", MAX_LABEL_CHARS),
      notes: readOptionalString(body, "notes", MAX_NOTES_CHARS),
    };

    const usage = new UsageCollector();
    try {
      const jobDescription = await updateJobDescription(supabase, id, patch, {
        userId: user.id,
        usage,
      });
      return jobDescription
        ? NextResponse.json({ jobDescription })
        : notFound();
    } finally {
      // New text is embedded before the writes that can fail.
      await usage.flush(supabase);
    }
  },
);

export const DELETE = authenticatedRoute<{ id: string }>(
  { name: "DELETE /api/job-descriptions/[id]", bucket: "jobDescription" },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id);
    await deleteJobDescription(supabase, id);
    return NextResponse.json({ ok: true });
  },
);
