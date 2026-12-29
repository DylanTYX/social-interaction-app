"use client";

import type { ReadonlyURLSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  loadInterviewLaunch,
  saveInterviewLaunch,
} from "@/modules/interview/domain/interview-setup";
import {
  type BootstrapState,
  EMPTY_BOOTSTRAP,
  launchToBootstrap,
  readResumedTranscript,
  type ResumePayload,
  sessionRowToLaunch,
} from "@/modules/interview/domain/session-bootstrap";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

export interface InterviewBootstrap extends BootstrapState {
  /** Load the session again after a failure, without reloading the page. */
  retry: () => void;
}

const redirectStatus = (practiceMode: PracticeMode) =>
  practiceMode === "voice" ? "redirect-voice" : "redirect-setup";

async function resumeSession(
  sessionId: string,
  searchParams: ReadonlyURLSearchParams,
  expectedMode: PracticeMode,
): Promise<Partial<BootstrapState>> {
  const response = await fetch(
    `/api/sessions/${encodeURIComponent(sessionId)}/resume`,
    { cache: "no-store" },
  );
  const payload = await readJson<ResumePayload>(response);

  const { launch, jobDescriptionMissing } = sessionRowToLaunch(
    payload.session,
    payload.launch,
    payload.jobDescription,
    payload.resume ?? null,
  );

  if (launch.practiceMode !== expectedMode) {
    return { status: redirectStatus(launch.practiceMode) };
  }

  saveInterviewLaunch(launch);
  return {
    ...launchToBootstrap(launch, searchParams, jobDescriptionMissing),
    resumed: readResumedTranscript(payload),
  };
}

/** Load the interview from `?session=`, or from the launch the wizard saved. */
export function useInterviewSessionBootstrap(
  searchParams: ReadonlyURLSearchParams,
  expectedMode: PracticeMode,
): InterviewBootstrap {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const [bootstrap, setBootstrap] = useState(EMPTY_BOOTSTRAP);

  useEffect(() => {
    let cancelled = false;

    const merge = (next: Partial<BootstrapState>) => {
      if (!cancelled) setBootstrap((current) => ({ ...current, ...next }));
    };

    const run = async () => {
      const sessionId = searchParams.get("session");

      if (sessionId) {
        try {
          merge(await resumeSession(sessionId, searchParams, expectedMode));
        } catch (error) {
          merge({
            ...EMPTY_BOOTSTRAP,
            status: "error",
            error: toUserMessage(error, GENERIC_ERROR_MESSAGE),
            sessionId,
          });
        }
        return;
      }

      const launch = loadInterviewLaunch();
      if (!launch) {
        merge({ status: "redirect-setup" });
      } else if (launch.practiceMode !== expectedMode) {
        merge({ status: redirectStatus(launch.practiceMode) });
      } else {
        merge(launchToBootstrap(launch, searchParams));
      }
    };

    queueMicrotask(() => {
      if (!cancelled) void run();
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams, expectedMode, attempt]);

  return { ...bootstrap, retry };
}
