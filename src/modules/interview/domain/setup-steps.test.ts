import { describe, expect, it } from "vitest";

import {
  createDefaultInterviewSetup,
  type InterviewSetupState,
} from "@/modules/sessions/domain/setup-config";

import { stepBlockedReason } from "./setup-steps";

const NONE_MISSING = { jobDescription: false, resume: false };

function setupWith(patch: Partial<InterviewSetupState>): InterviewSetupState {
  return {
    ...createDefaultInterviewSetup(),
    customScenarioBrief: "Backend engineer at a payments company.",
    ...patch,
  };
}

describe("stepBlockedReason", () => {
  it("blocks an empty brief without a message", () => {
    expect(
      stepBlockedReason(
        "context",
        setupWith({ customScenarioBrief: " " }),
        NONE_MISSING,
      ),
    ).toBe("");
  });

  it("asks for template placeholders to be filled in", () => {
    expect(
      stepBlockedReason(
        "context",
        setupWith({
          customScenarioBrief: "Interview for a [role] at a [company type].",
        }),
        NONE_MISSING,
      ),
    ).toBe("Replace [role] and [company type] with real details.");
  });

  it("blocks a document that is switched on but not chosen, or since deleted", () => {
    const { resume } = createDefaultInterviewSetup();
    expect(
      stepBlockedReason(
        "context",
        setupWith({ resume: { ...resume, enabled: true } }),
        NONE_MISSING,
      ),
    ).toBe("Choose or add a resume, or turn it off.");
    expect(
      stepBlockedReason(
        "context",
        setupWith({ resume: { ...resume, enabled: true, savedId: "r1" } }),
        { ...NONE_MISSING, resume: true },
      ),
    ).toMatch(/no longer in your library/);
  });

  it("names the identity fields the interviewer still needs", () => {
    const setup = setupWith({});
    expect(
      stepBlockedReason(
        "persona",
        {
          ...setup,
          personaConfig: { ...setup.personaConfig, name: "", industry: " " },
        },
        NONE_MISSING,
      ),
    ).toBe("Give the interviewer a display name, an industry.");
  });

  it("lets a finished step through", () => {
    for (const step of ["context", "rounds", "persona", "review"] as const) {
      expect(stepBlockedReason(step, setupWith({}), NONE_MISSING)).toBeNull();
    }
  });
});
