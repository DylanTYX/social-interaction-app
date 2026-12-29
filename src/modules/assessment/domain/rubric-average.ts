import type { STARAnalysis, TechnicalScores } from "./response-analyzer";

/** The 0-10 average of the rubric the answer was marked on. */
export function rubricAverage(analysis: {
  technicalScores?: TechnicalScores;
  starAnalysis: STARAnalysis;
}): number {
  const { technicalScores, starAnalysis } = analysis;
  const scores = technicalScores
    ? [
        technicalScores.problemFraming,
        technicalScores.approach,
        technicalScores.correctness,
        technicalScores.complexity,
        technicalScores.communication,
        technicalScores.edgeCases,
        technicalScores.codeQuality,
      ]
    : [
        starAnalysis.situation.quality,
        starAnalysis.task.quality,
        starAnalysis.action.quality,
        starAnalysis.result.quality,
      ];
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
