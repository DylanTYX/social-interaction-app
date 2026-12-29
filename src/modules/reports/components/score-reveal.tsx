"use client";

import { type ReactNode, useEffect, useState } from "react";

import { Figure } from "@/shared/components/figure";
import { SectionCard } from "@/shared/components/section-card";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Slider } from "@/shared/components/ui/slider";

const STORAGE_PREFIX = "convotrainer.calibration.";
const SKIPPED = "skipped";

type Prediction = { kind: "guessed"; guess: number } | { kind: "skipped" };

function readStored(key: string): Prediction | null {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === SKIPPED) return { kind: "skipped" };
    const guess = stored === null ? Number.NaN : Number.parseInt(stored, 10);
    return Number.isFinite(guess) ? { kind: "guessed", guess } : null;
  } catch {
    // Storage blocked: do not ask again on every visit.
    return { kind: "skipped" };
  }
}

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the reveal still happens, it is just not remembered.
  }
}

/** Asks for a predicted score before showing the real one, once per session. */
export function ScoreReveal({
  sessionId,
  actualScore,
  children,
}: {
  sessionId: string;
  /** Null when nothing was scored, so there is nothing to predict. */
  actualScore: number | null;
  children: (prediction: Prediction | null, justRevealed: boolean) => ReactNode;
}) {
  const key = `${STORAGE_PREFIX}${sessionId}`;
  const [phase, setPhase] = useState<"reading" | "asking" | "shown">("reading");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [guess, setGuess] = useState(70);
  const [justRevealed, setJustRevealed] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readStored(key);
      setPrediction(stored);
      setPhase(stored ? "shown" : "asking");
    }, 0);
    return () => window.clearTimeout(id);
  }, [key]);

  if (actualScore === null) return <>{children(null, false)}</>;

  if (phase === "reading") {
    return <Skeleton className="h-44 rounded-xl" aria-hidden />;
  }

  if (phase === "asking") {
    const finish = (next: Prediction) => {
      store(key, next.kind === "guessed" ? String(next.guess) : SKIPPED);
      setPrediction(next);
      setJustRevealed(true);
      setPhase("shown");
    };

    return (
      <SectionCard
        title="Before you see your score"
        description="How do you think that went? Predict your overall score first — noticing the gap between how an interview felt and how it actually went is a skill real interviews reward."
        contentClassName="space-y-5"
      >
        <div>
          <div className="flex items-end justify-between">
            <span className="text-sm text-muted-foreground">
              Your prediction
            </span>
            <Figure as="span" size="4xl">
              {guess}%
            </Figure>
          </div>
          <Slider
            value={[guess]}
            onValueChange={([next]) => setGuess(next)}
            className="mt-3"
            thumbProps={{
              "aria-label": "Your predicted score",
              "aria-valuetext": `${guess} percent`,
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => finish({ kind: "guessed", guess })}>
            Reveal my score
          </Button>
          <Button variant="ghost" onClick={() => finish({ kind: "skipped" })}>
            Skip and show scores
          </Button>
        </div>
      </SectionCard>
    );
  }

  return <>{children(prediction, justRevealed)}</>;
}
