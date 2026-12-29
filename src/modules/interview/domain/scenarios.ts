import { type LucideIcon, Wand2 } from "lucide-react";

export const CUSTOM_SCENARIO_VALUE = "custom";

interface ScenarioOption {
  value: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const CUSTOM_SCENARIO_OPTION: ScenarioOption = {
  value: CUSTOM_SCENARIO_VALUE,
  title: "Your interview brief",
  description:
    "Describe what you're preparing for in your own words — the interviewer adapts to your brief.",
  icon: Wand2,
};

interface BriefQuickStart {
  id: string;
  label: string;
  template: string;
}

export const BRIEF_QUICK_STARTS: BriefQuickStart[] = [
  {
    id: "behavioral",
    label: "Behavioral / STAR",
    template:
      "I want to practice behavioral interview questions using the STAR format. Common topics: leadership, conflict, ambiguity, and ownership.",
  },
  {
    id: "full-loop",
    label: "Full job interview",
    template:
      "I'm preparing for an end-to-end interview for a [role] at a [company type]. I expect a mix of background, behavioral, and role-specific questions.",
  },
  {
    id: "negotiation",
    label: "Negotiation",
    template:
      "I want to rehearse a negotiation conversation — pushing back on scope, asking for a raise, or handling a difficult stakeholder.",
  },
  {
    id: "presentation",
    label: "Stakeholder presentation",
    template:
      "I'm presenting [topic] to senior stakeholders. Help me handle tough questions, pushback, and clarifying drills.",
  },
  {
    id: "intro",
    label: "Recruiter screen",
    template:
      "Recruiter screening call for a [role] role. Test motivation, role fit, and a quick walk through my background.",
  },
];

/** Older sessions stored ids such as "qbr" or "conflict". */
const LEGACY_SCENARIO_TITLES: Record<
  string,
  { title: string; description: string }
> = {
  qbr: {
    title: "Quarterly Business Review",
    description:
      "Present and discuss quarterly performance metrics with stakeholders.",
  },
  conflict: {
    title: "Conflict Resolution",
    description:
      "Address and resolve team conflicts with empathy and assertiveness.",
  },
  "client-negotiation": {
    title: "Client Negotiation",
    description:
      "Negotiate project scope and pricing with international clients.",
  },
  feedback: {
    title: "Team Feedback Session",
    description: "Deliver constructive feedback to team members.",
  },
  presentation: {
    title: "Product Presentation",
    description:
      "Present new product features to cross-functional stakeholders.",
  },
  "salary-negotiation": {
    title: "Salary Negotiation",
    description: "Negotiate compensation and benefits professionally.",
  },
  "intro-screening": {
    title: "Intro / screening call",
    description: "Background, motivation, and fit questions from a recruiter.",
  },
  "behavioral-star": {
    title: "Behavioral (STAR)",
    description: "Behavioral questions using the STAR format.",
  },
  "case-light": {
    title: "Light case / problem-solving",
    description:
      "Estimation, product reasoning, or simple business problem out loud.",
  },
  "why-this-role": {
    title: "Why this company & role",
    description: "Articulate motivation, fit, and research.",
  },
};

export function briefTitle(brief: string): string {
  const trimmed = brief.trim();
  if (!trimmed) return CUSTOM_SCENARIO_OPTION.title;
  return trimmed.length > 56 ? `${trimmed.slice(0, 56)}…` : trimmed;
}

/** Bracketed placeholders such as "[role]" that are still in the brief. */
export function unfilledPlaceholders(brief: string): string[] {
  return [...brief.matchAll(/\[[^\]\n]{1,40}\]/g)].map((match) => match[0]);
}

export function getScenarioByValue(
  value: string,
  customBrief?: string,
): ScenarioOption {
  if (value === CUSTOM_SCENARIO_VALUE) {
    const brief = customBrief?.trim() ?? "";
    return {
      ...CUSTOM_SCENARIO_OPTION,
      title: briefTitle(brief),
      description:
        brief.length > 0 ? brief : CUSTOM_SCENARIO_OPTION.description,
    };
  }

  const legacy = LEGACY_SCENARIO_TITLES[value];
  if (legacy) {
    return {
      value,
      title: legacy.title,
      description: legacy.description,
      icon: Wand2,
    };
  }

  return {
    value,
    title: value,
    description: "Practice session.",
    icon: Wand2,
  };
}

export function resolveScenarioForLaunch(setup: {
  scenarioValue: string;
  customScenarioBrief?: string;
}): { value: string; title: string; description: string } {
  const scenario = getScenarioByValue(
    setup.scenarioValue,
    setup.customScenarioBrief,
  );
  return {
    value: scenario.value,
    title: scenario.title,
    description: scenario.description,
  };
}
