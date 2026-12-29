"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";

import type { BootstrapState } from "@/modules/interview/domain/session-bootstrap";
import { resolveVoiceForPersona } from "@/modules/personas/domain/persona-voice";
import {
  extractSpeakableOutsideCode,
  getSpeechService,
} from "@/modules/speech/client/speech-service";
import {
  paceToRatePercent,
  voiceStyleFor,
} from "@/modules/speech/domain/speech-voices";
import { reportClientError } from "@/shared/lib/report-client-error";

/** Buffered once speech has started, so a reply is not read in fragments. */
const MIN_CHARS_PER_UTTERANCE = 48;

/** Reads the interviewer's messages aloud and tracks whether they were heard. */
export function useInterviewerVoice({
  bootstrap: { status, personaConfig, voiceConfig },
  isMountedRef,
  onUnheard,
}: {
  bootstrap: BootstrapState;
  isMountedRef: RefObject<boolean>;
  /** Must be stable. Called when audio fails, so the words can be shown. */
  onUnheard: () => void;
}) {
  const { nationality, voiceGender, pace, warmth } = personaConfig;
  const { accentsEnabled, ttsEnabled } = voiceConfig;
  const { uri: voiceUri } = useMemo(
    () => resolveVoiceForPersona({ nationality, voiceGender, accentsEnabled }),
    [nationality, voiceGender, accentsEnabled],
  );
  const prosody = {
    ratePercent: paceToRatePercent(pace),
    style: voiceStyleFor(voiceUri, warmth) ?? undefined,
  };

  const serviceRef = useRef(getSpeechService());
  const ttsEnabledRef = useRef(ttsEnabled);
  /**
   * Playback failures are reported out of band while the speak promise still
   * resolves, so this is the only record of one. Reset before each message.
   */
  const playbackFailedRef = useRef(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioIssue, setAudioIssue] = useState<"blocked" | "failed" | null>(
    null,
  );
  /** A message that was not heard, kept so a tap can replay it. */
  const [unheardMessage, setUnheardMessage] = useState<string | null>(null);

  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  useEffect(() => {
    if (status !== "ready") return;

    const service = serviceRef.current;
    let cancelled = false;

    service.onPlaybackError((message) => {
      playbackFailedRef.current = true;
      reportClientError("voice-tts", new Error(message));
      if (cancelled) return;
      setAudioIssue(
        message.toLowerCase().includes("autoplay") ? "blocked" : "failed",
      );
      onUnheard();
    });

    return () => {
      cancelled = true;
      service.onPlaybackError(null);
    };
  }, [status, onUnheard]);

  /** Speak a whole message. Resolves to false when it was not heard. */
  const speak = async (message: string): Promise<boolean> => {
    // Switched off by choice is not a failure; the interview runs in text.
    if (!ttsEnabledRef.current) return true;

    const service = serviceRef.current;
    const { sentences } = extractSpeakableOutsideCode(message, { flush: true });
    if (sentences.length === 0) return true;

    playbackFailedRef.current = false;
    setAudioIssue(null);
    setIsSpeaking(true);
    try {
      // Queued together rather than awaited in turn, so the next sentence is
      // synthesized while this one plays.
      const settled = await Promise.allSettled(
        sentences.map((sentence) =>
          service.speakQueued(sentence, voiceUri, prosody),
        ),
      );
      await service.waitForQueuedPlayback();

      const rejected = settled.find((result) => result.status === "rejected");
      if (rejected) {
        console.warn("TTS synthesis failed:", rejected.reason);
        return false;
      }
      return !playbackFailedRef.current;
    } catch (error) {
      console.warn("TTS failed:", error);
      return false;
    } finally {
      if (isMountedRef.current) setIsSpeaking(false);
    }
  };

  const stop = () => {
    void serviceRef.current.stopSpeaking();
    setIsSpeaking(false);
  };

  /** Speak a reply sentence by sentence while it is still streaming in. */
  const beginReply = () => {
    const service = serviceRef.current;
    const enabled = ttsEnabledRef.current;
    let streamed = "";
    let unspoken = "";
    let started = false;

    playbackFailedRef.current = false;
    setAudioIssue(null);

    const speakReady = (flush: boolean) => {
      if (!enabled) return;
      const { sentences, rest } = extractSpeakableOutsideCode(unspoken, {
        flush,
        minChars: started ? MIN_CHARS_PER_UTTERANCE : 0,
      });
      unspoken = rest;
      for (const sentence of sentences) {
        if (!started) {
          started = true;
          setIsSpeaking(true);
        }
        service
          .speakQueued(sentence, voiceUri, prosody)
          .catch((error: unknown) => {
            console.warn("TTS synthesis failed:", error);
            playbackFailedRef.current = true;
            if (isMountedRef.current) {
              setAudioIssue("failed");
              onUnheard();
            }
          });
      }
    };

    return {
      addChunk: (chunk: string) => {
        streamed += chunk;
        unspoken += chunk;
        speakReady(false);
      },
      /** After a broken stream: speak only what has not been voiced yet. */
      replaceWith: async (finalText: string) => {
        const voiced = streamed.slice(0, streamed.length - unspoken.length);
        if (voiced && finalText.startsWith(voiced)) {
          unspoken = finalText.slice(voiced.length);
          return;
        }
        if (voiced) {
          await service.stopSpeaking();
          started = false;
        }
        unspoken = finalText;
      },
      /** Speak the remainder. Returns whether any of the reply was spoken. */
      finish: () => {
        speakReady(true);
        return started;
      },
    };
  };

  /** Resolves once queued audio has played out, to whether it was heard. */
  const waitUntilSpoken = async (): Promise<boolean> => {
    await serviceRef.current.waitForQueuedPlayback().catch(() => undefined);
    if (isMountedRef.current) setIsSpeaking(false);
    return !playbackFailedRef.current;
  };

  return {
    isSpeaking,
    audioIssue,
    unheardMessage,
    setUnheardMessage,
    speak,
    stop,
    beginReply,
    waitUntilSpoken,
    clearIssue: () => setAudioIssue(null),
    markSilent: () => setIsSpeaking(false),
    isAudiblyPlaying: () => serviceRef.current.isAudiblyPlaying(),
  };
}

export type InterviewerVoice = ReturnType<typeof useInterviewerVoice>;
