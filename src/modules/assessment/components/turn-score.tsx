"use client";

import { CheckCircle2, CircleAlert, Quote } from "lucide-react";

import { SIGNAL_READINGS } from "@/modules/assessment/domain/report-insights";
import { sanitizeNotes } from "@/modules/assessment/domain/response-analyzer";
import type { BehavioralSignalType } from "@/modules/assessment/domain/text-metrics";
import { Badge } from "@/shared/components/ui/badge";

interface TurnFeedback {
  overallScore: number | null;
  strengths: string[];
  gaps: string[];
  /**
   * The evidence-gap phrases the interviewer detected in this answer, with a
   * plain-language reading of what each left unestablished.
   */
  languageNotes: { marker: string; reading: string }[];
}

const MAX_LANGUAGE_NOTES = 3;

/** Pull the display fields out of the stored analysis blob. */
export function toTurnFeedback(
  analysis: Record<string, unknown> | null | undefined,
  overallScore: number | null,
): TurnFeedback {
  const source = analysis ?? {};

  // Older rows carry no `languageSignals`.
  const languageNotes = (() => {
    const raw = source.languageSignals as
      { signals?: { type?: string; markers?: unknown[] }[] } | undefined;
    if (!Array.isArray(raw?.signals)) return [];
    const notes: { marker: string; reading: string }[] = [];
    for (const signal of raw.signals) {
      const reading =
        typeof signal?.type === "string" && signal.type in SIGNAL_READINGS
          ? SIGNAL_READINGS[signal.type as BehavioralSignalType]
          : null;
      const marker = Array.isArray(signal?.markers)
        ? signal.markers.find((m): m is string => typeof m === "string")
        : undefined;
      if (reading && marker) notes.push({ marker, reading });
      if (notes.length >= MAX_LANGUAGE_NOTES) break;
    }
    return notes;
  })();

  return {
    overallScore,
    strengths: sanitizeNotes(source.strengths),
    gaps: sanitizeNotes(source.gaps),
    languageNotes,
  };
}

/** Two bands, so a 2-point difference rarely changes the colour. */
function scoreTone(score: number): "success" | "warning" {
  return score >= 75 ? "success" : "warning";
}

/** The score and notes for one answer. */
export function TurnScore({ feedback }: { feedback: TurnFeedback }) {
  const { overallScore, strengths, gaps, languageNotes } = feedback;

  // Trivial answers are not scored.
  if (
    overallScore === null &&
    strengths.length === 0 &&
    gaps.length === 0 &&
    languageNotes.length === 0
  ) {
    return null;
  }

  return (
    <div className="mt-2 flex max-w-2xl flex-col gap-2">
      {overallScore !== null && (
        <div className="flex items-center gap-2">
          <Badge
            variant={scoreTone(overallScore)}
            className="font-semibold tabular-nums"
          >
            {Math.round(overallScore)}%
          </Badge>
          <span className="text-xs text-muted-foreground">this answer</span>
        </div>
      )}

      {(strengths.length > 0 ||
        gaps.length > 0 ||
        languageNotes.length > 0) && (
        <ul className="space-y-1 text-xs leading-relaxed">
          {strengths.map((note) => (
            <li key={note} className="flex gap-1.5 text-success-emphasis">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{note}</span>
            </li>
          ))}
          {gaps.map((note) => (
            <li key={note} className="flex gap-1.5 text-warning-emphasis">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{note}</span>
            </li>
          ))}
          {languageNotes.map((note) => (
            <li
              key={note.marker + note.reading}
              className="flex gap-1.5 text-muted-foreground"
            >
              <Quote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                &ldquo;{note.marker}&rdquo; — {note.reading}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
