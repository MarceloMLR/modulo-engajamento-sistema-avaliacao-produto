import {
  type ProductSummaryPage,
  toProductSummary,
} from "@/lib/product-summary";
import type { ListProductsQuery } from "@/lib/validation/product";
import type { ProductRepository } from "./product-repository";

export type ListProductsDependencies = {
  products: ProductRepository;
};

/** Returns one page of products, newest first, in the public API shape. */
export async function listProducts(
  { limit, cursor }: ListProductsQuery,
  { products }: ListProductsDependencies,
): Promise<ProductSummaryPage> {
  const page = await products.list({ limit, cursor: cursor ?? null });
  return {
    items: page.items.map(toProductSummary),
    nextCursor: page.nextCursor,
  };
}
