import { describe, expect, test } from "bun:test";
import type { Product } from "@/server/products/product-repository";
import { createInMemoryProductFeedbackRepository } from "./in-memory-product-feedback-repository";
import { loadProductDetails } from "./load-product-details";

const product: Product = {
  id: "product_1",
  name: "Fone X",
  description: "Fone sem fio",
  imageUrl: null,
  externalLink: "https://example.com/fone-x",
  score: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
};

const fakeProducts = (items: Product[]) => ({
  async findById(id: string) {
    return items.find((item) => item.id === id) ?? null;
  },
});

describe("loadProductDetails", () => {
  test("returns null when the product does not exist", async () => {
    const result = await loadProductDetails("missing", {
      products: fakeProducts([product]),
      feedbacks: createInMemoryProductFeedbackRepository(),
    });
    expect(result).toBeNull();
  });

  test("returns the product, its reviews newest first and the summary", async () => {
    let clock = Date.parse("2026-11-10T00:00:00Z");
    const feedbacks = createInMemoryProductFeedbackRepository({
      authors: { account_1: { firstName: "Ana", lastName: "Silva" } },
      now: () => {
        clock += 60_000;
        return new Date(clock);
      },
    });
    const base = { productId: "product_1", createdBy: "account_1" };
    await feedbacks.create({ ...base, id: "f1", score: 5, comment: "Ótimo" });
    await feedbacks.create({ ...base, id: "f2", score: 2, comment: "Fraco" });
    await feedbacks.create({
      ...base,
      productId: "other",
      id: "f3",
      score: 1,
      comment: "Outro produto",
    });

    const result = await loadProductDetails("product_1", {
      products: fakeProducts([product]),
      feedbacks,
    });

    expect(result?.product).toEqual(product);
    expect(result?.feedbacks.map((feedback) => feedback.id)).toEqual([
      "f2",
      "f1",
    ]);
    expect(result?.feedbacks[0]?.author).toEqual({
      id: "account_1",
      firstName: "Ana",
      lastName: "Silva",
    });
    expect(result?.summary.average).toBe(3.5);
    expect(result?.summary.count).toBe(2);
  });

  test("returns an empty list and no average for a product without reviews", async () => {
    const result = await loadProductDetails("product_1", {
      products: fakeProducts([product]),
      feedbacks: createInMemoryProductFeedbackRepository(),
    });
    expect(result?.feedbacks).toEqual([]);
    expect(result?.summary.average).toBeNull();
  });
});
