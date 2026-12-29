import { describe, expect, it } from "vitest";

import { aggregateCoverage } from "@/modules/assessment/domain/competencies";
import type { InterviewerDials } from "@/modules/personas/domain/dials";
import {
  compareRecent,
  MIN_POINTS_FOR_TREND,
  summariseAnswers,
  summariseDelivery,
} from "@/modules/progress/domain/progress-insights";
import { isScoredSession } from "@/modules/progress/domain/session-stats";
import { questionsForRound } from "@/modules/rounds/domain/round-length";
import { type AnswerScoreRow } from "@/modules/sessions/domain/answer-score";
import { readDeliverySnapshots } from "@/modules/sessions/domain/delivery";
import { sessionRoundType } from "@/modules/sessions/domain/session-launch-meta";
import type {
  LoopProgress,
  SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import { applyLoops, buildDemoDataset } from "./demo-seed";

function ids() {
  let next = 0;
  return () => `00000000-0000-4000-8000-${String(next++).padStart(12, "0")}`;
}

const NOW = new Date(Date.UTC(2026, 8, 15, 9, 0, 0));
const dataset = buildDemoDataset({ now: NOW, newId: ids() });
applyLoops(dataset, ids());

/** A session as the list endpoint returns it, including the analyses count. */
function summary(
  session: (typeof dataset.sessions)[number],
): InterviewSessionSummary {
  const row = session.row;
  return {
    id: session.id,
    practiceMode: row.practice_mode as "text" | "voice",
    scenarioTitle: row.scenario_title as string,
    scenarioValue: row.scenario_value as string,
    personaName: row.persona_name as string,
    status: row.status as InterviewSessionSummary["status"],
    turnCount: row.turn_count as number,
    scoredTurnCount: session.analyses.length,
    averageScore: row.average_score as number,
    durationMinutes: row.duration_minutes as number,
    startedAt: row.started_at as string,
    endedAt: row.ended_at as string | null,
    createdAt: row.created_at as string,
    metrics: row.metrics as Record<string, unknown>,
    competencyCoverage: row.competency_coverage,
    launchMeta: row.launch_meta as SessionLaunchMeta,
    personaConfig: row.persona_config as InterviewerDials,
  };
}

const sessions = dataset.sessions.map(summary);

describe("demo seed", () => {
  it("is repeatable", () => {
    const again = buildDemoDataset({ now: NOW, newId: ids() });
    applyLoops(again, ids());
    expect(again).toEqual(dataset);
  });

  it("numbers messages and analyses the way append_interview_turn does", () => {
    for (const session of dataset.sessions) {
      const turns = session.messages.map((message) => message.turn_index);
      expect(turns).toEqual(turns.map((_, index) => index + 1));
      expect(session.messages[0].role).toBe("assistant");
      expect(session.row.turn_count).toBe(turns.length);
      for (const analysis of session.analyses) {
        const message = session.messages.find(
          (row) => row.turn_index === analysis.turn_index,
        );
        expect(message?.role).toBe("user");
      }
    }
  });

  it("finishes every interview except the one left early", () => {
    for (const session of dataset.sessions) {
      const { rounds, currentRoundIndex } = (
        session.row.launch_meta as SessionLaunchMeta
      ).interviewLoop!;
      const total = questionsForRound(rounds[currentRoundIndex]);
      if (session.row.status === "completed") {
        expect(session.analyses).toHaveLength(total);
        expect(session.analyses.at(-1)?.strategy).toBeNull();
      } else {
        expect(session.analyses.length).toBeLessThan(total);
      }
    }
  });

  it("gives behavioural rounds enough sessions for a direction, and technical only a chart", () => {
    const scored = sessions.filter(isScoredSession);
    const byType = (type: string) =>
      scored
        .filter((session) => sessionRoundType(session) === type)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((session) => ({
          score: session.averageScore ?? 0,
          challenge: session.personaConfig!.challenge,
        }));

    expect(compareRecent(byType("behavioral"))).not.toBeNull();
    const technical = byType("technical_swe");
    expect(technical.length).toBeGreaterThanOrEqual(MIN_POINTS_FOR_TREND);
    expect(compareRecent(technical)).toBeNull();
    expect(byType("screening").length).toBeGreaterThanOrEqual(
      MIN_POINTS_FOR_TREND,
    );
  });

  it("names a weakest part and what answers lacked for each practised round type", () => {
    const rows: AnswerScoreRow[] = dataset.sessions
      .flatMap((session) =>
        session.analyses.map((analysis) => ({
          createdAt: session.messages.find(
            (message) => message.turn_index === analysis.turn_index,
          )!.created_at,
          row: {
            roundType: analysis.round_type,
            analysis: analysis.analysis,
            notes: analysis.analysis.gaps,
          },
        })),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((entry) => entry.row);

    const rounds = summariseAnswers(rows);
    const behavioural = rounds.find(
      (round) => round.roundType === "behavioral",
    );
    const technical = rounds.find(
      (round) => round.roundType === "technical_swe",
    );

    expect(behavioural?.weakest?.label).toBe("Result");
    expect(technical?.weakest?.label).toBe("Edge cases");
    expect(behavioural?.criteria.some((c) => c.change !== null)).toBe(true);
    expect(behavioural?.criteria.some((c) => c.missed > 0)).toBe(true);
    expect(behavioural?.notes.length).toBeGreaterThan(0);
  });

  it("shows voice delivery improving, with enough answers to compare", () => {
    const delivery = summariseDelivery(
      sessions
        .filter((session) => session.practiceMode === "voice")
        .flatMap((session) => readDeliverySnapshots(session.metrics)),
    );
    expect(delivery?.earlier).not.toBeNull();
    expect(delivery!.recent.fillersPer100!).toBeLessThan(
      delivery!.earlier!.fillersPer100!,
    );
    expect(delivery!.recent.wpm!).toBeLessThan(delivery!.earlier!.wpm!);
  });

  it("leaves some competencies never asked, so the gap list has content", () => {
    const history = aggregateCoverage(
      sessions.map((session) => session.competencyCoverage),
    );
    const never = history.filter((entry) => entry.sessions === 0);
    expect(never.length).toBeGreaterThan(0);
    expect(never.length).toBeLessThan(history.length);
  });

  it("links the loop's rounds as next-round does", () => {
    const loop = dataset.sessions
      .filter((session) => session.loop)
      .sort((a, b) => a.loop!.index - b.loop!.index);
    expect(loop).toHaveLength(3);
    const loopIds = new Set(loop.map((session) => session.row.loop_id));
    expect(loopIds.size).toBe(1);
    loop.forEach((session, index) => {
      const progress = session.row.loop_progress as LoopProgress;
      expect(progress.completedSessionIds).toEqual(
        loop.slice(0, index).map((earlier) => earlier.id),
      );
    });
  });
});
