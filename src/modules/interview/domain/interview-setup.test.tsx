import { beforeEach, describe, expect, it } from "vitest";

import { createDefaultInterviewSetup } from "@/modules/sessions/domain/setup-config";

import {
  loadInterviewSetup,
  resolveLaunchAttachment,
  saveInterviewSetup,
  updateInterviewSetup,
} from "./interview-setup";

beforeEach(() => {
  window.localStorage.clear();
});

function storedWithDocuments() {
  const base = createDefaultInterviewSetup();
  saveInterviewSetup({
    ...base,
    jobDescription: {
      ...base.jobDescription,
      enabled: true,
      savedId: "jd-1",
    },
    resume: { ...base.resume, enabled: true, savedId: "resume-1" },
  });
}

describe("updateInterviewSetup", () => {
  it("leaves fields the caller did not mention alone", () => {
    storedWithDocuments();

    // The interview screens send everything except documents.
    updateInterviewSetup({ practiceMode: "text" });

    const stored = loadInterviewSetup();
    expect(stored?.practiceMode).toBe("text");
    expect(stored?.jobDescription.enabled).toBe(true);
    expect(stored?.jobDescription.savedId).toBe("jd-1");
    expect(stored?.resume.enabled).toBe(true);
    expect(stored?.resume.savedId).toBe("resume-1");
  });

  it("applies the fields it is given", () => {
    storedWithDocuments();
    updateInterviewSetup({ liveCoachingEnabled: false });
    expect(loadInterviewSetup()?.liveCoachingEnabled).toBe(false);
  });

  it("can still clear a document deliberately", () => {
    storedWithDocuments();
    const base = createDefaultInterviewSetup();

    updateInterviewSetup({ resume: base.resume });

    expect(loadInterviewSetup()?.resume.enabled).toBe(false);
    expect(loadInterviewSetup()?.jobDescription.enabled).toBe(true);
  });

  it("never restores job-description text, chosen or not", () => {
    /** A stored job description draft is always dropped. */
    const base = createDefaultInterviewSetup();

    saveInterviewSetup({
      ...base,
      jobDescription: {
        ...base.jobDescription,
        enabled: true,
        savedId: "jd-1",
        savedTitle: "Data Analyst at Monzo",
        rawText: "a stale draft left over from an older build",
      },
    });
    const withSelection = loadInterviewSetup();
    expect(withSelection?.jobDescription.savedId).toBe("jd-1");
    expect(withSelection?.jobDescription.rawText).toBe("");

    saveInterviewSetup({
      ...base,
      jobDescription: {
        ...base.jobDescription,
        enabled: true,
        savedId: null,
        rawText: "half a job description, still being pasted",
      },
    });
    expect(loadInterviewSetup()?.jobDescription.rawText).toBe("");
  });

  it("still restores an unsaved resume draft", () => {
    // A resume draft is kept, because the picker still composes in place.
    const base = createDefaultInterviewSetup();
    saveInterviewSetup({
      ...base,
      resume: {
        ...base.resume,
        enabled: true,
        savedId: null,
        rawText: "half a resume, still being pasted",
      },
    });

    expect(loadInterviewSetup()?.resume.rawText).toBe(
      "half a resume, still being pasted",
    );
  });

  it("starts from defaults when nothing is stored yet", () => {
    updateInterviewSetup({ practiceMode: "text" });

    const stored = loadInterviewSetup();
    expect(stored?.practiceMode).toBe("text");
    expect(stored?.interviewLoop).toBeDefined();
  });
});

describe("default mode", () => {
  it("is voice, because an interview is spoken", () => {
    const setup = createDefaultInterviewSetup();
    expect(setup.practiceMode).toBe("voice");
    expect(
      setup.interviewLoop.rounds.every(
        (round) => round.practiceMode === "voice",
      ),
    ).toBe(true);
  });
});

describe("resolveLaunchAttachment", () => {
  const DEFAULT = createDefaultInterviewSetup();

  it("returns the chosen id when the row is still in the library", () => {
    const result = resolveLaunchAttachment(
      "resume",
      { ...DEFAULT.resume, enabled: true, savedId: "resume-1" },
      { id: "resume-1" },
    );

    expect(result).toEqual({ id: "resume-1" });
  });

  it("returns no id at all when the document is switched off", () => {
    // A switched-off attachment keeps its id, so switching it back on restores
    // it.
    expect(
      resolveLaunchAttachment(
        "resume",
        { ...DEFAULT.resume, enabled: false, savedId: "resume-1" },
        { id: "resume-1" },
      ),
    ).toEqual({ id: null });
  });

  it("refuses an enabled document with nothing chosen", () => {
    const result = resolveLaunchAttachment(
      "job description",
      {
        ...DEFAULT.jobDescription,
        enabled: true,
        savedId: null,
      },
      null,
    );

    expect(result).toEqual({
      error:
        "Choose or add a job description before launching, or turn it off.",
    });
  });

  it("refuses an id the library no longer has", () => {
    const result = resolveLaunchAttachment(
      "resume",
      { ...DEFAULT.resume, enabled: true, savedId: "resume-gone" },
      null,
    );

    expect(result).toEqual({
      error:
        "That resume is no longer in your library. Choose another, or turn it off.",
    });
  });
});
