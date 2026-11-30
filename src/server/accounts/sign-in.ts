import type { SignInInput } from "@/lib/validation/sign-in";
import { verifyPassword } from "@/server/auth/password";
import type { Session } from "@/server/auth/session";
import type { AccountRepository } from "./account-repository";

/**
 * A valid bcrypt hash (same cost as real passwords) that no password matches
 * in practice. When the email does not exist we still compare against it, so
 * the response time does not reveal whether an account exists.
 */
export const DUMMY_PASSWORD_HASH =
  "$2b$12$3xVpuAtPIHh7vNhHTelBUu4qpRU0rqKBMoUvgFA6QJj40hiF4nbOq";

/** Unknown email, wrong password or inactive account: deliberately indistinguishable. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
  }
}

export type SignInDependencies = {
  accounts: AccountRepository;
  verifyPassword?: (password: string, passwordHash: string) => Promise<boolean>;
};

/** Checks the credentials and returns the data that goes into the session. */
export async function signIn(
  input: SignInInput,
  { accounts, verifyPassword: verify = verifyPassword }: SignInDependencies,
): Promise<Session> {
  const account = await accounts.findByEmail(input.email.toLowerCase());
  const passwordMatches = await verify(
    input.password,
    account?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!account || !passwordMatches || !account.active) {
    throw new InvalidCredentialsError();
  }

  return {
    accountId: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
  };
}
