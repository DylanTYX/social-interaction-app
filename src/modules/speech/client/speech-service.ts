import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

import { apiErrorFrom } from "@/shared/lib/fetch-json";
import { fetchWithRetry } from "@/shared/lib/fetch-retry";

import { SpeechQueue } from "./speech-queue";
import {
  SpeechRecognition,
  type StartListeningOptions,
} from "./speech-recognition";
import type { ProsodyOptions } from "./ssml";

export interface TranscriptResult {
  interim: string;
  final: string;
  /** Start of the recognised phrase, in seconds from the start of listening. */
  offsetSeconds?: number;
  durationSeconds?: number;
}

interface SpeechServiceConfig {
  /** Short-lived token issued by Azure. */
  authorizationToken: string;
  region: string;
  /** Milliseconds since the epoch. */
  expiresAt: number;
}

/** How long `stopListening` waits for the SDK before moving on. */
export const STOP_LISTENING_TIMEOUT_MS = 3_000;

/**
 * Splits off the complete sentences of a growing text buffer. Sentences shorter
 * than `minChars` are joined to the next one, which sounds less choppy.
 */
export function extractSpeakableSentences(
  buffer: string,
  options?: { flush?: boolean; minChars?: number },
): { sentences: string[]; rest: string } {
  const minChars = options?.minChars ?? 24;
  const sentences: string[] = [];
  let working = buffer;

  // Sentence-ending punctuation, or a blank line.
  const boundary = /^[\s\S]*?[.!?…](?=\s|$)|^[\s\S]*?\n\n/;
  while (true) {
    const match = working.match(boundary);
    if (!match) break;
    const chunk = match[0];
    const remainder = working.slice(chunk.length);
    if (chunk.trim().length < minChars && remainder.trim().length > 0) {
      const nextMatch = remainder.match(boundary);
      if (nextMatch) {
        sentences.push((chunk + nextMatch[0]).trim());
        working = remainder.slice(nextMatch[0].length);
        continue;
      }
      break;
    }
    sentences.push(chunk.trim());
    working = remainder;
  }

  if (options?.flush) {
    const tail = working.trim();
    if (tail.length > 0) {
      sentences.push(tail);
      working = "";
    }
  }

  return { sentences: sentences.filter(Boolean), rest: working };
}

/** `extractSpeakableSentences`, but never speaks fenced code. */
export function extractSpeakableOutsideCode(
  buffer: string,
  options?: { flush?: boolean; minChars?: number },
): { sentences: string[]; rest: string } {
  const sentences: string[] = [];
  const speak = (found: string[]) => {
    for (const sentence of found) {
      const clean = sentence.replace(/`/g, "").trim();
      if (clean) sentences.push(clean);
    }
  };

  let working = buffer;
  while (true) {
    const open = working.indexOf("```");
    if (open === -1) break;

    // A fence starts a new block, so the prose before it is complete.
    speak(
      extractSpeakableSentences(working.slice(0, open), {
        flush: true,
        minChars: options?.minChars,
      }).sentences,
    );

    const close = working.indexOf("```", open + 3);
    if (close === -1) {
      return { sentences, rest: options?.flush ? "" : working.slice(open) };
    }
    working = working.slice(close + 3);
  }

  // Trailing backticks may turn out to be the start of a fence.
  const heldTicks = options?.flush ? "" : (working.match(/`{1,2}$/)?.[0] ?? "");
  const prose = heldTicks ? working.slice(0, -heldTicks.length) : working;
  const result = extractSpeakableSentences(prose, options);
  speak(result.sentences);
  return { sentences, rest: result.rest + heldTicks };
}

/** Appends `addition`, dropping any overlap with the end of `existing`. */
export function appendUniqueTranscript(
  existing: string,
  addition: string,
): string {
  const trimmedAddition = addition.trim();
  if (!trimmedAddition) return existing;

  const trimmedExisting = existing.trim();
  if (!trimmedExisting) return trimmedAddition;

  const normalizedExisting = trimmedExisting.toLowerCase();
  const normalizedAddition = trimmedAddition.toLowerCase();

  if (normalizedExisting.endsWith(normalizedAddition)) {
    return trimmedExisting;
  }

  const maxOverlap = Math.min(
    normalizedExisting.length,
    normalizedAddition.length,
  );
  for (let overlap = maxOverlap; overlap > 0; overlap -= 1) {
    if (
      normalizedExisting.slice(-overlap) ===
      normalizedAddition.slice(0, overlap)
    ) {
      return `${trimmedExisting}${trimmedAddition.slice(overlap)}`;
    }
  }

  return `${trimmedExisting} ${trimmedAddition}`;
}

/** Azure speech recognition and synthesis, shared by the whole page. */
export class SpeechService {
  private static instance: SpeechService | null = null;

  private config: SpeechServiceConfig | null = null;
  private playbackErrorHandler: ((message: string) => void) | null = null;
  private readonly recognition = new SpeechRecognition();
  private readonly queue = new SpeechQueue(
    () => this.buildSpeechConfig(),
    (message) => this.reportPlaybackFailure(message),
  );

  private constructor() {}

  static getInstance(): SpeechService {
    SpeechService.instance ??= new SpeechService();
    return SpeechService.instance;
  }

  initialize(config: SpeechServiceConfig): void {
    this.config = config;
  }

  /** False once the token has expired. */
  isInitialized(): boolean {
    if (!this.config?.authorizationToken || !this.config.region) return false;
    const { expiresAt } = this.config;
    return !(Number.isFinite(expiresAt) && Date.now() > expiresAt);
  }

  /** Sets the handler for text-to-speech failures; null clears it. */
  onPlaybackError(handler: ((message: string) => void) | null): void {
    this.playbackErrorHandler = handler;
  }

  isSpeaking(): boolean {
    return this.queue.isSpeaking;
  }

  /** Whether sound is coming out of the speaker right now. */
  isAudiblyPlaying(): boolean {
    return this.queue.isAudible;
  }

  /** Resolves once the utterance is synthesised, which is before it is heard. */
  speakQueued(
    text: string,
    voiceUri?: string,
    prosody?: ProsodyOptions,
  ): Promise<void> {
    if (!this.isInitialized()) {
      this.reportPlaybackFailure(
        "Speech credentials are not available, so the interviewer could not be voiced.",
      );
      return Promise.resolve();
    }
    const trimmed = text.trim();
    if (!trimmed) return Promise.resolve();
    return this.queue.enqueue({ text: trimmed, voiceUri, prosody });
  }

  /** Resolves when every queued utterance has finished playing. */
  waitForQueuedPlayback(): Promise<void> {
    return this.queue.waitForPlayback();
  }

  async stopSpeaking(): Promise<void> {
    this.queue.stop();
  }

  async startListening(
    onTranscript: (result: TranscriptResult) => void,
    onError: (error: string) => void,
    options?: StartListeningOptions,
  ): Promise<void> {
    if (!this.isInitialized()) {
      onError(
        "Speech service not initialized or token expired. Refresh the token and try again.",
      );
      return;
    }
    await this.recognition.start(
      () => this.buildSpeechConfig(),
      onTranscript,
      onError,
      options,
    );
  }

  stopListening(): Promise<void> {
    return this.recognition.stop(STOP_LISTENING_TIMEOUT_MS);
  }

  /** Stops listening and speaking, and releases the microphone. */
  cleanup(): void {
    void this.recognition.dispose();
    this.queue.stop();
  }

  private buildSpeechConfig(): SpeechSDK.SpeechConfig {
    if (!this.config) {
      throw new Error(
        "Speech service not initialized. Call initialize() with a fresh token.",
      );
    }
    return SpeechSDK.SpeechConfig.fromAuthorizationToken(
      this.config.authorizationToken,
      this.config.region,
    );
  }

  private reportPlaybackFailure(message: string): void {
    console.warn("TTS playback:", message);
    this.playbackErrorHandler?.(message);
  }
}

export function getSpeechService(): SpeechService {
  return SpeechService.getInstance();
}

interface SpeechTokenResponse {
  token: string;
  region: string;
  expiresInSeconds: number;
}

export async function fetchSpeechToken(): Promise<SpeechTokenResponse> {
  const response = await fetchWithRetry("/api/speech-token", {
    cache: "no-store",
  });
  if (!response.ok) {
    throw await apiErrorFrom(response);
  }

  const data = (await response.json()) as SpeechTokenResponse;
  if (!data.token || !data.region) {
    throw new Error("Speech token response missing required fields.");
  }
  return data;
}
