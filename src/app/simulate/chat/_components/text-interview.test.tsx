import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TextInterview } from "./text-interview";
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

const OPENING = "Tell me about a project you are proud of.";
const ANSWER = "I rebuilt the billing service and cut errors by half.";

type Reply = () => Response;
let replyToAnswer: Reply;

async function typeAndSend(container: HTMLElement, answer: string) {
  const textarea = container.querySelector("textarea");
  if (!textarea) throw new Error("No answer box on screen.");
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(textarea, answer);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    textarea.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
  });
  await settle();
}

describe("the text interview screen", () => {
  let screen: Awaited<ReturnType<typeof renderScreen>>;

  beforeEach(() => {
    stubBrowser();
    navigation.params = new URLSearchParams();
    seedLaunch({ practiceMode: "text", streamResponses: false });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes("/resume")) {
          return Response.json(
            { error: "Session not found." },
            { status: 404 },
          );
        }
        if (url !== "/api/chat") return Response.json({});
        const body = JSON.parse(String(init?.body)) as { mode?: string };
        return body.mode === "opening"
          ? Response.json(chatTurn(OPENING))
          : replyToAnswer();
      }),
    );
  });

  afterEach(async () => {
    await screen.unmount();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("opens with the interviewer's question, then answers a reply", async () => {
    replyToAnswer = () => Response.json(chatTurn("How did you measure that?"));
    screen = await renderScreen(<TextInterview />);
    expect(screen.text()).toContain(OPENING);

    await typeAndSend(screen.container, ANSWER);

    expect(screen.text()).toContain(ANSWER);
    expect(screen.text()).toContain("How did you measure that?");
    expect(screen.text()).not.toContain("Coach is reviewing");
  });

  it("clears the pending coaching note when a turn fails", async () => {
    replyToAnswer = () =>
      Response.json({ error: "The model is busy." }, { status: 503 });
    screen = await renderScreen(<TextInterview />);

    await typeAndSend(screen.container, ANSWER);

    expect(screen.text()).toContain(ANSWER);
    expect(screen.text()).toContain("The model is busy.");
    expect(screen.text()).not.toContain("Coach is reviewing");
    expect(screen.text()).not.toContain("is thinking");
  });

  it("says so when a session cannot be opened", async () => {
    navigation.params = new URLSearchParams("session=missing");
    screen = await renderScreen(<TextInterview />);

    expect(screen.text()).toContain("Couldn't open this interview");
    expect(screen.text()).toContain("Session not found.");
  });
});
