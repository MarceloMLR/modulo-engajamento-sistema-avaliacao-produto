import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { signInSchema } from "./sign-in";

const valid = { email: "ana@example.com", password: "s3nha-segura" };

const fieldErrors = (input: unknown) => {
  const result = signInSchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe("signInSchema", () => {
  test("accepts valid data, trimming and lowercasing the email", () => {
    const result = signInSchema.parse({
      ...valid,
      email: "  Ana@Example.COM ",
    });
    expect(result).toEqual({
      email: "ana@example.com",
      password: valid.password,
    });
  });

  test("requires the email", () => {
    expect(fieldErrors({ ...valid, email: "  " }).email).toEqual([
      "Informe seu e-mail",
    ]);
  });

  test("rejects an invalid email", () => {
    expect(fieldErrors({ ...valid, email: "not-an-email" }).email).toEqual([
      "Informe um e-mail válido",
    ]);
  });

  test("rejects an empty password", () => {
    expect(fieldErrors({ ...valid, password: "" }).password).toEqual([
      "Informe sua senha",
    ]);
  });

  test("does not enforce the sign-up minimum length", () => {
    expect(
      signInSchema.safeParse({ ...valid, password: "short" }).success,
    ).toBe(true);
  });

  test("rejects a password longer than 72 bytes", () => {
    // 37 two-byte characters = 74 bytes
    expect(
      fieldErrors({ ...valid, password: "é".repeat(37) }).password,
    ).toEqual(["A senha está muito longa"]);
  });

  test("accepts a password of exactly 72 bytes", () => {
    expect(
      signInSchema.safeParse({ ...valid, password: "a".repeat(72) }).success,
    ).toBe(true);
  });

  test("rejects missing fields", () => {
    const errors = fieldErrors({});
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });
});
