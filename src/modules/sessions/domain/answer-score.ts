/** One stored answer, as the analytics endpoint reads it. */

export interface AnswerScoreRow {
  roundType: string | null;
  star: unknown;
  technical: unknown;
  specificity: unknown;
  quality: unknown;
  /** Judgements the model left out. */
  omitted: unknown;
  /** The analyzer's notes on what the answer lacked. */
  notes: unknown;
}
