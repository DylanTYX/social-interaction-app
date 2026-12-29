import { useState } from "react";

type MicrophoneStatus = "idle" | "checking" | "ready" | "failed";

const FAILURE_MESSAGES: Record<string, string> = {
  NotAllowedError:
    "The microphone is blocked. Allow it in your browser's address bar, or choose Type.",
  NotFoundError: "No microphone was found. Connect one, or choose Type.",
  NotReadableError:
    "Another app is using your microphone. Close it, or choose Type.",
};

function describeFailure(error: unknown): string {
  return (
    (error instanceof DOMException && FAILURE_MESSAGES[error.name]) ||
    "The microphone is not available. Try again, or choose Type."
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

  const reset = () => {
    setStatus("idle");
    setMessage(null);
  };

  const check = async (): Promise<boolean> => {
    // Missing on old browsers, and on any page not served over HTTPS.
    if (!navigator.mediaDevices?.getUserMedia) {
      return fail(
        "This browser cannot use the microphone here. Try a recent Chrome, Edge or Safari, or choose Type.",
      );
    }

    // Permission was already given on this visit.
    if (status === "ready") return true;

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

  return { status, message, check, reset };
}
