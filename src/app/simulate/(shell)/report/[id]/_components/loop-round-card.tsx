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
        level: launchMeta.level,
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
      setError(toUserMessage(err, "Couldn't start the next round. Try again."));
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
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary-border bg-primary-subtle p-5 print:hidden">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
          {nextRound
            ? `Next: ${ROUND_TYPE_LABELS[nextRound.type]}`
            : "That was the last round"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Round {loop.currentRoundIndex + 1} of {loop.rounds.length} is done.
          {nextRound &&
            breakMinutes > 0 &&
            ` Take ${breakMinutes} minutes if you want a break.`}
        </p>
        {error && <InlineError className="mt-2">{error}</InlineError>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {loopId && (
          <Button variant="outline" asChild>
            <Link href={`/simulate/loop/${loopId}`}>See the whole day</Link>
          </Button>
        )}
        {nextRound && (
          <Button
            onClick={() => void start()}
            isPending={starting}
            pendingLabel="Starting…"
          >
            Start the next round
          </Button>
        )}
      </div>
    </section>
  );
}
