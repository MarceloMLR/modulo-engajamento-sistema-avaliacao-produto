import { describe, expect, test } from "bun:test";
import { createProduct } from "./create-product";
import { createInMemoryProductRepository } from "./in-memory-product-repository";

describe("createProduct", () => {
  test("stores the product with a nanoid", async () => {
    const products = createInMemoryProductRepository();

    const result = await createProduct(
      {
        name: "Fone X",
        description: null,
        imageUrl: "https://images.example.com/fone.jpg",
        externalLink: "https://example.com/fone",
      },
      { products },
    );

    expect(result.id).toMatch(/^[A-Za-z0-9_-]{21}$/);
    expect(await products.findById(result.id)).toMatchObject({
      id: result.id,
      name: "Fone X",
      description: null,
      imageUrl: "https://images.example.com/fone.jpg",
      externalLink: "https://example.com/fone",
      score: null,
    });
  });

  test("returns null for an unknown id", async () => {
    const products = createInMemoryProductRepository();
    expect(await products.findById("missing")).toBeNull();
  });
});
