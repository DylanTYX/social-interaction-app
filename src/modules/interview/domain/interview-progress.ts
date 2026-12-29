export interface InterviewProgress {
  answered: number;
  total: number;
}

export function isInterviewOver({
  answered,
  total,
}: InterviewProgress): boolean {
  return answered >= total;
}

/** "Question 2 of 6". */
export function describeProgress(progress: InterviewProgress): string {
  return isInterviewOver(progress)
    ? `${progress.total} of ${progress.total} answered`
    : `Question ${progress.answered + 1} of ${progress.total}`;
}

export function suggestedBreakMinutes(durationMinutes: number): number {
  if (durationMinutes >= 45) return 10;
  if (durationMinutes >= 20) return 5;
  return 0;
}
