import { describe, expect, test } from "bun:test";
import type { ProductReviewSummaryInput } from "@/mastra/agents/product-review-summary-agent";
import { fingerprintFeedbacks } from "./feedbacks-fingerprint";
import {
  getProductAiSummary,
  type ProductReviewSummarizer,
} from "./get-product-ai-summary";
import { createInMemoryProductAiSummaryRepository } from "./in-memory-product-ai-summary-repository";
import type { ProductAiSummary } from "./product-ai-summary-repository";

const product = {
  id: "product_1",
  name: "Fone X",
  description: "Fone sem fio",
};

const feedbacks = [
  { id: "f2", score: 2, comment: "Bateria fraca" },
  { id: "f1", score: 5, comment: "Ótimo som" },
];

const MODEL = "openai/gpt-4.1-mini";
const NOW = new Date("2026-12-01T12:00:00.000Z");

function fakeSummarizer(
  result: string | Error = "Os clientes elogiam o som.",
): ProductReviewSummarizer & { calls: ProductReviewSummaryInput[] } {
  const calls: ProductReviewSummaryInput[] = [];
  return {
    model: MODEL,
    calls,
    async summarize(input) {
      calls.push(input);
      if (result instanceof Error) throw result;
      return result;
    },
  };
}

function storedSummary(
  overrides: Partial<ProductAiSummary> = {},
): ProductAiSummary {
  return {
    productId: product.id,
    summary: "Resumo anterior.",
    sourceHash: fingerprintFeedbacks(feedbacks),
    feedbackCount: feedbacks.length,
    model: MODEL,
    generatedAt: "2026-11-30T10:00:00.000Z",
    ...overrides,
  };
}

describe("getProductAiSummary", () => {
  test("returns null without reviews and never calls the model", async () => {
    const summarizer = fakeSummarizer();
    const summaries = createInMemoryProductAiSummaryRepository();

    const result = await getProductAiSummary(
      { product, feedbacks: [] },
      { summaries, summarizer },
    );

    expect(result).toBeNull();
    expect(summarizer.calls).toHaveLength(0);
    expect(summaries.summaries.size).toBe(0);
  });

  test("generates and stores the summary the first time", async () => {
    const summarizer = fakeSummarizer("Os clientes elogiam o som.");
    const summaries = createInMemoryProductAiSummaryRepository();

    const result = await getProductAiSummary(
      { product, feedbacks },
      { summaries, summarizer, now: () => NOW },
    );

    const expected: ProductAiSummary = {
      productId: product.id,
      summary: "Os clientes elogiam o som.",
      sourceHash: fingerprintFeedbacks(feedbacks),
      feedbackCount: 2,
      model: MODEL,
      generatedAt: NOW.toISOString(),
    };
    expect(result).toEqual(expected);
    expect(summaries.summaries.get(product.id)).toEqual(expected);
    expect(summarizer.calls).toEqual([{ product, feedbacks }]);
  });

  test("reuses the stored summary while the reviews stay the same", async () => {
    const summarizer = fakeSummarizer();
    const stored = storedSummary();
    const summaries = createInMemoryProductAiSummaryRepository([stored]);

    const result = await getProductAiSummary(
      { product, feedbacks: [...feedbacks].reverse() },
      { summaries, summarizer },
    );

    expect(result).toEqual(stored);
    expect(summarizer.calls).toHaveLength(0);
  });

  test("uses the source hash given by the caller", async () => {
    const summarizer = fakeSummarizer();
    const stored = storedSummary({ sourceHash: "precomputed" });
    const summaries = createInMemoryProductAiSummaryRepository([stored]);

    const result = await getProductAiSummary(
      { product, feedbacks, sourceHash: "precomputed" },
      { summaries, summarizer },
    );

    expect(result).toEqual(stored);
    expect(summarizer.calls).toHaveLength(0);
  });

  test("regenerates and replaces the summary when the reviews change", async () => {
    const summarizer = fakeSummarizer("Resumo novo.");
    const summaries = createInMemoryProductAiSummaryRepository([
      storedSummary(),
    ]);
    const updated = [
      { id: "f3", score: 4, comment: "Confortável" },
      ...feedbacks,
    ];

    const result = await getProductAiSummary(
      { product, feedbacks: updated },
      { summaries, summarizer, now: () => NOW },
    );

    expect(result?.summary).toBe("Resumo novo.");
    expect(result?.feedbackCount).toBe(3);
    expect(result?.sourceHash).toBe(fingerprintFeedbacks(updated));
    expect(summaries.summaries.get(product.id)).toEqual(result ?? undefined);
    expect(summarizer.calls).toHaveLength(1);
  });

  test("regenerates when the model changed", async () => {
    const summarizer = fakeSummarizer("Resumo do novo modelo.");
    const summaries = createInMemoryProductAiSummaryRepository([
      storedSummary({ model: "openai/gpt-4o-mini" }),
    ]);

    const result = await getProductAiSummary(
      { product, feedbacks },
      { summaries, summarizer },
    );

    expect(result?.summary).toBe("Resumo do novo modelo.");
    expect(result?.model).toBe(MODEL);
  });

  test("falls back to the previous summary when generating fails", async () => {
    const failure = new Error("model unavailable");
    const summarizer = fakeSummarizer(failure);
    const stored = storedSummary({ sourceHash: "outdated" });
    const summaries = createInMemoryProductAiSummaryRepository([stored]);
    const errors: unknown[] = [];

    const result = await getProductAiSummary(
      { product, feedbacks },
      { summaries, summarizer, onError: (error) => errors.push(error) },
    );

    expect(result).toEqual(stored);
    expect(errors).toEqual([failure]);
  });

  test("throws when generating fails and there is no previous summary", async () => {
    const summarizer = fakeSummarizer(new Error("model unavailable"));
    const summaries = createInMemoryProductAiSummaryRepository();

    await expect(
      getProductAiSummary({ product, feedbacks }, { summaries, summarizer }),
    ).rejects.toThrow("model unavailable");
  });

  test("still returns the new summary when storing it fails", async () => {
    const failure = new Error("database down");
    const summarizer = fakeSummarizer("Resumo novo.");
    const errors: unknown[] = [];

    const result = await getProductAiSummary(
      { product, feedbacks },
      {
        summaries: {
          findByProduct: async () => null,
          save: async () => {
            throw failure;
          },
        },
        summarizer,
        onError: (error) => errors.push(error),
      },
    );

    expect(result?.summary).toBe("Resumo novo.");
    expect(errors).toEqual([failure]);
  });

  test("does not call the model when the stored summary cannot be read", async () => {
    const summarizer = fakeSummarizer();

    await expect(
      getProductAiSummary(
        { product, feedbacks },
        {
          summaries: {
            findByProduct: async () => {
              throw new Error("relation does not exist");
            },
            save: async () => {},
          },
          summarizer,
        },
      ),
    ).rejects.toThrow("relation does not exist");
    expect(summarizer.calls).toHaveLength(0);
  });
});
