import { MessageSquareText } from "lucide-react";
import { StarRating } from "@/components/rating/star-rating";
import { getDisplayName } from "@/lib/feedback-avatar";
import { formatFullDate, formatRelativeDate } from "@/lib/feedback-date";
import type { ProductFeedback } from "@/server/product-feedbacks/product-feedback-repository";
import { AuthorAvatar } from "./author-avatar";

type FeedbackListProps = {
  feedbacks: ProductFeedback[];
  /** Reference time for relative dates ("há 2 dias"). */
  now: Date;
};

/** Every review of a product, newest first. */
export function FeedbackList({ feedbacks, now }: FeedbackListProps) {
  if (feedbacks.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-border border-dashed px-6 py-12 text-center">
        <span
          aria-hidden
          className="flex size-11 items-center justify-center rounded-full bg-star/15 text-star"
        >
          <MessageSquareText className="size-5" />
        </span>
        <p className="mt-4 font-semibold">Ninguém avaliou este produto ainda</p>
        <p className="mt-1 max-w-[38ch] text-muted-foreground text-sm">
          Conte o que achou e ajude quem está decidindo se vale a pena.
        </p>
      </div>
    );
  }

  return (
    <ol className="divide-y divide-border border-border border-y">
      {feedbacks.map((feedback) => {
        const name = getDisplayName(
          feedback.author.firstName,
          feedback.author.lastName,
        );
        return (
          <li key={feedback.id} className="flex gap-4 py-6">
            <AuthorAvatar author={feedback.author} className="mt-0.5" />
            <article
              className="min-w-0 flex-1"
              aria-label={`Avaliação de ${name}`}
            >
              <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="font-semibold text-[0.9375rem]">{name}</p>
                <time
                  dateTime={feedback.createdAt}
                  title={formatFullDate(feedback.createdAt)}
                  className="text-muted-foreground text-xs"
                >
                  {formatRelativeDate(feedback.createdAt, now)}
                </time>
              </header>
              <StarRating
                value={feedback.score}
                className="mt-1.5 gap-0.5 text-star"
                starClassName="size-3.5"
              />
              <p className="mt-2.5 whitespace-pre-line text-pretty text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere]">
                {feedback.comment}
              </p>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
