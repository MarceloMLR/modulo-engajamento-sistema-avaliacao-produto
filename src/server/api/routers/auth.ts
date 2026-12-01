import { TRPCError } from "@trpc/server";
import { signInSchema } from "@/lib/validation/sign-in";
import { signUpSchema } from "@/lib/validation/sign-up";
import { EmailAlreadyInUseError } from "@/server/accounts/account-repository";
import { InvalidCredentialsError, signIn } from "@/server/accounts/sign-in";
import { signUp } from "@/server/accounts/sign-up";
import { createSessionCookie } from "@/server/auth/session";
import { createTRPCRouter, publicProcedure } from "../trpc";

/** Procedure path that maps to `POST /api/v1/sign-up`. */
export const SIGN_UP_PATH = "sign-up";

/** Procedure path that maps to `POST /api/v1/sign-in`. */
export const SIGN_IN_PATH = "sign-in";

/** Generic on purpose: never reveal whether the email or the password was wrong. */
export const INVALID_CREDENTIALS_MESSAGE = "Email ou senha inválidos";

/** Success status per procedure path (default is `200`, used by sign-in). */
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

  [SIGN_IN_PATH]: publicProcedure
    .input(signInSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const session = await signIn(input, { accounts: ctx.accounts });
        ctx.resHeaders.append("Set-Cookie", await createSessionCookie(session));
        return {
          id: session.accountId,
          firstName: session.firstName,
          lastName: session.lastName,
          email: session.email,
        };
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: INVALID_CREDENTIALS_MESSAGE,
          });
        }
        throw error;
      }
    }),
});
