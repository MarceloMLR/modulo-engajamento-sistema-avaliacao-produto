import { Star } from "lucide-react";
import { StarRating } from "@/components/rating/star-rating";
import {
  formatAverage,
  formatReviewCount,
  type RatingSummary as RatingSummaryData,
} from "@/lib/product-feedback-summary";
import { cn } from "@/lib/utils";

/** Average score, total and how the reviews spread across 5 to 1 stars. */
export function RatingSummary({
  summary,
  className,
}: {
  summary: RatingSummaryData;
  className?: string;
}) {
  const { average, count, distribution } = summary;

  if (average === null) {
    return (
      <section
        aria-label="Resumo das avaliações"
        className={cn(
          "flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-4",
          className,
        )}
      >
        <StarRating value={0} className="text-star" />
        <p className="text-muted-foreground text-sm">Ainda sem nota</p>
      </section>
    );
  }

  return (
    <section
      aria-label="Resumo das avaliações"
      className={cn("rounded-2xl border border-border bg-card p-5", className)}
    >
      <div className="flex items-center gap-4">
        <p className="font-bold text-[2.75rem] tabular-nums leading-none tracking-[-0.03em]">
          {formatAverage(average)}
          <span className="sr-only"> de 5</span>
        </p>
        <div>
          <StarRating value={average} className="text-star" />
          <p className="mt-1 text-muted-foreground text-sm">
            {formatReviewCount(count)}
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-1.5">
        {distribution.map((row) => {
          const share = (row.count / count) * 100;
          return (
            <li
              key={row.score}
              className="grid grid-cols-[2rem_1fr_2rem] items-center gap-2.5 text-sm"
            >
              <span className="sr-only">
                {row.score} {row.score === 1 ? "estrela" : "estrelas"}:{" "}
                {formatReviewCount(row.count)}
              </span>
              <span
                aria-hidden
                className="inline-flex items-center gap-1 text-muted-foreground tabular-nums"
              >
                {row.score}
                <Star className="size-3 fill-current" />
              </span>
              <span
                aria-hidden
                className="h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-star"
                  style={{ width: `${share}%` }}
                />
              </span>
              <span
                aria-hidden
                className="text-right text-muted-foreground tabular-nums"
              >
                {row.count}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
