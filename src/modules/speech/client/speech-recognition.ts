import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

import type { TranscriptResult } from "./speech-service";

export interface StartListeningOptions {
  /** Names, acronyms and jargon to bias recognition toward. */
  phraseList?: string[];
}

/** Azure reports offset and duration in 100-nanosecond ticks. */
const TICKS_PER_SECOND = 10_000_000;

function describeMicrophoneError(error: string): string | null {
  if (error.includes("NotAllowedError")) {
    return "Microphone permission denied. Please allow access in browser settings.";
  }
  if (error.includes("NotFoundError")) {
    return "No microphone found. Please connect a microphone device.";
  }
  if (error.includes("NotReadableError")) {
    return "Microphone is in use. Close other apps using the microphone.";
  }
  return null;
}

function describeStartFailure(error: unknown): string {
  if (error instanceof DOMException) {
    return describeMicrophoneError(error.name) ?? "Speech service error";
  }
  return error instanceof Error
    ? `Speech service error: ${error.message}`
    : "Speech service error";
}

/** Continuous speech recognition from the default microphone. */
export class SpeechRecognition {
  private recognizer: SpeechSDK.SpeechRecognizer | null = null;
  private audioConfig: SpeechSDK.AudioConfig | null = null;

  async start(
    buildSpeechConfig: () => SpeechSDK.SpeechConfig,
    onTranscript: (result: TranscriptResult) => void,
    onError: (error: string) => void,
    options?: StartListeningOptions,
  ): Promise<void> {
    if (typeof window === "undefined" || typeof navigator === "undefined") {
      onError("Speech recognition requires browser environment.");
      return;
    }

    if (!navigator.mediaDevices) {
      onError(
        "Microphone not available. Ensure HTTPS is enabled, the browser supports mediaDevices, and OS permissions are granted.",
      );
      return;
    }

    // A recogniser left over from an earlier answer holds a websocket open.
    await this.dispose();

    try {
      this.audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();

      const speechConfig = buildSpeechConfig();
      speechConfig.speechRecognitionLanguage = "en-US";
      // Needed for the phrase timings behind words per minute and pauses.
      speechConfig.requestWordLevelTimestamps();
      speechConfig.outputFormat = SpeechSDK.OutputFormat.Detailed;

      const recognizer = new SpeechSDK.SpeechRecognizer(
        speechConfig,
        this.audioConfig,
      );
      this.recognizer = recognizer;

      const phraseList = options?.phraseList?.filter(Boolean) ?? [];
      if (phraseList.length > 0) {
        try {
          const grammar =
            SpeechSDK.PhraseListGrammar.fromRecognizer(recognizer);
          phraseList.forEach((phrase) => grammar.addPhrase(phrase));
        } catch (error) {
          console.warn("Failed to apply phrase list:", error);
        }
      }

      recognizer.recognizing = (_sender, event) => {
        onTranscript({ interim: event.result.text, final: "" });
      };

      recognizer.recognized = (_sender, event) => {
        // `NoMatch` is ignored: it only means the speaker paused.
        if (event.result.reason === SpeechSDK.ResultReason.RecognizedSpeech) {
          onTranscript({
            interim: "",
            final: event.result.text,
            offsetSeconds: event.result.offset / TICKS_PER_SECOND,
            durationSeconds: event.result.duration / TICKS_PER_SECOND,
          });
        } else if (event.result.reason === SpeechSDK.ResultReason.Canceled) {
          const cancellation = SpeechSDK.CancellationDetails.fromResult(
            event.result,
          );
          if (cancellation.reason === SpeechSDK.CancellationReason.Error) {
            onError(
              `Speech recognition error: ${cancellation.errorDetails || "unknown"}`,
            );
          }
        }
      };

      recognizer.canceled = (_sender, event) => {
        if (event.reason === SpeechSDK.CancellationReason.Error) {
          onError(
            `Speech recognition error: ${event.errorDetails || "unknown"}`,
          );
        }
      };

      recognizer.startContinuousRecognitionAsync(
        () => {},
        (error) => {
          onError(
            describeMicrophoneError(error ?? "") ??
              `Failed to start listening: ${error}`,
          );
        },
      );
    } catch (error) {
      onError(describeStartFailure(error));
    }
  }

  /** Gives up after `timeoutMs`, because the SDK may never call back. */
  async stop(timeoutMs: number): Promise<void> {
    const recognizer = this.recognizer;
    if (!recognizer) return;

    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(guard);
        resolve();
      };
      const guard = setTimeout(() => {
        console.warn(
          `Stopping recognition did not complete within ${timeoutMs}ms; continuing.`,
        );
        done();
      }, timeoutMs);
      try {
        recognizer.stopContinuousRecognitionAsync(done, (error) => {
          console.error("Error stopping recognition:", error);
          done();
        });
      } catch (error) {
        console.error("Error invoking stopContinuousRecognitionAsync:", error);
        done();
      }
    });
  }

  /** Stops recognition and releases the microphone. */
  async dispose(): Promise<void> {
    const { recognizer, audioConfig } = this;
    this.recognizer = null;
    this.audioConfig = null;

    if (recognizer) {
      await new Promise<void>((resolve) => {
        try {
          recognizer.stopContinuousRecognitionAsync(
            () => resolve(),
            () => resolve(),
          );
        } catch {
          resolve();
        }
      });

      try {
        recognizer.close();
      } catch (error) {
        console.warn("Error closing recognizer:", error);
      }
    }

    try {
      audioConfig?.close();
    } catch (error) {
      console.warn("Error closing recognizer audio config:", error);
    }
  }
}
