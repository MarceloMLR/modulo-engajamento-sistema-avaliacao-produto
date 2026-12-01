type ScoredFeedback = { score: number; createdAt: string };

export type RatingSummary = {
  /** Average score rounded to one decimal, or `null` without reviews. */
  average: number | null;
  count: number;
  /** Number of reviews per score, from 5 stars down to 1. */
  distribution: { score: number; count: number }[];
};

const SCORES_DESC = [5, 4, 3, 2, 1];

/** Average, total and per-score distribution, computed from loaded reviews. */
export function summarizeRatings(feedbacks: ScoredFeedback[]): RatingSummary {
  const count = feedbacks.length;
  const total = feedbacks.reduce((sum, feedback) => sum + feedback.score, 0);

  return {
    average: count === 0 ? null : Math.round((total / count) * 10) / 10,
    count,
    distribution: SCORES_DESC.map((score) => ({
      score,
      count: feedbacks.filter((feedback) => feedback.score === score).length,
    })),
  };
}

/** Newest first. Returns a new array; the input is not mutated. */
export function sortNewestFirst<T extends ScoredFeedback>(feedbacks: T[]): T[] {
  return [...feedbacks].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

/** "1 avaliação", "12 avaliações", "Nenhuma avaliação". */
export function formatReviewCount(count: number): string {
  if (count === 0) return "Nenhuma avaliação";
  return `${count.toLocaleString("pt-BR")} ${count === 1 ? "avaliação" : "avaliações"}`;
}

/** "4,3" (pt-BR decimal comma, always one decimal). */
export function formatAverage(average: number): string {
  return average.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}
