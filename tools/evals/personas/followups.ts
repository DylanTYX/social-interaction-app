/** Generates one follow-up the way the app does, and frames it for the judge. */

import {
  generatePersonaPrompt,
  type PersonaConfig,
} from "@/modules/personas/domain/persona-engine";
import { completionParams } from "@/shared/llm/model-params";
import { INTERVIEWER_MODEL } from "@/shared/llm/models";

import { completeChat, type OpenAIAccess } from "../lib/openai";

/** The control is a competent interviewer with no persona. */
const CONTROL_PROMPT = [
  "You are a professional job interviewer conducting a behavioural interview.",
  "Ask questions that help you assess the candidate fairly.",
].join("\n");

/** The one exchange a follow-up responds to. */
export interface Exchange {
  scenario: string;
  question: string;
  answer: string;
}

/**
 * One follow-up with the app's own interviewer settings, so this measures what
 * the app does. Keep them in step with interview/server/interviewer-model.ts.
 */
export async function generateFollowup(
  access: OpenAIAccess,
  persona: PersonaConfig | null,
  exchange: Exchange,
  steering: string | null = null,
): Promise<string> {
  return completeChat(access, "interviewer", INTERVIEWER_MODEL, {
    ...completionParams(INTERVIEWER_MODEL, {
      temperature: 0.7,
      maxTokens: 320,
      reasoningEffort: "minimal",
    }),
    messages: [
      {
        role: "system",
        content: [
          persona ? generatePersonaPrompt(persona) : CONTROL_PROMPT,
          `\nScenario context: ${exchange.scenario}`,
          "\nAsk exactly one follow-up question. Keep it to 1-3 sentences.",
        ].join("\n"),
      },
      { role: "assistant", content: exchange.question },
      { role: "user", content: exchange.answer },
      // The app also sends the steering note last.
      ...(steering ? [{ role: "system" as const, content: steering }] : []),
    ],
  });
}

/** What the judge sees: never which persona or setting wrote the follow-up. */
export function judgeEvidence(exchange: Exchange, followup: string): string {
  return [
    `QUESTION ASKED:\n${exchange.question}`,
    `CANDIDATE ANSWER:\n${exchange.answer}`,
    `INTERVIEWER FOLLOW-UP TO RATE:\n${followup}`,
  ].join("\n\n");
}
