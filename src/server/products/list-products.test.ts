import { describe, expect, test } from "bun:test";
import { decodeProductCursor } from "@/lib/product-cursor";
import { createInMemoryProductRepository } from "./in-memory-product-repository";
import { listProducts } from "./list-products";
import { buildProduct, buildProducts } from "./test-products";

const ids = (page: { items: { id: string }[] }) =>
  page.items.map((item) => item.id);

describe("listProducts", () => {
  test("returns an empty page when there are no products", async () => {
    const products = createInMemoryProductRepository();

    expect(await listProducts({ limit: 12 }, { products })).toEqual({
      items: [],
      nextCursor: null,
    });
  });

  test("lists newest first in the public shape", async () => {
    const products = createInMemoryProductRepository(
      buildProducts(3).map((product) => ({ ...product, score: 4.5 })),
    );

    const page = await listProducts({ limit: 12 }, { products });

    expect(ids(page)).toEqual(["p03", "p02", "p01"]);
    expect(page.nextCursor).toBeNull();
    expect(page.items[0]).toEqual({
      id: "p03",
      name: "Produto 3",
      description: null,
      imageUrl: null,
      externalLink: "https://example.com/produto",
      createdAt: "2026-11-30T12:02:00.000Z",
    });
  });

  test("paginates with nextCursor until the last page", async () => {
    const products = createInMemoryProductRepository(buildProducts(5));

    const first = await listProducts({ limit: 2 }, { products });
    expect(ids(first)).toEqual(["p05", "p04"]);
    expect(first.nextCursor).not.toBeNull();
    expect(decodeProductCursor(first.nextCursor ?? "")).toEqual({
      createdAt: "2026-11-30T12:03:00.000Z",
      id: "p04",
    });

    const second = await listProducts(
      { limit: 2, cursor: first.nextCursor ?? undefined },
      { products },
    );
    expect(ids(second)).toEqual(["p03", "p02"]);

    const last = await listProducts(
      { limit: 2, cursor: second.nextCursor ?? undefined },
      { products },
    );
    expect(ids(last)).toEqual(["p01"]);
    expect(last.nextCursor).toBeNull();
  });

  test("returns nextCursor null when the last page is exactly full", async () => {
    const products = createInMemoryProductRepository(buildProducts(4));

    const first = await listProducts({ limit: 2 }, { products });
    const second = await listProducts(
      { limit: 2, cursor: first.nextCursor ?? undefined },
      { products },
    );

    expect(ids(second)).toEqual(["p02", "p01"]);
    expect(second.nextCursor).toBeNull();
  });

  test("breaks ties on created_at by id, without skipping or repeating", async () => {
    const sameInstant = "2026-11-30T12:00:00.000Z";
    const products = createInMemoryProductRepository([
      buildProduct({ id: "b", createdAt: sameInstant }),
      buildProduct({ id: "d", createdAt: sameInstant }),
      buildProduct({ id: "a", createdAt: sameInstant }),
      buildProduct({ id: "c", createdAt: sameInstant }),
      buildProduct({ id: "z", createdAt: "2026-11-30T11:00:00.000Z" }),
    ]);

    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await listProducts({ limit: 2, cursor }, { products });
      seen.push(...ids(page));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);

    expect(seen).toEqual(["d", "c", "b", "a", "z"]);
  });

  test("does not repeat items when a product is created between pages", async () => {
    let clock = Date.UTC(2026, 10, 30, 13);
    const products = createInMemoryProductRepository(buildProducts(3), {
      now: () => new Date(clock++),
    });

    const first = await listProducts({ limit: 2 }, { products });
    await products.createMany([
      {
        id: "new",
        name: "Novo",
        description: null,
        imageUrl: null,
        externalLink: "https://example.com/novo",
      },
    ]);
    const second = await listProducts(
      { limit: 2, cursor: first.nextCursor ?? undefined },
      { products },
    );

    expect(ids(first)).toEqual(["p03", "p02"]);
    expect(ids(second)).toEqual(["p01"]);
  });
});
