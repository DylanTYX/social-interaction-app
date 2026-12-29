import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

import type { SpeechVoiceOption } from "@/modules/speech/domain/speech-voices";

/** One Azure synthesizer and the speaker element it plays through. */
export interface SpeechPlayback {
  synthesizer: SpeechSDK.SpeechSynthesizer;
  speakerDestination: SpeechSDK.SpeakerAudioDestination;
  audioConfig: SpeechSDK.AudioConfig;
  voice: SpeechVoiceOption;
}

const POLL_INTERVAL_MS = 500;
/** A paused element that never starts usually means autoplay is blocked. */
const BLOCKED_START_MS = 3_000;
const SLOW_START_MS = 8_000;
const STALLED_MS = 10_000;
/** Longer than any real reply; stops the wait from lasting forever. */
const MAX_PLAYBACK_MS = 300_000;

export function openPlayback(
  speechConfig: SpeechSDK.SpeechConfig,
  voice: SpeechVoiceOption,
): SpeechPlayback {
  speechConfig.speechSynthesisVoiceName = voice.uri;
  const speakerDestination = new SpeechSDK.SpeakerAudioDestination();
  const audioConfig =
    SpeechSDK.AudioConfig.fromSpeakerOutput(speakerDestination);
  const synthesizer = new SpeechSDK.SpeechSynthesizer(
    speechConfig,
    audioConfig,
  );
  return { synthesizer, speakerDestination, audioConfig, voice };
}

function audioElement(playback: SpeechPlayback): HTMLAudioElement | undefined {
  return playback.speakerDestination.internalAudio;
}

export function isAudible(playback: SpeechPlayback): boolean {
  const audio = audioElement(playback);
  return Boolean(
    audio && !audio.paused && !audio.ended && audio.currentTime > 0,
  );
}

/**
 * Resolves when everything already synthesised has finished playing. The
 * element's progress is polled because Azure's `onAudioEnd` does not always
 * fire.
 */
export function waitForPlaybackEnd(
  playback: SpeechPlayback,
  options: {
    /** True once playback was stopped by someone else. */
    isAbandoned: () => boolean;
    onFailure: (message: string) => void;
  },
): Promise<void> {
  const destination = playback.speakerDestination;

  return new Promise<void>((resolve) => {
    let hasStarted = false;
    let lastTime = -1;
    let lastProgressAtMs = Date.now();

    const checkProgress = () => {
      if (options.isAbandoned()) return finish();
      const audio = audioElement(playback);
      if (!audio) return;
      if (audio.ended) return finish();

      if (audio.currentTime > lastTime) {
        lastTime = audio.currentTime;
        if (audio.currentTime > 0) hasStarted = true;
        lastProgressAtMs = Date.now();
        return;
      }

      const stalledForMs = Date.now() - lastProgressAtMs;

      if (!hasStarted) {
        if (stalledForMs >= (audio.paused ? BLOCKED_START_MS : SLOW_START_MS)) {
          options.onFailure(
            "Audio playback did not start. The browser may be blocking autoplay.",
          );
          finish();
        }
        return;
      }

      if (stalledForMs >= STALLED_MS) {
        console.warn(
          `TTS playback stalled at ${lastTime.toFixed(1)}s and did not recover.`,
        );
        finish();
      }
    };

    const poll = setInterval(checkProgress, POLL_INTERVAL_MS);
    const ceiling = setTimeout(() => {
      console.warn("TTS playback wait hit the 5-minute absolute backstop.");
      finish();
    }, MAX_PLAYBACK_MS);

    const finish = () => {
      clearInterval(poll);
      clearTimeout(ceiling);
      resolve();
    };

    destination.onAudioEnd = finish;
    try {
      // `onAudioEnd` can only fire after the destination is closed.
      destination.close();
    } catch {
      finish();
    }
  });
}

function attempt(action: string, run: () => void): void {
  try {
    run();
  } catch (error) {
    console.warn(`Error ${action}:`, error);
  }
}

function ignoreErrors(run: () => void): void {
  try {
    run();
  } catch {
    // An <audio> element that is not ready can throw; the caller moves on.
  }
}

/** Closes the synthesizer and silences audio already buffered for playback. */
export function closePlayback(playback: SpeechPlayback): void {
  const { synthesizer, speakerDestination, audioConfig } = playback;

  ignoreErrors(() => speakerDestination.pause());

  attempt("silencing synthesizer audio element", () => {
    const audio = audioElement(playback);
    if (!audio) return;
    audio.muted = true;
    audio.pause();
    ignoreErrors(() => {
      audio.currentTime = 0;
    });
    audio.src = "";
    ignoreErrors(() => audio.load());
  });

  attempt("closing speaker destination", () => speakerDestination.close());
  attempt("closing synthesizer", () => synthesizer.close());
  attempt("closing synthesizer audio config", () => audioConfig.close());
}
