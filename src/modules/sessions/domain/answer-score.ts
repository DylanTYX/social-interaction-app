/** One stored answer, as the analytics endpoint reads it. */
export interface AnswerScoreRow {
  roundType: string | null;
  /** The marks in the stored analysis; read them with `readCriteria`. */
  analysis: unknown;
  /** The analyzer's notes on what the answer lacked. */
  notes: unknown;
}
