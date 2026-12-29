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
  title: "Practice interview",
  description: "The role was not given, so keep the questions general.",
  icon: Wand2,
};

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
  const role = setup.customScenarioBrief?.trim();
  return {
    value: scenario.value,
    title: scenario.title,
    description:
      scenario.value === CUSTOM_SCENARIO_VALUE && role
        ? `The candidate is interviewing for: ${role}`
        : scenario.description,
  };
}
