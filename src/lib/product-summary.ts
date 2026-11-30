import type { Product } from "@/server/products/product-repository";

/** Public shape of a product in `GET /api/v1/products` and on the home page. */
export type ProductSummary = Pick<
  Product,
  "id" | "name" | "description" | "imageUrl" | "externalLink" | "createdAt"
>;

export type ProductSummaryPage = {
  items: ProductSummary[];
  /** Pass it back as `?cursor=` to get the next page; `null` on the last page. */
  nextCursor: string | null;
};

export function toProductSummary({
  id,
  name,
  description,
  imageUrl,
  externalLink,
  createdAt,
}: Product): ProductSummary {
  return { id, name, description, imageUrl, externalLink, createdAt };
}
