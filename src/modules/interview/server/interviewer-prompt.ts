import { STATIC_INTERVIEWER_INSTRUCTIONS } from "@/modules/interview/domain/interviewer-instructions";
import { inlineValue, untrustedBlock } from "@/shared/llm/untrusted-content";

export interface InterviewerPromptInput {
  personaDescription: string;
  scenarioContext: string | null;
  rollingSummary: string | null;
  jobDescriptionContext: string | null;
  /** Whether the context is the whole document rather than excerpts. */
  jobDescriptionIsStable: boolean;
  jobDescriptionCompany: string | null;
  roundGuidance: string | null;
  /** Handover note from earlier rounds of the same loop. */
  loopBrief: string | null;
  resumeContext: string | null;
  /** The summary lags the transcript, so early turns have only the latter. */
  hasTranscript: boolean;
}

/**
 * What holds for the whole session. Kept byte-identical between turns so
 * OpenAI caches it as a prompt prefix.
 */
export function buildStablePrompt(input: InterviewerPromptInput): string {
  return [
    STATIC_INTERVIEWER_INSTRUCTIONS,
    "",
    "Persona description:",
    input.personaDescription,
    ...(input.scenarioContext
      ? [
          "",
          "Scenario context:",
          untrustedBlock("ROLE BRIEF", input.scenarioContext),
        ]
      : []),
    ...(input.roundGuidance
      ? ["", "How to run this kind of round:", input.roundGuidance]
      : []),
    ...(input.loopBrief ? ["", input.loopBrief] : []),
    ...(input.jobDescriptionCompany
      ? [
          "",
          `You are interviewing on behalf of ${inlineValue(input.jobDescriptionCompany)}. Speak as someone who works there. Do not invent specifics about the company — products, culture, headcount, recent news — beyond what the job description below states; if asked something you were not told, say you would rather hear what the candidate already knows about it.`,
        ]
      : []),
    ...(input.jobDescriptionIsStable && input.jobDescriptionContext
      ? [
          "",
          "Job description for the role being interviewed for. Tailor questions to these responsibilities, requirements, skills and tradeoffs:",
          untrustedBlock("JOB DESCRIPTION", input.jobDescriptionContext),
        ]
      : []),
    ...(input.resumeContext
      ? [
          "",
          "Candidate resume, verbatim (their actual background — ask specific questions about it and pressure-test the claims; never invent experience that isn't here):",
          untrustedBlock("RESUME", input.resumeContext),
        ]
      : []),
  ].join("\n");
}

/** What changes from turn to turn. */
export function buildVolatilePrompt(input: InterviewerPromptInput): string {
  return [
    ...(!input.jobDescriptionIsStable && input.jobDescriptionContext
      ? [
          "Relevant job description excerpts:",
          untrustedBlock(
            "JOB DESCRIPTION EXCERPTS",
            input.jobDescriptionContext,
          ),
          "",
          "Use these excerpts to tailor the next interview question. Focus on responsibilities, requirements, skills, and role-specific tradeoffs.",
          "",
        ]
      : []),
    describeConversation(input),
  ].join("\n");
}

function describeConversation(input: InterviewerPromptInput): string {
  if (input.rollingSummary) {
    return `Conversation so far (compact summary):\n${untrustedBlock("CONVERSATION SUMMARY", input.rollingSummary)}`;
  }
  // Told "none yet" beside a transcript, the model introduces itself again.
  return input.hasTranscript
    ? "Conversation so far: the interview is already underway. The transcript below is the conversation so far — you have already introduced yourself, so do not do it again."
    : "Conversation so far: none yet.";
}
