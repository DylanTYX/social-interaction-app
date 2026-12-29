import { describe, expect, it } from "vitest";

import { createDefaultInterviewSetup } from "@/modules/sessions/domain/setup-config";

import { setupBlockedReason } from "./setup-check";

const NONE_MISSING = { jobDescription: false, resume: false };
const setup = {
  ...createDefaultInterviewSetup(),
  customScenarioBrief: "Junior data analyst",
};

describe("setupBlockedReason", () => {
  it("needs only the role", () => {
    expect(
      setupBlockedReason({ ...setup, customScenarioBrief: "  " }, NONE_MISSING),
    ).toBe("Add the role first.");
    expect(setupBlockedReason(setup, NONE_MISSING)).toBeNull();
  });

  it("asks for a document that is on but not chosen", () => {
    expect(
      setupBlockedReason(
        { ...setup, resume: { ...setup.resume, enabled: true } },
        NONE_MISSING,
      ),
    ).toBe("Choose a resume, or turn it off.");
  });

  it("notices a chosen document that was deleted", () => {
    const withJob = {
      ...setup,
      jobDescription: {
        ...setup.jobDescription,
        enabled: true,
        savedId: "jd-1",
      },
    };
    expect(
      setupBlockedReason(withJob, { ...NONE_MISSING, jobDescription: true }),
    ).toContain("was deleted");
    expect(setupBlockedReason(withJob, NONE_MISSING)).toBeNull();
  });
});
