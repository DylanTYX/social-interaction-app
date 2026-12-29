"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { suggestedBreakMinutes } from "@/modules/interview/domain/interview-progress";
import { saveInterviewLaunch } from "@/modules/interview/domain/interview-setup";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  getCurrentRound,
  getNextRoundLoop,
  type InterviewLoopConfig,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";
import { createDefaultResumeConfig } from "@/modules/sessions/domain/setup-config";
import { InlineError } from "@/shared/components/inline-error";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { readJson } from "@/shared/lib/fetch-json";
import { toUserMessage } from "@/shared/lib/user-facing-error";

interface NextRoundPayload {
  session: {
    id: string;
    practiceMode: "text" | "voice";
    scenarioValue: string;
    personaConfig: PersonaConfig;
  };
  launchMeta: SessionLaunchMeta;
}

/** Creates the next round's session, stores its launch, and opens it. */
function useStartNextRound(sessionId: string) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/next-round`, {
        method: "POST",
      });
      const { session, launchMeta } =
        await readJson<NextRoundPayload>(response);
      saveInterviewLaunch({
        scenarioValue: session.scenarioValue,
        customScenarioBrief: launchMeta.customScenarioBrief,
        streamResponses: launchMeta.streamResponses,
        liveCoachingEnabled: launchMeta.liveCoachingEnabled,
        personaConfig: session.personaConfig,
        personaLibraryId: launchMeta.personaLibraryId,
        practiceMode: session.practiceMode,
        interviewLoop: launchMeta.interviewLoop,
        voiceConfig: launchMeta.voiceConfig,
        jobDescription: launchMeta.jobDescription,
        resume: launchMeta.resume ?? createDefaultResumeConfig(),
        sessionId: session.id,
      });
      router.push(`/simulate/${session.practiceMode}?session=${session.id}`);
    } catch (err) {
      setError(toUserMessage(err, "Could not start the next round."));
    } finally {
      setStarting(false);
    }
  };

  return { start, starting, error };
}

/** Where this round sits in its loop, and the way on to the next one. */
export function LoopRoundCard({
  sessionId,
  loop,
  loopId,
}: {
  sessionId: string;
  loop: InterviewLoopConfig;
  loopId: string | null;
}) {
  const { start, starting, error } = useStartNextRound(sessionId);
  const round = getCurrentRound(loop);
  const nextLoop = getNextRoundLoop(loop);
  const nextRound = nextLoop ? getCurrentRound(nextLoop) : null;
  const breakMinutes = suggestedBreakMinutes(round.durationMinutes);

  return (
    <Card className="border-primary-border bg-primary-subtle">
      <CardHeader>
        <CardTitle className="text-lg">
          Round {loop.currentRoundIndex + 1} of {loop.rounds.length} complete
        </CardTitle>
        <CardDescription>
          {round.title} · {ROUND_TYPE_LABELS[round.type]}
        </CardDescription>
      </CardHeader>
      {nextRound ? (
        <>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-foreground/80">
              Next up: <strong>{nextRound.title}</strong>
              {breakMinutes > 0 && ` · suggested ${breakMinutes} min break`}
            </div>
            <Button onClick={() => void start()} disabled={starting}>
              {starting ? "Starting…" : "Start next round"}
            </Button>
            <p className="w-full text-xs text-muted-foreground">
              Your next interviewer will see a short summary of this round.
            </p>
            {error && <InlineError className="w-full">{error}</InlineError>}
          </CardContent>
          {loopId && (
            <CardContent>
              <Link
                href={`/simulate/loop/${loopId}`}
                className="text-sm font-medium text-primary hover:underline"
              >
                See how you are tracking across rounds so far →
              </Link>
            </CardContent>
          )}
        </>
      ) : (
        <CardContent className="space-y-3">
          <p className="text-sm text-foreground/80">
            All {loop.rounds.length} rounds complete.
          </p>
          {loopId && (
            <Button variant="outline" asChild>
              <Link href={`/simulate/loop/${loopId}`}>
                View the loop report
              </Link>
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}
