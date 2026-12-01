import { describe, expect, test } from "bun:test";
import type { ProductFeedbackInput } from "@/lib/validation/product-feedback";
import { createProductFeedback } from "./create-product-feedback";
import { createInMemoryProductFeedbackRepository } from "./in-memory-product-feedback-repository";
import { ProductNotFoundError } from "./product-feedback-repository";

const input: ProductFeedbackInput = {
  productId: "product_1",
  score: 4,
  comment: "Muito bom, chegou rápido.",
};

describe("createProductFeedback", () => {
  test("stores the review with a nanoid and the author from the session", async () => {
    const feedbacks = createInMemoryProductFeedbackRepository({
      productIds: ["product_1"],
    });

    const result = await createProductFeedback(input, {
      feedbacks,
      authorId: "account_1",
    });

    expect(result.id).toMatch(/^[A-Za-z0-9_-]{21}$/);
    expect(feedbacks.feedbacks).toHaveLength(1);
    expect(feedbacks.feedbacks[0]).toMatchObject({
      id: result.id,
      productId: "product_1",
      score: 4,
      comment: "Muito bom, chegou rápido.",
      createdBy: "account_1",
    });
  });

  test("ignores a createdBy sent in the input", async () => {
    const feedbacks = createInMemoryProductFeedbackRepository();
    const forged = {
      ...input,
      createdBy: "someone_else",
    } as ProductFeedbackInput;

    await createProductFeedback(forged, {
      feedbacks,
      authorId: "account_1",
      generateId: () => "feedback_1",
    });

    expect(feedbacks.feedbacks[0]?.createdBy).toBe("account_1");
  });

  test("allows more than one review per person on the same product", async () => {
    const feedbacks = createInMemoryProductFeedbackRepository();
    const deps = { feedbacks, authorId: "account_1" };

    await createProductFeedback(input, deps);
    await createProductFeedback({ ...input, score: 2 }, deps);

    expect(feedbacks.feedbacks).toHaveLength(2);
  });

  test("fails with ProductNotFoundError when the product does not exist", async () => {
    const feedbacks = createInMemoryProductFeedbackRepository({
      productIds: ["product_1"],
    });

    await expect(
      createProductFeedback(
        { ...input, productId: "missing" },
        { feedbacks, authorId: "account_1" },
      ),
    ).rejects.toBeInstanceOf(ProductNotFoundError);
    expect(feedbacks.feedbacks).toHaveLength(0);
  });
});
