import { PANEL_LABEL } from "@/shared/components/page-header";
import { cn } from "@/shared/lib/utils";

/** A coding problem, written down. */
export function ProblemCard({
  problem,
  className,
}: {
  problem: string;
  className?: string;
}) {
  return (
    <section
      aria-label="Problem"
      className={cn(
        "rounded-lg border border-border bg-muted/50 px-3.5 py-3",
        className,
      )}
    >
      <h3 className={cn(PANEL_LABEL, "mb-1.5")}>Problem</h3>
      <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
        {problem || "…"}
      </p>
    </section>
  );
}
