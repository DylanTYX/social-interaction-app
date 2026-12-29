import type { SupabaseClient } from "@supabase/supabase-js";

import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { collectAskedQuestions } from "@/modules/interview/domain/asked-questions";
import {
  buildLoopBrief,
  LOOP_BRIEF_TRANSCRIPT_WINDOW,
} from "@/modules/interview/domain/loop-brief";
import { resolveScenarioForLaunch } from "@/modules/interview/domain/scenarios";
import { listPersonas } from "@/modules/personas/server/persona-repository";
import {
  buildRoundScenarioDescription,
  buildRoundScenarioTitle,
  getCurrentRound,
  getNextRoundLoop,
  type InterviewLoopConfig,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import {
  buildLaunchMetaFromSetup,
  readLaunchMeta,
  readLoopProgress,
  type SessionLaunchMeta,
  withoutDeletedAttachments,
} from "@/modules/sessions/domain/session-launch-meta";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { listMessages } from "@/modules/sessions/server/message-repository";
import type { SessionRecord } from "@/modules/sessions/server/session-record";
import {
  createSession,
  getSession,
  listSessionsInLoop,
} from "@/modules/sessions/server/session-repository";
import { listTurnAnalyses } from "@/modules/sessions/server/turn-analysis-repository";
import { ClientVisibleError } from "@/shared/server/errors";

interface NextRound {
  session: SessionRecord;
  launchMeta: SessionLaunchMeta | undefined;
  /** False when the round had already been started. */
  created: boolean;
}

/** Start the round after `sessionId`, or return it if it already exists. */
export async function startNextRound(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string,
): Promise<NextRound> {
  const previous = await getSession(supabase, sessionId);
  if (!previous)
    throw new ClientVisibleError("We couldn't find that interview.", 404);

  const launch = readLaunchMeta(previous);
  if (!launch?.interviewLoop.enabled) {
    throw new ClientVisibleError("This interview is not part of a full day.");
  }
  const nextLoop = getNextRoundLoop(launch.interviewLoop);
  if (!nextLoop) {
    throw new ClientVisibleError("That was the last round of this full day.");
  }

  const progress = readLoopProgress(previous);
  const loopId = progress?.loopId ?? crypto.randomUUID();
  const completedSessionIds = [
    ...new Set([...(progress?.completedSessionIds ?? []), previous.id]),
  ];
  const inLoop = await listSessionsInLoop(supabase, loopId);

  const existing = inLoop.find(
    (candidate) =>
      candidate.id !== previous.id &&
      readLoopProgress(candidate)?.completedSessionIds?.includes(previous.id),
  );
  if (existing) {
    return {
      session: existing,
      launchMeta: readLaunchMeta(existing),
      created: false,
    };
  }

  const round = getCurrentRound(nextLoop);
  const setup = buildSetup(previous, launch, nextLoop);
  const completed = inLoop.filter((s) => completedSessionIds.includes(s.id));
  const summaries = await summariseRounds(
    supabase,
    completed.length > 0 ? completed : [previous],
    launch.interviewLoop,
  );
  const loopBrief =
    buildLoopBrief(summaries, ROUND_TYPE_SPECS[round.type].family) ??
    launch.loopBrief;
  const launchMeta = {
    ...buildLaunchMetaFromSetup(setup),
    loopBrief: loopBrief || undefined,
  };

  // A round may nominate its own interviewer; otherwise it inherits one.
  const roundPersona = round.personaLibraryId
    ? (await listPersonas(supabase, userId)).find(
        (persona) => persona.id === round.personaLibraryId,
      )?.config
    : undefined;
  const scenario = resolveScenarioForLaunch(setup);

  const session = await createSession(supabase, userId, {
    practiceMode: round.practiceMode,
    scenarioValue: previous.scenarioValue,
    scenarioTitle: buildRoundScenarioTitle(scenario.title, nextLoop),
    scenarioDescription: buildRoundScenarioDescription(
      scenario.description,
      nextLoop,
    ),
    personaId: round.personaLibraryId ?? previous.personaId,
    jobDescriptionId: previous.jobDescriptionId,
    resumeId: previous.resumeId,
    personaName: roundPersona?.name ?? previous.personaName,
    personaConfig: roundPersona ?? previous.personaConfig,
    launchMeta,
    loopId,
    loopProgress: { loopId, loop: nextLoop, completedSessionIds },
  });

  return { session, launchMeta, created: true };
}

function buildSetup(
  previous: SessionRecord,
  launch: SessionLaunchMeta,
  interviewLoop: InterviewLoopConfig,
): InterviewSetupState {
  return {
    scenarioValue: previous.scenarioValue,
    customScenarioBrief: launch.customScenarioBrief,
    streamResponses: launch.streamResponses,
    liveCoachingEnabled: launch.liveCoachingEnabled,
    personaConfig: previous.personaConfig,
    personaLibraryId: launch.personaLibraryId,
    practiceMode: previous.practiceMode,
    interviewLoop,
    voiceConfig: launch.voiceConfig,
    ...withoutDeletedAttachments(launch, previous),
  };
}

/** What each finished round covered, for the next interviewer's handover. */
function summariseRounds(
  supabase: SupabaseClient,
  sessions: SessionRecord[],
  fallbackLoop: InterviewLoopConfig,
) {
  return Promise.all(
    sessions.map(async (session) => {
      const [analyses, messages] = await Promise.all([
        listTurnAnalyses(supabase, session.id),
        listMessages(supabase, session.id, {
          limit: LOOP_BRIEF_TRANSCRIPT_WINDOW,
        }),
      ]);
      const round = getCurrentRound(
        readLoopProgress(session)?.loop ??
          readLaunchMeta(session)?.interviewLoop ??
          fallbackLoop,
      );

      return {
        title: round.title,
        roundTypeLabel: ROUND_TYPE_LABELS[round.type],
        averageScore: session.averageScore,
        analyses: analyses.map(
          (row) => row.analysis as unknown as AnalysisResult,
        ),
        family: ROUND_TYPE_SPECS[round.type].family,
        askedQuestions: collectAskedQuestions(messages),
      };
    }),
  );
}
