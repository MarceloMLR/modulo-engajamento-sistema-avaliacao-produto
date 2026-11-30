import { describe, expect, mock, test } from "bun:test";
import bcrypt from "bcryptjs";
import { verifyPassword } from "@/server/auth/password";
import type { Account } from "./account-repository";
import { createInMemoryAccountRepository } from "./in-memory-account-repository";
import {
  DUMMY_PASSWORD_HASH,
  InvalidCredentialsError,
  signIn,
} from "./sign-in";

// Fast, deterministic stand-in for bcrypt in most tests.
const fakeVerify = async (password: string, hash: string) =>
  hash === `hashed:${password}`;

const ana: Account = {
  id: "acc_ana",
  firstName: "Ana",
  lastName: "Silva",
  email: "ana@example.com",
  passwordHash: "hashed:s3nha-segura",
  active: true,
};

const setup = (accounts: Account[] = [ana]) =>
  createInMemoryAccountRepository(accounts);

describe("signIn", () => {
  test("returns the session data for valid credentials", async () => {
    const session = await signIn(
      { email: "ana@example.com", password: "s3nha-segura" },
      { accounts: setup(), verifyPassword: fakeVerify },
    );

    expect(session).toEqual({
      accountId: "acc_ana",
      firstName: "Ana",
      lastName: "Silva",
      email: "ana@example.com",
    });
  });

  test("works with a real bcrypt hash", async () => {
    // Low cost factor keeps the test fast; verification works the same way.
    const accounts = setup([
      { ...ana, passwordHash: await bcrypt.hash("s3nha-segura", 4) },
    ]);

    const session = await signIn(
      { email: "ana@example.com", password: "s3nha-segura" },
      { accounts },
    );
    expect(session.accountId).toBe("acc_ana");
  });

  test("rejects a wrong password", async () => {
    await expect(
      signIn(
        { email: "ana@example.com", password: "wrong-password" },
        { accounts: setup(), verifyPassword: fakeVerify },
      ),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  test("rejects an unknown email, still comparing against the fixed hash", async () => {
    const verify = mock(fakeVerify);

    await expect(
      signIn(
        { email: "nobody@example.com", password: "s3nha-segura" },
        { accounts: setup(), verifyPassword: verify },
      ),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify).toHaveBeenCalledWith("s3nha-segura", DUMMY_PASSWORD_HASH);
  });

  test("the fixed hash is a valid bcrypt hash that does not match common input", async () => {
    expect(DUMMY_PASSWORD_HASH).toMatch(/^\$2[aby]\$12\$/);
    expect(await verifyPassword("", DUMMY_PASSWORD_HASH)).toBe(false);
    expect(await verifyPassword("password", DUMMY_PASSWORD_HASH)).toBe(false);
  });

  test("rejects an inactive account even with the right password", async () => {
    const verify = mock(fakeVerify);

    await expect(
      signIn(
        { email: "ana@example.com", password: "s3nha-segura" },
        {
          accounts: setup([{ ...ana, active: false }]),
          verifyPassword: verify,
        },
      ),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    // Same work as any other attempt, so timing does not reveal the account state.
    expect(verify).toHaveBeenCalledTimes(1);
  });

  test("matches the email ignoring case", async () => {
    const session = await signIn(
      { email: "ANA@Example.com", password: "s3nha-segura" },
      { accounts: setup(), verifyPassword: fakeVerify },
    );
    expect(session.accountId).toBe("acc_ana");
  });
});
