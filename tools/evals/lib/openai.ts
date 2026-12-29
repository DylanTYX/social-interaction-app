/** The OpenAI calls the evals make themselves, outside the app's own modules. */

import { completionParams } from "@/shared/llm/model-params";
import { JUDGE_MODEL } from "@/shared/llm/models";
import type { ChatCompletion } from "@/shared/llm/openai-client";
import type { UsageCollector } from "@/shared/llm/token-usage";

const CHAT_URL = "https://api.openai.com/v1/chat/completions";
const REQUEST_TIMEOUT_MS = 40_000;

export interface OpenAIAccess {
  apiKey: string;
  usage: UsageCollector;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** The API key, or null after reporting that it is missing. */
export function readApiKey(): string | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) return apiKey;
  console.error("OPENAI_API_KEY is not set.");
  process.exitCode = 1;
  return null;
}

export async function completeChat(
  { apiKey, usage }: OpenAIAccess,
  callSite: "interviewer" | "analyzer",
  model: string,
  body: { messages: ChatMessage[] } & Record<string, unknown>,
): Promise<string> {
  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, ...body }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${callSite} ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as ChatCompletion;
  usage.record(callSite, model, data.usage);
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

/**
 * One verdict from the judge model at temperature 0. OpenAI rejects JSON mode
 * unless a message contains the word "JSON", so every rubric must include it.
 */
export async function askJudge<T>(
  access: OpenAIAccess,
  rubric: string,
  evidence: string,
  maxTokens: number,
): Promise<Partial<T>> {
  const reply = await completeChat(access, "analyzer", JUDGE_MODEL, {
    ...completionParams(JUDGE_MODEL, { temperature: 0, maxTokens }),
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: rubric },
      { role: "user", content: evidence },
    ],
  });
  return JSON.parse(reply || "{}") as Partial<T>;
}
