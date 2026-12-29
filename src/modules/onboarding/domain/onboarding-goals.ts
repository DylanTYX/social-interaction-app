import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";

export interface OnboardingGoal {
  id: string;
  title: string;
  description: string;
  /** The scenario the first interview starts from. */
  brief: string;
  practiceMode: PracticeMode;
}

export const ONBOARDING_GOALS: OnboardingGoal[] = [
  {
    id: "job-interview",
    title: "Job interview prep",
    description: "Rehearse structured answers for role-specific questions.",
    brief:
      "I'm preparing for an end-to-end job interview. Expect a mix of background questions, behavioral STAR stories, and role-specific questions.",
    practiceMode: "text",
  },
  {
    id: "feedback",
    title: "Giving feedback",
    description: "Rehearse difficult feedback conversations with empathy.",
    brief:
      "I want to practice delivering constructive feedback to a teammate, including the tough parts and follow-up questions.",
    practiceMode: "text",
  },
  {
    id: "negotiation",
    title: "Negotiation",
    description: "Build confidence negotiating offers or scope.",
    brief:
      "I want to rehearse a salary or scope negotiation, including pushback from the other side.",
    practiceMode: "voice",
  },
  {
    id: "presentation",
    title: "Presenting ideas",
    description: "Rehearse stakeholder updates and pitches.",
    brief:
      "I'm presenting to senior stakeholders and want to handle tough questions, pushback, and clarifying drills.",
    practiceMode: "text",
  },
  {
    id: "custom",
    title: "Something else",
    description: "Describe your own scenario in the setup wizard.",
    brief: "A challenging workplace conversation I want to rehearse.",
    practiceMode: "text",
  },
];
