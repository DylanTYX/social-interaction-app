import {
  type CompetencyCoverage,
  formatCoverageSteer,
} from "@/modules/assessment/domain/competencies";
import type { JobDescriptionContext } from "@/modules/documents/server/job-description-context";
import { formatAskedQuestions } from "@/modules/interview/domain/asked-questions";
import { isTimedOutCodeAnswer } from "@/modules/interview/domain/chat-contract";
import {
  formatPlaybooksForPrompt,
  selectInterviewerPlaybooks,
  selectRoundPlaybook,
} from "@/modules/interview/domain/interviewer-playbooks";
import { buildOpeningInstruction } from "@/modules/interview/domain/opening-brief";
import { generatePersonaPrompt } from "@/modules/personas/domain/persona-engine";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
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
import {
  findPriorQuestion,
  isSilentAnswer,
  isTrivialAnswer,
} from "./turn-answer";

export interface TurnMessagesInput {
  session: SessionRecord;
  launchMeta: SessionLaunchMeta | undefined;
  roundType: InterviewRoundType | undefined;
  coverage: CompetencyCoverage;
  conversation: ConversationMessage[];
  jobDescription: JobDescriptionContext;
  resume: string | null;
  isOpening: boolean;
  userMessage: string;
  /** The verdict on the answer, or null when it was not scored in time. */
  steeringNote: string | null;
}

/** Everything the interviewer model is sent for one turn. */
export function buildTurnMessages(input: TurnMessagesInput): PromptMessage[] {
  const { isOpening, userMessage } = input;
  const recent = selectRecentMessages(input.conversation);
  const prompt = describeInterview(input, recent.length > 0);
  const layers: PromptMessage[] = [
    { role: "system", content: buildStablePrompt(prompt) },
    { role: "system", content: buildVolatilePrompt(prompt) },
  ];

  if (isOpening) {
    const instruction = buildOpeningInstruction({
      roundType: input.roundType,
      loopBrief: prompt.loopBrief,
    });
    return [...layers, { role: "user", content: instruction }];
  }

  // Notes go after the answer: placed ahead of the exchange, the model ignores
  // them. The later note wins, so the one about an unusual answer is last.
  const notes = [
    buildBehaviourNote(input),
    buildUnusualAnswerNote(userMessage, recent),
  ];
  return [
    ...layers,
    ...recent,
    { role: "user", content: userMessage },
    ...notes
      .filter((note): note is string => Boolean(note))
      .map((content) => ({ role: "system" as const, content })),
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
    roundGuidance: selectRoundPlaybook(input.roundType)?.content ?? null,
    loopBrief: launchMeta?.loopBrief ?? null,
    resumeContext: input.resume,
    hasTranscript,
  };
}

/** The private note on how to follow up. */
function buildBehaviourNote(input: TurnMessagesInput): string {
  const { roundType, steeringNote, userMessage } = input;
  const roundPlaybookId = selectRoundPlaybook(roundType)?.id;
  const playbooks = selectInterviewerPlaybooks({
    roundType,
    userMessage,
    max: steeringNote ? 1 : 2,
  }).filter((playbook) => playbook.id !== roundPlaybookId);

  return [
    steeringNote,
    // A silent turn re-asks the last question, which this list would forbid.
    isSilentAnswer(userMessage)
      ? null
      : formatAskedQuestions(input.conversation),
    formatCoverageSteer(input.coverage),
    formatPlaybooksForPrompt(playbooks),
  ]
    .filter((part) => part?.trim())
    .join("\n\n");
}

/** What to do about silence, a non-answer or unfinished code. */
function buildUnusualAnswerNote(
  userMessage: string,
  recent: ConversationMessage[],
): string | null {
  if (isSilentAnswer(userMessage)) {
    const priorQuestion = findPriorQuestion(recent);
    return [
      "The candidate said nothing before the response timer expired. Do not treat the silence as an answer, do not move to a new topic, and do not introduce yourself again — the interview is already underway.",
      "Briefly check they can hear you, then repeat the question you last asked, condensed to one short sentence. The rule against repeating earlier questions does not apply to this re-ask.",
      priorQuestion ? `Your last message was: "${priorQuestion}"` : null,
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (isTrivialAnswer(userMessage)) {
    return `The candidate's entire reply was: "${userMessage.trim().slice(0, 80)}". If that does not answer your question, do not move on and do not introduce yourself again — briefly re-ask your last question or ask them to elaborate.`;
  }
  if (isTimedOutCodeAnswer(userMessage)) {
    return "Time ran out on this coding answer, so the code above is unfinished. Do not set a new problem or change the subject yet. Say briefly that you are at time, then ask them to walk you through where they got to and what they would do next.";
  }
  return null;
}
