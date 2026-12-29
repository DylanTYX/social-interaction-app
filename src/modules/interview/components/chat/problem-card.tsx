import { PANEL_LABEL } from "@/shared/components/page-header";
import { cn } from "@/shared/lib/utils";

/** The statement, then any worked examples, which line up in a fixed width. */
function splitExamples(problem: string): [statement: string, examples: string] {
  const start = problem.search(/^Examples?\b/m);
  if (start <= 0) return [problem, ""];
  return [problem.slice(0, start).trim(), problem.slice(start).trim()];
}

/** A coding problem, written down. */
export function ProblemCard({
  problem,
  className,
}: {
  problem: string;
  className?: string;
}) {
  const [statement, examples] = splitExamples(problem);
  return (
    <section aria-label="Problem" className={cn("space-y-3", className)}>
      <h3 className={PANEL_LABEL}>Problem</h3>
      <p className="text-base leading-relaxed whitespace-pre-wrap text-foreground">
        {statement || "…"}
      </p>
      {examples && (
        <pre className="overflow-x-auto rounded-lg bg-secondary px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
          {examples}
        </pre>
      )}
    </section>
  );
}
