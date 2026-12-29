/** Builds the demo account's history as rows ready to insert. */

import { briefTitle } from "@/modules/interview/domain/scenarios";
import { PRESET_PERSONAS } from "@/modules/personas/domain/persona-engine";
import {
  buildRoundScenarioDescription,
  buildRoundScenarioTitle,
  type InterviewLoopConfig,
  type InterviewRoundConfig,
} from "@/modules/rounds/domain/interview-rounds";
import { withQuestions } from "@/modules/rounds/domain/round-length";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import {
  buildLaunchMetaFromSetup,
  type LoopProgress,
} from "@/modules/sessions/domain/session-launch-meta";
import { createDefaultInterviewSetup } from "@/modules/sessions/domain/setup-config";

import { type Tier, tierFor } from "./authored-analysis";
import { BRIEFS, DEMO_RESUME_TEXT, LOOP_BRIEF } from "./content";
import { PLAN, type PlannedSession, ROUND_QUESTIONS } from "./plan";
import {
  type DemoAnalysisRow,
  type DemoMessageRow,
  playSession,
} from "./play-session";
import { createQuestionPicker } from "./questions";
import { mulberry32 } from "../lib/random";

interface DemoSession {
  id: string;
  /** The runner sets `resume_id` when this is true. */
  withResume: boolean;
  loop: { group: string; index: number } | null;
  row: Record<string, unknown>;
  messages: DemoMessageRow[];
  analyses: DemoAnalysisRow[];
}

export interface DemoDataset {
  resume: {
    id: string;
    title: string;
    variant: string;
    raw_text: string;
  };
  sessions: DemoSession[];
}

function isoAt(now: Date, daysAgo: number, hour: number, minute = 0): string {
  const date = new Date(now.getTime());
  date.setUTCDate(date.getUTCDate() - daysAgo);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

function roundConfig(
  { type, voice }: PlannedSession,
  id: string,
): InterviewRoundConfig {
  const spec = ROUND_TYPE_SPECS[type];
  return withQuestions(
    {
      id,
      title: spec.label,
      type,
      durationMinutes: 0,
      practiceMode: voice ? "voice" : "text",
      focus: spec.defaults.focus,
    },
    ROUND_QUESTIONS[type],
  );
}

/** The rounds of every loop in the plan, by loop group. */
function collectLoopRounds(): Map<string, InterviewRoundConfig[]> {
  const groups = new Map<string, InterviewRoundConfig[]>();
  for (const plan of PLAN) {
    if (!plan.loop) continue;
    const rounds = groups.get(plan.loop.group) ?? [];
    rounds[plan.loop.index] = roundConfig(
      plan,
      `loop-round-${plan.loop.index + 1}`,
    );
    groups.set(plan.loop.group, rounds);
  }
  return groups;
}

const SUMMARIES: Record<Tier, string> = {
  strong:
    "Clear, specific answers with measured outcomes. Keep naming edge cases and tradeoffs before you are asked.",
  ok: "Solid structure and personal ownership. Results are often described without a measure; end on what changed, with a number.",
  weak: "Answers describe what the team did more than what you did, and rarely say what changed. Lead with your own actions and finish on a result.",
};

function launchMetaFor(
  plan: PlannedSession,
  brief: string,
  loop: InterviewLoopConfig,
  resume: DemoDataset["resume"],
) {
  const setup = createDefaultInterviewSetup();
  setup.scenarioValue = "custom";
  setup.customScenarioBrief = brief;
  setup.personaConfig = { ...PRESET_PERSONAS[plan.persona] };
  setup.practiceMode = plan.voice ? "voice" : "text";
  setup.interviewLoop = loop;
  if (plan.withResume) {
    setup.resume = {
      enabled: true,
      mode: "saved",
      rawText: "",
      savedId: resume.id,
      savedTitle: resume.title,
    };
  }
  return buildLaunchMetaFromSetup(setup);
}

export function buildDemoDataset({
  now,
  newId,
}: {
  now: Date;
  newId: () => string;
}): DemoDataset {
  const random = mulberry32(20260915);
  const pickQuestions = createQuestionPicker(random);
  const loopRounds = collectLoopRounds();
  const voicePlans = PLAN.filter((plan) => plan.voice);

  const resume = {
    id: newId(),
    title: "Alex Tan, backend",
    variant: "Graduate backend roles",
    raw_text: DEMO_RESUME_TEXT,
  };

  const sessions = PLAN.map((plan): DemoSession => {
    const id = newId();
    const startedAt = isoAt(
      now,
      plan.daysAgo,
      plan.hour,
      Math.floor(random() * 40),
    );
    const { questions, covered } = pickQuestions(plan);
    const { messages, analyses, metrics, endedAt } = playSession({
      plan,
      questions,
      startedAt,
      voiceProgress: plan.voice
        ? voicePlans.indexOf(plan) / Math.max(1, voicePlans.length - 1)
        : 0,
      random,
    });

    const loop: InterviewLoopConfig = {
      enabled: Boolean(plan.loop),
      templateId: plan.loop ? "custom" : "single",
      breakMinutes: 5,
      currentRoundIndex: plan.loop?.index ?? 0,
      rounds: plan.loop
        ? loopRounds.get(plan.loop.group)!
        : [roundConfig(plan, `single-${plan.type}`)],
    };
    const brief = plan.loop ? LOOP_BRIEF : BRIEFS[plan.type];
    const persona = PRESET_PERSONAS[plan.persona];
    const status = plan.status ?? "completed";
    const activeSeconds = Math.round(
      (Date.parse(endedAt) - Date.parse(startedAt)) / 1000,
    );
    const averageScore = Math.round(
      analyses.reduce((sum, row) => sum + row.overall_score, 0) /
        analyses.length,
    );

    const row: Record<string, unknown> = {
      id,
      practice_mode: plan.voice ? "voice" : "text",
      scenario_value: "custom",
      scenario_title: plan.loop
        ? buildRoundScenarioTitle(briefTitle(brief), loop)
        : briefTitle(brief),
      scenario_description: buildRoundScenarioDescription(brief, loop),
      persona_id: null,
      persona_name: persona.name,
      persona_config: { ...persona },
      job_description_id: null,
      status,
      summary: status === "abandoned" ? null : SUMMARIES[tierFor(averageScore)],
      turn_count: messages.length,
      metrics,
      launch_meta: launchMetaFor(plan, brief, loop, resume),
      loop_id: null,
      loop_progress: null,
      competency_coverage: { covered },
      average_score: averageScore,
      duration_minutes: Math.max(1, Math.round(activeSeconds / 60)),
      active_seconds: activeSeconds,
      title: plan.title ?? null,
      tags: plan.tags ?? [],
      pinned: plan.pinned ?? false,
      notes: null,
      archived_at: plan.archived ? isoAt(now, plan.daysAgo - 2, 9) : null,
      started_at: startedAt,
      ended_at: status === "completed" ? endedAt : null,
      created_at: startedAt,
      updated_at: endedAt,
    };

    return {
      id,
      withResume: Boolean(plan.withResume),
      loop: plan.loop ?? null,
      row,
      messages,
      analyses,
    };
  });

  return { resume, sessions };
}

/** Fills in the loop columns, which need every round's id. */
export function applyLoops(dataset: DemoDataset, newId: () => string): void {
  const groups = new Map<string, DemoSession[]>();
  for (const session of dataset.sessions) {
    if (!session.loop) continue;
    const group = groups.get(session.loop.group) ?? [];
    group[session.loop.index] = session;
    groups.set(session.loop.group, group);
  }
  for (const group of groups.values()) {
    const loopId = newId();
    group.forEach((session, index) => {
      const launch = session.row.launch_meta as {
        interviewLoop: LoopProgress["loop"];
      };
      session.row.loop_id = loopId;
      session.row.loop_progress = {
        loopId,
        loop: launch.interviewLoop,
        completedSessionIds: group.slice(0, index).map((earlier) => earlier.id),
      } satisfies LoopProgress;
    });
  }
}
