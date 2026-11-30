import { TRPCError } from "@trpc/server";
import { signUpSchema } from "@/lib/validation/sign-up";
import { EmailAlreadyInUseError } from "@/server/accounts/account-repository";
import { signUp } from "@/server/accounts/sign-up";
import { createTRPCRouter, publicProcedure } from "../trpc";

/** Procedure path that maps to `POST /api/v1/sign-up`. */
export const SIGN_UP_PATH = "sign-up";

/** Success status per procedure path (default is `200`). */
export const authSuccessStatus: Record<string, number> = {
  [SIGN_UP_PATH]: 201,
};

export const authRouter = createTRPCRouter({
  [SIGN_UP_PATH]: publicProcedure
    .input(signUpSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        return await signUp(input, { accounts: ctx.accounts });
      } catch (error) {
        if (error instanceof EmailAlreadyInUseError) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Email is already in use",
          });
        }
        throw error;
      }
    }),
});
