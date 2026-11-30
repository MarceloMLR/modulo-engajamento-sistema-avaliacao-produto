import { describe, expect, test } from "bun:test";
import { getSignInErrorMessage } from "./sign-in-error-message";

describe("getSignInErrorMessage", () => {
  test("uses a generic message for invalid credentials", () => {
    expect(getSignInErrorMessage({ data: { code: "UNAUTHORIZED" } })).toBe(
      "Email ou senha inválidos.",
    );
  });

  test("points to the marked fields for invalid data", () => {
    expect(getSignInErrorMessage({ data: { code: "BAD_REQUEST" } })).toContain(
      "campos",
    );
  });

  test("falls back to a retry message for server and network errors", () => {
    const fallback = "Não foi possível entrar agora. Tente novamente.";
    expect(
      getSignInErrorMessage({ data: { code: "INTERNAL_SERVER_ERROR" } }),
    ).toBe(fallback);
    // Network failures reach the client without `data`.
    expect(getSignInErrorMessage({ data: null })).toBe(fallback);
    expect(getSignInErrorMessage({})).toBe(fallback);
  });
});
