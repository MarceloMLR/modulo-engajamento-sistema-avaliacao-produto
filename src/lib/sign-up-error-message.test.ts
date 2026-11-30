import { describe, expect, test } from "bun:test";
import { getSignUpErrorMessage } from "./sign-up-error-message";

describe("getSignUpErrorMessage", () => {
  test("maps known API error codes", () => {
    expect(getSignUpErrorMessage({ data: { code: "CONFLICT" } })).toBe(
      "Este e-mail já tem uma conta. Use outro e-mail.",
    );
    expect(getSignUpErrorMessage({ data: { code: "BAD_REQUEST" } })).toContain(
      "inválidos",
    );
  });

  test("falls back to a generic message", () => {
    expect(getSignUpErrorMessage({ data: null })).toContain("Tente de novo");
  });
});
