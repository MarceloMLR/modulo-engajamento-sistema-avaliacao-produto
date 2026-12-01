"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const SCORES = [1, 2, 3, 4, 5];
const SCORE_LABELS: Record<number, string> = {
  1: "Péssimo",
  2: "Ruim",
  3: "Regular",
  4: "Bom",
  5: "Excelente",
};

type StarRatingInputProps = {
  name: string;
  /** Selected score from 1 to 5, or 0 when nothing is selected yet. */
  value: number;
  onChange: (score: number) => void;
  onBlur?: () => void;
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the element describing the field (e.g. its error message). */
  describedBy?: string;
};

/**
 * 1-to-5 star picker built on native radio buttons, so it is a real radio
 * group: Tab focuses it and the arrow keys change the score. Hovering previews
 * the score before clicking. Render it inside a `<fieldset>` with a legend.
 */
export function StarRatingInput({
  name,
  value,
  onChange,
  onBlur,
  disabled,
  invalid,
  describedBy,
}: StarRatingInputProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const preview = disabled ? value : (hovered ?? value);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: hover preview only; the radios handle input */}
      <div className="-ml-1 flex" onMouseLeave={() => setHovered(null)}>
        {SCORES.map((score) => {
          const filled = score <= preview;
          return (
            <label
              key={score}
              onMouseEnter={() => setHovered(score)}
              className={cn(
                "rounded-md p-1 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
            >
              <input
                type="radio"
                name={name}
                value={score}
                checked={value === score}
                onChange={() => onChange(score)}
                onBlur={onBlur}
                disabled={disabled}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                aria-label={`Nota ${score} de 5: ${SCORE_LABELS[score]}`}
                className="sr-only"
              />
              <Star
                aria-hidden
                strokeWidth={1.75}
                className={cn(
                  "size-8 motion-safe:transition-[color,fill,transform] motion-safe:duration-150",
                  filled
                    ? "fill-star text-star"
                    : invalid
                      ? "text-destructive/60"
                      : "text-muted-foreground/45",
                  !disabled && hovered === score && "motion-safe:scale-110",
                )}
              />
            </label>
          );
        })}
      </div>
      <span
        aria-hidden
        className={cn(
          "text-sm",
          preview ? "font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {preview ? SCORE_LABELS[preview] : "Escolha de 1 a 5 estrelas"}
      </span>
    </div>
  );
}
