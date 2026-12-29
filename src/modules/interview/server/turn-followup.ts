import type { SupabaseClient } from "@supabase/supabase-js";

import type { CompetencyCoverage } from "@/modules/assessment/domain/competencies";
import { updateCoverageForQuestion } from "@/modules/assessment/server/competency-matching";
import type { SessionRecord } from "@/modules/sessions/server/session-record";
import { updateSession } from "@/modules/sessions/server/session-repository";
import type { UsageCollector } from "@/shared/llm/token-usage";

import {
  type ConversationMessage,
  shouldRefreshSummary,
  updateRollingSummary,
} from "./rolling-summary";
import type { TurnTimer } from "./turn-timing";

interface FollowupContext {
  supabase: SupabaseClient;
  session: SessionRecord;
  usage: UsageCollector;
  timer: TurnTimer;
}

/** Fold older messages into the rolling summary when it is due. */
export async function refreshSummary(
  { supabase, session, usage, timer }: FollowupContext,
  /** The authoritative total; `messages` is only the tail that was loaded. */
  messageCount: number,
  messages: ConversationMessage[],
): Promise<void> {
  if (!shouldRefreshSummary(messageCount, Boolean(session.summary))) return;

  try {
    await timer.time("summary", false, async () => {
      const summary = await updateRollingSummary({
        previousSummary: session.summary,
        allMessages: messages,
        usage,
      });
      if (summary) await updateSession(supabase, session.id, { summary });
    });
  } catch (error) {
    console.warn("Rolling summary update failed:", error);
  }
}

/** Record which competencies the question just asked touches. */
export async function recordCoverage(
  { supabase, session, usage, timer }: FollowupContext,
  coverage: CompetencyCoverage,
  question: string,
): Promise<void> {
  try {
    await timer.time("coverage", false, async () => {
      const next = await updateCoverageForQuestion(coverage, question, usage);
      if (
        Object.keys(next.covered).length > Object.keys(coverage.covered).length
      ) {
        await updateSession(supabase, session.id, { competencyCoverage: next });
      }
    });
  } catch (error) {
    console.warn("Competency coverage update failed:", error);
  }
}
