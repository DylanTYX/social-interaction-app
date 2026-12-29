/** Plays a planned session through: its transcript, analyses and metrics. */

import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { PRESET_PERSONAS } from "@/modules/personas/domain/persona-engine";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import {
  type DeliverySnapshot,
  deliverySnapshotFromMetrics,
} from "@/modules/sessions/domain/delivery";
import { analyzeDelivery } from "@/modules/speech/domain/speech-metrics";

import {
  authoredAnalysis,
  clamp,
  strategyFor,
  tierFor,
} from "./authored-analysis";
import type { PlannedSession } from "./plan";
import type { PlannedQuestion } from "./questions";
import { phraseTimings, withFillers } from "./spoken-answer";

export interface DemoMessageRow {
  role: "user" | "assistant";
  content: string;
  turn_index: number;
  created_at: string;
}

export interface DemoAnalysisRow {
  turn_index: number;
  round_type: InterviewRoundType;
  overall_score: number;
  /** Null after the last answer, which no question follows. */
  strategy: InterviewStrategy | null;
  analysis: AnalysisResult;
}

function addSeconds(iso: string, seconds: number): string {
  return new Date(Date.parse(iso) + seconds * 1000).toISOString();
}

/**
 * Delivery settles across the voice sessions. `progress` runs from 0 at the
 * first to 1 at the last.
 */
function speak(
  written: string,
  progress: number,
  random: () => number,
): { answer: string; delivery: Omit<DeliverySnapshot, "recordedAt"> } {
  const nerves = 1 - progress;
  const sessionWpm = Math.round(194 - progress * 42);
  const answer = withFillers(
    written.replace(/```[\s\S]*?```/g, "").trim(),
    Math.round(nerves * 5 + random() * 1.5),
    random,
  );
  const longPauses = Math.round(nerves * 2 + random() * 0.8);
  const wpm = Math.round(sessionWpm + (random() - 0.5) * 14);
  return {
    answer,
    delivery: deliverySnapshotFromMetrics(
      analyzeDelivery(answer, phraseTimings(answer, wpm, longPauses)),
    ),
  };
}

export function playSession(input: {
  plan: PlannedSession;
  questions: PlannedQuestion[];
  startedAt: string;
  voiceProgress: number;
  random: () => number;
}) {
  const { plan, questions, startedAt, voiceProgress, random } = input;
  const personaName = PRESET_PERSONAS[plan.persona].name;
  const messages: DemoMessageRow[] = [];
  const analyses: DemoAnalysisRow[] = [];
  const deliverySnapshots: DeliverySnapshot[] = [];
  let clock = startedAt;

  const say = (role: DemoMessageRow["role"], content: string) => {
    messages.push({
      role,
      content,
      turn_index: messages.length + 1,
      created_at: clock,
    });
  };

  // The interviewer speaks first, as in a real session.
  say(
    "assistant",
    `Hi Alex, I'm ${personaName}. Thanks for making the time. ${questions[0].question}`,
  );

  questions.forEach((item, index) => {
    const score = Math.round(clamp(plan.score + (random() - 0.5) * 12, 30, 95));
    const tier = tierFor(score);
    let answer = item.answerFor(tier);
    if (plan.voice) {
      const spoken = speak(answer, voiceProgress, random);
      answer = spoken.answer;
      deliverySnapshots.push({
        ...spoken.delivery,
        recordedAt: addSeconds(clock, 60),
      });
    }

    const analysis = authoredAnalysis({
      type: plan.type,
      score,
      answer,
      random,
      notes: item.notes,
    });
    const next = questions[index + 1];
    clock = addSeconds(clock, 75 + Math.floor(random() * 90));
    say("user", answer);
    analyses.push({
      turn_index: messages.length,
      round_type: plan.type,
      overall_score: analysis.overallScore,
      strategy: next ? strategyFor(plan.type, tier) : null,
      analysis,
    });

    const reply = next
      ? `${tier === "strong" ? "That's a clear example." : "Thanks."} ${next.question}`
      : "That's all my questions. Thanks, Alex, this was useful.";
    clock = addSeconds(clock, 20 + Math.floor(random() * 25));
    say("assistant", reply);
  });

  return {
    messages,
    analyses,
    metrics: deliverySnapshots.length ? { deliverySnapshots } : {},
    endedAt: clock,
  };
}
