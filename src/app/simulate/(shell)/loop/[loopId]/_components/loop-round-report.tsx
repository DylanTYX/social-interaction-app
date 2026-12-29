import Link from "next/link";

import { RoundTag } from "@/modules/rounds/components/round-tag";
import { Figure } from "@/shared/components/figure";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { formatScore } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

import type { LoopRound } from "../_hooks/use-loop-report";

const STATUS_LABEL: Record<string, string> = {
  in_progress: "In progress",
  abandoned: "Abandoned",
};

function ThemeList({
  title,
  items,
  className,
}: {
  title: string;
  items: string[];
  className: string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={PANEL_LABEL}>{title}</h3>
      <ul className={cn("mt-1.5 space-y-1 text-sm", className)}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** One round of the loop: its score, and what kept coming up in it. */
export function LoopRoundReport({ round }: { round: LoopRound }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="text-lg">
              Round {round.roundIndex + 1}
              {round.title ? ` · ${round.title}` : ""}
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2 pt-1.5">
              {round.roundType && <RoundTag type={round.roundType} />}
              <Badge variant="outline">
                {round.practiceMode === "voice" ? "Voice" : "Text"}
              </Badge>
              {round.status !== "completed" && (
                <Badge
                  variant={
                    round.status === "in_progress" ? "warning" : "outline"
                  }
                >
                  {STATUS_LABEL[round.status] ?? round.status}
                </Badge>
              )}
            </CardDescription>
          </div>
          <div className="text-right">
            <Figure>{formatScore(round.averageScore)}</Figure>
            <p className="mt-1 text-xs text-muted-foreground">
              {round.turnCount} answer{round.turnCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {(round.strengths.length > 0 || round.gaps.length > 0) && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ThemeList
              title="Recurring strengths"
              items={round.strengths}
              className="text-success-emphasis"
            />
            <ThemeList
              title="Recurring gaps"
              items={round.gaps}
              className="text-warning-emphasis"
            />
          </div>
        )}
        <Link
          href={`/simulate/report/${round.sessionId}`}
          className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View full round report →
        </Link>
      </CardContent>
    </Card>
  );
}
