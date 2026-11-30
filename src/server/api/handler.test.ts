import { beforeEach, describe, expect, test } from "bun:test";
import type { AccountRepository } from "@/server/accounts/account-repository";
import { createInMemoryAccountRepository } from "@/server/accounts/in-memory-account-repository";
import { createInMemoryProductFeedbackRepository } from "@/server/product-feedbacks/in-memory-product-feedback-repository";
import { createApiHandler } from "./handler";

const validBody = {
  firstName: "Ana",
  lastName: "Silva",
  email: "ana@example.com",
  password: "s3nha-segura",
  confirmPassword: "s3nha-segura",
};

const postSignUp = (
  handler: ReturnType<typeof createApiHandler>,
  body: string,
) =>
  handler(
    new Request("http://localhost/api/v1/sign-up", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    }),
  );

describe("POST /api/v1/sign-up", () => {
  let repository: ReturnType<typeof createInMemoryAccountRepository>;
  let handler: ReturnType<typeof createApiHandler>;

  beforeEach(() => {
    repository = createInMemoryAccountRepository();
    handler = createApiHandler(() => ({
      accounts: repository,
      productFeedbacks: createInMemoryProductFeedbackRepository(),
    }));
  });

  test("returns 201 and the new account id", async () => {
    const response = await postSignUp(handler, JSON.stringify(validBody));

    expect(response.status).toBe(201);
    const json = await response.json();
    expect(json.result.data.id).toBe(repository.accounts[0]?.id);
  });

  test("returns 400 with field errors for invalid data", async () => {
    const response = await postSignUp(
      handler,
      JSON.stringify({ ...validBody, email: "invalid", confirmPassword: "x" }),
    );

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.data.code).toBe("BAD_REQUEST");
    expect(json.error.data.fieldErrors.email).toBeDefined();
    expect(json.error.data.fieldErrors.confirmPassword).toBeDefined();
    expect(repository.accounts).toHaveLength(0);
  });

  test("returns 400 for a malformed JSON body", async () => {
    const response = await postSignUp(handler, "{not json");
    expect(response.status).toBe(400);
  });

  test("returns 409 when the email is already in use", async () => {
    await postSignUp(handler, JSON.stringify(validBody));
    const response = await postSignUp(handler, JSON.stringify(validBody));

    expect(response.status).toBe(409);
    const json = await response.json();
    expect(json.error.data.code).toBe("CONFLICT");
  });

  test("returns 500 without leaking internal error details", async () => {
    const failing: AccountRepository = {
      async create() {
        throw new Error("connection refused to db.internal:5432");
      },
    };
    const failingHandler = createApiHandler(() => ({
      accounts: failing,
      productFeedbacks: createInMemoryProductFeedbackRepository(),
    }));

    const response = await postSignUp(
      failingHandler,
      JSON.stringify(validBody),
    );

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain("db.internal");
  });
});
