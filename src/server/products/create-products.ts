import { nanoid } from "nanoid";
import { z } from "zod";
import { createProductSchema } from "@/lib/validation/product";
import type { NewProduct, ProductRepository } from "./product-repository";

export type CreateProductsDependencies = {
  products: ProductRepository;
  generateId?: () => string;
};

export type SkipReason = "already_exists" | "duplicate_in_request";

/** Outcome of each item, identified by its position (`index`) in the request. */
export type CreateProductsResult = {
  created: { index: number; id: string }[];
  /** Valid items not inserted because their `externalLink` is taken. */
  skipped: { index: number; reason: SkipReason }[];
  rejected: {
    index: number;
    formErrors: string[];
    fieldErrors: Record<string, string[] | undefined>;
  }[];
};

/**
 * Validates each item on its own and inserts the valid ones in a single
 * operation, so an invalid item does not block the rest of the batch. Items
 * whose link is already stored, or repeated earlier in the same request, are
 * skipped, which makes re-sending a batch safe.
 */
export async function createProducts(
  items: readonly unknown[],
  { products, generateId = nanoid }: CreateProductsDependencies,
): Promise<CreateProductsResult> {
  const result: CreateProductsResult = {
    created: [],
    skipped: [],
    rejected: [],
  };
  const pending: { index: number; product: NewProduct }[] = [];
  const linksInRequest = new Set<string>();

  items.forEach((item, index) => {
    const parsed = createProductSchema.safeParse(item);
    if (!parsed.success) {
      result.rejected.push({ index, ...z.flattenError(parsed.error) });
      return;
    }

    const input = parsed.data;
    if (linksInRequest.has(input.externalLink)) {
      result.skipped.push({ index, reason: "duplicate_in_request" });
      return;
    }
    linksInRequest.add(input.externalLink);

    pending.push({
      index,
      product: {
        id: generateId(),
        name: input.name,
        description: input.description,
        imageUrl: input.imageUrl,
        externalLink: input.externalLink,
      },
    });
  });

  if (pending.length > 0) {
    const createdIds = new Set(
      await products.createMany(pending.map(({ product }) => product)),
    );
    for (const { index, product } of pending) {
      if (createdIds.has(product.id)) {
        result.created.push({ index, id: product.id });
      } else {
        result.skipped.push({ index, reason: "already_exists" });
      }
    }
    result.skipped.sort((a, b) => a.index - b.index);
  }

  return result;
}
