import type { SupabaseClient } from "@supabase/supabase-js";

import type { CompetencyCoverage } from "@/modules/assessment/domain/competencies";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type {
  LoopProgress,
  SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import type {
  ArchivedView,
  SessionSort,
} from "@/modules/sessions/domain/session-organisation";
import { ilikeAny } from "@/shared/server/query";

import {
  rowToSession,
  SESSION_COLUMNS,
  SESSION_LIST_COLUMNS,
  type SessionRecord,
  type SessionRow,
  type SessionStatus,
} from "./session-record";

/** Bounds the per-round queries callers run for each session in a loop. */
const MAX_LOOP_ROUNDS = 10;

interface ListSessionsOptions {
  limit?: number;
  offset?: number;
  /** Matched against the session's title, scenario title and persona name. */
  query?: string;
  mode?: PracticeMode;
  status?: SessionStatus;
  /** Sessions carrying this exact tag. */
  tag?: string;
  /** Defaults to "all" — see `ArchivedView`. */
  archived?: ArchivedView;
  /** Absent is newest-first; any sort also puts pinned sessions on top. */
  sort?: SessionSort;
}

interface ListSessionsResult {
  sessions: SessionRecord[];
  /** Rows matching the filters, ignoring limit/offset. */
  total: number;
}

/** A page of sessions, filtered in the database. */
export async function listSessions(
  supabase: SupabaseClient,
  options: ListSessionsOptions = {},
): Promise<ListSessionsResult> {
  const {
    limit = 25,
    offset = 0,
    query,
    mode,
    status,
    tag,
    archived = "all",
    sort,
  } = options;

  let request = supabase
    .from("interview_sessions")
    .select(SESSION_LIST_COLUMNS, { count: "exact" });

  if (sort) {
    request = request.order("pinned", { ascending: false });
    if (sort === "score_high" || sort === "score_low") {
      request = request.order("average_score", {
        ascending: sort === "score_low",
        nullsFirst: false,
      });
    }
    request = request.order("created_at", { ascending: sort === "oldest" });
  } else {
    request = request.order("created_at", { ascending: false });
  }

  if (mode) request = request.eq("practice_mode", mode);
  if (status) request = request.eq("status", status);
  if (tag) request = request.contains("tags", [tag]);
  if (archived === "active") request = request.is("archived_at", null);
  if (archived === "archived") {
    request = request.not("archived_at", "is", null);
  }

  const search = ilikeAny(["title", "scenario_title", "persona_name"], query);
  if (search) request = request.or(search);

  const { data, error, count } = await request.range(
    offset,
    offset + limit - 1,
  );

  if (error) throw error;
  return {
    sessions: (data ?? []).map((row) => rowToSession(row as SessionRow)),
    total: count ?? 0,
  };
}

export async function countSessionsForJobDescription(
  supabase: SupabaseClient,
  jobDescriptionId: string,
  options: { status?: SessionStatus } = {},
): Promise<number> {
  return countSessionsForDocument(
    supabase,
    "job_description_id",
    jobDescriptionId,
    options,
  );
}

export async function countSessionsForResume(
  supabase: SupabaseClient,
  resumeId: string,
  options: { status?: SessionStatus } = {},
): Promise<number> {
  return countSessionsForDocument(supabase, "resume_id", resumeId, options);
}

async function countSessionsForDocument(
  supabase: SupabaseClient,
  column: "job_description_id" | "resume_id",
  id: string,
  options: { status?: SessionStatus },
): Promise<number> {
  let request = supabase
    .from("interview_sessions")
    .select("id", { count: "exact", head: true })
    .eq(column, id);

  if (options.status) request = request.eq("status", options.status);

  const { count, error } = await request;
  if (error) throw error;
  return count ?? 0;
}

/** Every session in one interview loop, in the order they were run. */
export async function listSessionsInLoop(
  supabase: SupabaseClient,
  loopId: string,
): Promise<SessionRecord[]> {
  const { data, error } = await supabase
    .from("interview_sessions")
    .select(SESSION_COLUMNS)
    .eq("loop_id", loopId)
    .order("created_at", { ascending: true })
    .limit(MAX_LOOP_ROUNDS);

  if (error) throw error;
  return (data ?? []).map((row) => rowToSession(row as SessionRow));
}

/**
 * Remove one session. Foreign keys cascade to everything but the ids that
 * later rounds of its loop keep in a JSON array.
 */
export async function deleteSession(
  supabase: SupabaseClient,
  id: string,
): Promise<void> {
  const { data: target } = await supabase
    .from("interview_sessions")
    .select("id, loop_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("interview_sessions")
    .delete()
    .eq("id", id);
  if (error) throw error;

  const loopId = (target as { loop_id?: string | null } | null)?.loop_id;
  if (!loopId) return;

  await pruneLoopProgressReferences(supabase, loopId, id);
}

/** Best-effort: the session is already deleted by the time this runs. */
async function pruneLoopProgressReferences(
  supabase: SupabaseClient,
  loopId: string,
  deletedId: string,
): Promise<void> {
  try {
    const { data } = await supabase
      .from("interview_sessions")
      .select("id, loop_progress")
      .eq("loop_id", loopId);

    for (const row of (data ?? []) as Array<{
      id: string;
      loop_progress: { completedSessionIds?: string[] } | null;
    }>) {
      const completed = row.loop_progress?.completedSessionIds;
      if (!completed?.includes(deletedId)) continue;

      await supabase
        .from("interview_sessions")
        .update({
          loop_progress: {
            ...row.loop_progress,
            completedSessionIds: completed.filter((sid) => sid !== deletedId),
          },
        })
        .eq("id", row.id);
    }
  } catch (error) {
    console.warn("[deleteSession] could not prune loop progress:", error);
  }
}

export async function getSession(
  supabase: SupabaseClient,
  id: string,
): Promise<SessionRecord | null> {
  const { data, error } = await supabase
    .from("interview_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToSession(data as SessionRow) : null;
}

interface CreateSessionInput {
  practiceMode: PracticeMode;
  scenarioValue: string;
  scenarioTitle?: string | null;
  scenarioDescription?: string | null;
  personaId?: string | null;
  jobDescriptionId?: string | null;
  resumeId?: string | null;
  personaName: string;
  personaConfig: PersonaConfig;
  launchMeta?: SessionLaunchMeta | null;
  loopId?: string | null;
  loopProgress?: LoopProgress | null;
}

export async function createSession(
  supabase: SupabaseClient,
  userId: string,
  input: CreateSessionInput,
): Promise<SessionRecord> {
  const { data, error } = await supabase
    .from("interview_sessions")
    .insert({
      user_id: userId,
      practice_mode: input.practiceMode,
      scenario_value: input.scenarioValue,
      scenario_title: input.scenarioTitle ?? null,
      scenario_description: input.scenarioDescription ?? null,
      persona_id: input.personaId ?? null,
      job_description_id: input.jobDescriptionId ?? null,
      resume_id: input.resumeId ?? null,
      persona_name: input.personaName,
      persona_config: input.personaConfig,
      launch_meta: input.launchMeta ?? null,
      loop_id: input.loopId ?? null,
      loop_progress: input.loopProgress ?? null,
      status: "in_progress",
    })
    .select(SESSION_COLUMNS)
    .single();

  if (error) throw error;
  return rowToSession(data as SessionRow);
}

interface UpdateSessionInput {
  status?: SessionStatus;
  summary?: string | null;
  metrics?: Record<string, unknown> | null;
  averageScore?: number | null;
  durationMinutes?: number | null;
  endedAt?: string | null;
  competencyCoverage?: CompetencyCoverage | null;
  title?: string | null;
  tags?: string[];
  pinned?: boolean;
  notes?: string | null;
  archivedAt?: string | null;
}

/**
 * Write a session patch without reading the row back. An omitted field is left
 * alone and an explicit null clears it. Goes through an RPC because signed-in
 * users hold no `update` privilege on the table.
 */
export async function patchSession(
  supabase: SupabaseClient,
  id: string,
  input: UpdateSessionInput,
): Promise<void> {
  const columns: Record<string, unknown> = {
    status: input.status,
    summary: input.summary,
    metrics: input.metrics,
    competency_coverage: input.competencyCoverage,
    average_score: input.averageScore,
    duration_minutes: input.durationMinutes,
    ended_at: input.endedAt,
    title: input.title,
    tags: input.tags,
    pinned: input.pinned,
    notes: input.notes,
    archived_at: input.archivedAt,
  };
  const patch = Object.fromEntries(
    Object.entries(columns).filter(([, value]) => value !== undefined),
  );

  const { error } = await supabase.rpc("update_session_progress", {
    p_session_id: id,
    p_patch: patch,
  });
  if (error) throw error;
}

export async function updateSession(
  supabase: SupabaseClient,
  id: string,
  input: UpdateSessionInput,
): Promise<SessionRecord> {
  await patchSession(supabase, id, input);

  const { data, error } = await supabase
    .from("interview_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", id)
    .single();

  if (error) throw error;
  return rowToSession(data as SessionRow);
}

/** Every tag on the newest sessions, most used first. */
export async function listSessionTags(
  supabase: SupabaseClient,
): Promise<Array<{ tag: string; count: number }>> {
  const { data, error } = await supabase
    .from("interview_sessions")
    .select("tags")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;

  const counts = new Map<string, { tag: string; count: number }>();
  for (const row of (data ?? []) as Array<{ tags?: string[] | null }>) {
    for (const tag of row.tags ?? []) {
      const key = tag.toLocaleLowerCase();
      const entry = counts.get(key) ?? { tag, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag),
  );
}

/** Current tags for a set of sessions, keyed by id. */
export async function getSessionTags(
  supabase: SupabaseClient,
  ids: readonly string[],
): Promise<Map<string, string[]>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase
    .from("interview_sessions")
    .select("id, tags")
    .in("id", [...ids]);
  if (error) throw error;
  return new Map(
    ((data ?? []) as Array<{ id: string; tags?: string[] | null }>).map(
      (row) => [row.id, row.tags ?? []],
    ),
  );
}

/**
 * Add seconds the session page was open and on screen. Returns the new total,
 * or null when nothing was added.
 */
export async function recordSessionActivity(
  supabase: SupabaseClient,
  sessionId: string,
  seconds: number,
): Promise<number | null> {
  const { data, error } = await supabase.rpc("record_session_activity", {
    p_session_id: sessionId,
    p_seconds: seconds,
  });
  if (error) throw error;
  return typeof data === "number" ? data : null;
}

/**
 * The on-screen seconds recorded for a session, or null when there is no
 * reading. Read apart from the session row so a database without the column
 * loses only this.
 */
export async function getSessionActiveSeconds(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<number | null> {
  const { data, error } = await supabase
    .from("interview_sessions")
    .select("active_seconds")
    .eq("id", sessionId)
    .maybeSingle();
  if (error) {
    if (error.code === "42703") return null;
    throw error;
  }
  const value = (data as { active_seconds?: unknown } | null)?.active_seconds;
  return typeof value === "number" ? value : null;
}
