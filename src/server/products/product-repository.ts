/**
 * Product contract shared by the home (listing/creation) and the product
 * details page (feedback feature). The implementations are provided by the
 * home feature. Keep these types stable.
 */

export type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  externalLink: string;
  /** Rating from 0 to 5, not populated yet. */
  score: number | null;
  /** ISO 8601 timestamp. */
  createdAt: string;
  /** ISO 8601 timestamp. */
  updatedAt: string;
};

export type NewProduct = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  externalLink: string;
};

export type ListProductsParams = {
  limit: number;
  /** Opaque cursor returned as `nextCursor` by the previous page. */
  cursor?: string | null;
};

export type ProductPage = {
  /** Newest first (`created_at desc, id desc`). */
  items: Product[];
  /** `null` when there are no more products. */
  nextCursor: string | null;
};

export interface ProductRepository {
  list(params: ListProductsParams): Promise<ProductPage>;
  findById(id: string): Promise<Product | null>;
  /**
   * Inserts the products in a single operation, skipping those whose
   * `externalLink` is already stored. Returns the ids actually inserted.
   */
  createMany(products: NewProduct[]): Promise<string[]>;
}
