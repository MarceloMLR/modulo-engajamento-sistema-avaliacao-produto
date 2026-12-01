import type { ProductSummaryPage } from "@/lib/product-summary";

export const PRODUCTS_ENDPOINT = "/api/v1/products";

type FetchProductPageParams = {
  limit: number;
  cursor: string | null;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
};

/** Browser-side call to `GET /api/v1/products`. */
export async function fetchProductPage({
  limit,
  cursor,
  signal,
  fetcher = fetch,
}: FetchProductPageParams): Promise<ProductSummaryPage> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);

  const response = await fetcher(`${PRODUCTS_ENDPOINT}?${params}`, {
    signal,
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Failed to load products (HTTP ${response.status})`);
  }
  return (await response.json()) as ProductSummaryPage;
}
