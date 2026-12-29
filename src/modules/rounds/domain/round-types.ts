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
import type { InterviewRoundType } from "./interview-rounds";

/** Which kind of judging and questioning a round type uses. */
export type RoundFamily = "behavioural" | "technical";

interface RoundTypeSpec {
  label: string;
  icon: LucideIcon;
  accent: TileColor;
  /** What the round is about, in a few words. */
  hint: string;
  /** How the interviewer opens the first round of the day. */
  opening: string;
  /** How the interviewer opens this round when it follows another. */
  continuationOpening: string;
  family: RoundFamily;
  /** How the interviewer runs the whole round. */
  guidance: string;
  supports: {
    codeEditor: boolean;
  };
  defaults: {
    focus: string;
    /** Only used when `supports.codeEditor` is true. */
    language?: CodeLanguage;
  };
}

export const ROUND_TYPE_SPECS: Record<InterviewRoundType, RoundTypeSpec> = {
  screening: {
    icon: MessageSquare,
    accent: "teal",
    label: "Screening call",
    hint: "Your background and motivation",
    family: "behavioural",
    opening:
      "Ask them to introduce themselves and what drew them to this role.",
    continuationOpening:
      "Skip the background tour — a colleague already took it. Ask what specifically drew them to this role, and why now.",
    guidance:
      "For screening rounds, keep it concise. Test motivation, role fit, and communication clarity.",
    supports: { codeEditor: false },
    defaults: {
      focus: "Background, motivation, and role fit.",
    },
  },
  behavioral: {
    icon: Users,
    accent: "purple",
    label: "Behavioural",
    hint: "Stories from your past work",
    family: "behavioural",
    opening:
      "Ask them to tell you about themselves and how they got to where they are now.",
    continuationOpening:
      "Skip the career walkthrough — a colleague already has it. Pick one thing the earlier rounds left unproven and ask for a specific story about a time they faced it.",
    guidance:
      "For behavioral answers, probe whatever part of the story is missing: the situation, what they were responsible for, what they did, and the result.",
    supports: { codeEditor: false },
    defaults: {
      focus: "STAR stories, ownership, conflict, and ambiguity.",
    },
  },
  hr: {
    icon: Heart,
    accent: "pink",
    label: "HR",
    hint: "Motivation, teamwork and logistics",
    family: "behavioural",
    opening:
      "Ask them to walk you through their background and what they are looking for in their next role.",
    continuationOpening:
      "Skip the background walkthrough — a colleague already covered it. Ask what they are looking for in their next role and what would make them say yes to this one.",
    guidance:
      "For HR rounds, cover what a People partner actually asks: why this role and this company, how they work with others, notice period and timing, and what they are looking for next.",
    supports: { codeEditor: false },
    defaults: {
      focus: "Motivation, working with others, and practical expectations.",
    },
  },
  technical_swe: {
    icon: Code2,
    accent: "blue",
    label: "Coding",
    hint: "Solve a problem in an editor",
    family: "technical",
    // The problem goes in a ```problem fence so it is shown on screen and not
    // read aloud (see problem-statement.ts).
    opening:
      "Set the coding problem you want them to solve, concretely and in full. Write the whole statement — the task, the input and output, any constraints, and one worked example — inside a fenced block tagged problem, because it is shown on screen rather than read out. Outside the block say only one or two short sentences: that the problem is on screen, and that you would like them to think out loud before writing any code.",
    continuationOpening:
      "Set the coding problem you want them to solve, concretely and in full. Write the whole statement — the task, the input and output, any constraints, and one worked example — inside a fenced block tagged problem, because it is shown on screen rather than read out. Outside the block say only one or two short sentences: that this round is hands-on, since the earlier ones were conversation, that the problem is on screen, and that you would like them to think out loud before writing any code.",
    guidance:
      "For technical rounds, make the candidate clarify constraints before solving. Ask about edge cases and complexity. If you set a new coding problem, write its full statement in a fenced block tagged problem and say only a short line about it.",
    supports: { codeEditor: true },
    defaults: {
      focus: "Algorithmic problem solving and communication.",
      language: "python",
    },
  },
  system_design: {
    icon: Network,
    accent: "indigo",
    label: "System design",
    hint: "Sketch out a large system",
    family: "technical",
    opening:
      "State the system you want them to design and the scale it has to handle, then ask how they would approach it.",
    continuationOpening:
      "State the system you want them to design and the scale it has to handle, then ask how they would approach it. Pick one adjacent to work the earlier rounds surfaced, so the round tests design and not domain luck.",
    guidance:
      "For system design, start with requirements and users, then high-level architecture, then deepen one component and its tradeoffs.",
    supports: { codeEditor: false },
    defaults: {
      focus: "Requirements, architecture, and tradeoffs.",
    },
  },
  cs_fundamentals: {
    icon: Lightbulb,
    accent: "green",
    label: "CS fundamentals",
    hint: "Short questions on core concepts",
    family: "technical",
    opening:
      "Ask them to explain one core concept from the area this round covers — and say up front that you will be asking why it matters, not just what it is.",
    continuationOpening:
      "Ask them to explain one core concept from the area this round covers, picking one the earlier rounds touched but never tested. Say up front that you will be asking why it matters, not just what it is.",
    guidance:
      "For CS fundamentals rounds, never accept the definition alone. Once they have defined it, ask for a concrete case where it mattered, and then ask when the alternative would be the better choice. A candidate who can only recite has not shown they understand it.",
    supports: { codeEditor: false },
    defaults: {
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
