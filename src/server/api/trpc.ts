import { initTRPC, TRPCError } from "@trpc/server";
import { ZodError, z } from "zod";
import type { AccountRepository } from "@/server/accounts/account-repository";
import type { Session } from "@/server/auth/session";
import type { ProductFeedbackRepository } from "@/server/product-feedbacks/product-feedback-repository";

/** Data access dependencies, injectable so tests can use in-memory doubles. */
export type Repositories = {
  accounts: AccountRepository;
  productFeedbacks: ProductFeedbackRepository;
};

export type Context = Repositories & {
  req: Request;
  /** Response headers, e.g. to append `Set-Cookie`. */
  resHeaders: Headers;
  /** Signed-in person, or `null` when anonymous. */
  session: Session | null;
};

const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error }) {
    const fieldErrors: Record<string, string[] | undefined> | null =
      error.code === "BAD_REQUEST" && error.cause instanceof ZodError
        ? z.flattenError(error.cause).fieldErrors
        : null;

    // Never leak internal details (database messages, stack traces) to clients;
    // they are logged server-side by the handler's onError.
    if (error.code === "INTERNAL_SERVER_ERROR") {
      const { stack: _stack, ...data } = shape.data;
      return {
        ...shape,
        message: "Internal server error",
        data: { ...data, fieldErrors },
      };
    }

    return { ...shape, data: { ...shape.data, fieldErrors } };
  },
});

export const createTRPCRouter = t.router;
export const mergeRouters = t.mergeRouters;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

/** Procedure that requires a session; responds `401` otherwise. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});
