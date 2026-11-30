import { initTRPC } from "@trpc/server";
import { ZodError, z } from "zod";
import type { AccountRepository } from "@/server/accounts/account-repository";

export type Context = {
  accounts: AccountRepository;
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
export const publicProcedure = t.procedure;
