import "server-only";
import { mastra } from "@/mastra";
import {
  PRODUCT_REVIEW_SUMMARY_MODEL,
  summarizeProductReviews,
} from "@/mastra/agents/product-review-summary-agent";
import type { ProductReviewSummarizer } from "./get-product-ai-summary";

/** The summarizer used by the product page: the registered Mastra agent. */
export function createMastraProductReviewSummarizer(): ProductReviewSummarizer {
  const agent = mastra.getAgent("productReviewSummaryAgent");
  return {
    model: PRODUCT_REVIEW_SUMMARY_MODEL,
    summarize: (input) => summarizeProductReviews(agent, input),
  };
}
