import type { DialLevel, InterviewerDials } from "./dials";

export type PersonaVoiceGender = "female" | "male" | "unspecified";

export interface PersonaConfig extends InterviewerDials {
  name: string;
  /** A demonym ("Japanese"), not a country. */
  nationality: string;
  industry: string;
  /** A job title, such as "Senior Product Manager". */
  seniority: string;
  /** Only affects the voice. */
  speakingSpeed?: DialLevel;
  /** Only affects which text-to-speech voice is used. */
  voiceGender?: PersonaVoiceGender;
  yearsExperience: number;
  personalityTraits: string[];
  /** Behaviours this interviewer dislikes in an answer. */
  boundaries: string[];
  interestAreas: string[];
}

/** Stops the model deriving behaviour from a national stereotype. */
export const NATIONALITY_IS_BACKGROUND =
  "Your nationality and background are biographical detail only. Never use them to decide how direct, formal, deferential, or demanding you are, and never assume anything about the candidate from theirs. Your interviewing behaviour comes only from the private notes you are given.";

/**
 * Who the interviewer is. How they behave comes from the note sent on every
 * turn, because models follow the end of a prompt most reliably.
 */
export function generatePersonaPrompt(config: PersonaConfig): string {
  const { personalityTraits, boundaries, interestAreas } = config;
  return [
    `You are ${config.name}, a ${config.nationality} ${config.seniority} working in ${config.industry}. You have ${config.yearsExperience} years of experience in this field.`,
    // Kept next to the only sentence that names a nationality.
    NATIONALITY_IS_BACKGROUND,
    personalityTraits.length > 0 &&
      `Personality: ${personalityTraits.join(", ")}.`,
    boundaries.length > 0 &&
      `What you dislike in an answer: ${boundaries.join(", ")}.`,
    interestAreas.length > 0 &&
      `What you are most interested in: ${interestAreas.join(", ")}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** The built-in interviewers, seeded into each user's persona library. */
export const PRESET_PERSONAS: Record<string, PersonaConfig> = {
  "sarah chen": {
    name: "Sarah Chen",
    nationality: "Chinese",
    voiceGender: "female",
    industry: "Big Tech",
    seniority: "Senior Product Manager",
    warmth: "medium",
    challenge: "medium",
    followUps: "medium",
    surprises: "low",
    speakingSpeed: "medium",
    yearsExperience: 12,
    personalityTraits: ["analytical", "thorough", "impatient with vagueness"],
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

  "marcus johnson": {
    name: "Marcus Johnson",
    nationality: "American",
    voiceGender: "male",
    industry: "Finance",
    seniority: "VP of Operations",
    warmth: "medium",
    challenge: "low",
    followUps: "low",
    surprises: "medium",
    speakingSpeed: "high",
    yearsExperience: 18,
    personalityTraits: ["big-picture", "relationship-focused", "pragmatic"],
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

  "aisyah rahman": {
    name: "Aisyah Rahman",
    nationality: "Singaporean",
    voiceGender: "female",
    industry: "Manufacturing",
    seniority: "Plant Director",
    warmth: "low",
    challenge: "high",
    followUps: "high",
    surprises: "medium",
    speakingSpeed: "medium",
    yearsExperience: 20,
    personalityTraits: ["perfectionistic", "detail-oriented", "methodical"],
    boundaries: [
      "quality compromises",
      "unclear procedures",
      "lack of discipline",
    ],
    interestAreas: ["quality control", "process optimization", "lean systems"],
  },

  "priya sharma": {
    name: "Priya Sharma",
    nationality: "Indian",
    voiceGender: "female",
    industry: "Consulting",
    seniority: "Managing Partner",
    warmth: "high",
    challenge: "high",
    followUps: "medium",
    surprises: "low",
    speakingSpeed: "medium",
    yearsExperience: 16,
    personalityTraits: ["mentor-oriented", "empathetic", "growth-focused"],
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

  "lars petersen": {
    name: "Lars Petersen",
    nationality: "Swedish",
    voiceGender: "male",
    industry: "Renewable Energy",
    seniority: "CTO",
    warmth: "low",
    challenge: "high",
    followUps: "low",
    surprises: "high",
    speakingSpeed: "high",
    yearsExperience: 14,
    personalityTraits: ["systems-thinking", "candid", "no-nonsense"],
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

  "isabella rodriguez": {
    name: "Isabella Rodriguez",
    nationality: "Spanish",
    voiceGender: "female",
    industry: "Marketing",
    seniority: "Chief Marketing Officer",
    warmth: "high",
    challenge: "low",
    followUps: "low",
    surprises: "low",
    speakingSpeed: "low",
    yearsExperience: 13,
    personalityTraits: ["creative", "persuasive", "people-focused"],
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
