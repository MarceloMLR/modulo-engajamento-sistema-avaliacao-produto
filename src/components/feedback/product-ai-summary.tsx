import { Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatReviewCount } from "@/lib/product-feedback-summary";
import { cn } from "@/lib/utils";

const TITLE_ID = "ai-summary-title";

/** Card shell shared by every state, so the summary never shifts the layout. */
function AiSummaryCard({
  children,
  className,
  busy,
}: {
  children: React.ReactNode;
  className?: string;
  busy?: boolean;
}) {
  return (
    <section
      aria-labelledby={TITLE_ID}
      aria-busy={busy || undefined}
      className={cn(
        "ai-surface relative overflow-hidden rounded-2xl border border-primary/25 p-5 sm:p-6",
        className,
      )}
    >
      <h2
        id={TITLE_ID}
        className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary text-xs ring-1 ring-primary/20"
      >
        <Sparkles aria-hidden className="size-3.5" />
        Resumo por IA
      </h2>
      {children}
    </section>
  );
}

/**
 * The AI overview of every review, highlighted between the product and the
 * review list. Says how many reviews it covers and that it can be wrong.
 */
export function ProductAiSummary({
  summary,
  feedbackCount,
  className,
}: {
  summary: string;
  feedbackCount: number;
  className?: string;
}) {
  return (
    <AiSummaryCard className={className}>
      <p className="mt-4 whitespace-pre-line text-pretty text-[1.0625rem] leading-relaxed [overflow-wrap:anywhere]">
        {summary}
      </p>
      <p className="mt-4 text-muted-foreground text-xs">
        Gerado por IA a partir de {formatReviewCount(feedbackCount)}. Pode
        conter imprecisões.
      </p>
    </AiSummaryCard>
  );
}

/** Shown while the agent reads the reviews (a few seconds). */
export function ProductAiSummarySkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <AiSummaryCard className={className} busy>
      <output className="mt-4 block text-muted-foreground text-sm">
        Analisando as avaliações…
      </output>
      <Skeleton className="mt-3 h-4 w-full bg-primary/10" />
      <Skeleton className="mt-2 h-4 w-11/12 bg-primary/10" />
      <Skeleton className="mt-2 h-4 w-2/3 bg-primary/10" />
    </AiSummaryCard>
  );
}

/** The summary could not be generated; the reviews below are unaffected. */
export function ProductAiSummaryUnavailable({
  className,
}: {
  className?: string;
}) {
  return (
    <AiSummaryCard className={className}>
      <p className="mt-4 text-muted-foreground text-sm">
        Não foi possível gerar o resumo agora. Tente recarregar a página mais
        tarde.
      </p>
    </AiSummaryCard>
  );
}
