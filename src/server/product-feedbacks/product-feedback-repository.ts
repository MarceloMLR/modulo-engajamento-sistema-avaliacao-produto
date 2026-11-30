export type NewProductFeedback = {
  id: string;
  productId: string;
  score: number;
  comment: string;
  /** Account id of the author, always taken from the session. */
  createdBy: string;
};

/** Public data about a review's author. Never includes the email. */
export type ProductFeedbackAuthor = {
  id: string;
  firstName: string;
  lastName: string;
};

export type ProductFeedback = {
  id: string;
  productId: string;
  score: number;
  comment: string;
  /** ISO 8601 timestamp. */
  createdAt: string;
  author: ProductFeedbackAuthor;
};

export interface ProductFeedbackRepository {
  /**
   * Persists a new review. Throws `ProductNotFoundError` when the product does
   * not exist and `AuthorNotFoundError` when the author account does not exist.
   */
  create(feedback: NewProductFeedback): Promise<void>;
  /** Every review of a product, newest first. */
  listByProduct(productId: string): Promise<ProductFeedback[]>;
}

export class ProductNotFoundError extends Error {
  constructor() {
    super("Product not found");
    this.name = "ProductNotFoundError";
  }
}

/** The session points to an account that no longer exists. */
export class AuthorNotFoundError extends Error {
  constructor() {
    super("Author account not found");
    this.name = "AuthorNotFoundError";
  }
}
