import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { productFeedbackSchema } from "./product-feedback";

const valid = {
  productId: "V1StGXR8_Z5jdHi6B-myT",
  score: 4,
  comment: "Muito bom, chegou rápido.",
};

const fieldErrors = (input: unknown) => {
  const result = productFeedbackSchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe("productFeedbackSchema", () => {
  test("accepts valid data and trims the comment", () => {
    const result = productFeedbackSchema.parse({
      ...valid,
      comment: "  Muito bom  ",
    });
    expect(result).toEqual({ ...valid, comment: "Muito bom" });
  });

  test("strips unknown keys such as createdBy", () => {
    const result = productFeedbackSchema.parse({
      ...valid,
      createdBy: "someone-else",
    });
    expect(result).not.toHaveProperty("createdBy");
  });

  test.each([1, 5])("accepts the boundary score %i", (score) => {
    expect(productFeedbackSchema.safeParse({ ...valid, score }).success).toBe(
      true,
    );
  });

  test.each([0, 6, -1])("rejects the out-of-range score %i", (score) => {
    expect(fieldErrors({ ...valid, score }).score).toEqual([
      "Escolha uma nota de 1 a 5",
    ]);
  });

  test("rejects a non-integer score", () => {
    expect(fieldErrors({ ...valid, score: 3.5 }).score).toBeDefined();
  });

  test("rejects a score sent as a string", () => {
    expect(fieldErrors({ ...valid, score: "4" }).score).toBeDefined();
  });

  test("rejects an empty or blank comment", () => {
    expect(fieldErrors({ ...valid, comment: "" }).comment).toEqual([
      "Escreva um comentário",
    ]);
    expect(fieldErrors({ ...valid, comment: "    " }).comment).toEqual([
      "Escreva um comentário",
    ]);
  });

  test("rejects a missing comment", () => {
    expect(
      fieldErrors({ productId: valid.productId, score: 3 }).comment,
    ).toBeDefined();
  });

  test("rejects a comment shorter than 3 characters", () => {
    expect(fieldErrors({ ...valid, comment: "ok" }).comment).toEqual([
      "Escreva pelo menos 3 caracteres",
    ]);
  });

  test("counts emoji as single characters, like Postgres char_length", () => {
    // 2 code points but 4 UTF-16 code units
    expect(fieldErrors({ ...valid, comment: "👍👍" }).comment).toBeDefined();
    expect(
      productFeedbackSchema.safeParse({ ...valid, comment: "👍".repeat(1000) })
        .success,
    ).toBe(true);
  });

  test("accepts exactly 1000 characters and rejects 1001", () => {
    expect(
      productFeedbackSchema.safeParse({ ...valid, comment: "a".repeat(1000) })
        .success,
    ).toBe(true);
    expect(
      fieldErrors({ ...valid, comment: "a".repeat(1001) }).comment,
    ).toEqual(["Use no máximo 1000 caracteres"]);
  });

  test("requires a product id", () => {
    expect(fieldErrors({ ...valid, productId: "" }).productId).toBeDefined();
  });
});
