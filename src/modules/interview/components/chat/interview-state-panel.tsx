import type { InterviewStrategy } from "@/modules/assessment/domain/response-analyzer";
import {
  getStageGuidance,
  getStageLabel,
} from "@/modules/interview/domain/interview-stage-labels";
import type { InterviewTurnState } from "@/modules/interview/hooks/use-interview-turn-state";
import { PANEL_LABEL } from "@/shared/components/page-header";

const STRATEGY_LABELS: Record<InterviewStrategy, string> = {
  CLARIFY_SITUATION: "Asking for the missing context",
  DRILL_SPECIFICITY: "Pressing for specifics",
  CHALLENGE_OWNERSHIP: "Testing personal ownership",
  EXPLORE_RESULT: "Probing the outcome",
  ACKNOWLEDGE_STRENGTH: "Raising the bar",
  PROBE_ACTION: "Going deeper on the actions",
  ASSESS_THINKING: "Asking them to think aloud",
  PIVOT_TOPIC: "Changing subject",
  HYPOTHETICAL_TWIST: "Twisting the scenario",
};

const percent = (value: number | null) =>
  value === null ? null : Math.round(Math.max(0, Math.min(100, value)));

type Measure = {
  label: string;
  value: number | string | null;
  unit?: string;
  caption: string;
};

/** The interview engine's own view of the session. */
export function InterviewStatePanel({ turn }: { turn: InterviewTurnState }) {
  const { metrics, lastStrategy } = turn;
  const measures: Measure[] = [
    {
      label: "Scored answers",
      value: turn.sessionState.turnCount,
      caption: "Trivial replies are not counted.",
    },
    {
      label: "Adaptive follow-ups",
      value: turn.sessionState.followupCount,
      caption: "Questions chosen from your answer rather than a script.",
    },
    {
      label: "Decision confidence",
      value: percent(turn.lastConfidence),
      unit: "%",
      caption:
        "How settled the engine was on this move, from the answer's score, its vagueness and the persona's strictness and warmth.",
    },
    {
      label: "Assertiveness",
      // The analyzer rates assertiveness 0-10.
      value: percent(metrics ? metrics.averageConfidenceScore * 10 : null),
      unit: "%",
      caption:
        "How assertively you have been answering. Not part of your score.",
    },
  ];

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className={PANEL_LABEL}>Where this interview is</h3>
          <p className="text-xs text-muted-foreground">
            {getStageLabel(turn.stage)}
          </p>
        </div>
        <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">
          {getStageGuidance(turn.stage, metrics, turn.lastFollowupPrompt)}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-muted lg:grid-cols-4">
          {measures.map((measure) => (
            <div key={measure.label} className="bg-card p-4">
              <dt className="text-xs text-muted-foreground">{measure.label}</dt>
              <dd className="mt-2 font-display text-2xl leading-none font-bold tracking-tight text-navy tabular-nums">
                {measure.value === null ? (
                  <span className="text-muted-foreground/70">&mdash;</span>
                ) : (
                  <>
                    {measure.value}
                    {measure.unit && (
                      <span className="ml-0.5 font-sans text-xs font-medium tracking-normal text-muted-foreground">
                        {measure.unit}
                      </span>
                    )}
                  </>
                )}
              </dd>
              <dd className="mt-2 text-xs leading-snug text-muted-foreground">
                {measure.value === null ? "Not measured yet." : measure.caption}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className={PANEL_LABEL}>The move it chose last</h3>
          <p className="text-xs text-muted-foreground">
            Never shown to the interviewer as text
          </p>
        </div>

        {lastStrategy ? (
          <div className="mt-3 rounded-xl border border-border bg-card p-4">
            <p className="font-display text-lg font-semibold tracking-tight text-foreground">
              {STRATEGY_LABELS[lastStrategy]}
            </p>
            {turn.lastDecisionReason && (
              <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">
                {turn.lastDecisionReason}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
            The first answer has not been scored yet, so no move has been
            chosen. Until then the interviewer follows the round&rsquo;s own
            playbook.
          </p>
        )}
      </section>
    </div>
  );
}
