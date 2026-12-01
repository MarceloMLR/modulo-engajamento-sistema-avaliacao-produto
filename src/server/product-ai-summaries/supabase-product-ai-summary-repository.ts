import "server-only";
import { getSupabaseClient } from "@/server/supabase/client";
import type {
  ProductAiSummary,
  ProductAiSummaryRepository,
} from "./product-ai-summary-repository";

const TABLE = "products_ai_summaries";
const SUMMARY_COLUMNS =
  "product_id, summary, source_hash, feedback_count, model, generated_at";

export type ProductAiSummaryRow = {
  product_id: string;
  summary: string;
  source_hash: string;
  feedback_count: number;
  model: string;
  generated_at: string;
};

export function mapProductAiSummaryRow(
  row: ProductAiSummaryRow,
): ProductAiSummary {
  return {
    productId: row.product_id,
    summary: row.summary,
    sourceHash: row.source_hash,
    feedbackCount: row.feedback_count,
    model: row.model,
    // PostgREST returns `timestamptz` with an offset; normalize to ISO 8601 UTC.
    generatedAt: new Date(row.generated_at).toISOString(),
  };
}

export function toProductAiSummaryRow(
  summary: ProductAiSummary,
): ProductAiSummaryRow {
  return {
    product_id: summary.productId,
    summary: summary.summary,
    source_hash: summary.sourceHash,
    feedback_count: summary.feedbackCount,
    model: summary.model,
    generated_at: summary.generatedAt,
  };
}

export function createSupabaseProductAiSummaryRepository(): ProductAiSummaryRepository {
  return {
    async findByProduct(productId) {
      const { data, error } = await getSupabaseClient()
        .from(TABLE)
        .select(SUMMARY_COLUMNS)
        .eq("product_id", productId)
        .maybeSingle()
        .overrideTypes<ProductAiSummaryRow | null, { merge: false }>();

      if (error) {
        throw new Error(`Failed to find product AI summary: ${error.message}`);
      }
      return data ? mapProductAiSummaryRow(data) : null;
    },

    async save(summary) {
      const { error } = await getSupabaseClient()
        .from(TABLE)
        .upsert(toProductAiSummaryRow(summary), { onConflict: "product_id" });

      if (error) {
        throw new Error(`Failed to save product AI summary: ${error.message}`);
      }
    },
  };
}
