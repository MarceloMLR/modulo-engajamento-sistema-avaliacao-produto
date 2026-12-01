import { Suspense } from "react";
import {
  ProductAiSummary,
  ProductAiSummarySkeleton,
  ProductAiSummaryUnavailable,
} from "@/components/feedback/product-ai-summary";
import {
  type GetProductAiSummaryInput,
  getProductAiSummary,
} from "@/server/product-ai-summaries/get-product-ai-summary";
import { createMastraProductReviewSummarizer } from "@/server/product-ai-summaries/mastra-product-review-summarizer";
import type { ProductAiSummary as ProductAiSummaryData } from "@/server/product-ai-summaries/product-ai-summary-repository";
import { createSupabaseProductAiSummaryRepository } from "@/server/product-ai-summaries/supabase-product-ai-summary-repository";

type AiSummaryProps = Required<GetProductAiSummaryInput> & {
  className?: string;
};

/**
 * AI summary of the reviews. Generating it can take a few seconds, so it
 * streams behind its own boundary and never holds back the product and the
 * reviews. Render it with `key={sourceHash}`: after a new review, a fresh
 * boundary shows the skeleton instead of making the refresh wait for the model.
 */
export function AiSummary({ className, ...input }: AiSummaryProps) {
  return (
    <Suspense fallback={<ProductAiSummarySkeleton className={className} />}>
      <LoadedAiSummary {...input} className={className} />
    </Suspense>
  );
}

async function LoadedAiSummary({ className, ...input }: AiSummaryProps) {
  let summary: ProductAiSummaryData | null;
  try {
    summary = await getProductAiSummary(input, {
      summaries: createSupabaseProductAiSummaryRepository(),
      summarizer: createMastraProductReviewSummarizer(),
    });
  } catch (error) {
    // The summary is an extra: a failure must not take the page down.
    console.error("[ai-summary] failed to load the product summary", error);
    return <ProductAiSummaryUnavailable className={className} />;
  }

  if (!summary) return null;
  return (
    <ProductAiSummary
      summary={summary.summary}
      feedbackCount={summary.feedbackCount}
      className={className}
    />
  );
}
