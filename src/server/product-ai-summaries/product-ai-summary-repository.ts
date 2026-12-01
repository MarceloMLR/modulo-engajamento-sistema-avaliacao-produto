/** AI-generated overview of every review of a product, one per product. */
export type ProductAiSummary = {
  productId: string;
  summary: string;
  /** Fingerprint of the reviews the summary was generated from. */
  sourceHash: string;
  /** Number of reviews the summary was generated from. */
  feedbackCount: number;
  /** Model that wrote it, in Mastra's format (e.g. `openai/gpt-4.1-mini`). */
  model: string;
  /** ISO 8601 timestamp. */
  generatedAt: string;
};

export interface ProductAiSummaryRepository {
  /** The product's stored summary, or `null` when none was generated yet. */
  findByProduct(productId: string): Promise<ProductAiSummary | null>;
  /** Creates the product's summary or replaces the previous one. */
  save(summary: ProductAiSummary): Promise<void>;
}
