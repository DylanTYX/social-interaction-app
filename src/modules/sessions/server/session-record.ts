import type { CompetencyCoverage } from "@/modules/assessment/domain/competencies";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import { readStoredPersona } from "@/modules/personas/domain/persona-schema";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type {
  LoopProgress,
  SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";

export type SessionStatus = "in_progress" | "completed" | "abandoned";

export interface SessionRecord {
  id: string;
  practiceMode: PracticeMode;
  scenarioValue: string;
  scenarioTitle: string | null;
  scenarioDescription: string | null;
  personaId: string | null;
  jobDescriptionId: string | null;
  resumeId: string | null;
  personaName: string;
  personaConfig: PersonaConfig;
  status: SessionStatus;
  summary: string | null;
  turnCount: number;
  /** Answers that were graded; `turnCount` counts messages. */
  scoredTurnCount: number | null;
  averageScore: number | null;
  durationMinutes: number | null;
  metrics: Record<string, unknown> | null;
  launchMeta: SessionLaunchMeta | null;
  loopId: string | null;
  loopProgress: LoopProgress | null;
  competencyCoverage: CompetencyCoverage | null;
  /** The candidate's own name for the session, over the generated one. */
  title: string | null;
  tags: string[];
  pinned: boolean;
  notes: string | null;
  archivedAt: string | null;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
}

export interface SessionRow {
  id: string;
  practice_mode: PracticeMode;
  scenario_value: string;
  scenario_title: string | null;
  scenario_description: string | null;
  persona_id: string | null;
  job_description_id: string | null;
  resume_id: string | null;
  persona_name: string;
  persona_config: PersonaConfig;
  status: SessionStatus;
  summary: string | null;
  turn_count: number;
  average_score: number | null;
  duration_minutes: number | null;
  metrics: Record<string, unknown> | null;
  launch_meta: SessionLaunchMeta | null;
  loop_id: string | null;
  loop_progress: LoopProgress | null;
  competency_coverage: CompetencyCoverage | null;
  // Optional so that a row from an older schema still maps.
  title?: string | null;
  tags?: string[] | null;
  pinned?: boolean | null;
  notes?: string | null;
  archived_at?: string | null;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  /** Present only on queries using `SESSION_LIST_COLUMNS`. */
  interview_turn_analyses?: Array<{ count: number }> | null;
}

export const SESSION_COLUMNS = `
  id,
  practice_mode,
  scenario_value,
  scenario_title,
  scenario_description,
  persona_id,
  job_description_id,
  resume_id,
  persona_name,
  persona_config,
  status,
  summary,
  turn_count,
  average_score,
  duration_minutes,
  metrics,
  launch_meta,
  loop_id,
  loop_progress,
  competency_coverage,
  title,
  tags,
  pinned,
  notes,
  archived_at,
  started_at,
  ended_at,
  created_at
`;

/** Kept apart because the chat route reads `SESSION_COLUMNS` on every turn. */
export const SESSION_LIST_COLUMNS = `${SESSION_COLUMNS},
  interview_turn_analyses(count)
`;

function scoredTurnCountFrom(row: SessionRow): number | null {
  const embedded = row.interview_turn_analyses;
  if (!Array.isArray(embedded) || embedded.length === 0) return null;
  const count = embedded[0]?.count;
  return typeof count === "number" ? count : null;
}

export function rowToSession(row: SessionRow): SessionRecord {
  return {
    id: row.id,
    practiceMode: row.practice_mode,
    scenarioValue: row.scenario_value,
    scenarioTitle: row.scenario_title,
    scenarioDescription: row.scenario_description,
    personaId: row.persona_id,
    jobDescriptionId: row.job_description_id,
    resumeId: row.resume_id,
    personaName: row.persona_name,
    personaConfig: readStoredPersona(row.persona_config),
    status: row.status,
    summary: row.summary,
    turnCount: row.turn_count,
    scoredTurnCount: scoredTurnCountFrom(row),
    averageScore: row.average_score,
    durationMinutes: row.duration_minutes,
    metrics: row.metrics,
    launchMeta: row.launch_meta,
    loopId: row.loop_id,
    loopProgress: row.loop_progress,
    competencyCoverage: row.competency_coverage,
    title: row.title ?? null,
    tags: Array.isArray(row.tags) ? row.tags : [],
    pinned: row.pinned === true,
    notes: row.notes ?? null,
    archivedAt: row.archived_at ?? null,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
  };
}
