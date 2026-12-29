import type { SupabaseClient } from "@supabase/supabase-js";
import { jsonrepair } from "jsonrepair";

import { completionParams } from "@/shared/llm/model-params";
import { JD_CLEAN_MODEL } from "@/shared/llm/models";
import { type ChatCompletion, postToOpenAI } from "@/shared/llm/openai-client";
import { UsageCollector } from "@/shared/llm/token-usage";
import { ClientVisibleError } from "@/shared/server/errors";

/** Enough for a long posting plus the JSON wrapper. */
const CLEAN_MAX_TOKENS = 4_000;

/** Below this share of the original, the model dropped real content. */
const MIN_KEPT_RATIO = 0.2;

const SYSTEM_PROMPT = [
  "You extract the substance of a job posting from a page someone has copied and pasted.",
  "The input contains the real posting mixed with page furniture: navigation, cookie notices, 'about the company' marketing, benefits boilerplate, equal-opportunity statements, application instructions, 'share this job', related listings, and footers.",
  "Return ONLY a JSON object with this exact shape:",
  '{"cleanedText": string, "roleTitle": string | null, "company": string | null}',
  "- cleanedText: the posting itself — responsibilities, requirements, qualifications, skills, seniority, team and role-specific context. Preserve the original wording and keep the structure readable with line breaks and simple bullets.",
  "- roleTitle: the job title exactly as advertised, or null if it is not stated.",
  "- company: the hiring organisation, or null if it is not stated.",
  "Rules:",
  "- Copy text through; do not paraphrase, summarise or shorten sentences that belong to the posting.",
  "- Never invent requirements, responsibilities, a title or a company. Absent means null.",
  "- Keep compensation and location when the posting states them; they are part of the role.",
  "- If you cannot tell whether a passage is part of the posting, keep it.",
  "No markdown fences, no commentary outside the JSON.",
].join("\n");

interface CleanedJobDescription {
  cleanedText: string;
  roleTitle: string | null;
  company: string | null;
}

/** Strip the page furniture out of a pasted job posting. */
export async function cleanJobDescription(
  supabase: SupabaseClient,
  rawText: string,
): Promise<CleanedJobDescription> {
  const response = await postToOpenAI("chat/completions", {
    model: JD_CLEAN_MODEL,
    ...completionParams(JD_CLEAN_MODEL, {
      temperature: 0,
      maxTokens: CLEAN_MAX_TOKENS,
    }),
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: rawText },
    ],
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      "[POST /api/job-descriptions/clean] OpenAI rejected the request:",
      response.status,
      detail.slice(0, 500),
    );
    throw new ClientVisibleError(
      "Could not tidy that up. Save it as-is and carry on.",
      502,
    );
  }

  const data = (await response.json()) as ChatCompletion;

  const usage = new UsageCollector();
  usage.record("jd-clean", JD_CLEAN_MODEL, data.usage);
  await usage.flush(supabase);

  // A cut-off result looks like a successfully shortened posting.
  if (data.choices?.[0]?.finish_reason === "length") {
    console.error(
      `[POST /api/job-descriptions/clean] truncated at ${CLEAN_MAX_TOKENS} tokens.`,
    );
    throw new ClientVisibleError(
      "That posting is too long to tidy up. Save it as-is.",
      502,
    );
  }

  const parsed = parseReply(data.choices?.[0]?.message?.content ?? "");
  const cleanedText =
    typeof parsed.cleanedText === "string" ? parsed.cleanedText.trim() : "";

  if (cleanedText.length < rawText.trim().length * MIN_KEPT_RATIO) {
    throw new ClientVisibleError(
      "Tidying that up removed too much to be safe. Save it as-is instead.",
      422,
    );
  }

  return {
    cleanedText,
    roleTitle: readLabel(parsed.roleTitle),
    company: readLabel(parsed.company),
  };
}

function parseReply(content: string): Record<string, unknown> {
  try {
    return JSON.parse(content);
  } catch {
    return JSON.parse(jsonrepair(content));
  }
}

function readLabel(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, 200)
    : null;
}
