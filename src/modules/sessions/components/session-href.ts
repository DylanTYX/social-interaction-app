import type { InterviewSessionSummary } from "../domain/session-summary";

/** Where a session opens: back into the interview, or its report. */
export function sessionHref({
  id,
  status,
  practiceMode,
}: Pick<InterviewSessionSummary, "id" | "status" | "practiceMode">): string {
  if (status !== "in_progress") return `/simulate/report/${id}`;
  return practiceMode === "voice"
    ? `/simulate/voice?session=${id}`
    : `/simulate/chat?session=${id}`;
}
