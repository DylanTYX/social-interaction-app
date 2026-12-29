import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
  currentTime = 0;
  paused = false;
  ended = false;
  muted = false;
  src = "";

  pause() {
    this.paused = true;
  }
  load() {}
}

class FakeSpeakerAudioDestination {
  static last: FakeSpeakerAudioDestination | null = null;

  onAudioEnd: ((sender: unknown) => void) | undefined;
  internalAudio = new FakeAudio();
  closed = false;

  constructor() {
    FakeSpeakerAudioDestination.last = this;
  }

  /** Like the SDK, `onAudioEnd` only fires after a close. */
  close() {
    this.closed = true;
    this.internalAudio.ended = true;
    this.onAudioEnd?.(this);
  }

  pause() {}
}

/** Synthesis requests, completed by hand to control ordering. */
const pendingSynthesis: Array<{ text: string; complete: () => void }> = [];

class FakeSpeechSynthesizer {
  speakTextAsync(text: string, onResult: (result: { reason: string }) => void) {
    pendingSynthesis.push({
      text,
      complete: () => onResult({ reason: "SynthesizingAudioCompleted" }),
    });
  }

  speakSsmlAsync(ssml: string, onResult: (result: { reason: string }) => void) {
    this.speakTextAsync(ssml, onResult);
  }

  close() {}
}

vi.mock("microsoft-cognitiveservices-speech-sdk", () => ({
  SpeechConfig: {
    fromAuthorizationToken: () => ({
      speechSynthesisVoiceName: "",
      speechRecognitionLanguage: "",
      speechSynthesisOutputFormat: 0,
      setProperty: () => {},
    }),
  },
  SpeechSynthesisOutputFormat: { Audio24Khz48KBitRateMonoMp3: 0 },
  PropertyId: {},
  SpeakerAudioDestination: FakeSpeakerAudioDestination,
  AudioConfig: { fromSpeakerOutput: () => ({ close: () => {} }) },
  SpeechSynthesizer: FakeSpeechSynthesizer,
  SpeechRecognizer: class {},
  ResultReason: { SynthesizingAudioCompleted: "SynthesizingAudioCompleted" },
  CancellationReason: { Error: "Error" },
  CancellationDetails: { fromResult: () => ({ reason: "Error" }) },
}));

const { SpeechService, STOP_LISTENING_TIMEOUT_MS } =
  await import("./speech-service");

function service() {
  const instance = SpeechService.getInstance();
  instance.initialize({
    authorizationToken: "fake-token",
    region: "eastus",
    expiresAt: Date.now() + 600_000,
  });
  return instance;
}

/** Let queued microtasks run without advancing fake timers. */
const flush = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  pendingSynthesis.length = 0;
  FakeSpeakerAudioDestination.last = null;
});

afterEach(async () => {
  await service().stopSpeaking();
  vi.useRealTimers();
});

describe("streaming TTS queue", () => {
  it("feeds later sentences while the first is still playing", async () => {
    const speech = service();

    void speech.speakQueued("First sentence.");
    await flush();
    expect(pendingSynthesis).toHaveLength(1);

    void speech.speakQueued("Second sentence.");
    await flush();

    // Completing the first must release the second with no playback wait.
    pendingSynthesis[0].complete();
    await flush();

    expect(pendingSynthesis.map((item) => item.text)).toEqual([
      "First sentence.",
      "Second sentence.",
    ]);
  });

  it("resolves the playback wait as soon as audio ends, not on a timeout", async () => {
    const speech = service();

    void speech.speakQueued("Only sentence.");
    await flush();
    pendingSynthesis[0].complete();
    await flush();

    let resolved = false;
    const waiting = speech.waitForQueuedPlayback().then(() => {
      resolved = true;
    });

    await flush();
    await waiting;

    expect(resolved).toBe(true);
    expect(FakeSpeakerAudioDestination.last?.closed).toBe(true);
  });

  it("does not strand the worker when a stop lands mid-synthesis", async () => {
    // Closing a synthesizer drops the pending request's callbacks, so the queue
    // has to settle that request itself or it would never speak again.
    const speech = service();

    void speech.speakQueued("Interrupted sentence.");
    await flush();
    expect(pendingSynthesis).toHaveLength(1);

    await speech.stopSpeaking();
    await flush();

    expect(speech.isSpeaking()).toBe(false);

    void speech.speakQueued("Next turn.");
    await flush();
    expect(pendingSynthesis.at(-1)?.text).toBe("Next turn.");
  });

  it("reports a failure instead of going silent when the token has lapsed", async () => {
    const speech = service();
    speech.initialize({
      authorizationToken: "expired",
      region: "eastus",
      expiresAt: Date.now() - 1,
    });

    const errors: string[] = [];
    speech.onPlaybackError((message) => errors.push(message));

    await speech.speakQueued("Nobody will hear this.");

    expect(errors).toHaveLength(1);
    expect(pendingSynthesis).toHaveLength(0);

    speech.onPlaybackError(null);
  });
});

describe("SSML: accent, content language, and the voice-name attribute", () => {
  it("declares the voice's own locale for an English voice", async () => {
    const speech = service();
    void speech.speakQueued("Tell me about the project.", "en-GB-SoniaNeural", {
      ratePercent: 10,
    });
    await flush();

    expect(pendingSynthesis[0].text).toContain('xml:lang="en-GB"');
    expect(pendingSynthesis[0].text).toContain(
      '<voice name="en-GB-SoniaNeural">',
    );
  });

  it("keeps the content language English when the accent comes from a native-locale voice", async () => {
    const speech = service();
    void speech.speakQueued(
      "Tell me about the project.",
      "zh-CN-XiaoxiaoNeural",
      {
        ratePercent: 10,
      },
    );
    await flush();

    // "zh-CN" would make Azure apply Chinese pronunciation rules to English.
    expect(pendingSynthesis[0].text).toContain('xml:lang="en-US"');
    expect(pendingSynthesis[0].text).toContain(
      '<voice name="zh-CN-XiaoxiaoNeural">',
    );
  });

  it("wraps a warm interviewer's speech in the voice's style, pace included", async () => {
    const speech = service();
    void speech.speakQueued("Thanks, take your time.", "en-US-AriaNeural", {
      ratePercent: 0,
      style: "friendly",
    });
    await flush();

    const ssml = pendingSynthesis[0].text;
    expect(ssml).toContain('xmlns:mstts="https://www.w3.org/2001/mstts"');
    expect(ssml).toContain(
      '<mstts:express-as style="friendly"><prosody rate="+0%" pitch="+0%">Thanks, take your time.</prosody></mstts:express-as>',
    );
  });

  it("speaks plainly when no style is given", async () => {
    const speech = service();
    void speech.speakQueued("Next question.", "en-US-AriaNeural", {
      ratePercent: 10,
    });
    await flush();
    expect(pendingSynthesis[0].text).not.toContain("express-as");
  });

  it("refuses a voice name that is not in the catalogue", async () => {
    // The name goes into an SSML attribute, so a crafted one could inject XML.
    const speech = service();
    void speech.speakQueued(
      "Tell me about the project.",
      '"><voice name="pwn"><prosody rate="+900%">x',
      { ratePercent: 10 },
    );
    await flush();

    const ssml = pendingSynthesis[0].text;
    expect(ssml).toContain('<voice name="en-US-AriaNeural">');
    expect(ssml).not.toContain("pwn");
    expect(ssml.match(/<voice /g)).toHaveLength(1);
  });

  it("rebuilds the synthesizer when the round changes the voice", async () => {
    const speech = service();

    void speech.speakQueued("Round one.", "en-GB-SoniaNeural", {
      ratePercent: 10,
    });
    await flush();
    pendingSynthesis[0].complete();
    await flush();
    const first = FakeSpeakerAudioDestination.last;

    void speech.speakQueued("Round two.", "en-IN-PrabhatNeural", {
      ratePercent: 10,
    });
    await flush();

    expect(FakeSpeakerAudioDestination.last).not.toBe(first);
    expect(pendingSynthesis[1].text).toContain(
      '<voice name="en-IN-PrabhatNeural">',
    );
  });

  it("reuses the synthesizer when the voice is unchanged", async () => {
    const speech = service();

    void speech.speakQueued("First.", "en-IN-NeerjaNeural", {
      ratePercent: 10,
    });
    await flush();
    pendingSynthesis[0].complete();
    await flush();
    const first = FakeSpeakerAudioDestination.last;

    void speech.speakQueued("Second.", "en-IN-NeerjaNeural", {
      ratePercent: 10,
    });
    await flush();

    expect(FakeSpeakerAudioDestination.last).toBe(first);
  });
});

describe("per-voice speaking rate", () => {
  it("speeds a Singaporean voice up even when the persona's pace is neutral", async () => {
    const speech = service();
    void speech.speakQueued("Tell me about the project.", "en-SG-LunaNeural");
    await flush();
    expect(pendingSynthesis[0].text).toContain('rate="+15%"');
  });

  it("stacks on the persona's pace rather than replacing it", async () => {
    const speech = service();
    void speech.speakQueued("Tell me about the project.", "en-SG-LunaNeural", {
      ratePercent: -5,
    });
    await flush();
    expect(pendingSynthesis[0].text).toContain('rate="+10%"');
  });

  it("leaves voices without an adjustment alone", async () => {
    const speech = service();
    void speech.speakQueued("Tell me about the project.", "en-GB-SoniaNeural", {
      ratePercent: 10,
    });
    await flush();
    expect(pendingSynthesis[0].text).toContain('rate="+10%"');
  });
});

describe("recognition teardown", () => {
  it("finishes stopping even when the SDK never calls back", async () => {
    // Happens when the Azure session has already dropped.
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const speech = service();
    const { recognition } = speech as unknown as {
      recognition: { recognizer: unknown };
    };
    recognition.recognizer = { stopContinuousRecognitionAsync: () => {} };

    let resolved = false;
    const stopping = speech.stopListening().then(() => {
      resolved = true;
    });

    await flush();
    expect(resolved).toBe(false);

    vi.advanceTimersByTime(STOP_LISTENING_TIMEOUT_MS);
    await stopping;
    expect(resolved).toBe(true);

    recognition.recognizer = null;
  });
});
