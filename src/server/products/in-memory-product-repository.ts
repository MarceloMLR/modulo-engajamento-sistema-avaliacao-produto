import {
  decodeProductCursor,
  encodeProductCursor,
  type ProductCursor,
} from "@/lib/product-cursor";
import type { Product, ProductRepository } from "./product-repository";

/** Same order as the database index: `created_at desc, id desc`. */
function compareNewestFirst(a: ProductCursor, b: ProductCursor): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

/**
 * Test double with the same keyset pagination semantics as the Supabase
 * repository. Timestamps must share one format (e.g. `toISOString()`) so that
 * string comparison matches chronological order.
 */
export function createInMemoryProductRepository(
  initialProducts: Product[] = [],
  { now = () => new Date() }: { now?: () => Date } = {},
): ProductRepository & { products: Product[] } {
  const products = [...initialProducts];

  return {
    products,
    async list({ limit, cursor }) {
      const after = cursor ? decodeProductCursor(cursor) : null;
      const sorted = [...products].sort(compareNewestFirst);
      const remaining = after
        ? sorted.filter((product) => compareNewestFirst(product, after) > 0)
        : sorted;

      const items = remaining.slice(0, limit);
      const last = items.at(-1);
      const nextCursor =
        remaining.length > limit && last ? encodeProductCursor(last) : null;

      return { items, nextCursor };
    },
    async findById(id) {
      return products.find((product) => product.id === id) ?? null;
    },
    async createMany(newProducts) {
      // One timestamp per call, like `now()` within a single database statement.
      const timestamp = now().toISOString();
      const createdIds: string[] = [];

      for (const product of newProducts) {
        if (products.some((existing) => existing.id === product.id)) {
          throw new Error(`Duplicate product id: ${product.id}`);
        }
        const linkTaken = products.some(
          (existing) => existing.externalLink === product.externalLink,
        );
        if (linkTaken) continue;

        products.push({
          ...product,
          score: null,
          createdAt: timestamp,
          updatedAt: timestamp,
        });
        createdIds.push(product.id);
      }

      return createdIds;
    },
  };
}
