"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  appendUniqueTranscript,
  getSpeechService,
  type TranscriptResult,
} from "@/modules/speech/client/speech-service";
import { decideSilence } from "@/modules/speech/domain/silence-detection";
import {
  analyzeDelivery,
  type DeliveryMetrics,
  type PhraseTiming,
} from "@/modules/speech/domain/speech-metrics";
import { toUserMessage } from "@/shared/lib/user-facing-error";

import { useSpeechToken } from "./use-speech-token";

type StopReason = "manual" | "silence" | "timeout";

export interface SpeechAnswerCompletion {
  /** Empty when nothing was said. */
  transcript: string;
  /** Null when there was no speech to measure. */
  delivery: DeliveryMetrics | null;
  reason: StopReason;
}

/** When the answer will end itself, and what will happen then. */
export interface SilenceDeadline {
  atMs: number;
  pending: "submit" | "prompt";
}

/** Captures one spoken answer: token, microphone, transcript and delivery. */
export function useSpeechAnswer({
  enabled = true,
  timeLimitSeconds,
  phraseList,
  onComplete,
}: {
  /** Holds back the speech token until the caller is ready. */
  enabled?: boolean;
  timeLimitSeconds: number;
  /** Terms to bias recognition towards. */
  phraseList?: string[];
  /** Called once per recording, including a silent one. */
  onComplete: (completion: SpeechAnswerCompletion) => void | Promise<void>;
}) {
  const speechServiceRef = useRef(getSpeechService());

  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [silenceDeadline, setSilenceDeadline] =
    useState<SilenceDeadline | null>(null);
  const [answerDeadlineMs, setAnswerDeadlineMs] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const transcriptBufferRef = useRef("");
  // Mirrors `interimTranscript` for the timeout and the silence watch, whose
  // closures were captured when recording started.
  const interimTranscriptRef = useRef("");
  const phraseTimingsRef = useRef<PhraseTiming[]>([]);
  /** Where the next phrase starts, after a pause restarted the recognizer. */
  const offsetBaseRef = useRef(0);
  const isPausedRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isStoppingRef = useRef(false);
  const isMountedRef = useRef(true);
  const recordingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const silencePollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const lastSpeechAtRef = useRef<number | null>(null);
  const hasSpokenRef = useRef(false);
  const turnStartedAtRef = useRef<number | null>(null);

  // Read through refs so a recording always uses the caller's latest values.
  const onCompleteRef = useRef(onComplete);
  const phraseListRef = useRef(phraseList);
  const timeLimitRef = useRef(timeLimitSeconds);
  useEffect(() => {
    onCompleteRef.current = onComplete;
    phraseListRef.current = phraseList;
    timeLimitRef.current = timeLimitSeconds;
  });

  const token = useSpeechToken(enabled);

  const clearResponseTimeout = useCallback(() => {
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
      recordingTimeoutRef.current = null;
    }
  }, []);

  const stopSilenceWatch = useCallback(() => {
    if (silencePollRef.current) {
      clearInterval(silencePollRef.current);
      silencePollRef.current = null;
    }
    setSilenceDeadline(null);
  }, []);

  const markStopped = useCallback(() => {
    isRecordingRef.current = false;
    setIsRecording(false);
    setAnswerDeadlineMs(null);
    stopSilenceWatch();
    clearResponseTimeout();
  }, [clearResponseTimeout, stopSilenceWatch]);

  const clearTranscript = useCallback(() => {
    transcriptBufferRef.current = "";
    interimTranscriptRef.current = "";
    phraseTimingsRef.current = [];
    offsetBaseRef.current = 0;
    isPausedRef.current = false;
    setIsPaused(false);
    setFinalTranscript("");
    setInterimTranscript("");
  }, []);

  /** The only path out of recording. */
  const finish = useCallback(
    async (reason: StopReason | "discard" | "pause") => {
      if (isStoppingRef.current) return;
      isStoppingRef.current = true;

      try {
        await speechServiceRef.current.stopListening();

        if (!isMountedRef.current) return;

        markStopped();

        const combined = appendUniqueTranscript(
          transcriptBufferRef.current,
          interimTranscriptRef.current,
        );
        const timings = phraseTimingsRef.current;

        if (reason === "pause") {
          const last = timings.at(-1);
          offsetBaseRef.current = last
            ? last.offsetSeconds + last.durationSeconds
            : 0;
          transcriptBufferRef.current = combined;
          interimTranscriptRef.current = "";
          isPausedRef.current = true;
          setFinalTranscript(combined);
          setInterimTranscript("");
          setIsPaused(true);
          return;
        }

        clearTranscript();

        if (reason === "discard") {
          setRecordingError(null);
          return;
        }

        // Cleared before the completion runs, because the caller may start the
        // next recording from inside it.
        isStoppingRef.current = false;

        await onCompleteRef.current({
          transcript: combined,
          delivery: combined ? analyzeDelivery(combined, timings) : null,
          reason,
        });
      } catch (error) {
        if (isMountedRef.current) {
          setRecordingError(
            toUserMessage(error, "Couldn't stop the recording. Try again."),
          );
        }
      } finally {
        isStoppingRef.current = false;
      }
    },
    [clearTranscript, markStopped],
  );

  /** Ends the answer when the candidate goes quiet. */
  const startSilenceWatch = useCallback(() => {
    stopSilenceWatch();

    silencePollRef.current = setInterval(() => {
      if (!isRecordingRef.current || isStoppingRef.current) return;

      const decision = decideSilence({
        nowMs: Date.now(),
        lastSpeechAtMs: lastSpeechAtRef.current,
        hasSpoken: hasSpokenRef.current,
        turnStartedAtMs: turnStartedAtRef.current,
      });

      if (decision.kind === "submit") {
        stopSilenceWatch();
        void finish("silence");
        return;
      }

      // Nothing was said at all, which the caller handles as a timeout.
      if (decision.kind === "prompt") {
        stopSilenceWatch();
        void finish("timeout");
        return;
      }

      // Written only when the deadline moves, so a tick costs no render.
      const next =
        decision.kind === "warning"
          ? { atMs: decision.deadlineAtMs, pending: decision.pending }
          : null;
      setSilenceDeadline((prev) =>
        prev?.atMs === next?.atMs && prev?.pending === next?.pending
          ? prev
          : next,
      );
    }, 250);
  }, [finish, stopSilenceWatch]);

  const start = useCallback(async () => {
    const speechService = speechServiceRef.current;

    if (isRecordingRef.current || isStoppingRef.current) return;

    if (!speechService.isInitialized()) {
      setRecordingError(
        "Your microphone session expired. Tap the microphone to reconnect.",
      );
      return;
    }

    // So the microphone does not record the interviewer's voice.
    if (speechService.isSpeaking()) {
      await speechService.stopSpeaking();
    }

    try {
      setRecordingError(null);
      if (isPausedRef.current) {
        isPausedRef.current = false;
        setIsPaused(false);
      } else {
        clearTranscript();
      }
      isStoppingRef.current = false;
      lastSpeechAtRef.current = null;
      hasSpokenRef.current = false;
      turnStartedAtRef.current = Date.now();
      setSilenceDeadline(null);
      isRecordingRef.current = true;
      setIsRecording(true);
      clearResponseTimeout();

      await speechService.startListening(
        (result: TranscriptResult) => {
          if (!isMountedRef.current) return;

          if (result.final?.trim() || result.interim?.trim()) {
            lastSpeechAtRef.current = Date.now();
            hasSpokenRef.current = true;
          }

          if (result.final) {
            const finalText = result.final.trim();

            if (finalText) {
              transcriptBufferRef.current = appendUniqueTranscript(
                transcriptBufferRef.current,
                finalText,
              );
              setFinalTranscript(transcriptBufferRef.current);

              if (
                typeof result.offsetSeconds === "number" &&
                typeof result.durationSeconds === "number"
              ) {
                phraseTimingsRef.current.push({
                  text: finalText,
                  offsetSeconds: offsetBaseRef.current + result.offsetSeconds,
                  durationSeconds: result.durationSeconds,
                });
              }
            }

            interimTranscriptRef.current = "";
            setInterimTranscript("");
          } else if (result.interim) {
            interimTranscriptRef.current = result.interim;
            setInterimTranscript(result.interim);
          }
        },
        (errorMsg: string) => {
          if (!isMountedRef.current) return;

          setRecordingError(errorMsg);
          markStopped();
        },
        {
          // Personas saved by older versions can lack a field.
          phraseList: (phraseListRef.current ?? []).filter((term) =>
            term?.trim(),
          ),
        },
      );

      if (!isRecordingRef.current) return;

      // Armed only once the recognizer is up.
      const limitMs = timeLimitRef.current * 1000;
      setAnswerDeadlineMs(Date.now() + limitMs);
      recordingTimeoutRef.current = setTimeout(
        () => void finish("timeout"),
        limitMs,
      );

      startSilenceWatch();
    } catch (err) {
      if (!isMountedRef.current) return;
      setRecordingError(toUserMessage(err, "Recording failed."));
      markStopped();
    }
  }, [
    clearResponseTimeout,
    clearTranscript,
    finish,
    markStopped,
    startSilenceWatch,
  ]);

  const stop = useCallback(() => finish("manual"), [finish]);

  /** Close the microphone but keep the words, for `start` to add to. */
  const pause = useCallback(async () => {
    if (isRecordingRef.current) await finish("pause");
  }, [finish]);

  /** Close the microphone and throw the transcript away. */
  const discard = useCallback(async () => {
    stopSilenceWatch();
    setAnswerDeadlineMs(null);
    clearResponseTimeout();

    if (isRecordingRef.current) {
      await finish("discard");
      return;
    }

    clearTranscript();
    setRecordingError(null);
  }, [clearResponseTimeout, clearTranscript, finish, stopSilenceWatch]);

  useEffect(() => {
    isMountedRef.current = true;
    const speechService = speechServiceRef.current;

    const handleBeforeUnload = () => {
      try {
        speechService.cleanup();
      } catch {
        // ignore
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener("beforeunload", handleBeforeUnload);

      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
        recordingTimeoutRef.current = null;
      }
      if (silencePollRef.current) {
        clearInterval(silencePollRef.current);
        silencePollRef.current = null;
      }

      try {
        speechService.cleanup();
      } catch (cleanupError) {
        console.warn("Speech service cleanup error:", cleanupError);
      }

      // Browser-native speech outlives the page unless it is cancelled.
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  /** True while recording or mid-stop, when `start` is a no-op. */
  const isBusy = useCallback(
    () => isRecordingRef.current || isStoppingRef.current,
    [],
  );
  const isStopping = useCallback(() => isStoppingRef.current, []);

  return {
    ...token,
    isRecording,
    isPaused,
    interimTranscript,
    finalTranscript,
    recordingError,
    setRecordingError,
    silenceDeadline,
    answerDeadlineMs,
    start,
    stop,
    pause,
    discard,
    isBusy,
    isStopping,
  };
}
