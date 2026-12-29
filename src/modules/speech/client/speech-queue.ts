import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

import { resolveKnownVoice } from "@/modules/speech/domain/speech-voices";

import {
  closePlayback,
  isAudible,
  openPlayback,
  type SpeechPlayback,
  waitForPlaybackEnd,
} from "./speech-playback";
import { buildProsodySsml, type ProsodyOptions } from "./ssml";

interface Utterance {
  text: string;
  voiceUri?: string;
  prosody?: ProsodyOptions;
}

interface PendingUtterance extends Utterance {
  resolve: () => void;
  reject: (error: Error) => void;
}

const SYNTHESIS_TIMEOUT_MS = 30_000;

/**
 * Speaks utterances in order. Each is synthesised as soon as the previous one
 * is ready, without waiting for playback, so there are no gaps between them.
 */
export class SpeechQueue {
  private pending: PendingUtterance[] = [];
  private speaking = false;
  private workerRunning = false;
  /** Resolves when the worker has finished synthesising, not playing. */
  private synthesisSettled: Promise<void> = Promise.resolve();
  private abortSynthesis: (() => void) | null = null;
  private playback: SpeechPlayback | null = null;

  constructor(
    private readonly buildSpeechConfig: () => SpeechSDK.SpeechConfig,
    private readonly onFailure: (message: string) => void,
  ) {}

  get isSpeaking(): boolean {
    return this.speaking || this.workerRunning;
  }

  get isAudible(): boolean {
    return this.playback !== null && isAudible(this.playback);
  }

  /** Resolves once the utterance is synthesised. */
  enqueue(utterance: Utterance): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.pending.push({ ...utterance, resolve, reject });
      this.startWorker();
    });
  }

  /** Resolves when every queued utterance has finished playing. */
  async waitForPlayback(): Promise<void> {
    while (this.workerRunning || this.pending.length > 0) {
      await this.synthesisSettled;
    }

    const playback = this.playback;
    if (!playback) {
      this.speaking = false;
      return;
    }

    try {
      await waitForPlaybackEnd(playback, {
        isAbandoned: () => this.playback !== playback,
        onFailure: this.onFailure,
      });
    } finally {
      // A newer playback may have replaced this one while it was finishing.
      if (this.playback === playback) {
        this.disposePlayback();
        this.speaking = false;
      }
    }
  }

  /** Silences current playback and drops everything queued. */
  stop(): void {
    for (const item of this.pending) {
      item.resolve();
    }
    this.pending = [];
    this.disposePlayback();
    this.speaking = false;
  }

  private startWorker(): void {
    if (this.workerRunning) return;
    this.workerRunning = true;
    this.speaking = true;

    this.synthesisSettled = this.synthesisePending().finally(() => {
      this.workerRunning = false;
      // Something may have been queued after the last check.
      if (this.pending.length > 0) this.startWorker();
    });
  }

  private async synthesisePending(): Promise<void> {
    let item = this.pending.shift();
    while (item) {
      try {
        await this.synthesise(item);
        item.resolve();
      } catch (error) {
        item.reject(error instanceof Error ? error : new Error(String(error)));
      }
      item = this.pending.shift();
    }
  }

  private playbackFor(voiceUri: string | undefined): SpeechPlayback {
    // Unknown names are replaced, because the name ends up inside the SSML.
    const voice = resolveKnownVoice(voiceUri);
    if (this.playback?.voice.uri === voice.uri) return this.playback;

    this.disposePlayback();
    this.playback = openPlayback(this.buildSpeechConfig(), voice);
    return this.playback;
  }

  private synthesise(item: Utterance): Promise<void> {
    const { synthesizer, voice } = this.playbackFor(item.voiceUri);
    const prosody: ProsodyOptions = {
      ratePercent: (item.prosody?.ratePercent ?? 0) + (voice.ratePercent ?? 0),
      pitchPercent: item.prosody?.pitchPercent ?? 0,
      style: item.prosody?.style,
    };
    const needsSsml = Boolean(
      prosody.ratePercent || prosody.pitchPercent || prosody.style,
    );

    return new Promise<void>((resolve, reject) => {
      const finish = (action: () => void) => {
        clearTimeout(timeout);
        if (this.abortSynthesis === abort) this.abortSynthesis = null;
        action();
      };
      const fail = (message: string) =>
        finish(() => reject(new Error(message)));

      const abort = () => finish(resolve);
      this.abortSynthesis = abort;

      // A dropped websocket can leave a request with no callback at all.
      const timeout = setTimeout(
        () => fail("Speech synthesis timed out"),
        SYNTHESIS_TIMEOUT_MS,
      );

      const onResult = (result: SpeechSDK.SpeechSynthesisResult) => {
        if (
          result.reason === SpeechSDK.ResultReason.SynthesizingAudioCompleted
        ) {
          finish(resolve);
        } else if (result.reason === SpeechSDK.ResultReason.Canceled) {
          const cancellation = SpeechSDK.CancellationDetails.fromResult(result);
          if (cancellation.reason === SpeechSDK.CancellationReason.Error) {
            fail(
              `Speech synthesis failed: ${cancellation.errorDetails || "unknown"}`,
            );
          } else {
            finish(resolve);
          }
        }
      };
      const onError = (error: string) =>
        fail(`Speech synthesis error: ${error}`);

      if (needsSsml) {
        const ssml = buildProsodySsml(item.text, voice, prosody);
        synthesizer.speakSsmlAsync(ssml, onResult, onError);
      } else {
        synthesizer.speakTextAsync(item.text, onResult, onError);
      }
    });
  }

  private disposePlayback(): void {
    // Closing a synthesizer drops its callbacks, so the request in flight has
    // to be settled first.
    this.abortSynthesis?.();
    this.abortSynthesis = null;

    if (!this.playback) return;
    const playback = this.playback;
    this.playback = null;
    closePlayback(playback);
  }
}
