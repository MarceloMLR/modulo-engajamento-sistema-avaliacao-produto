import { nanoid } from "nanoid";
import type { ProductFeedbackInput } from "@/lib/validation/product-feedback";
import type { ProductFeedbackRepository } from "./product-feedback-repository";

export type CreateProductFeedbackDependencies = {
  feedbacks: ProductFeedbackRepository;
  /** Account id of the signed-in person (from the session, never from the input). */
  authorId: string;
  generateId?: () => string;
};

/**
 * Creates a review for a product. Throws `ProductNotFoundError` when the
 * product does not exist.
 */
export async function createProductFeedback(
  input: ProductFeedbackInput,
  {
    feedbacks,
    authorId,
    generateId = nanoid,
  }: CreateProductFeedbackDependencies,
): Promise<{ id: string }> {
  const id = generateId();

  await feedbacks.create({
    id,
    productId: input.productId,
    score: input.score,
    comment: input.comment,
    createdBy: authorId,
  });

  return { id };
}
