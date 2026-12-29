import {
  Code2,
  Heart,
  Lightbulb,
  type LucideIcon,
  MessageSquare,
  Network,
  Users,
} from "lucide-react";

import type { TileColor } from "@/shared/lib/tile-colors";

import type { CodeLanguage } from "./code-answer";
import type { AnswerFormat, InterviewRoundType } from "./interview-rounds";

/** Which scoring rubric and questioning style a round type uses. */
export type RoundFamily = "behavioural" | "technical";

interface RoundTypeSpec {
  label: string;
  icon: LucideIcon;
  accent: TileColor;
  /** Shown under the type picker and sent to the analyzer. */
  rubric: string;
  /** How the interviewer opens the first round of the day. */
  opening: string;
  /** How the interviewer opens this round when it follows another. */
  continuationOpening: string;
  family: RoundFamily;
  /** The interviewer playbook always used for this round. */
  playbookId: string;
  tags: string[];
  supports: {
    codeEditor: boolean;
  };
  defaults: {
    durationMinutes: number;
    focus: string;
    /** Only used when `supports.codeEditor` is true. */
    language?: CodeLanguage;
  };
}

export const ROUND_TYPE_SPECS: Record<InterviewRoundType, RoundTypeSpec> = {
  screening: {
    icon: MessageSquare,
    accent: "teal",
    label: "Intro / screening",
    rubric: "Clarity, motivation, fit, concision",
    family: "behavioural",
    opening:
      "Ask them to introduce themselves and what drew them to this role.",
    continuationOpening:
      "Skip the background tour — a colleague already took it. Ask what specifically drew them to this role, and why now.",
    playbookId: "screening-fit",
    tags: ["screening", "motivation"],
    supports: { codeEditor: false },
    defaults: {
      durationMinutes: 15,
      focus: "Background, motivation, and role fit.",
    },
  },
  behavioral: {
    icon: Users,
    accent: "purple",
    label: "Behavioral",
    rubric: "STAR, clarity, specificity",
    family: "behavioural",
    opening:
      "Ask them to tell you about themselves and how they got to where they are now.",
    continuationOpening:
      "Skip the career walkthrough — a colleague already has it. Pick one thing the earlier rounds left unproven and ask for a specific story about a time they faced it.",
    playbookId: "behavioral-star",
    tags: ["behavioral", "star"],
    supports: { codeEditor: false },
    defaults: {
      durationMinutes: 20,
      focus: "STAR stories, ownership, conflict, and ambiguity.",
    },
  },
  hr: {
    icon: Heart,
    accent: "pink",
    label: "HR / People",
    rubric: "Motivation, values fit, logistics, questions for us",
    family: "behavioural",
    opening:
      "Ask them to walk you through their background and what they are looking for in their next role.",
    continuationOpening:
      "Skip the background walkthrough — a colleague already covered it. Ask what they are looking for in their next role and what would make them say yes to this one.",
    playbookId: "hr-people",
    tags: ["hr", "motivation"],
    supports: { codeEditor: false },
    defaults: {
      durationMinutes: 20,
      focus: "Motivation, values fit, logistics, and your questions for them.",
    },
  },
  technical_swe: {
    icon: Code2,
    accent: "blue",
    label: "Technical SWE",
    rubric:
      "Problem framing, approach, correctness, complexity, communication, edge cases, code quality",
    family: "technical",
    // The problem goes in a ```problem fence so it is shown on screen and not
    // read aloud (see problem-statement.ts).
    opening:
      "Set the coding problem you want them to solve, concretely and in full. Write the whole statement — the task, the input and output, any constraints, and one worked example — inside a fenced block tagged problem, because it is shown on screen rather than read out. Outside the block say only one or two short sentences: that the problem is on screen, and that you would like them to think out loud before writing any code.",
    continuationOpening:
      "Set the coding problem you want them to solve, concretely and in full. Write the whole statement — the task, the input and output, any constraints, and one worked example — inside a fenced block tagged problem, because it is shown on screen rather than read out. Outside the block say only one or two short sentences: that this round is hands-on, since the earlier ones were conversation, that the problem is on screen, and that you would like them to think out loud before writing any code.",
    playbookId: "technical-framing",
    tags: ["technical", "framing", "vague"],
    supports: { codeEditor: true },
    defaults: {
      durationMinutes: 25,
      focus: "Algorithmic problem solving and communication.",
      language: "python",
    },
  },
  system_design: {
    icon: Network,
    accent: "indigo",
    label: "System design",
    rubric:
      "Requirements, architecture, depth, tradeoffs, scalability, communication",
    family: "technical",
    opening:
      "State the system you want them to design and the scale it has to handle, then ask how they would approach it.",
    continuationOpening:
      "State the system you want them to design and the scale it has to handle, then ask how they would approach it. Pick one adjacent to work the earlier rounds surfaced, so the round tests design and not domain luck.",
    playbookId: "system-design",
    tags: ["system_design", "architecture", "technical"],
    supports: { codeEditor: false },
    defaults: {
      durationMinutes: 30,
      focus: "Requirements, architecture, and tradeoffs.",
    },
  },
  cs_fundamentals: {
    icon: Lightbulb,
    accent: "green",
    label: "CS fundamentals",
    rubric: "Precision, contrast, concrete grounding, stated tradeoffs",
    family: "technical",
    opening:
      "Ask them to explain one core concept from the area this round covers — and say up front that you will be asking why it matters, not just what it is.",
    continuationOpening:
      "Ask them to explain one core concept from the area this round covers, picking one the earlier rounds touched but never tested. Say up front that you will be asking why it matters, not just what it is.",
    playbookId: "cs-fundamentals",
    tags: ["cs_fundamentals", "definitions"],
    supports: { codeEditor: false },
    defaults: {
      durationMinutes: 20,
      focus:
        "Core concepts, the contrasts between them, and when each applies.",
    },
  },
};

export function isTechnicalRound(
  type: InterviewRoundType | undefined,
): boolean {
  return type ? ROUND_TYPE_SPECS[type].family === "technical" : false;
}

export function supportsCodeEditor(
  type: InterviewRoundType | undefined,
): boolean {
  return type ? ROUND_TYPE_SPECS[type].supports.codeEditor : false;
}

export function defaultAnswerFormat(type: InterviewRoundType): AnswerFormat {
  return ROUND_TYPE_SPECS[type].supports.codeEditor ? "code" : "prose";
}

/** The rubric sentence split into its separate criteria. */
export function rubricCriteria(type: InterviewRoundType): string[] {
  return ROUND_TYPE_SPECS[type].rubric
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}
