import { missingOpenAIKey, openAIResponseError } from "./openai-errors";
import type { LlmCallSite, OpenAIUsage } from "./token-usage";

const OPENAI_BASE_URL = "https://api.openai.com/v1";

type OpenAIEndpoint = "chat/completions" | "embeddings";

/** The parts of a non-streamed chat completion the app reads. */
export interface ChatCompletion {
  choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
  usage?: OpenAIUsage;
}

export function requireOpenAIKey(): string {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw missingOpenAIKey();
  return apiKey;
}

/** Send a request and return the response, whatever its status. */
export async function postToOpenAI(
  endpoint: OpenAIEndpoint,
  body: Record<string, unknown>,
): Promise<Response> {
  const apiKey = requireOpenAIKey();
  return fetch(`${OPENAI_BASE_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
}

/** Send a request, logging and throwing on any status that is not a success. */
export async function requestOpenAI(
  endpoint: OpenAIEndpoint,
  call: LlmCallSite,
  body: Record<string, unknown> & { model: string },
): Promise<Response> {
  const response = await postToOpenAI(endpoint, body);
  if (!response.ok) {
    throw openAIResponseError(response.status, await response.text(), {
      model: body.model,
      call,
    });
  }
  return response;
}
