import type {
  ProductAiSummary,
  ProductAiSummaryRepository,
} from "./product-ai-summary-repository";

/** Test double: one summary per product, like the table's primary key. */
export function createInMemoryProductAiSummaryRepository(
  initial: ProductAiSummary[] = [],
): ProductAiSummaryRepository & {
  summaries: Map<string, ProductAiSummary>;
} {
  const summaries = new Map(
    initial.map((summary) => [summary.productId, summary]),
  );

  return {
    summaries,
    async findByProduct(productId) {
      return summaries.get(productId) ?? null;
    },
    async save(summary) {
      summaries.set(summary.productId, summary);
    },
  };
}
