import { type PersonaConfig, PRESET_PERSONAS } from "./persona-engine";

type Background = Pick<
  PersonaConfig,
  "industry" | "seniority" | "boundaries" | "interestAreas"
>;

/**
 * The backgrounds the presets shipped with before they all worked in software.
 * A stored copy that still matches was never edited, so it can be updated.
 */
export const EARLIER_BACKGROUNDS: Readonly<Record<string, Background>> = {
  "Sarah Chen": {
    industry: "Big Tech",
    seniority: "Senior Product Manager",
    boundaries: [
      "hand-wavy explanations",
      "lack of data",
      "avoiding accountability",
    ],
    interestAreas: [
      "user research",
      "metrics definition",
      "cross-functional alignment",
    ],
  },
  "Marcus Johnson": {
    industry: "Finance",
    seniority: "VP of Operations",
    boundaries: [
      "ignored stakeholders",
      "ignored risk management",
      "shortcuts",
    ],
    interestAreas: [
      "stakeholder management",
      "operational efficiency",
      "process improvement",
    ],
  },
  "Aisyah Rahman": {
    industry: "Manufacturing",
    seniority: "Plant Director",
    boundaries: [
      "quality compromises",
      "unclear procedures",
      "lack of discipline",
    ],
    interestAreas: ["quality control", "process optimization", "lean systems"],
  },
  "Priya Sharma": {
    industry: "Consulting",
    seniority: "Managing Partner",
    boundaries: [
      "dismissing junior voices",
      "unsupported opinions",
      "poor listening",
    ],
    interestAreas: [
      "team development",
      "client relationships",
      "strategic thinking",
    ],
  },
  "Lars Petersen": {
    industry: "Renewable Energy",
    seniority: "CTO",
    boundaries: [
      "technical shortcuts",
      "ignoring scalability",
      "avoiding complexity",
    ],
    interestAreas: [
      "system architecture",
      "technical leadership",
      "innovation",
    ],
  },
  "Isabella Rodriguez": {
    industry: "Marketing",
    seniority: "Chief Marketing Officer",
    boundaries: [
      "ignoring market research",
      "dismissing data",
      "lack of empathy",
    ],
    interestAreas: [
      "brand strategy",
      "consumer insights",
      "campaign effectiveness",
    ],
  },
};

function sameBackground(a: Background, b: Background): boolean {
  return (
    a.industry === b.industry &&
    a.seniority === b.seniority &&
    a.boundaries.join() === b.boundaries.join() &&
    a.interestAreas.join() === b.interestAreas.join()
  );
}

/** A preset with its current job. Anything its owner changed is kept. */
export function withCurrentBackground(config: PersonaConfig): PersonaConfig {
  const earlier = EARLIER_BACKGROUNDS[config.name];
  const current = PRESET_PERSONAS[config.name.toLowerCase()];
  if (!earlier || !current || !sameBackground(config, earlier)) return config;
  const { industry, seniority, boundaries, interestAreas } = current;
  return { ...config, industry, seniority, boundaries, interestAreas };
}
