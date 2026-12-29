import type { SupabaseClient } from "@supabase/supabase-js";

import { parseCoverage } from "@/modules/assessment/domain/competencies";
import {
  type AnalysisResult,
  analyzeResponse,
} from "@/modules/assessment/domain/response-analyzer";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import {
  readCompetencyCoverage,
  readLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import {
  appendTurn,
  listMessages,
} from "@/modules/sessions/server/message-repository";
import type { SessionRecord } from "@/modules/sessions/server/session-record";
import { getSession } from "@/modules/sessions/server/session-repository";
import { getPreviousTurnSignal } from "@/modules/sessions/server/turn-analysis-repository";
import { UsageCollector } from "@/shared/llm/token-usage";
import { ClientVisibleError } from "@/shared/server/errors";

import { requestInterviewerReply } from "./interviewer-model";
import {
  type ConversationMessage,
  RECENT_MESSAGES_KEPT,
  SUMMARY_REFRESH_MESSAGES,
} from "./rolling-summary";
import { findPriorQuestion, isTrivialAnswer } from "./turn-answer";
import {
  PERSIST_DEADLINE_MS,
  raceDeadline,
  STEER_DEADLINE_MS,
  withDeadline,
} from "./turn-deadlines";
import { loadTurnDocuments } from "./turn-documents";
import { recordCoverage, refreshSummary } from "./turn-followup";
import { buildTurnMessages } from "./turn-messages";
import type { CompletedTurn } from "./turn-stream";
import { TurnTimer } from "./turn-timing";
import {
  buildDecisionContext,
  judgeAnswer,
  type TurnVerdict,
  UNSCORED,
} from "./turn-verdict";

/**
 * Messages read per turn: the verbatim tail, whatever aged out of it since the
 * last summary, and the pair this turn adds.
 */
const TRANSCRIPT_WINDOW = RECENT_MESSAGES_KEPT + SUMMARY_REFRESH_MESSAGES + 2;

interface TurnRequest {
  supabase: SupabaseClient;
  sessionId: string;
  /** Empty when `isOpening`, where the interviewer speaks first. */
  userMessage: string;
  isOpening: boolean;
}

interface PreparedTurn {
  /** Generate the reply and store the turn. */
  run: (onChunk?: (chunk: string) => void) => Promise<CompletedTurn>;
  /** Record tokens and timings; due even when `run` fails. */
  flushAccounting: () => Promise<void>;
}

/**
 * Load the interview and score the answer, up to the point where the reply can
 * be generated. Scoring comes first so the verdict can steer the next question.
 */
export async function prepareTurn(request: TurnRequest): Promise<PreparedTurn> {
  const { supabase, sessionId, userMessage, isOpening } = request;
  const usage = new UsageCollector();
  const timer = new TurnTimer();

  const session = await loadOpenSession(request);
  const conversation: ConversationMessage[] = (
    await listMessages(supabase, sessionId, { limit: TRANSCRIPT_WINDOW })
  ).map(({ role, content }) => ({ role, content }));

  const launchMeta = readLaunchMeta(session);
  // Read whether or not the loop is enabled: a one-off session still has a round.
  const loop = launchMeta?.interviewLoop;
  const roundType = loop?.rounds?.[loop.currentRoundIndex ?? 0]?.type;
  const coverage = parseCoverage(readCompetencyCoverage(session));
  const previousSignal = isOpening
    ? null
    : await getPreviousTurnSignal(supabase, sessionId);

  if (launchMeta?.jobDescription?.enabled && !session.jobDescriptionId) {
    console.warn(
      `[chat] session ${session.id} was configured with a job description that has since been deleted; continuing without job context`,
    );
  }

  const { jobDescription, resume } = await timer.time("retrieval", true, () =>
    loadTurnDocuments({
      supabase,
      session,
      query: buildRetrievalQuery(request, session, previousSignal?.nextFocus),
      usage,
    }),
  );

  const scoring = startScoring({
    request,
    conversation,
    jobContext: jobDescription.context,
    roundType,
    usage,
    timer,
  });
  const decisionContext = buildDecisionContext({
    session,
    coverage,
    previousStrategy: previousSignal?.strategy,
  });

  let verdict = UNSCORED;
  let steeringNote: string | null = null;
  if (scoring) {
    const waitingSince = Date.now();
    const analysis = await withDeadline(scoring, STEER_DEADLINE_MS);
    timer.markSince("steer_wait", waitingSince);
    if (analysis) {
      ({ verdict, steeringNote } = judgeAnswer(
        analysis,
        session,
        decisionContext,
      ));
    }
  }

  const messages = buildTurnMessages({
    session,
    launchMeta,
    roundType,
    coverage,
    conversation,
    jobDescription,
    resume,
    isOpening,
    userMessage,
    steeringNote,
  });

  const run = async (
    onChunk?: (chunk: string) => void,
  ): Promise<CompletedTurn> => {
    const requestedAt = Date.now();
    let sawFirstToken = false;
    const aiMessage = await timer.time("interviewer_total", false, () =>
      requestInterviewerReply({
        messages,
        promptCacheKey: buildPromptCacheKey(session, roundType),
        usage,
        onChunk: (chunk) => {
          if (!sawFirstToken) {
            sawFirstToken = true;
            timer.markSince("interviewer_ttft", requestedAt);
          }
          onChunk?.(chunk);
        },
      }),
    );

    // A score that missed the steering deadline can still be stored and shown.
    if (scoring && !verdict.analysis) {
      const late = await raceDeadline(scoring, PERSIST_DEADLINE_MS);
      if (late) {
        ({ verdict } = judgeAnswer(late, session, decisionContext));
      }
    }

    const { turnCount } = isOpening
      ? await appendTurn(supabase, sessionId, null, aiMessage)
      : await appendTurn(
          supabase,
          sessionId,
          userMessage,
          aiMessage,
          toStoredAnalysis(verdict, roundType),
        );

    const finalize = async () => {
      const followup = { supabase, session, usage, timer };
      if (!isOpening) {
        await refreshSummary(followup, turnCount, [
          ...conversation,
          { role: "user", content: userMessage },
          { role: "assistant", content: aiMessage },
        ]);
      }
      await recordCoverage(followup, coverage, aiMessage);
    };

    return {
      result: { aiMessage, turnCount, summary: session.summary, ...verdict },
      finalize,
    };
  };

  return {
    run,
    flushAccounting: async () => {
      await usage.flush(supabase, { sessionId });
      timer.log({ sessionId, roundType });
    },
  };
}

async function loadOpenSession({
  supabase,
  sessionId,
  isOpening,
}: TurnRequest): Promise<SessionRecord> {
  const session = await getSession(supabase, sessionId);
  if (!session) throw new ClientVisibleError("Session not found.", 404);
  if (session.status === "completed") {
    throw new ClientVisibleError("This interview has already ended.");
  }
  if (isOpening && session.turnCount > 0) {
    throw new ClientVisibleError("This interview has already started.");
  }
  return session;
}

/**
 * What to look up in the job description: the topic about to be probed, which
 * the answer alone does not name.
 */
function buildRetrievalQuery(
  { isOpening, userMessage }: TurnRequest,
  session: SessionRecord,
  nextFocus: string | null | undefined,
): string {
  if (isOpening) {
    return [
      session.scenarioTitle,
      session.scenarioDescription,
      "opening interview question role requirements responsibilities",
    ]
      .filter(Boolean)
      .join("\n");
  }
  return nextFocus ? `${nextFocus}\n${userMessage}` : userMessage;
}

/** Null when there is nothing to score; a failed score resolves to null. */
function startScoring(input: {
  request: TurnRequest;
  conversation: ConversationMessage[];
  jobContext: string | null;
  roundType: InterviewRoundType | undefined;
  usage: UsageCollector;
  timer: TurnTimer;
}): Promise<AnalysisResult | null> | null {
  const { userMessage, isOpening } = input.request;
  const { jobContext, roundType, usage } = input;
  const question = findPriorQuestion(input.conversation);
  const apiKey = process.env.OPENAI_API_KEY;
  if (isOpening || !question || !apiKey || isTrivialAnswer(userMessage)) {
    return null;
  }

  return input.timer
    .time("analysis", false, () =>
      analyzeResponse(userMessage, question, apiKey, {
        jobContext,
        roundType,
        usage,
      }),
    )
    .catch((error) => {
      console.warn("Inline analysis failed:", error);
      return null;
    });
}

function toStoredAnalysis(
  { analysis, strategy, confidence }: TurnVerdict,
  roundType: InterviewRoundType | undefined,
) {
  if (!analysis) return null;
  return {
    analysis: analysis as unknown as Record<string, unknown>,
    roundType: analysis.roundType ?? roundType ?? null,
    overallScore: analysis.overallScore,
    strategy,
    confidence,
  };
}

function buildPromptCacheKey(
  session: SessionRecord,
  roundType: InterviewRoundType | undefined,
): string {
  return [
    session.id,
    session.personaName,
    session.scenarioValue,
    roundType ?? "behavioral",
  ].join(":");
}
