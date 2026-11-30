import type { ProductRepository } from "./product-repository";

/**
 * Returns the product repository used by pages and route handlers.
 *
 * FOUNDATION STUB: the home feature replaces this with the Supabase
 * implementation. Tests must inject their own repository instead.
 */
export function getProductRepository(): ProductRepository {
  throw new Error("Not implemented: provided by the home feature");
}
