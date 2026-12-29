import { completionParams } from "@/shared/llm/model-params";
import { INTERVIEWER_MODEL } from "@/shared/llm/models";
import { requestOpenAI } from "@/shared/llm/openai-client";
import type { OpenAIUsage, UsageCollector } from "@/shared/llm/token-usage";

/** Holds the reply to the 2-5 sentences the prompt asks for. */
const INTERVIEWER_MAX_TOKENS = 320;

export interface PromptMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Stream the interviewer's reply, returning the whole text at the end. */
export async function requestInterviewerReply(input: {
  messages: PromptMessage[];
  promptCacheKey: string;
  usage: UsageCollector;
  onChunk: (chunk: string) => void;
}): Promise<string> {
  const response = await requestOpenAI("chat/completions", "interviewer", {
    model: INTERVIEWER_MODEL,
    messages: input.messages,
    stream: true,
    // Without this a streamed completion reports no usage at all.
    stream_options: { include_usage: true },
    ...completionParams(INTERVIEWER_MODEL, {
      temperature: 0.7,
      maxTokens: INTERVIEWER_MAX_TOKENS,
      reasoningEffort: "minimal",
    }),
    prompt_cache_key: input.promptCacheKey,
  });

  const { text, usage } = await readCompletionStream(response, input.onChunk);
  input.usage.record("interviewer", INTERVIEWER_MODEL, usage);
  return text;
}

/** Read an OpenAI event stream; the last frame carries the usage. */
async function readCompletionStream(
  response: Response,
  onChunk: (chunk: string) => void,
): Promise<{ text: string; usage: OpenAIUsage | null }> {
  if (!response.body) {
    throw new Error("OpenAI stream did not include a response body.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let usage: OpenAIUsage | null = null;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;

        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;

        try {
          const parsed = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
            usage?: OpenAIUsage;
          };
          if (parsed.usage) usage = parsed.usage;

          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            text += delta;
            onChunk(delta);
          }
        } catch {
          // Ignore non-JSON heartbeats.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return { text: text.trim(), usage };
}
