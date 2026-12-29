import {
  computeSessionStats,
  describeStatsWindow,
  formatPracticeMinutes,
} from "@/modules/progress/domain/session-stats";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { SectionHeader } from "@/shared/components/page-header";
import { StatTile } from "@/shared/components/stat-tile";
import { formatScore } from "@/shared/lib/format";

/** The headline numbers across the user's sessions. */
export function ProgressTiles({
  sessions,
  hasError,
}: {
  sessions: InterviewSessionSummary[];
  /** Shows the tiles as unknown, so a failed load does not read as no practice. */
  hasError: boolean;
}) {
  const stats = computeSessionStats(sessions);
  const tiles = [
    {
      label: "Sessions",
      value: String(stats.total),
      caption: `${stats.completed} scored`,
    },
    {
      label: "Average score",
      value: formatScore(stats.averageScore),
      caption:
        stats.bestScore === null
          ? "No scores yet"
          : `Best ${Math.round(stats.bestScore)}%`,
    },
    {
      label: "Practice time",
      value: formatPracticeMinutes(stats.totalMinutes),
      caption: describeStatsWindow(stats.total),
    },
    {
      label: "Voice / text",
      value: `${stats.voiceCount}/${stats.textCount}`,
      caption: "Sessions by mode",
    },
  ];

  return (
    <section className="space-y-4" data-tour="progress">
      <SectionHeader
        title="Your progress"
        link={{ label: "View analytics", href: "/dashboard/analytics" }}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(({ label, value, caption }) => (
          <StatTile
            key={label}
            label={label}
            value={hasError ? "—" : value}
            caption={hasError ? "Couldn't load" : caption}
          />
        ))}
      </div>
    </section>
  );
}
