import { describe, expect, it } from "vitest";

import {
  askedPart,
  readReportFigures,
  type ReportMessage,
  type ReportSession,
  type ReportTurnAnalysis,
} from "./session-report";

const session = { averageScore: 65, launchMeta: null, metrics: null };

function message(
  role: ReportMessage["role"],
  content: string,
  turnIndex: number,
): ReportMessage {
  return { id: `m${turnIndex}`, role, content, turnIndex };
}

const marked = (
  turnIndex: number,
  result: number,
  nextStep: string,
): ReportTurnAnalysis => ({
  turnIndex,
  overallScore: 65,
  strategy: null,
  analysis: {
    criteria: { relevance: 4, situation: 4, action: 4, result },
    strengths: ["Clear role"],
    gaps: ["Thin outcome"],
    nextStep,
  },
});

const read = (
  messages: ReportMessage[],
  turnAnalyses: ReportTurnAnalysis[],
  overrides: Partial<ReportSession> = {},
) =>
  readReportFigures({
    session: { ...session, ...overrides } as ReportSession,
    messages,
    turnAnalyses,
  });

describe("askedPart", () => {
  it.each([
    [
      "Hi, I'm Sam. Thanks for coming in. Tell me about a hard decision.",
      "Tell me about a hard decision.",
    ],
    [
      "Thank you, that helps. You said the team chose. What was your part?",
      "What was your part?",
    ],
    ["What happened? Take your time.", "What happened? Take your time."],
    ["Go on.", "Go on."],
  ])("keeps the question in %j", (message, asked) => {
    expect(askedPart(message)).toBe(asked);
  });
});

describe("readReportFigures", () => {
  const MESSAGES = [
    message("assistant", "What happened?", 1),
    message("user", "We were late.", 2),
    message("assistant", "And then?", 3),
    message("user", "ok", 4),
    message("assistant", "Thank you.", 5),
  ];

  it("pairs each answer with the question before it", () => {
    const { answers } = read(MESSAGES, [marked(2, 2, "Say what changed.")]);
    expect(answers).toMatchObject([
      { question: "What happened?", answer: "We were late.", score: 65 },
      // Too short to mark, but still shown.
      { question: "And then?", answer: "ok", score: null, strengths: [] },
    ]);
  });

  it("works on the lowest part, with the advice from the answer that did worst", () => {
    const { focus } = read(MESSAGES, [
      marked(2, 3, "Add a number."),
      marked(4, 1, "Say how it ended."),
    ]);
    expect(focus?.criterion).toMatchObject({ key: "result", average: 2 });
    expect(focus?.criterion.description).not.toBe("");
    expect(focus?.nextStep).toBe("Say how it ended.");
  });

  it("has nothing to work on when every part is close to full marks", () => {
    const strong = marked(2, 5, "");
    strong.analysis = {
      criteria: { relevance: 5, situation: 5, action: 4.6, result: 5 },
    };
    expect(read(MESSAGES, [strong]).focus).toBeNull();
  });

  it("copes with an interview nobody answered", () => {
    expect(read([], [], { averageScore: null })).toMatchObject({
      overall: null,
      criteria: [],
      focus: null,
      answers: [],
      delivery: null,
    });
  });
});
