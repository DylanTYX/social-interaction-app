/** Scores are stored from 0 to 100 and shown out of 5. */

export function toFive(score: number): number {
  return Math.min(5, Math.max(1, score / 20));
}

/** "3.4", or a dash when there is no score. */
export function formatScore(score: number | null): string {
  return score === null ? "—" : toFive(score).toFixed(1);
}

/** The difference between two stored scores: "+0.4", "−0.2" or "0.0". */
export function formatScoreChange(change: number): string {
  const tenths = Math.round(change / 2) / 10;
  if (tenths === 0) return "0.0";
  return `${tenths > 0 ? "+" : "−"}${Math.abs(tenths).toFixed(1)}`;
}
