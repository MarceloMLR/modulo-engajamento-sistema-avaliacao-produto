import { describe, expect, mock, test } from "bun:test";

// `server-only` throws outside a React Server environment; the module under
// test only needs it as a guard against client bundles.
mock.module("server-only", () => ({}));

const { mapProductFeedbackRow, toCreateError } = await import(
  "./supabase-product-feedback-repository"
);
const { AuthorNotFoundError, ProductNotFoundError } = await import(
  "./product-feedback-repository"
);

describe("mapProductFeedbackRow", () => {
  test("maps the row and the embedded author without the email", () => {
    const feedback = mapProductFeedbackRow({
      id: "feedback_1",
      product_id: "product_1",
      score: 5,
      comment: "Excelente",
      created_at: "2026-11-28T10:00:00.123+00:00",
      author: { id: "account_1", first_name: "Ana", last_name: "Silva" },
    });

    expect(feedback).toEqual({
      id: "feedback_1",
      productId: "product_1",
      score: 5,
      comment: "Excelente",
      createdAt: "2026-11-28T10:00:00.123Z",
      author: { id: "account_1", firstName: "Ana", lastName: "Silva" },
    });
  });
});

describe("toCreateError", () => {
  test("maps a product foreign key violation to ProductNotFoundError", () => {
    const error = toCreateError({
      code: "23503",
      message:
        'insert or update on table "products_feedbacks" violates foreign key constraint "products_feedbacks_product_id_fkey"',
      details: 'Key (product_id)=(missing) is not present in table "products".',
    });
    expect(error).toBeInstanceOf(ProductNotFoundError);
  });

  test("maps an author foreign key violation to AuthorNotFoundError", () => {
    const error = toCreateError({
      code: "23503",
      message:
        'insert or update on table "products_feedbacks" violates foreign key constraint "products_feedbacks_created_by_fkey"',
      details: 'Key (created_by)=(gone) is not present in table "accounts".',
    });
    expect(error).toBeInstanceOf(AuthorNotFoundError);
  });

  test("keeps other errors generic", () => {
    const error = toCreateError({ code: "08006", message: "connection lost" });
    expect(error).not.toBeInstanceOf(ProductNotFoundError);
    expect(error.message).toContain("connection lost");
  });
});
