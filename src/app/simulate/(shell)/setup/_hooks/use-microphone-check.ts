import { useState } from "react";

import type { MicrophoneStatus } from "@/modules/interview/components/setup/setup-summary";

const FAILURE_MESSAGES: Record<string, string> = {
  NotAllowedError:
    "Permission denied. Click the lock icon in your browser address bar to allow microphone access, then try again.",
  NotFoundError:
    "No microphone device was detected. Connect or select a microphone, then try again.",
  NotReadableError:
    "Your microphone is currently in use by another application.",
};

function describeFailure(error: unknown): string {
  return (
    (error instanceof DOMException && FAILURE_MESSAGES[error.name]) ||
    "Microphone access was denied or unavailable."
  );
}

/** Asks for the microphone and releases it straight away. */
export function useMicrophoneCheck() {
  const [status, setStatus] = useState<MicrophoneStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const fail = (reason: string) => {
    setStatus("failed");
    setMessage(reason);
    return false;
  };

  const check = async (): Promise<boolean> => {
    // Missing on old browsers, and on any page not served over HTTPS.
    if (!navigator.mediaDevices?.getUserMedia) {
      return fail(
        "Your browser does not expose microphone APIs. Try a recent Chrome, Edge, or Safari over HTTPS.",
      );
    }

    setStatus("checking");
    setMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      stream.getTracks().forEach((track) => track.stop());
      setStatus("ready");
      return true;
    } catch (error) {
      return fail(describeFailure(error));
    }
  };

  return { status, message, check };
}
