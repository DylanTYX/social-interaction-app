import { clampDial, type DialValue } from "./dial-rules";
import {
  buildBoundaries,
  buildCommunicationProfile,
  buildInterestAreas,
  buildPaceProfile,
  buildPersonalityExpression,
  buildProbingProfile,
  buildPushbackProfile,
  buildQuestioningStyleProfile,
  buildStandardsProfile,
} from "./persona-prompt-sections";

export type CommunicationStyle =
  "direct" | "diplomatic" | "collaborative" | "analytical";

/** Sets both a prompt paragraph and the decision engine's preferred moves. */
export const QUESTIONING_STYLES = [
  "supportive",
  "socratic",
  "deep_dive",
  "bar_raiser",
  "conversational",
  "stress",
] as const;

export type QuestioningStyle = (typeof QUESTIONING_STYLES)[number];

export const COMMUNICATION_STYLE_META: Record<
  CommunicationStyle,
  { label: string; description: string }
> = {
  direct: { label: "Direct", description: "Fast, candid, and to the point" },
  diplomatic: {
    label: "Diplomatic",
    description: "Tactful with measured pushback",
  },
  collaborative: {
    label: "Collaborative",
    description: "Warm, supportive, and exploratory",
  },
  analytical: {
    label: "Analytical",
    description: "Structured, evidence-driven, and precise",
  },
};

export const COMMUNICATION_STYLES = [
  "direct",
  "diplomatic",
  "collaborative",
  "analytical",
] as const satisfies readonly CommunicationStyle[];

export const QUESTIONING_STYLE_META: Record<
  QuestioningStyle,
  { label: string; blurb: string }
> = {
  conversational: {
    label: "Conversational",
    blurb: "Natural discussion; picks up your threads.",
  },
  supportive: {
    label: "Supportive",
    blurb: "Room to think; clarifies, never pressures.",
  },
  socratic: {
    label: "Socratic",
    blurb: "Answers with the next question — why, what if.",
  },
  deep_dive: {
    label: "Deep Dive",
    blurb: "One thread, drilled to the bottom.",
  },
  bar_raiser: {
    label: "Bar Raiser",
    blurb: "Evidence required for every claim.",
  },
  stress: {
    label: "Stress",
    blurb: "Pressure on, reassurance off. Opt-in.",
  },
};

export function isQuestioningStyle(value: unknown): value is QuestioningStyle {
  return (
    typeof value === "string" &&
    (QUESTIONING_STYLES as readonly string[]).includes(value)
  );
}

export type PersonaVoiceGender = "female" | "male" | "unspecified";

export interface PersonaConfig {
  name: string;
  /** A demonym ("Japanese"), not a country. */
  nationality: string;
  industry: string;
  /** A job title, such as "Senior Product Manager". */
  seniority: string;
  communicationStyle: CommunicationStyle;
  /** 10 = very demanding. */
  strictness: DialValue;
  /** 10 = very warm. */
  warmth: DialValue;
  /** 1 = patient, 10 = quick, short questions. */
  pace?: DialValue;
  /** 1 = takes answers at face value, 10 = challenges most claims. */
  pushback?: DialValue;
  /** 1 = probes only glaring gaps, 10 = probes every unevidenced claim. */
  probingDepth?: DialValue;
  /** 1 = never throws a curveball, 10 = throws them often. */
  unpredictability?: DialValue;
  questioningStyle?: QuestioningStyle;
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
  "Your nationality and background are biographical detail only. Never use them to decide how direct, formal, deferential, or demanding you are, and never assume anything about the candidate from theirs. Your interviewing behaviour comes solely from the style, pace, pushback, and standards described below.";

export function generatePersonaPrompt(config: PersonaConfig): string {
  const questioningStyle = isQuestioningStyle(config.questioningStyle)
    ? config.questioningStyle
    : "conversational";

  return [
    `You are ${config.name}, a ${config.nationality} ${config.seniority} working in ${config.industry}. You have ${config.yearsExperience} years of experience in this field.`,
    // Kept next to the only sentence that names a nationality.
    NATIONALITY_IS_BACKGROUND,
    buildCommunicationProfile(
      config.communicationStyle,
      config.strictness,
      config.warmth,
    ),
    buildQuestioningStyleProfile(questioningStyle),
    buildStandardsProfile(
      clampDial(config.strictness),
      clampDial(config.warmth),
    ),
    buildProbingProfile(clampDial(config.probingDepth)),
    buildPaceProfile(clampDial(config.pace)),
    buildPushbackProfile(clampDial(config.pushback)),
    buildPersonalityExpression(config.personalityTraits),
    buildBoundaries(config.boundaries),
    buildInterestAreas(config.interestAreas),
    "\nYour goal in this conversation is to interview the candidate thoughtfully. Ask probing questions to understand their experience, approach, and thinking. When you feel the candidate hasn't explained something clearly or thoroughly enough given their seniority level, push back respectfully but firmly — but stay within the pace and pushback levels described above.",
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
    communicationStyle: "direct",
    strictness: 5,
    warmth: 5,
    pace: 2,
    pushback: 5,
    probingDepth: 9,
    unpredictability: 2,
    questioningStyle: "deep_dive",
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
    communicationStyle: "diplomatic",
    strictness: 2,
    warmth: 5,
    pace: 9,
    pushback: 2,
    probingDepth: 2,
    unpredictability: 5,
    questioningStyle: "conversational",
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
    communicationStyle: "analytical",
    strictness: 9,
    warmth: 2,
    pace: 5,
    pushback: 9,
    probingDepth: 9,
    unpredictability: 5,
    questioningStyle: "bar_raiser",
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
    communicationStyle: "collaborative",
    strictness: 9,
    warmth: 9,
    pace: 5,
    pushback: 5,
    probingDepth: 5,
    unpredictability: 2,
    questioningStyle: "socratic",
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
    communicationStyle: "direct",
    strictness: 5,
    warmth: 2,
    pace: 9,
    pushback: 9,
    probingDepth: 2,
    unpredictability: 9,
    questioningStyle: "stress",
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
    communicationStyle: "diplomatic",
    strictness: 2,
    warmth: 9,
    pace: 2,
    pushback: 2,
    probingDepth: 5,
    unpredictability: 2,
    questioningStyle: "supportive",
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
