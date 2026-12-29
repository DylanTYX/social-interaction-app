import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import VoiceInterview from "./voice-interview";
import {
  chatTurn,
  renderScreen,
  seedLaunch,
  settle,
  stubBrowser,
} from "../../_testing/render-screen";

const navigation = vi.hoisted(() => ({
  params: new URLSearchParams(),
  router: { push: vi.fn(), replace: vi.fn() },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation.router,
  useSearchParams: () => navigation.params,
}));

type OnResult = (result: { final?: string; interim?: string }) => void;
const speech = vi.hoisted(() => ({
  onPlaybackError: null as ((message: string) => void) | null,
  onResult: null as OnResult | null,
  spoken: [] as string[],
  autoplayBlocked: false,
}));
vi.mock("@/modules/speech/client/speech-service", async (importOriginal) => {
  const service = {
    initialize: () => {},
    isInitialized: () => true,
    isSpeaking: () => false,
    isAudiblyPlaying: () => false,
    onPlaybackError: (handler: typeof speech.onPlaybackError) => {
      speech.onPlaybackError = handler;
    },
    speakQueued: async (sentence: string) => {
      speech.spoken.push(sentence);
      if (speech.autoplayBlocked) speech.onPlaybackError?.("Autoplay blocked.");
    },
    waitForQueuedPlayback: async () => {},
    stopSpeaking: async () => {},
    startListening: async (onResult: OnResult) => {
      speech.onResult = onResult;
    },
    stopListening: async () => {},
    cleanup: () => {},
  };
  return {
    ...(await importOriginal<object>()),
    fetchSpeechToken: async () => ({
      token: "token",
      region: "southeastasia",
      expiresInSeconds: 600,
    }),
    getSpeechService: () => service,
  };
});

const OPENING = "Tell me about a project you are proud of.";
const ANSWER = "I rebuilt the billing service and cut errors by half.";
const STOP = "Submit answer now";
const FOLLOW_UP = "How did you measure that?";

let answerStatus = 200;

function streamed(aiMessage: string): Response {
  const events = [
    ["delta", { chunk: aiMessage }],
    ["done", chatTurn(aiMessage)],
  ];
  return new Response(
    events
      .map(
        ([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
      )
      .join(""),
    { headers: { "Content-Type": "text/event-stream" } },
  );
}

const button = (name: string) =>
  [...document.querySelectorAll("button")].find((node) =>
    `${node.textContent} ${node.getAttribute("aria-label")}`.includes(name),
  );

async function click(name: string) {
  const target = button(name);
  if (!target) throw new Error(`No "${name}" button on screen.`);
  await act(async () => target.click());
  await settle();
}

/** Says something into the open microphone, then stops recording. */
async function answerAloud(answer: string) {
  await act(async () => speech.onResult?.({ final: answer }));
  await click(STOP);
}

describe("the voice interview screen", () => {
  let screen: Awaited<ReturnType<typeof renderScreen>>;

  beforeEach(() => {
    stubBrowser();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    speech.spoken = [];
    speech.onResult = null;
    speech.autoplayBlocked = false;
    answerStatus = 200;
    seedLaunch({ practiceMode: "voice" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url !== "/api/chat") return Response.json({});
        const body = JSON.parse(String(init?.body)) as { mode?: string };
        if (body.mode === "opening") return Response.json(chatTurn(OPENING));
        return answerStatus === 200
          ? streamed(FOLLOW_UP)
          : Response.json({ error: "The model is busy." }, { status: 503 });
      }),
    );
  });

  afterEach(async () => {
    await screen.unmount();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("asks its first question aloud, then listens", async () => {
    screen = await renderScreen(<VoiceInterview />);

    expect(speech.spoken.join(" ")).toBe(OPENING);
    expect(button(STOP)).toBeDefined();
  });

  it("sends a spoken answer and voices the reply", async () => {
    screen = await renderScreen(<VoiceInterview />);
    speech.spoken = [];

    await answerAloud(ANSWER);

    expect(screen.text()).toContain(ANSWER);
    expect(speech.spoken.join(" ")).toBe(FOLLOW_UP);
    // The microphone is open again for the next answer.
    expect(button(STOP)).toBeDefined();
  });

  it("offers a replay instead of listening when audio is blocked", async () => {
    speech.autoplayBlocked = true;
    screen = await renderScreen(<VoiceInterview />);
    expect(speech.onResult).toBeNull();

    speech.autoplayBlocked = false;
    await click("Tap to hear the interviewer");

    expect(speech.onResult).not.toBeNull();
    expect(button("Tap to hear the interviewer")).toBeUndefined();
  });

  it("keeps a failed answer and sends it again on request", async () => {
    screen = await renderScreen(<VoiceInterview />);
    answerStatus = 503;
    await answerAloud(ANSWER);
    expect(screen.text()).toContain("The model is busy.");

    answerStatus = 200;
    await click("Send again");

    expect(speech.spoken.join(" ")).toContain(FOLLOW_UP);
    expect(screen.text()).not.toContain("The model is busy.");
  });
});
