import { nanoid } from "nanoid";
import type { SignUpInput } from "@/lib/validation/sign-up";
import { hashPassword } from "@/server/auth/password";
import type { AccountRepository } from "./account-repository";

export type SignUpDependencies = {
  accounts: AccountRepository;
  hashPassword?: (password: string) => Promise<string>;
  generateId?: () => string;
};

/** Creates a new, active account with a hashed password. */
export async function signUp(
  input: SignUpInput,
  {
    accounts,
    hashPassword: hash = hashPassword,
    generateId = nanoid,
  }: SignUpDependencies,
): Promise<{ id: string }> {
  const id = generateId();

  await accounts.create({
    id,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email.toLowerCase(),
    passwordHash: await hash(input.password),
    active: true,
  });

  return { id };
}
