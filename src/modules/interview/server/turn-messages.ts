import type { JobDescriptionContext } from "@/modules/documents/server/job-description-context";
import {
  findPriorQuestion,
  isNonAnswer,
  isSilentAnswer,
} from "@/modules/interview/domain/answers";
import { formatAskedQuestions } from "@/modules/interview/domain/asked-questions";
import { isTimedOutCodeAnswer } from "@/modules/interview/domain/chat-contract";
import type { InterviewProgress } from "@/modules/interview/domain/interview-progress";
import { buildOpeningInstruction } from "@/modules/interview/domain/opening-brief";
import {
  buildClosingNote,
  buildPrivateNote,
} from "@/modules/interview/domain/private-note";
import { DELIVERY_INSTRUCTIONS } from "@/modules/personas/domain/dials";
import { generatePersonaPrompt } from "@/modules/personas/domain/persona-engine";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";
import type { SessionRecord } from "@/modules/sessions/server/session-record";

import type { PromptMessage } from "./interviewer-model";
import {
  buildStablePrompt,
  buildVolatilePrompt,
  type InterviewerPromptInput,
} from "./interviewer-prompt";
import {
  type ConversationMessage,
  selectRecentMessages,
} from "./rolling-summary";
import type { judgeAnswer } from "./turn-verdict";

/** The interviewer greets and asks, asks again, or says goodbye. */
export type TurnStage = "opening" | "question" | "closing";

export interface TurnMessagesInput {
  session: SessionRecord;
  launchMeta: SessionLaunchMeta | undefined;
  roundType: InterviewRoundType | undefined;
  conversation: ConversationMessage[];
  jobDescription: JobDescriptionContext;
  resume: string | null;
  stage: TurnStage;
  userMessage: string;
  /** Whether the last question still has to be answered. */
  reAsk: boolean;
  progress: InterviewProgress;
  /** The verdict on the answer, or null when it was not scored in time. */
  judged: ReturnType<typeof judgeAnswer> | null;
  nextRoundTitle: string | null;
}

/** Everything the interviewer model is sent for one turn. */
export function buildTurnMessages(input: TurnMessagesInput): PromptMessage[] {
  const recent = selectRecentMessages(input.conversation);
  const prompt = describeInterview(input, recent.length > 0);
  const layers: PromptMessage[] = [
    { role: "system", content: buildStablePrompt(prompt) },
    { role: "system", content: buildVolatilePrompt(prompt) },
  ];

  if (input.stage === "opening") {
    const instruction = buildOpeningInstruction({
      roundType: input.roundType,
      loopBrief: prompt.loopBrief,
      delivery:
        DELIVERY_INSTRUCTIONS.warmth[input.session.personaConfig.warmth],
    });
    return [...layers, { role: "user", content: instruction }];
  }

  // Notes go after the answer: placed ahead of the exchange, the model ignores
  // them. The later note wins, so the one about an unusual answer is last.
  return [
    ...layers,
    ...recent,
    { role: "user", content: input.userMessage },
    ...buildNotes(input, recent).map((content) => ({
      role: "system" as const,
      content,
    })),
  ];
}

function buildNotes(
  input: TurnMessagesInput,
  recent: ConversationMessage[],
): string[] {
  const { userMessage, progress, judged } = input;
  const dials = input.session.personaConfig;
  if (input.stage === "closing") {
    return [buildClosingNote({ dials, nextRoundTitle: input.nextRoundTitle })];
  }
  if (input.reAsk) return [buildReAskNote(userMessage, recent)];

  const asked = formatAskedQuestions(input.conversation);
  const note = buildPrivateNote({
    dials,
    progress,
    verdict: judged?.verdict.analysis
      ? { analysis: judged.verdict.analysis, move: judged.move }
      : null,
  });
  return [
    [asked, note].filter(Boolean).join("\n\n"),
    ...buildUnusualAnswerNote(userMessage),
  ];
}

function describeInterview(
  input: TurnMessagesInput,
  hasTranscript: boolean,
): InterviewerPromptInput {
  const { session, launchMeta, jobDescription } = input;
  const scenario = [
    session.scenarioTitle && `Scenario: ${session.scenarioTitle}`,
    session.scenarioDescription &&
      `Description: ${session.scenarioDescription}`,
  ].filter(Boolean);

  return {
    personaDescription: generatePersonaPrompt(session.personaConfig),
    scenarioContext: scenario.join("\n") || null,
    rollingSummary: session.summary,
    jobDescriptionContext: jobDescription.context,
    jobDescriptionIsStable: jobDescription.stable,
    // The launch snapshot outlives a job description deleted mid-session.
    jobDescriptionCompany: session.jobDescriptionId
      ? launchMeta?.jobDescription?.company?.trim() || null
      : null,
    roundGuidance: input.roundType
      ? ROUND_TYPE_SPECS[input.roundType].guidance
      : null,
    loopBrief: launchMeta?.loopBrief ?? null,
    resumeContext: input.resume,
    hasTranscript,
  };
}

/** How to put the last question again after silence or a word or two. */
function buildReAskNote(
  userMessage: string,
  recent: ConversationMessage[],
): string {
  if (!isSilentAnswer(userMessage)) {
    return `The candidate's entire reply was: "${userMessage.trim().slice(0, 80)}". If that does not answer your question, do not move on and do not introduce yourself again — briefly re-ask your last question or ask them to elaborate.`;
  }
  const priorQuestion = findPriorQuestion(recent);
  return [
    "The candidate said nothing before the response timer expired. Do not treat the silence as an answer, do not move to a new topic, and do not introduce yourself again — the interview is already underway.",
    "Briefly check they can hear you, then repeat the question you last asked, condensed to one short sentence. The rule against repeating earlier questions does not apply to this re-ask.",
    priorQuestion ? `Your last message was: "${priorQuestion}"` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/** What to do about a second non-answer in a row, or unfinished code. */
function buildUnusualAnswerNote(userMessage: string): string[] {
  if (isNonAnswer(userMessage)) {
    return [
      "The candidate has now given no real answer to this question twice. Do not ask it a third time and do not comment on it. Say something brief and neutral, then move to an easier question on a different topic.",
    ];
  }
  if (isTimedOutCodeAnswer(userMessage)) {
    return [
      "Time ran out on this coding answer, so the code above is unfinished. Do not set a new problem or change the subject yet. Say briefly that you are at time, then ask them to walk you through where they got to and what they would do next.",
    ];
  }
  return [];
}
