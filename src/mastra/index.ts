import { Mastra } from "@mastra/core/mastra";
import { InMemoryStore } from "@mastra/core/storage";
import { productReviewSummaryAgent } from "./agents/product-review-summary-agent";

/** Registry of the internal agents (see docs/ARCHITECTURE.md). */
export const mastra = new Mastra({
  agents: { productReviewSummaryAgent },
  // The agents keep no memory between calls, and the review summaries are
  // stored in Supabase (products_ai_summaries), so Mastra's own storage does
  // not need to be durable. Set explicitly to state that choice.
  storage: new InMemoryStore({ id: "mastra-runtime" }),
});
