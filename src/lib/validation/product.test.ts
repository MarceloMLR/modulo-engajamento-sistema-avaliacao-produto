import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { encodeProductCursor } from "@/lib/product-cursor";
import {
  createProductSchema,
  listProductsQuerySchema,
  PRODUCTS_PAGE_SIZE_DEFAULT,
} from "./product";

const valid = {
  name: "Fone X",
  externalLink: "https://example.com/fone-x",
  imageUrl: "https://images.example.com/fone-x.jpg",
  description: "Fone sem fio com cancelamento de ruído.",
};

const createErrors = (input: unknown) => {
  const result = createProductSchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

const listErrors = (input: unknown) => {
  const result = listProductsQuerySchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe("createProductSchema", () => {
  test("accepts valid data and trims text fields", () => {
    const result = createProductSchema.parse({
      ...valid,
      name: "  Fone X ",
      description: " Fone sem fio. ",
    });
    expect(result).toEqual({
      ...valid,
      name: "Fone X",
      description: "Fone sem fio.",
    });
  });

  test("turns missing or blank optional fields into null", () => {
    expect(
      createProductSchema.parse({
        name: valid.name,
        externalLink: valid.externalLink,
      }),
    ).toMatchObject({ imageUrl: null, description: null });
    expect(
      createProductSchema.parse({ ...valid, imageUrl: "", description: null }),
    ).toMatchObject({ imageUrl: null, description: null });
    expect(
      createProductSchema.parse({ ...valid, description: "   " }).description,
    ).toBeNull();
  });

  test("requires a name between 1 and 255 characters", () => {
    expect(createErrors({ ...valid, name: "  " }).name).toBeDefined();
    expect(createErrors({ ...valid, name: undefined }).name).toBeDefined();
    expect(createErrors({ ...valid, name: "a".repeat(256) }).name).toEqual([
      "Use no máximo 255 caracteres",
    ]);
    expect(
      createProductSchema.safeParse({ ...valid, name: "a".repeat(255) })
        .success,
    ).toBe(true);
  });

  test.each(["texto", null, 42])("rejects %p as a product item", (item) => {
    const result = createProductSchema.safeParse(item);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(z.flattenError(result.error).formErrors).toEqual([
        "Envie cada produto como um objeto",
      ]);
    }
  });

  test.each([
    "not a url",
    "ftp://example.com/file",
    "javascript:alert(1)",
    "example.com",
  ])("rejects %s as external link and image URL", (url) => {
    const errors = createErrors({ ...valid, externalLink: url, imageUrl: url });
    expect(errors.externalLink).toEqual(["Informe uma URL http(s) válida"]);
    expect(errors.imageUrl).toEqual(["Informe uma URL http(s) válida"]);
  });

  test("requires the external link", () => {
    expect(
      createErrors({ ...valid, externalLink: undefined }).externalLink,
    ).toBeDefined();
  });

  test("limits the description to 500 characters", () => {
    expect(
      createErrors({ ...valid, description: "a".repeat(501) }).description,
    ).toEqual(["Use no máximo 500 caracteres"]);
  });
});

describe("listProductsQuerySchema", () => {
  test("uses the default page size", () => {
    expect(listProductsQuerySchema.parse({})).toEqual({
      limit: PRODUCTS_PAGE_SIZE_DEFAULT,
    });
  });

  test("coerces the limit from the query string", () => {
    expect(listProductsQuerySchema.parse({ limit: "50" }).limit).toBe(50);
  });

  test.each(["0", "51", "-1", "1.5", "abc"])("rejects limit %s", (limit) => {
    expect(listErrors({ limit }).limit).toBeDefined();
  });

  test("accepts a valid cursor and rejects an invalid one", () => {
    const cursor = encodeProductCursor({
      createdAt: "2026-11-30T12:00:00.000Z",
      id: "abc",
    });
    expect(listProductsQuerySchema.parse({ cursor }).cursor).toBe(cursor);
    expect(listErrors({ cursor: "garbage" }).cursor).toEqual([
      "Cursor inválido",
    ]);
  });
});
