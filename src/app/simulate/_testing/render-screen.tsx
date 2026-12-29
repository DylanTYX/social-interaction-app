import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { vi } from "vitest";

import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import {
  type InterviewLaunchPayload,
  saveInterviewLaunch,
} from "@/modules/interview/domain/interview-setup";
import { createDefaultInterviewSetup } from "@/modules/sessions/domain/setup-config";

/** Fills in the browser features jsdom lacks. */
export function stubBrowser(): void {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = () => {};
}

export function seedLaunch(patch: Partial<InterviewLaunchPayload>): void {
  saveInterviewLaunch({
    ...createDefaultInterviewSetup(),
    sessionId: "session-1",
    ...patch,
  });
}

export function chatTurn(aiMessage: string): ChatTurnResponse {
  return {
    aiMessage,
    turnCount: 1,
    summary: null,
    analysis: null,
    strategy: null,
    decisionReason: null,
    confidence: null,
    shouldEscalate: null,
    shouldSlowDown: null,
    followupSummary: null,
    microFeedback: null,
  };
}

/** Lets pending requests and the renders they cause settle. */
export async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

export async function renderScreen(screen: ReactNode) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(async () => root.render(screen));
  await settle();

  return {
    container,
    text: () => document.body.textContent ?? "",
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}
