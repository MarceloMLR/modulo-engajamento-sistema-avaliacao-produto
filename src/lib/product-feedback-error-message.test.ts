import { describe, expect, test } from "bun:test";
import { getProductFeedbackErrorMessage } from "./product-feedback-error-message";

describe("getProductFeedbackErrorMessage", () => {
  test("asks to sign in again on UNAUTHORIZED", () => {
    const message = getProductFeedbackErrorMessage({
      data: { code: "UNAUTHORIZED" },
    });
    expect(message.title).toBe("Sua sessão expirou");
    expect(message.requiresSignIn).toBe(true);
  });

  test("explains a missing product on NOT_FOUND", () => {
    expect(
      getProductFeedbackErrorMessage({ data: { code: "NOT_FOUND" } }).title,
    ).toBe("Produto não encontrado");
  });

  test("points to the marked fields on BAD_REQUEST", () => {
    expect(
      getProductFeedbackErrorMessage({ data: { code: "BAD_REQUEST" } })
        .description,
    ).toContain("campos marcados");
  });

  test("falls back to a generic server failure", () => {
    const message = getProductFeedbackErrorMessage({ data: null });
    expect(message.description).toContain("falha no servidor");
    expect(message.requiresSignIn).toBe(false);
  });
});
