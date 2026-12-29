import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { changeRoundType } from "@/modules/rounds/domain/interview-rounds";
import { questionsForRound } from "@/modules/rounds/domain/round-length";
import { setLoopQuestions } from "@/modules/sessions/domain/practice-level";
import {
  createDefaultInterviewSetup,
  type InterviewSetupState,
} from "@/modules/sessions/domain/setup-config";

import { usePracticeLevel } from "./use-practice-level";

// React 19 checks this before rendering concurrently in tests.
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let setup: InterviewSetupState;
let update: (partial: Partial<InterviewSetupState>) => void;
let practice: ReturnType<typeof usePracticeLevel>;

function Probe() {
  const [state, setState] = useState(createDefaultInterviewSetup);
  const updateState = (partial: Partial<InterviewSetupState>) =>
    setState((current) => ({ ...current, ...partial }));
  const result = usePracticeLevel(state, updateState, []);
  useEffect(() => {
    setup = state;
    update = updateState;
    practice = result;
  });
  return null;
}

const questions = () => questionsForRound(setup.interviewLoop.rounds[0]);
const askFor = (count: number) =>
  act(() =>
    update({ interviewLoop: setLoopQuestions(setup.interviewLoop, count) }),
  );

beforeEach(() => {
  root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
});

afterEach(() => act(() => root.unmount()));

describe("usePracticeLevel", () => {
  it("offers no undo when choosing a level lost nothing", () => {
    act(() => practice.choose("tough"));
    expect(practice).toMatchObject({
      level: "tough",
      isAdjusted: false,
      undo: null,
    });
  });

  it("brings back the changes a level replaced", () => {
    askFor(12);
    expect(practice.isAdjusted).toBe(true);

    act(() => practice.choose("tough"));
    expect(questions()).toBe(8);

    act(() => practice.undo?.());
    expect(questions()).toBe(12);
    expect(practice).toMatchObject({
      level: "guided",
      isAdjusted: true,
      undo: null,
    });
  });

  it("resets an adjusted level to itself", () => {
    askFor(12);
    act(() => practice.choose("guided"));
    expect(questions()).toBe(4);
    expect(practice.isAdjusted).toBe(false);
    expect(practice.undo).not.toBeNull();
  });

  it("keeps a kind of interview chosen before the undo", () => {
    askFor(12);
    act(() => practice.choose("tough"));
    act(() =>
      update({
        interviewLoop: {
          ...setup.interviewLoop,
          rounds: [changeRoundType(setup.interviewLoop.rounds[0], "hr")],
        },
      }),
    );
    act(() => practice.undo?.());
    expect(setup.interviewLoop.rounds[0].type).toBe("hr");
    expect(questions()).toBe(12);
  });

  it("withdraws the undo once the new choices are changed", () => {
    askFor(12);
    act(() => practice.choose("tough"));
    askFor(10);
    expect(practice.undo).toBeNull();
  });
});
