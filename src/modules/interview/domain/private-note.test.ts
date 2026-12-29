import { describe, expect, it } from "vitest";

import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import type { InterviewerDials } from "@/modules/personas/domain/dials";

import { buildClosingNote, buildPrivateNote } from "./private-note";

const DIALS: InterviewerDials = {
  warmth: "medium",
  challenge: "medium",
  followUps: "medium",
  surprises: "medium",
};
const PROGRESS = { answered: 1, total: 6 };
const analysis = makeAnalysis({
  gaps: ["No outcome given"],
  followupTopics: ["the retry logic"],
});

describe("buildPrivateNote", () => {
  it("gives the move, the gap and the tone", () => {
    const note = buildPrivateNote({
      dials: DIALS,
      progress: PROGRESS,
      verdict: {
        analysis,
        move: { strategy: "EXPLORE_RESULT", instruction: "Ask what changed." },
      },
    });
    expect(note).toContain("Next move: Ask what changed.");
    expect(note).toContain("Main gap: No outcome given");
    expect(note).toContain("Challenge: fair.");
    expect(note.trimEnd().split("\n").at(-1)).toContain("Tone: polite");
  });

  it("never tells the interviewer the score", () => {
    const note = buildPrivateNote({
      dials: DIALS,
      progress: PROGRESS,
      verdict: {
        analysis: makeAnalysis({ overallScore: 47 }),
        move: { strategy: "PROBE_ACTION", instruction: "Ask how." },
      },
    });
    expect(note).not.toContain("47");
    expect(note).not.toMatch(/score/i);
  });

  it("leaves the last answer behind when the topic changes", () => {
    const note = buildPrivateNote({
      dials: DIALS,
      progress: PROGRESS,
      verdict: {
        analysis,
        move: { strategy: "PIVOT_TOPIC", instruction: "Leave this story." },
      },
    });
    expect(note).not.toContain("Main gap");
    expect(note).not.toContain("the retry logic");
    expect(note).not.toContain("Challenge:");
  });

  it("still asks something when the answer was not scored in time", () => {
    expect(
      buildPrivateNote({ dials: DIALS, progress: PROGRESS, verdict: null }),
    ).toContain("ask the one question that would tell you most");
  });

  it("does not mention surprises or follow-ups, which the code decides", () => {
    const note = buildPrivateNote({
      dials: { ...DIALS, surprises: "high", followUps: "high" },
      progress: PROGRESS,
      verdict: null,
    });
    expect(note).not.toMatch(/surprise|follow-up/i);
  });
});

describe("buildClosingNote", () => {
  it("ends without a question or a verdict", () => {
    const note = buildClosingNote({ dials: DIALS, nextRoundTitle: null });
    expect(note).toContain("Do not ask another question");
    expect(note).toContain("Do not say how they did");
    expect(note).toContain("the team will be in touch");
  });

  it("follows the warmth dial", () => {
    const tone = (warmth: InterviewerDials["warmth"]) =>
      buildClosingNote({ dials: { ...DIALS, warmth }, nextRoundTitle: null });
    expect(tone("high")).toContain("Be warm");
    expect(tone("low")).toContain("brief and formal");
  });
});
