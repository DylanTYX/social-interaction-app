/** Five weeks of practice: when each session happened and how it went. */

import type { PRESET_PERSONAS } from "@/modules/personas/domain/persona-engine";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

/** The round types the demo has questions for. */
export type PlannedRoundType = Extract<
  InterviewRoundType,
  "behavioral" | "technical_swe" | "screening"
>;

export interface PlannedSession {
  type: PlannedRoundType;
  daysAgo: number;
  /** UTC. */
  hour: number;
  /** Average the answers wander around. */
  score: number;
  persona: keyof typeof PRESET_PERSONAS;
  voice: boolean;
  answers: number;
  status?: "completed" | "abandoned";
  title?: string;
  tags?: string[];
  pinned?: boolean;
  archived?: boolean;
  withResume?: boolean;
  loop?: { group: string; index: number };
}

export const PLAN: PlannedSession[] = [
  {
    type: "screening",
    daysAgo: 34,
    hour: 19,
    score: 66,
    persona: "isabella rodriguez",
    voice: false,
    answers: 3,
    archived: true,
  },
  {
    type: "behavioral",
    daysAgo: 33,
    hour: 20,
    score: 54,
    persona: "priya sharma",
    voice: false,
    answers: 5,
  },
  {
    type: "behavioral",
    daysAgo: 31,
    hour: 19,
    score: 57,
    persona: "marcus johnson",
    voice: true,
    answers: 5,
  },
  {
    type: "technical_swe",
    daysAgo: 30,
    hour: 21,
    score: 49,
    persona: "sarah chen",
    voice: false,
    answers: 4,
  },
  {
    type: "behavioral",
    daysAgo: 28,
    hour: 18,
    score: 55,
    persona: "aisyah rahman",
    voice: false,
    answers: 5,
  },
  {
    type: "behavioral",
    daysAgo: 26,
    hour: 20,
    score: 60,
    persona: "priya sharma",
    voice: true,
    answers: 5,
  },
  {
    type: "technical_swe",
    daysAgo: 24,
    hour: 21,
    score: 53,
    persona: "lars petersen",
    voice: false,
    answers: 4,
  },
  {
    type: "behavioral",
    daysAgo: 22,
    hour: 19,
    score: 62,
    persona: "marcus johnson",
    voice: false,
    answers: 5,
    withResume: true,
  },
  {
    type: "screening",
    daysAgo: 20,
    hour: 12,
    score: 71,
    persona: "marcus johnson",
    voice: true,
    answers: 3,
    withResume: true,
  },
  {
    type: "behavioral",
    daysAgo: 19,
    hour: 20,
    score: 58,
    persona: "aisyah rahman",
    voice: true,
    answers: 5,
    withResume: true,
  },
  {
    type: "technical_swe",
    daysAgo: 17,
    hour: 21,
    score: 58,
    persona: "sarah chen",
    voice: false,
    answers: 4,
    withResume: true,
  },
  {
    type: "behavioral",
    daysAgo: 15,
    hour: 13,
    score: 61,
    persona: "priya sharma",
    voice: false,
    answers: 2,
    status: "abandoned",
  },
  {
    type: "behavioral",
    daysAgo: 14,
    hour: 19,
    score: 65,
    persona: "priya sharma",
    voice: false,
    answers: 5,
    withResume: true,
  },
  {
    type: "behavioral",
    daysAgo: 11,
    hour: 20,
    score: 67,
    persona: "marcus johnson",
    voice: true,
    answers: 5,
    withResume: true,
  },
  {
    type: "screening",
    daysAgo: 12,
    hour: 12,
    score: 73,
    persona: "isabella rodriguez",
    voice: false,
    answers: 3,
    withResume: true,
  },
  {
    type: "technical_swe",
    daysAgo: 10,
    hour: 21,
    score: 61,
    persona: "lars petersen",
    voice: false,
    answers: 4,
    withResume: true,
  },
  {
    type: "behavioral",
    daysAgo: 8,
    hour: 18,
    score: 63,
    persona: "aisyah rahman",
    voice: false,
    answers: 5,
    withResume: true,
  },
  // One interview day: a loop of three rounds.
  {
    type: "screening",
    daysAgo: 6,
    hour: 10,
    score: 76,
    persona: "marcus johnson",
    voice: true,
    answers: 3,
    withResume: true,
    loop: { group: "day", index: 0 },
    tags: ["Northwind Pay", "final round"],
  },
  {
    type: "behavioral",
    daysAgo: 6,
    hour: 11,
    score: 70,
    persona: "priya sharma",
    voice: true,
    answers: 5,
    withResume: true,
    loop: { group: "day", index: 1 },
    tags: ["Northwind Pay", "final round"],
  },
  {
    type: "technical_swe",
    daysAgo: 6,
    hour: 12,
    score: 64,
    persona: "lars petersen",
    voice: false,
    answers: 4,
    withResume: true,
    loop: { group: "day", index: 2 },
    tags: ["Northwind Pay", "final round"],
  },
  {
    type: "behavioral",
    daysAgo: 4,
    hour: 20,
    score: 72,
    persona: "marcus johnson",
    voice: true,
    answers: 5,
    withResume: true,
    title: "Northwind Pay final round rehearsal",
    pinned: true,
    tags: ["Northwind Pay"],
  },
  {
    type: "technical_swe",
    daysAgo: 2,
    hour: 21,
    score: 66,
    persona: "sarah chen",
    voice: false,
    answers: 4,
    withResume: true,
  },
  {
    type: "behavioral",
    daysAgo: 1,
    hour: 19,
    score: 74,
    persona: "priya sharma",
    voice: true,
    answers: 5,
    withResume: true,
  },
];
