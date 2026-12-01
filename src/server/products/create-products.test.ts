import { describe, expect, spyOn, test } from "bun:test";
import { createProducts } from "./create-products";
import { createInMemoryProductRepository } from "./in-memory-product-repository";
import { buildProduct } from "./test-products";

const item = (slug: string, overrides: Record<string, unknown> = {}) => ({
  name: `Produto ${slug}`,
  externalLink: `https://example.com/${slug}`,
  ...overrides,
});

describe("createProducts", () => {
  test("stores every valid product with a nanoid, in one call", async () => {
    const products = createInMemoryProductRepository();
    const createMany = spyOn(products, "createMany");

    const result = await createProducts(
      [
        item("fone", {
          imageUrl: "https://images.example.com/fone.jpg",
          description: "Fone sem fio.",
        }),
        item("tv"),
      ],
      { products },
    );

    expect(createMany).toHaveBeenCalledTimes(1);
    expect(result.skipped).toEqual([]);
    expect(result.rejected).toEqual([]);
    expect(result.created.map(({ index }) => index)).toEqual([0, 1]);
    for (const { id } of result.created) {
      expect(id).toMatch(/^[A-Za-z0-9_-]{21}$/);
    }

    const [fone, tv] = result.created;
    expect(await products.findById(fone?.id ?? "")).toMatchObject({
      name: "Produto fone",
      description: "Fone sem fio.",
      imageUrl: "https://images.example.com/fone.jpg",
      externalLink: "https://example.com/fone",
      score: null,
    });
    expect(await products.findById(tv?.id ?? "")).toMatchObject({
      imageUrl: null,
      description: null,
    });
  });

  test("rejects invalid items and still stores the valid ones", async () => {
    const products = createInMemoryProductRepository();

    const result = await createProducts(
      [
        item("a"),
        { name: "", externalLink: "ftp://example.com/b" },
        "not an object",
        item("d"),
      ],
      { products },
    );

    expect(result.created.map(({ index }) => index)).toEqual([0, 3]);
    expect(result.rejected).toEqual([
      {
        index: 1,
        formErrors: [],
        fieldErrors: {
          name: ["Informe o nome do produto"],
          externalLink: ["Informe uma URL http(s) válida"],
        },
      },
      {
        index: 2,
        formErrors: ["Envie cada produto como um objeto"],
        fieldErrors: {},
      },
    ]);
    expect(products.products).toHaveLength(2);
  });

  test("skips links that are already stored", async () => {
    const products = createInMemoryProductRepository([
      buildProduct({ id: "old", externalLink: "https://example.com/a" }),
    ]);

    const result = await createProducts([item("a"), item("b")], { products });

    expect(result.created.map(({ index }) => index)).toEqual([1]);
    expect(result.skipped).toEqual([{ index: 0, reason: "already_exists" }]);
    expect(products.products).toHaveLength(2);
  });

  test("keeps the first occurrence of a link repeated in the request", async () => {
    const products = createInMemoryProductRepository();

    const result = await createProducts(
      [item("a"), item("b"), item("a", { name: "Outro nome" })],
      { products },
    );

    expect(result.created.map(({ index }) => index)).toEqual([0, 1]);
    expect(result.skipped).toEqual([
      { index: 2, reason: "duplicate_in_request" },
    ]);
    expect(products.products.map(({ name }) => name).sort()).toEqual([
      "Produto a",
      "Produto b",
    ]);
  });

  test("lists skipped items in request order", async () => {
    const products = createInMemoryProductRepository([
      buildProduct({ id: "old", externalLink: "https://example.com/c" }),
    ]);

    const result = await createProducts([item("a"), item("a"), item("c")], {
      products,
    });

    expect(result.skipped).toEqual([
      { index: 1, reason: "duplicate_in_request" },
      { index: 2, reason: "already_exists" },
    ]);
  });

  test("does not touch the repository when no item is valid", async () => {
    const products = createInMemoryProductRepository();
    const createMany = spyOn(products, "createMany");

    const result = await createProducts([{}, null], { products });

    expect(result.rejected.map(({ index }) => index)).toEqual([0, 1]);
    expect(createMany).not.toHaveBeenCalled();
  });
});
