import { describe, expect, test } from "bun:test";
import { verifyPassword } from "@/server/auth/password";
import { EmailAlreadyInUseError } from "./account-repository";
import { createInMemoryAccountRepository } from "./in-memory-account-repository";
import { signUp } from "./sign-up";

const input = {
  firstName: "Ana",
  lastName: "Silva",
  email: "Ana@Example.com",
  password: "s3nha-segura",
  confirmPassword: "s3nha-segura",
};

describe("signUp", () => {
  test("creates an active account with a nanoid and a hashed password", async () => {
    const accounts = createInMemoryAccountRepository();

    const result = await signUp(input, { accounts });

    expect(result.id).toMatch(/^[A-Za-z0-9_-]{21}$/);
    const [account] = accounts.accounts;
    expect(account).toMatchObject({
      id: result.id,
      firstName: "Ana",
      lastName: "Silva",
      email: "ana@example.com",
      active: true,
    });
    expect(account?.passwordHash).not.toBe(input.password);
    expect(
      await verifyPassword(input.password, account?.passwordHash ?? ""),
    ).toBe(true);
  });

  test("fails when the email is already in use, ignoring case", async () => {
    const accounts = createInMemoryAccountRepository();
    const fastHash = async (password: string) => `hashed:${password}`;

    await signUp(input, { accounts, hashPassword: fastHash });

    await expect(
      signUp(
        { ...input, email: "ANA@example.com" },
        { accounts, hashPassword: fastHash },
      ),
    ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
    expect(accounts.accounts).toHaveLength(1);
  });
});
