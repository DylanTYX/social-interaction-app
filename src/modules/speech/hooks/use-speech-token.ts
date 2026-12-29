"use client";

import { useCallback, useEffect, useState } from "react";

import {
  fetchSpeechToken,
  getSpeechService,
} from "@/modules/speech/client/speech-service";
import { toUserMessage } from "@/shared/lib/user-facing-error";

const MIN_RENEWAL_MS = 30_000;
/** Renew after this share of a token's life, so it never lapses mid-interview. */
const RENEWAL_POINT = 0.8;

/** Keeps the speech service supplied with a live token while `enabled`. */
export function useSpeechToken(enabled: boolean) {
  const [tokenStatus, setTokenStatus] = useState<
    "idle" | "fetching" | "ready" | "error"
  >("idle");
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retryToken = useCallback(() => setAttempt((count) => count + 1), []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let renewalTimer: ReturnType<typeof setTimeout> | undefined;

    // Marks the start of an async side effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTokenStatus("fetching");

    const mintToken = async () => {
      try {
        const { token, region, expiresInSeconds } = await fetchSpeechToken();
        if (cancelled) return;
        const lifetimeMs = expiresInSeconds * 1000;
        getSpeechService().initialize({
          authorizationToken: token,
          region,
          expiresAt: Date.now() + lifetimeMs,
        });
        setTokenStatus("ready");
        setTokenError(null);

        renewalTimer = setTimeout(
          () => void mintToken(),
          Math.max(MIN_RENEWAL_MS, lifetimeMs * RENEWAL_POINT),
        );
      } catch (error) {
        if (cancelled) return;
        setTokenError(
          toUserMessage(error, "The voice service didn't respond. Try again."),
        );
        setTokenStatus("error");
      }
    };

    void mintToken();

    return () => {
      cancelled = true;
      if (renewalTimer) clearTimeout(renewalTimer);
    };
  }, [enabled, attempt]);

  return { tokenStatus, tokenError, retryToken };
}
