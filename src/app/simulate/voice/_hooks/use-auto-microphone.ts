"use client";

import { STOP_LISTENING_TIMEOUT_MS } from "@/modules/speech/client/speech-service";
import type { useSpeechAnswer } from "@/modules/speech/hooks/use-speech-answer";
import { reportClientError } from "@/shared/lib/report-client-error";

import type { InterviewerVoice } from "./use-interviewer-voice";

const PLAYBACK_POLL_MS = 500;
const STOP_POLL_MS = 250;
/** How long to wait for the previous answer's stop to settle. */
const STOP_GRACE_MS = STOP_LISTENING_TIMEOUT_MS + 1_000;

/** Opens the microphone: on request, or once the interviewer has finished. */
export function useAutoMicrophone({
  speech,
  voice,
  canAutoStart,
  onStart,
}: {
  speech: ReturnType<typeof useSpeechAnswer>;
  voice: InterviewerVoice;
  canAutoStart: () => boolean;
  onStart: () => void;
}) {
  const start = async () => {
    if (speech.isBusy()) return;
    onStart();
    voice.stop();
    await speech.start();
  };

  const autoStart = async (stopPolls = 0) => {
    if (!canAutoStart()) return;

    // `start` cuts the interviewer off, which only the candidate may choose.
    if (voice.isAudiblyPlaying()) {
      setTimeout(() => void autoStart(stopPolls), PLAYBACK_POLL_MS);
      return;
    }

    if (speech.isStopping()) {
      if (stopPolls * STOP_POLL_MS < STOP_GRACE_MS) {
        setTimeout(() => void autoStart(stopPolls + 1), STOP_POLL_MS);
        return;
      }
      reportClientError(
        "voice-auto-start",
        new Error(
          "The previous answer's stop had not settled after the interviewer finished; the microphone was not opened automatically.",
        ),
      );
      speech.setRecordingError("Press Answer when you are ready.");
      return;
    }

    await start();
  };

  return { start, autoStart };
}
