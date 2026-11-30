import type { ProductRepository } from "./product-repository";
import { createSupabaseProductRepository } from "./supabase-product-repository";

let repository: ProductRepository | undefined;

/**
 * Returns the product repository used by pages and route handlers (Supabase,
 * server-only). Tests must inject their own repository instead
 * (see `in-memory-product-repository.ts`).
 */
export function getProductRepository(): ProductRepository {
  repository ??= createSupabaseProductRepository();
  return repository;
}
