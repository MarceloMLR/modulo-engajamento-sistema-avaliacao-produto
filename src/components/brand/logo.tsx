import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Product wordmark: a star (a product rating) in a soft tile, plus the name. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-lg border border-[color-mix(in_oklab,currentColor_18%,transparent)] bg-[color-mix(in_oklab,currentColor_8%,transparent)]"
      >
        <Star className="size-4 fill-current" />
      </span>
      <span className="font-semibold text-sm">Avaliação de Produto</span>
    </span>
  );
}
