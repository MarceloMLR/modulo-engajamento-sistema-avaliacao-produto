import { beforeEach, describe, expect, test } from "bun:test";
import { createInMemoryAccountRepository } from "@/server/accounts/in-memory-account-repository";
import type { Session } from "@/server/auth/session";
import { createInMemoryProductFeedbackRepository } from "@/server/product-feedbacks/in-memory-product-feedback-repository";
import type { ProductFeedbackRepository } from "@/server/product-feedbacks/product-feedback-repository";
import { createApiHandler } from "./handler";

const session: Session = {
  accountId: "account_1",
  firstName: "Ana",
  lastName: "Silva",
  email: "ana@example.com",
};

const validBody = {
  productId: "product_1",
  score: 4,
  comment: "Muito bom, chegou rápido.",
};

const buildHandler = (
  feedbacks: ProductFeedbackRepository,
  currentSession: Session | null = session,
) =>
  createApiHandler(
    () => ({
      accounts: createInMemoryAccountRepository(),
      productFeedbacks: feedbacks,
    }),
    { readSession: async () => currentSession },
  );

const postFeedback = (
  handler: ReturnType<typeof createApiHandler>,
  body: string,
) =>
  handler(
    new Request("http://localhost/api/v1/product-feedbacks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    }),
  );

describe("POST /api/v1/product-feedbacks", () => {
  let repository: ReturnType<typeof createInMemoryProductFeedbackRepository>;

  beforeEach(() => {
    repository = createInMemoryProductFeedbackRepository({
      productIds: ["product_1"],
      authors: { account_1: { firstName: "Ana", lastName: "Silva" } },
    });
  });

  test("returns 201 and the new review id, authored by the session", async () => {
    const response = await postFeedback(
      buildHandler(repository),
      JSON.stringify({ ...validBody, createdBy: "someone_else" }),
    );

    expect(response.status).toBe(201);
    const json = await response.json();
    const [stored] = repository.feedbacks;
    expect(json.result.data.id).toBe(stored?.id);
    expect(stored?.createdBy).toBe("account_1");
  });

  test("returns 401 without a session", async () => {
    const response = await postFeedback(
      buildHandler(repository, null),
      JSON.stringify(validBody),
    );

    expect(response.status).toBe(401);
    const json = await response.json();
    expect(json.error.data.code).toBe("UNAUTHORIZED");
    expect(repository.feedbacks).toHaveLength(0);
  });

  test("returns 400 for a malformed JSON body", async () => {
    const response = await postFeedback(buildHandler(repository), "{not json");
    expect(response.status).toBe(400);
  });

  test("returns 400 with field errors for invalid data", async () => {
    const response = await postFeedback(
      buildHandler(repository),
      JSON.stringify({ ...validBody, score: 6, comment: "ok" }),
    );

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.data.code).toBe("BAD_REQUEST");
    expect(json.error.data.fieldErrors.score).toBeDefined();
    expect(json.error.data.fieldErrors.comment).toBeDefined();
    expect(repository.feedbacks).toHaveLength(0);
  });

  test("returns 404 when the product does not exist", async () => {
    const response = await postFeedback(
      buildHandler(repository),
      JSON.stringify({ ...validBody, productId: "missing" }),
    );

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json.error.data.code).toBe("NOT_FOUND");
  });

  test("returns 401 when the session's account no longer exists", async () => {
    const response = await postFeedback(
      buildHandler(repository, { ...session, accountId: "deleted_account" }),
      JSON.stringify(validBody),
    );

    expect(response.status).toBe(401);
  });

  test("returns 500 without leaking internal error details", async () => {
    const failing: ProductFeedbackRepository = {
      async create() {
        throw new Error("connection refused to db.internal:5432");
      },
      async listByProduct() {
        return [];
      },
    };

    const response = await postFeedback(
      buildHandler(failing),
      JSON.stringify(validBody),
    );

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain("db.internal");
  });
});
