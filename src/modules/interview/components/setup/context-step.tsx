import type { UseJobDescriptions } from "@/modules/documents/hooks/use-job-descriptions";
import type { UseResumes } from "@/modules/documents/hooks/use-resumes";
import { BRIEF_QUICK_STARTS } from "@/modules/interview/domain/scenarios";
import { MIN_BRIEF_CHARS } from "@/modules/interview/domain/setup-steps";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { ChoiceChip } from "@/shared/components/ui/choice-chip";
import { Textarea } from "@/shared/components/ui/textarea";

import { JobDescriptionPicker } from "./job-description-picker";
import { ModeCards } from "./mode-cards";
import { ResumePicker } from "./resume-picker";

/** How you will answer, what you are preparing for, and what grounds it. */
export function ContextStep({
  setup,
  jobDescriptionLibrary,
  resumeLibrary,
  onUpdate,
  onModeChange,
}: {
  setup: InterviewSetupState;
  jobDescriptionLibrary: UseJobDescriptions;
  resumeLibrary: UseResumes;
  onUpdate: (partial: Partial<InterviewSetupState>) => void;
  /** Not a plain field update: it also changes every round. */
  onModeChange: (mode: PracticeMode) => void;
}) {
  const brief = setup.customScenarioBrief ?? "";

  return (
    <div className="space-y-8">
      <SectionCard title="How you'll answer">
        <ModeCards value={setup.practiceMode} onChange={onModeChange} />
      </SectionCard>

      <SectionCard
        title="What are you preparing for?"
        action={
          <span className="text-xs text-muted-foreground tabular-nums">
            {brief.trim().length}/{MIN_BRIEF_CHARS} minimum
          </span>
        }
        contentClassName="space-y-6"
      >
        <Textarea
          id="interview-brief"
          aria-label="What are you preparing for?"
          value={brief}
          onChange={(event) =>
            onUpdate({ customScenarioBrief: event.target.value })
          }
          placeholder='e.g. "Senior data analyst at a mid-size SaaS company. Expecting questions on SQL, dashboards, stakeholder communication, and a behavioural round on cross-team conflict."'
          className="min-h-32 resize-y leading-6"
        />

        <div className="space-y-2">
          <p className={PANEL_LABEL}>Or start from a template</p>
          <div className="flex flex-wrap gap-2">
            {BRIEF_QUICK_STARTS.map(({ id, label, template }) => (
              <ChoiceChip
                key={id}
                selected={brief.trim() === template.trim()}
                onClick={() => onUpdate({ customScenarioBrief: template })}
              >
                {label}
              </ChoiceChip>
            ))}
          </div>
        </div>
      </SectionCard>

      <JobDescriptionPicker
        value={setup.jobDescription}
        onChange={(next) => onUpdate({ jobDescription: next })}
        library={jobDescriptionLibrary}
      />

      <ResumePicker
        value={setup.resume}
        onChange={(next) => onUpdate({ resume: next })}
        library={resumeLibrary}
      />
    </div>
  );
}
