import { describe, expect, test } from "bun:test";
import { createInMemoryAccountRepository } from "@/server/accounts/in-memory-account-repository";
import type { Session } from "@/server/auth/session";
import { createInMemoryProductFeedbackRepository } from "@/server/product-feedbacks/in-memory-product-feedback-repository";
import {
  type Context,
  createCallerFactory,
  createTRPCRouter,
  protectedProcedure,
} from "./trpc";

const testRouter = createTRPCRouter({
  whoAmI: protectedProcedure.query(({ ctx }) => ctx.session.accountId),
});
const createCaller = createCallerFactory(testRouter);

const contextWith = (session: Session | null): Context => ({
  accounts: createInMemoryAccountRepository(),
  productFeedbacks: createInMemoryProductFeedbackRepository(),
  req: new Request("http://localhost/api/v1/whoAmI"),
  resHeaders: new Headers(),
  session,
});

describe("protectedProcedure", () => {
  test("rejects anonymous calls with UNAUTHORIZED", async () => {
    const caller = createCaller(contextWith(null));
    expect(caller.whoAmI()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  test("exposes the session to signed-in calls", async () => {
    const caller = createCaller(
      contextWith({
        accountId: "acc_1",
        firstName: "Ana",
        lastName: "Silva",
        email: "ana@example.com",
      }),
    );
    expect(await caller.whoAmI()).toBe("acc_1");
  });
});
