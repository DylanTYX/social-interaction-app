import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import {
  DRILL_CATEGORIES,
  type DrillCategory,
  type DrillCategoryMeta,
  type DrillQuestion,
} from "./categories";
import { AI_ML_QUESTIONS } from "./questions/ai-ml";
import { BEHAVIOURAL_QUESTIONS } from "./questions/behavioural";
import { CLOUD_DEVOPS_QUESTIONS } from "./questions/cloud-devops";
import { DATABASE_QUESTIONS } from "./questions/databases";
import { DSA_QUESTIONS } from "./questions/dsa";
import { HR_QUESTIONS } from "./questions/hr";
import { NETWORK_QUESTIONS } from "./questions/networks";
import { OOP_QUESTIONS } from "./questions/oop";
import { OS_QUESTIONS } from "./questions/operating-systems";
import { PROGRAMMING_QUESTIONS } from "./questions/programming";
import { RECRUITER_SCREEN_QUESTIONS } from "./questions/recruiter-screen";
import { SECURITY_QUESTIONS } from "./questions/security";
import { SYSTEM_DESIGN_QUESTIONS } from "./questions/system-design";
import { TESTING_QUESTIONS } from "./questions/testing";
import { WEB_FRONTEND_QUESTIONS } from "./questions/web-frontend";

export const DRILL_QUESTIONS: DrillQuestion[] = [
  ...BEHAVIOURAL_QUESTIONS,
  ...RECRUITER_SCREEN_QUESTIONS,
  ...HR_QUESTIONS,
  ...DSA_QUESTIONS,
  ...PROGRAMMING_QUESTIONS,
  ...TESTING_QUESTIONS,
  ...OOP_QUESTIONS,
  ...DATABASE_QUESTIONS,
  ...OS_QUESTIONS,
  ...NETWORK_QUESTIONS,
  ...SECURITY_QUESTIONS,
  ...SYSTEM_DESIGN_QUESTIONS,
  ...AI_ML_QUESTIONS,
  ...CLOUD_DEVOPS_QUESTIONS,
  ...WEB_FRONTEND_QUESTIONS,
];

export {
  DRILL_CATEGORIES,
  DRILL_GROUPS,
  type DrillCategory,
  type DrillCategoryMeta,
  type DrillGroup,
  type DrillQuestion,
} from "./categories";

export function getQuestionsForCategory(
  category: DrillCategory | "all",
): DrillQuestion[] {
  if (category === "all") return DRILL_QUESTIONS;
  return DRILL_QUESTIONS.filter((q) => q.category === category);
}

export function getCategoryMeta(category: DrillCategory): DrillCategoryMeta {
  return DRILL_CATEGORIES.find((c) => c.id === category) ?? DRILL_CATEGORIES[0];
}

export function exampleQuestionForRoundType(
  roundType: InterviewRoundType,
  seed = 0,
): string | null {
  const categories = DRILL_CATEGORIES.filter(
    (category) => category.roundType === roundType,
  ).map((category) => category.id);

  const pool = DRILL_QUESTIONS.filter((question) =>
    categories.includes(question.category),
  );

  if (pool.length === 0) return null;
  return pool[Math.abs(seed) % pool.length].prompt;
}
