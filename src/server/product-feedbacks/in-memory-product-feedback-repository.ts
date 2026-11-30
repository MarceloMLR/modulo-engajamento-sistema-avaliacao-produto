import {
  AuthorNotFoundError,
  type NewProductFeedback,
  type ProductFeedback,
  type ProductFeedbackAuthor,
  type ProductFeedbackRepository,
  ProductNotFoundError,
} from "./product-feedback-repository";

type StoredFeedback = NewProductFeedback & { createdAt: string };

export type InMemoryProductFeedbackOptions = {
  /** Existing product ids; when set, other ids behave like a foreign key violation. */
  productIds?: string[];
  /** Existing accounts by id; when set, unknown authors behave like a foreign key violation. */
  authors?: Record<string, Omit<ProductFeedbackAuthor, "id">>;
  /** Clock used for `createdAt` (tests can make it deterministic). */
  now?: () => Date;
};

/** Test double that mimics the foreign keys and ordering of the database. */
export function createInMemoryProductFeedbackRepository({
  productIds,
  authors,
  now = () => new Date(),
}: InMemoryProductFeedbackOptions = {}): ProductFeedbackRepository & {
  feedbacks: StoredFeedback[];
} {
  const feedbacks: StoredFeedback[] = [];

  return {
    feedbacks,
    async create(feedback) {
      if (productIds && !productIds.includes(feedback.productId)) {
        throw new ProductNotFoundError();
      }
      if (authors && !authors[feedback.createdBy]) {
        throw new AuthorNotFoundError();
      }
      feedbacks.push({ ...feedback, createdAt: now().toISOString() });
    },
    async listByProduct(productId) {
      return (
        feedbacks
          .filter((feedback) => feedback.productId === productId)
          .map(
            (feedback): ProductFeedback => ({
              id: feedback.id,
              productId: feedback.productId,
              score: feedback.score,
              comment: feedback.comment,
              createdAt: feedback.createdAt,
              author: {
                id: feedback.createdBy,
                firstName: authors?.[feedback.createdBy]?.firstName ?? "",
                lastName: authors?.[feedback.createdBy]?.lastName ?? "",
              },
            }),
          )
          // Reverse first so the stable sort keeps the latest insert first on ties.
          .reverse()
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
    },
  };
}
