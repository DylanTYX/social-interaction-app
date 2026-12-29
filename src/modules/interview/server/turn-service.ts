import type { SupabaseClient } from "@supabase/supabase-js";

import { parseCoverage } from "@/modules/assessment/domain/competencies";
import {
  type AnalysisResult,
  analyzeResponse,
} from "@/modules/assessment/domain/response-analyzer";
import {
  countAnswers,
  findPriorQuestion,
  isNonAnswer,
} from "@/modules/interview/domain/answers";
import { isInterviewOver } from "@/modules/interview/domain/interview-progress";
import {
  getNextRoundLoop,
  type InterviewRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import { questionsForRound } from "@/modules/rounds/domain/round-length";
import {
  readCompetencyCoverage,
  readLaunchMeta,
  type SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import {
  appendTurn,
  listMessages,
} from "@/modules/sessions/server/message-repository";
import type { SessionRecord } from "@/modules/sessions/server/session-record";
import { getSession } from "@/modules/sessions/server/session-repository";
import {
  getPreviousMoves,
  type PreviousMoves,
} from "@/modules/sessions/server/turn-analysis-repository";
import { UsageCollector } from "@/shared/llm/token-usage";
import { ClientVisibleError } from "@/shared/server/errors";

import { requestInterviewerReply } from "./interviewer-model";
import {
  type ConversationMessage,
  RECENT_MESSAGES_KEPT,
  SUMMARY_REFRESH_MESSAGES,
} from "./rolling-summary";
import {
  PERSIST_DEADLINE_MS,
  raceDeadline,
  STEER_DEADLINE_MS,
  withDeadline,
} from "./turn-deadlines";
import { loadTurnDocuments } from "./turn-documents";
import { recordCoverage, refreshSummary } from "./turn-followup";
import { buildTurnMessages, type TurnStage } from "./turn-messages";
import type { CompletedTurn } from "./turn-stream";
import { TurnTimer } from "./turn-timing";
import {
  buildMoveContext,
  judgeAnswer,
  type TurnVerdict,
  UNSCORED,
} from "./turn-verdict";

/** Well past the longest interview. */
const MAX_TRANSCRIPT_MESSAGES = 100;

/**
 * What the summary is refreshed from: the verbatim tail, whatever aged out of
 * it since the last summary, and the pair this turn adds.
 */
const SUMMARY_WINDOW = RECENT_MESSAGES_KEPT + SUMMARY_REFRESH_MESSAGES + 2;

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

  const [session, stored, previous] = await Promise.all([
    loadOpenSession(request),
    listMessages(supabase, sessionId, { limit: MAX_TRANSCRIPT_MESSAGES }),
    isOpening ? NO_MOVES : getPreviousMoves(supabase, sessionId),
  ]);
  const conversation = stored.map(({ role, content }) => ({ role, content }));

  const launchMeta = readLaunchMeta(session);
  // Read whether or not the loop is enabled: a one-off session still has a round.
  const loop = launchMeta?.interviewLoop;
  const round = loop?.rounds?.[loop.currentRoundIndex ?? 0];
  const roundType = round?.type;
  // Only a behavioural round has a list of competencies to get through.
  const tracksCompetencies = (roundType ?? "behavioral") === "behavioral";
  const coverage = parseCoverage(readCompetencyCoverage(session));

  const { answered, reAsk } = countAnswers(
    isOpening ? [] : [...conversation, { role: "user", content: userMessage }],
  );
  const progress = { answered, total: questionsForRound(round) };
  const stage: TurnStage = isOpening
    ? "opening"
    : isInterviewOver(progress)
      ? "closing"
      : "question";

  if (launchMeta?.jobDescription?.enabled && !session.jobDescriptionId) {
    console.warn(
      `[chat] session ${session.id} was configured with a job description that has since been deleted; continuing without job context`,
    );
  }

  const { jobDescription, resume } = await timer.time("retrieval", true, () =>
    loadTurnDocuments({
      supabase,
      session,
      query: buildRetrievalQuery(request, session, previous.nextFocus),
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
  const moveContext = buildMoveContext({
    session,
    coverage,
    recentStrategies: previous.strategies,
  });

  let judged: ReturnType<typeof judgeAnswer> | null = null;
  // The closing line does not depend on how the last answer went.
  if (scoring && stage !== "closing") {
    const waitingSince = Date.now();
    const analysis = await withDeadline(scoring, STEER_DEADLINE_MS);
    timer.markSince("steer_wait", waitingSince);
    if (analysis) judged = judgeAnswer(analysis, moveContext);
  }

  const messages = buildTurnMessages({
    session,
    launchMeta,
    roundType,
    conversation,
    jobDescription,
    resume,
    stage,
    userMessage,
    reAsk,
    progress,
    judged,
    nextRoundTitle: nextRoundTitle(launchMeta),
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
    if (scoring && !judged) {
      const late = await raceDeadline(
        scoring,
        stage === "closing"
          ? STEER_DEADLINE_MS + PERSIST_DEADLINE_MS
          : PERSIST_DEADLINE_MS,
      );
      if (late) judged = judgeAnswer(late, moveContext);
    }
    const verdict: TurnVerdict = {
      ...(judged?.verdict ?? UNSCORED),
      // No move followed the last answer.
      ...(stage === "closing" && { strategy: null }),
    };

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
      if (stage === "closing") return;
      const followup = { supabase, session, usage, timer };
      if (!isOpening) {
        const messages: ConversationMessage[] = [
          ...conversation,
          { role: "user", content: userMessage },
          { role: "assistant", content: aiMessage },
        ];
        await refreshSummary(
          followup,
          turnCount,
          messages.slice(-SUMMARY_WINDOW),
        );
      }
      if (tracksCompetencies) {
        await recordCoverage(followup, coverage, aiMessage);
      }
    };

    return {
      result: {
        aiMessage,
        turnCount,
        summary: session.summary,
        progress,
        ...verdict,
      },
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

const NO_MOVES: PreviousMoves = { strategies: [], nextFocus: null };

/** The next interview of the same day, when there is one. */
function nextRoundTitle(
  launchMeta: SessionLaunchMeta | undefined,
): string | null {
  const loop = launchMeta?.interviewLoop;
  const next = loop?.enabled ? getNextRoundLoop(loop) : null;
  return next?.rounds[next.currentRoundIndex]?.title ?? null;
}

async function loadOpenSession({
  supabase,
  sessionId,
  isOpening,
}: TurnRequest): Promise<SessionRecord> {
  const session = await getSession(supabase, sessionId);
  if (!session)
    throw new ClientVisibleError("We couldn't find that interview.", 404);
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
  if (isOpening || !question || !apiKey || isNonAnswer(userMessage)) {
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
  { analysis, strategy }: TurnVerdict,
  roundType: InterviewRoundType | undefined,
) {
  if (!analysis) return null;
  return {
    analysis: analysis as unknown as Record<string, unknown>,
    roundType: analysis.roundType ?? roundType ?? null,
    overallScore: analysis.overallScore,
    strategy,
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
