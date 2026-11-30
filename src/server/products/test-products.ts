import type { Product } from "./product-repository";

/** Builds a product for tests; `createdAt` defaults to a fixed instant. */
export function buildProduct(overrides: Partial<Product> = {}): Product {
  const createdAt = overrides.createdAt ?? "2026-11-30T12:00:00.000Z";
  return {
    id: "product-id",
    name: "Produto",
    description: null,
    imageUrl: null,
    externalLink: "https://example.com/produto",
    score: null,
    createdAt,
    updatedAt: createdAt,
    ...overrides,
  };
}

/** `count` products, one minute apart; `p01` is the oldest. */
export function buildProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, index) =>
    buildProduct({
      id: `p${String(index + 1).padStart(2, "0")}`,
      name: `Produto ${index + 1}`,
      createdAt: new Date(Date.UTC(2026, 10, 30, 12, index)).toISOString(),
    }),
  );
}
