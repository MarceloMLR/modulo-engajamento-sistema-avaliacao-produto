import type { ProductReviewSummaryInput } from "@/mastra/agents/product-review-summary-agent";
import type { ProductFeedback } from "@/server/product-feedbacks/product-feedback-repository";
import type { Product } from "@/server/products/product-repository";
import { fingerprintFeedbacks } from "./feedbacks-fingerprint";
import type {
  ProductAiSummary,
  ProductAiSummaryRepository,
} from "./product-ai-summary-repository";

/** Writes the summary text; implemented by the Mastra agent. */
export type ProductReviewSummarizer = {
  /** Stored with each summary: switching models makes them out of date. */
  model: string;
  summarize(input: ProductReviewSummaryInput): Promise<string>;
};

export type GetProductAiSummaryInput = {
  product: Pick<Product, "id" | "name" | "description">;
  /** Every review of the product. */
  feedbacks: Pick<ProductFeedback, "id" | "score" | "comment">[];
  /** `fingerprintFeedbacks(feedbacks)`, when the caller already has it. */
  sourceHash?: string;
};

export type GetProductAiSummaryDependencies = {
  summaries: ProductAiSummaryRepository;
  summarizer: ProductReviewSummarizer;
  now?: () => Date;
  /** Reports failures that still let a summary be shown. */
  onError?: (error: unknown) => void;
};

const logError = (error: unknown) =>
  console.error("[ai-summary] recovered from a failure", error);

/**
 * AI summary of a product's reviews, or `null` when there are no reviews.
 *
 * The stored summary is reused while the reviews it came from and the model
 * stay the same, so the model only runs when something changed. Otherwise a
 * new summary is generated and stored. If generating fails, the previous
 * summary (if any) is returned instead of an error; if storing fails, the new
 * summary is still returned.
 */
export async function getProductAiSummary(
  {
    product,
    feedbacks,
    sourceHash = fingerprintFeedbacks(feedbacks),
  }: GetProductAiSummaryInput,
  {
    summaries,
    summarizer,
    now = () => new Date(),
    onError = logError,
  }: GetProductAiSummaryDependencies,
): Promise<ProductAiSummary | null> {
  if (feedbacks.length === 0) return null;

  const stored = await summaries.findByProduct(product.id);
  if (
    stored &&
    stored.sourceHash === sourceHash &&
    stored.model === summarizer.model
  ) {
    return stored;
  }

  let summary: string;
  try {
    summary = await summarizer.summarize({ product, feedbacks });
  } catch (error) {
    if (!stored) throw error;
    onError(error);
    return stored;
  }

  const fresh: ProductAiSummary = {
    productId: product.id,
    summary,
    sourceHash,
    feedbackCount: feedbacks.length,
    model: summarizer.model,
    generatedAt: now().toISOString(),
  };

  try {
    await summaries.save(fresh);
  } catch (error) {
    onError(error);
  }
  return fresh;
}
