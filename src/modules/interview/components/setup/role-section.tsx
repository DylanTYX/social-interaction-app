"use client";

import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";

import type { UseJobDescriptions } from "@/modules/documents/hooks/use-job-descriptions";
import type { UseResumes } from "@/modules/documents/hooks/use-resumes";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { Button } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { Input } from "@/shared/components/ui/input";

import { JobDescriptionPicker } from "./job-description-picker";
import { ResumePicker } from "./resume-picker";
import { SetupQuestion } from "./setup-question";

/** The role, and the documents that make the questions more specific. */
export function RoleSection({
  setup,
  jobDescriptions,
  resumes,
  onUpdate,
}: {
  setup: InterviewSetupState;
  jobDescriptions: UseJobDescriptions;
  resumes: UseResumes;
  onUpdate: (partial: Partial<InterviewSetupState>) => void;
}) {
  const { jobDescription, resume } = setup;
  const role = setup.customScenarioBrief ?? "";
  const [isOpened, setIsOpened] = useState(false);
  const isOpen = isOpened || jobDescription.enabled || resume.enabled;

  return (
    <SetupQuestion title="What role is it for?" id="setup-role">
      <Input
        aria-labelledby="setup-role"
        value={role}
        onChange={(event) =>
          onUpdate({ customScenarioBrief: event.target.value })
        }
        placeholder="e.g. Junior data analyst at a bank"
        className="h-12 px-4 text-base"
        autoComplete="off"
      />
      <Collapsible open={isOpen} onOpenChange={setIsOpened}>
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="link"
            size="inline"
            className="group mt-3"
          >
            {isOpen ? <ChevronDown aria-hidden /> : <Plus aria-hidden />}
            Add a job description or resume
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-4">
          <JobDescriptionPicker
            value={jobDescription}
            onChange={(next) =>
              onUpdate({
                jobDescription: next,
                // A chosen job description already says what the role is.
                ...(!role.trim() &&
                  next.savedId && {
                    customScenarioBrief: [
                      next.roleTitle || next.savedTitle,
                      next.company,
                    ]
                      .filter(Boolean)
                      .join(" at "),
                  }),
              })
            }
            library={jobDescriptions}
          />
          <ResumePicker
            value={resume}
            onChange={(next) => onUpdate({ resume: next })}
            library={resumes}
          />
        </CollapsibleContent>
      </Collapsible>
    </SetupQuestion>
  );
}
