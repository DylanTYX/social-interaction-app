import { describe, expect, it } from "vitest";

import { ROUND_TYPES } from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";

import { buildOpeningInstruction, NO_READINESS_CHECK } from "./opening-brief";

describe("buildOpeningInstruction", () => {
  it("never asks whether the candidate is ready, on any round type", () => {
    for (const roundType of ROUND_TYPES) {
      const instruction = buildOpeningInstruction({ roundType });

      expect(instruction).toContain(NO_READINESS_CHECK);
      expect(instruction).not.toMatch(/ready to begin/i);
      expect(instruction).not.toMatch(/are you ready/i);
    }
  });

  it("carries the opening question belonging to each round type", () => {
    for (const roundType of ROUND_TYPES) {
      expect(buildOpeningInstruction({ roundType })).toContain(
        ROUND_TYPE_SPECS[roundType].opening,
      );
    }
  });

  it("opens a technical round on the problem, not on small talk", () => {
    const technical = buildOpeningInstruction({ roundType: "technical_swe" });
    const screening = buildOpeningInstruction({ roundType: "screening" });

    expect(technical).toMatch(/coding problem/i);
    expect(technical).not.toMatch(/introduce themselves/i);
    expect(screening).toMatch(/introduce themselves/i);
  });

  it("asks a loop round to refer back to the earlier round", () => {
    const continued = buildOpeningInstruction({
      roundType: "system_design",
      loopBrief: "Round 1 covered the payments migration.",
    });

    expect(continued).toMatch(/not the first interviewer/i);
    expect(continued).toMatch(/handoff notes/i);
    expect(continued).toContain(
      ROUND_TYPE_SPECS.system_design.continuationOpening,
    );
  });

  it("uses the continuation opening for every round type", () => {
    for (const roundType of ROUND_TYPES) {
      expect(
        buildOpeningInstruction({ roundType, loopBrief: "Round 1 went well." }),
      ).toContain(ROUND_TYPE_SPECS[roundType].continuationOpening);
    }
  });

  it("does not ask a later round to re-run the background walkthrough", () => {
    const screening = buildOpeningInstruction({ roundType: "screening" });
    const behavioral = buildOpeningInstruction({
      roundType: "behavioral",
      loopBrief: "Screening / intro — scored 70/100",
    });
    const hr = buildOpeningInstruction({
      roundType: "hr",
      loopBrief: "Technical 1 — scored 68/100",
    });

    expect(screening).toMatch(/introduce themselves/i);
    expect(behavioral).not.toMatch(/tell you about themselves/i);
    expect(hr).not.toMatch(/walk you through their background/i);
  });

  it("keeps the cold opening on the behavioural types when there is no brief", () => {
    for (const roundType of ["screening", "behavioral", "hr"] as const) {
      expect(buildOpeningInstruction({ roundType })).not.toContain(
        ROUND_TYPE_SPECS[roundType].continuationOpening,
      );
    }
  });

  it("treats a cold open as a cold open even inside a loop", () => {
    // Round 1 of a loop has no handover to refer to.
    const first = buildOpeningInstruction({
      roundType: "screening",
      loopBrief: null,
    });
    const blank = buildOpeningInstruction({
      roundType: "screening",
      loopBrief: "   ",
    });

    expect(first).not.toMatch(/not the first interviewer/i);
    expect(blank).not.toMatch(/not the first interviewer/i);
  });

  it("falls back to the behavioural opening when no round is configured", () => {
    expect(buildOpeningInstruction({})).toContain(
      ROUND_TYPE_SPECS.behavioral.opening,
    );
  });

  it("tells the interviewer to use the identity it was given", () => {
    // Without this line the model introduces itself as a generic interviewer.
    const instruction = buildOpeningInstruction({ roundType: "hr" });

    expect(instruction).toMatch(/introduce yourself by name/i);
    expect(instruction).toMatch(/do not invent a different one/i);
  });
});
