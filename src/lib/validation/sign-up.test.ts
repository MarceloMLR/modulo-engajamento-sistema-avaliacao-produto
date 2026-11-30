import { describe, expect, test } from "bun:test";
import { signUpSchema } from "./sign-up";

const valid = {
  firstName: "Ana",
  lastName: "Silva",
  email: "ana@example.com",
  password: "s3nha-segura",
  confirmPassword: "s3nha-segura",
};

const fieldErrors = (input: unknown) => {
  const result = signUpSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
};

describe("signUpSchema", () => {
  test("accepts valid data and trims text fields", () => {
    const result = signUpSchema.parse({
      ...valid,
      firstName: "  Ana ",
      email: " ana@example.com ",
    });
    expect(result.firstName).toBe("Ana");
    expect(result.email).toBe("ana@example.com");
  });

  test("requires first and last name", () => {
    const errors = fieldErrors({ ...valid, firstName: " ", lastName: "" });
    expect(errors.firstName).toBeDefined();
    expect(errors.lastName).toBeDefined();
  });

  test("rejects an invalid email", () => {
    expect(fieldErrors({ ...valid, email: "not-an-email" }).email).toEqual([
      "Informe um e-mail válido",
    ]);
  });

  test("rejects a short password", () => {
    expect(
      fieldErrors({ ...valid, password: "short", confirmPassword: "short" })
        .password,
    ).toBeDefined();
  });

  test("rejects a password longer than 72 bytes", () => {
    // 37 two-byte characters = 74 bytes, even though it is only 37 characters long
    const password = "é".repeat(37);
    expect(
      fieldErrors({ ...valid, password, confirmPassword: password }).password,
    ).toEqual(["A senha está muito longa"]);
  });

  test("accepts a password of exactly 72 bytes", () => {
    const password = "a".repeat(72);
    expect(
      signUpSchema.safeParse({ ...valid, password, confirmPassword: password })
        .success,
    ).toBe(true);
  });

  test("requires matching password confirmation", () => {
    expect(
      fieldErrors({ ...valid, confirmPassword: "different" }).confirmPassword,
    ).toEqual(["As senhas não conferem"]);
  });
});
