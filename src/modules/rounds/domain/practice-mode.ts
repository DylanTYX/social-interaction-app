export const PRACTICE_MODES = ["text", "voice"] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];
