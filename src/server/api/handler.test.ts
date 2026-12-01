import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import bcrypt from "bcryptjs";
import type { AccountRepository } from "@/server/accounts/account-repository";
import { createInMemoryAccountRepository } from "@/server/accounts/in-memory-account-repository";
import { readSessionFromRequest } from "@/server/auth/session";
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
      async findByEmail() {
        return null;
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

describe("POST /api/v1/sign-in", () => {
  const originalSecret = process.env.SESSION_SECRET;
  const password = "s3nha-segura";
  let handler: ReturnType<typeof createApiHandler>;

  const postSignIn = (
    body: string,
    targetHandler: ReturnType<typeof createApiHandler> = handler,
  ) =>
    targetHandler(
      new Request("http://localhost/api/v1/sign-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      }),
    );

  beforeEach(async () => {
    process.env.SESSION_SECRET = "test-secret-with-at-least-32-characters!";
    const repository = createInMemoryAccountRepository([
      {
        id: "acc_ana",
        firstName: "Ana",
        lastName: "Silva",
        email: "ana@example.com",
        // Low cost factor keeps the test fast.
        passwordHash: await bcrypt.hash(password, 4),
        active: true,
      },
    ]);
    handler = createApiHandler(() => ({
      accounts: repository,
      productFeedbacks: createInMemoryProductFeedbackRepository(),
    }));
  });

  afterEach(() => {
    process.env.SESSION_SECRET = originalSecret;
  });

  test("returns 200 with the account and an httpOnly session cookie", async () => {
    const response = await postSignIn(
      JSON.stringify({ email: "Ana@Example.com", password }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.result.data).toEqual({
      id: "acc_ana",
      firstName: "Ana",
      lastName: "Silva",
      email: "ana@example.com",
    });
    expect(json.result.data.passwordHash).toBeUndefined();

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toStartWith("session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=604800");
  });

  test("the session cookie signs the person in on later requests", async () => {
    const response = await postSignIn(
      JSON.stringify({ email: "ana@example.com", password }),
    );
    const cookie =
      (response.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

    const session = await readSessionFromRequest(
      new Request("http://localhost/", { headers: { cookie } }),
    );
    expect(session).toEqual({
      accountId: "acc_ana",
      firstName: "Ana",
      lastName: "Silva",
      email: "ana@example.com",
    });
  });

  test("returns 400 with field errors for invalid data", async () => {
    const response = await postSignIn(
      JSON.stringify({ email: "invalid", password: "" }),
    );

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.data.code).toBe("BAD_REQUEST");
    expect(json.error.data.fieldErrors.email).toBeDefined();
    expect(json.error.data.fieldErrors.password).toBeDefined();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  test("returns 400 for a malformed JSON body", async () => {
    const response = await postSignIn("{not json");
    expect(response.status).toBe(400);
  });

  test("returns the same generic 401 for an unknown email and a wrong password", async () => {
    const unknownEmail = await postSignIn(
      JSON.stringify({ email: "nobody@example.com", password }),
    );
    const wrongPassword = await postSignIn(
      JSON.stringify({ email: "ana@example.com", password: "wrong-password" }),
    );

    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    const unknownJson = await unknownEmail.json();
    const wrongJson = await wrongPassword.json();
    expect(unknownJson.error.message).toBe("Email ou senha inválidos");
    expect(wrongJson.error.message).toBe(unknownJson.error.message);
    expect(wrongJson.error.data.code).toBe("UNAUTHORIZED");
    expect(unknownEmail.headers.get("set-cookie")).toBeNull();
    expect(wrongPassword.headers.get("set-cookie")).toBeNull();
  });

  test("returns 500 without leaking internal error details", async () => {
    const failing: AccountRepository = {
      async create() {},
      async findByEmail() {
        throw new Error("connection refused to db.internal:5432");
      },
    };
    const failingHandler = createApiHandler(() => ({
      accounts: failing,
      productFeedbacks: createInMemoryProductFeedbackRepository(),
    }));

    const response = await postSignIn(
      JSON.stringify({ email: "ana@example.com", password }),
      failingHandler,
    );

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain("db.internal");
  });

  test("returns 500 when SESSION_SECRET is not configured", async () => {
    delete process.env.SESSION_SECRET;

    const response = await postSignIn(
      JSON.stringify({ email: "ana@example.com", password }),
    );

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("SESSION_SECRET");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
