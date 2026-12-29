import { completionParams } from "@/shared/llm/model-params";
import { SUMMARY_MODEL } from "@/shared/llm/models";
import { type ChatCompletion, requestOpenAI } from "@/shared/llm/openai-client";
import type { UsageCollector } from "@/shared/llm/token-usage";

const SUMMARY_MAX_TOKENS = 400;

/** The transcript tail the interviewer reads verbatim. */
export const RECENT_MESSAGES_KEPT = 6;

/** Refresh cadence; one turn is an answer plus the interviewer's reply. */
const SUMMARY_REFRESH_TURNS = 2;
export const SUMMARY_REFRESH_MESSAGES = SUMMARY_REFRESH_TURNS * 2;

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

function buildPrompt(
  previousSummary: string | null,
  olderMessages: ConversationMessage[],
): string {
  const transcript = olderMessages
    .map((msg, index) => {
      const speaker = msg.role === "user" ? "Candidate" : "Interviewer";
      return `${index + 1}. ${speaker}: ${msg.content}`;
    })
    .join("\n");

  return [
    "You are summarising an ongoing interview conversation so future turns",
    "can be generated without re-sending the full transcript.",
    "",
    "Existing summary so far:",
    previousSummary?.trim() || "(none yet)",
    "",
    "New messages to fold in:",
    transcript || "(none)",
    "",
    "Write an updated summary as 4-7 short bullet points, focusing on:",
    "- Topics already discussed",
    "- Concrete details the candidate has shared (numbers, examples, names)",
    "- Open threads the interviewer is still probing",
    "- The current emotional or strategic tone",
    "",
    "Keep it under 180 words. Do not invent facts. Output the bullet list only.",
  ].join("\n");
}

/** Everything ahead of the verbatim tail, or null when there is nothing. */
export function selectMessagesToSummarize(
  allMessages: ConversationMessage[],
): ConversationMessage[] | null {
  if (allMessages.length <= RECENT_MESSAGES_KEPT) return null;
  return allMessages.slice(0, allMessages.length - RECENT_MESSAGES_KEPT);
}

export function selectRecentMessages(
  allMessages: ConversationMessage[],
): ConversationMessage[] {
  if (allMessages.length <= RECENT_MESSAGES_KEPT) return allMessages;
  return allMessages.slice(-RECENT_MESSAGES_KEPT);
}

/** The new summary, or null when the previous one should stand. */
export async function updateRollingSummary(input: {
  previousSummary: string | null;
  allMessages: ConversationMessage[];
  usage?: UsageCollector;
}): Promise<string | null> {
  const olderMessages = selectMessagesToSummarize(input.allMessages);
  if (!olderMessages) return null;

  const response = await requestOpenAI("chat/completions", "summary", {
    model: SUMMARY_MODEL,
    messages: [
      {
        role: "system",
        content:
          "You write concise, factual conversation summaries. Never invent details.",
      },
      {
        role: "user",
        content: buildPrompt(input.previousSummary, olderMessages),
      },
    ],
    ...completionParams(SUMMARY_MODEL, {
      temperature: 0.2,
      maxTokens: SUMMARY_MAX_TOKENS,
    }),
    prompt_cache_key: "summary",
  });

  const data = (await response.json()) as ChatCompletion;
  input.usage?.record("summary", SUMMARY_MODEL, data.usage);

  // Every later refresh builds on the stored summary, so a cut-off one would
  // lose detail for the rest of the interview.
  if (data.choices?.[0]?.finish_reason === "length") {
    console.warn(
      `Rolling summary truncated at ${SUMMARY_MAX_TOKENS} tokens; keeping the previous summary.`,
    );
    return null;
  }

  const summary = data.choices?.[0]?.message?.content?.trim();
  if (!summary) {
    throw new Error("Summary generation returned an empty response.");
  }
  return summary;
}

export function shouldRefreshSummary(
  totalMessages: number,
  hasExistingSummary: boolean,
): boolean {
  if (totalMessages <= RECENT_MESSAGES_KEPT) return false;
  if (!hasExistingSummary) return true;

  // Counted in turns because a voice session's message count is always odd.
  const turns = Math.floor(totalMessages / 2);
  return turns > 0 && turns % SUMMARY_REFRESH_TURNS === 0;
}
