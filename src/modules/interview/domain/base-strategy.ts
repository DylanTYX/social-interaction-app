import type {
  AnalysisResult,
  InterviewStrategy,
  STARAnalysis,
  TechnicalScores,
} from "@/modules/assessment/domain/response-analyzer";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";

/** A neutral 5 for any score the model left out or got wrong. */
function score(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 5;
}

function averageStar(star: STARAnalysis): number {
  return (
    (score(star?.situation?.quality) +
      score(star?.task?.quality) +
      score(star?.action?.quality) +
      score(star?.result?.quality)) /
    4
  );
}

function averageTechnical(scores: TechnicalScores): number {
  return (
    (score(scores.problemFraming) +
      score(scores.approach) +
      score(scores.correctness) +
      score(scores.complexity) +
      score(scores.communication) +
      score(scores.edgeCases) +
      score(scores.codeQuality)) /
    7
  );
}

export function usesTechnicalRubric(analysis: AnalysisResult): boolean {
  if (analysis.technicalScores) return true;
  return isTechnicalRound(analysis.roundType);
}

export function getVaguenessWeight(analysis: AnalysisResult): number {
  const baseVagueness = score(analysis.specificityMetrics?.vaguenessScore);
  const lowConfidencePenalty =
    10 - score(analysis.confidenceIndicators?.assertivenessScore);

  // The analyzer returns zeroed STAR scores for technical rounds.
  const rubricPenalty = usesTechnicalRubric(analysis)
    ? 10 -
      Math.round(
        analysis.technicalScores
          ? averageTechnical(analysis.technicalScores)
          : 5,
      )
    : 10 - Math.round(averageStar(analysis.starAnalysis));

  return baseVagueness + lowConfidencePenalty / 2 + rubricPenalty / 2;
}

function chooseBehavioralStrategy(analysis: AnalysisResult): InterviewStrategy {
  // Older stored analyses may have an incomplete STAR block.
  const { starAnalysis, specificityMetrics } = analysis;

  if (!starAnalysis?.situation?.present || !starAnalysis?.task?.present) {
    return "CLARIFY_SITUATION";
  }

  if ((starAnalysis?.action?.specificity ?? 0) < 4) {
    return "DRILL_SPECIFICITY";
  }

  if ((starAnalysis?.action?.ownership ?? 0) < 5) {
    return "CHALLENGE_OWNERSHIP";
  }

  if (!starAnalysis?.result?.present || !starAnalysis?.result?.quantified) {
    return "EXPLORE_RESULT";
  }

  if ((specificityMetrics?.vaguenessScore ?? 5) > 6) {
    return "DRILL_SPECIFICITY";
  }

  if (analysis.overallScore > 75) {
    return "ACKNOWLEDGE_STRENGTH";
  }

  return "PROBE_ACTION";
}

function chooseTechnicalStrategy(analysis: AnalysisResult): InterviewStrategy {
  const t = analysis.technicalScores;

  if (!t) {
    return analysis.overallScore > 75 ? "ACKNOWLEDGE_STRENGTH" : "PROBE_ACTION";
  }

  if (score(t.problemFraming) < 5) {
    return "CLARIFY_SITUATION";
  }

  if (score(t.approach) < 5 || score(t.communication) < 4) {
    return "ASSESS_THINKING";
  }

  if (score(t.correctness) < 5) {
    return "PROBE_ACTION";
  }

  if (score(t.complexity) < 5 || score(t.edgeCases) < 5) {
    return "DRILL_SPECIFICITY";
  }

  if (score(t.codeQuality) < 5) {
    return "CHALLENGE_OWNERSHIP";
  }

  if (analysis.overallScore > 75) {
    return "ACKNOWLEDGE_STRENGTH";
  }

  return "PROBE_ACTION";
}

export function chooseStrategy(analysis: AnalysisResult): InterviewStrategy {
  return usesTechnicalRubric(analysis)
    ? chooseTechnicalStrategy(analysis)
    : chooseBehavioralStrategy(analysis);
}
