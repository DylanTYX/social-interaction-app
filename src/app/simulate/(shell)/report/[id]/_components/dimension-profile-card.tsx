import {
  buildRadarAxes,
  DimensionRadar,
} from "@/modules/assessment/components/dimension-radar";
import type { ReportFigures } from "@/modules/reports/domain/session-report";
import { SectionCard } from "@/shared/components/section-card";

/** The round's marks by rubric dimension. */
export function DimensionProfileCard({
  figures: { analyses, technical },
}: {
  figures: ReportFigures;
}) {
  const axes = buildRadarAxes(analyses, technical);
  if (!axes) return null;

  return (
    <SectionCard
      title="Dimension profile"
      description={
        technical
          ? "Averaged across this round's scored answers, on the technical rubric."
          : "Averaged across this round's scored answers, on the STAR rubric."
      }
    >
      <DimensionRadar axes={axes} />
    </SectionCard>
  );
}
