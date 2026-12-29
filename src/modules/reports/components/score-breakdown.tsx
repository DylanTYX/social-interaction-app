import { CriterionList } from "@/modules/assessment/components/criterion-list";
import type { ReportFigures } from "@/modules/reports/domain/session-report";
import { SectionHeader } from "@/shared/components/page-header";

/** The parts the score is the average of. */
export function ScoreBreakdown({
  criteria,
  focus,
}: Pick<ReportFigures, "criteria" | "focus">) {
  if (criteria.length === 0) return null;
  return (
    <section className="space-y-3">
      <SectionHeader title="What the score is made of" />
      <CriterionList
        criteria={criteria.map(({ key, label, average, description }) => ({
          key,
          label,
          average,
          note: description,
        }))}
        weakestKey={focus?.criterion.key}
      />
    </section>
  );
}
