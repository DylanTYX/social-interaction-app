import type { DialLevel } from "@/modules/personas/domain/dials";
import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";

export interface InterviewSessionSummary {
  id: string;
  practiceMode: "text" | "voice";
  scenarioTitle: string | null;
  scenarioValue: string;
  personaName: string;
  status: "in_progress" | "completed" | "abandoned";
  /** Messages exchanged, not answers given. */
  turnCount: number;
  /** Answers that produced a score. */
  scoredTurnCount?: number | null;
  averageScore: number | null;
  durationMinutes: number | null;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  metrics?: Record<string, unknown> | null;
  /** Which competencies this session's questions touched. */
  competencyCoverage?: unknown;
  /** The setup it was launched with, including its round type. */
  launchMeta?: SessionLaunchMeta | null;
  personaConfig?: { challenge: DialLevel } | null;
  title?: string | null;
  tags?: string[];
  pinned?: boolean;
  notes?: string | null;
  archivedAt?: string | null;
}
