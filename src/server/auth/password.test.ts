import { describe, expect, test } from "bun:test";
import { BCRYPT_COST, hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  test("produces a bcrypt hash with the configured cost and embedded salt", async () => {
    const hash = await hashPassword("s3nha-segura");
    expect(hash).toMatch(new RegExp(`^\\$2[aby]\\$${BCRYPT_COST}\\$.{53}$`));
    expect(hash).not.toContain("s3nha-segura");
  });

  test("uses a different salt on each call", async () => {
    const [a, b] = await Promise.all([
      hashPassword("same-password"),
      hashPassword("same-password"),
    ]);
    expect(a).not.toBe(b);
  });

  test("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("s3nha-segura");
    expect(await verifyPassword("s3nha-segura", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
});
