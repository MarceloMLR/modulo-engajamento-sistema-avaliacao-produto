import {
  type RatingSummary,
  sortNewestFirst,
  summarizeRatings,
} from "@/lib/product-feedback-summary";
import type {
  Product,
  ProductRepository,
} from "@/server/products/product-repository";
import type {
  ProductFeedback,
  ProductFeedbackRepository,
} from "./product-feedback-repository";

export type ProductDetails = {
  product: Product;
  /** Every review of the product, newest first. */
  feedbacks: ProductFeedback[];
  summary: RatingSummary;
};

export type LoadProductDetailsDependencies = {
  products: Pick<ProductRepository, "findById">;
  feedbacks: Pick<ProductFeedbackRepository, "listByProduct">;
};

/**
 * Data for the product details page. Returns `null` when the product does not
 * exist. Both lookups run in parallel so the page waits for the slowest one,
 * not for their sum.
 */
export async function loadProductDetails(
  productId: string,
  { products, feedbacks }: LoadProductDetailsDependencies,
): Promise<ProductDetails | null> {
  const [product, productFeedbacks] = await Promise.all([
    products.findById(productId),
    feedbacks.listByProduct(productId),
  ]);

  if (!product) return null;

  const sorted = sortNewestFirst(productFeedbacks);
  return { product, feedbacks: sorted, summary: summarizeRatings(sorted) };
}
