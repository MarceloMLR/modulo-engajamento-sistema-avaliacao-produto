import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_STARS = 5;

type StarRatingProps = {
  /** Product rating from 0 to 5 (supports halves, e.g. 4.5). */
  value: number;
  className?: string;
  starClassName?: string;
};

/** Read-only 5-star product rating. */
export function StarRating({
  value,
  className,
  starClassName,
}: StarRatingProps) {
  const label = `Nota ${value.toLocaleString("pt-BR")} de ${MAX_STARS}`;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const fill = Math.max(0, Math.min(1, value - index));
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed, ordered stars
          <span key={index} className="relative inline-flex">
            <Star className={cn("size-4 opacity-25", starClassName)} />
            {fill > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star className={cn("size-4 fill-current", starClassName)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
