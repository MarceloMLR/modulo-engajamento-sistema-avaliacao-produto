import { TRPCError } from "@trpc/server";
import { productFeedbackSchema } from "@/lib/validation/product-feedback";
import { createProductFeedback } from "@/server/product-feedbacks/create-product-feedback";
import {
  AuthorNotFoundError,
  ProductNotFoundError,
} from "@/server/product-feedbacks/product-feedback-repository";
import { createTRPCRouter, protectedProcedure } from "../trpc";

/** Procedure path that maps to `POST /api/v1/product-feedbacks`. */
export const PRODUCT_FEEDBACKS_PATH = "product-feedbacks";

/** Success status per procedure path (default is `200`). */
export const productFeedbacksSuccessStatus: Record<string, number> = {
  [PRODUCT_FEEDBACKS_PATH]: 201,
};

/** Product feedback procedures. */
export const productFeedbacksRouter = createTRPCRouter({
  [PRODUCT_FEEDBACKS_PATH]: protectedProcedure
    .input(productFeedbackSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        return await createProductFeedback(input, {
          feedbacks: ctx.productFeedbacks,
          // The author always comes from the session, never from the body.
          authorId: ctx.session.accountId,
        });
      } catch (error) {
        if (error instanceof ProductNotFoundError) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Product not found",
          });
        }
        if (error instanceof AuthorNotFoundError) {
          // A valid session for an account that no longer exists: sign in again.
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authentication required",
          });
        }
        throw error;
      }
    }),
});
