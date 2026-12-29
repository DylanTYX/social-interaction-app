import { type LucideIcon, Wand2 } from "lucide-react";

import type { JobDescriptionSetupConfig } from "@/modules/sessions/domain/setup-config";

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

const MAX_TITLE_CHARS = 48;

/** A role as a title: its first sentence, cut at a word if it is long. */
export function briefTitle(brief: string): string {
  const first = brief
    .trim()
    .split(/[\n;]|\.\s/)[0]
    .replace(/\.$/, "");
  if (!first) return CUSTOM_SCENARIO_OPTION.title;
  if (first.length <= MAX_TITLE_CHARS) return first;
  const cut = first.slice(0, MAX_TITLE_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : MAX_TITLE_CHARS).replace(/[\s,:–—-]+$/, "")}…`;
}

/** "Backend engineer, Northwind", from the attached job description. */
function attachedRole(
  job: Partial<JobDescriptionSetupConfig> | undefined,
): string {
  if (!job?.enabled) return "";
  const role = job.roleTitle?.trim();
  if (!role) return job.savedTitle?.trim() ?? "";
  return [role, job.company?.trim()].filter(Boolean).join(", ");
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
  jobDescription?: Partial<JobDescriptionSetupConfig>;
}): { value: string; title: string; description: string } {
  const scenario = getScenarioByValue(
    setup.scenarioValue,
    setup.customScenarioBrief,
  );
  const { value, title, description } = scenario;
  if (value !== CUSTOM_SCENARIO_VALUE) return { value, title, description };

  const attached = attachedRole(setup.jobDescription);
  const role = setup.customScenarioBrief?.trim() || attached;
  return {
    value,
    // The advert names the job in fewer words than people type.
    title: attached ? briefTitle(attached) : title,
    description: role
      ? `The candidate is interviewing for: ${role}`
      : description,
  };
}
