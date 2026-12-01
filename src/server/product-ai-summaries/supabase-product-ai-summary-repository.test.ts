import { describe, expect, mock, test } from "bun:test";

// `server-only` throws outside a React Server environment; the module under
// test only needs it as a guard against client bundles.
mock.module("server-only", () => ({}));

const { mapProductAiSummaryRow, toProductAiSummaryRow } = await import(
  "./supabase-product-ai-summary-repository"
);

describe("mapProductAiSummaryRow", () => {
  test("maps the row and normalizes the timestamp to UTC", () => {
    expect(
      mapProductAiSummaryRow({
        product_id: "product_1",
        summary: "Os clientes elogiam o som.",
        source_hash: "abc",
        feedback_count: 3,
        model: "openai/gpt-4.1-mini",
        generated_at: "2026-12-01T09:00:00.5-03:00",
      }),
    ).toEqual({
      productId: "product_1",
      summary: "Os clientes elogiam o som.",
      sourceHash: "abc",
      feedbackCount: 3,
      model: "openai/gpt-4.1-mini",
      generatedAt: "2026-12-01T12:00:00.500Z",
    });
  });
});

describe("toProductAiSummaryRow", () => {
  test("maps a summary to the table columns", () => {
    expect(
      toProductAiSummaryRow({
        productId: "product_1",
        summary: "Resumo.",
        sourceHash: "abc",
        feedbackCount: 1,
        model: "openai/gpt-4.1-mini",
        generatedAt: "2026-12-01T12:00:00.000Z",
      }),
    ).toEqual({
      product_id: "product_1",
      summary: "Resumo.",
      source_hash: "abc",
      feedback_count: 1,
      model: "openai/gpt-4.1-mini",
      generated_at: "2026-12-01T12:00:00.000Z",
    });
  });
});
