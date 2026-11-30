import { authRouter, authSuccessStatus } from "./routers/auth";
import {
  productFeedbacksRouter,
  productFeedbacksSuccessStatus,
} from "./routers/product-feedbacks";
import { mergeRouters } from "./trpc";

export { SIGN_UP_PATH } from "./routers/auth";

/**
 * Feature routers are merged flat, so every procedure keeps a top-level path
 * and maps to `POST /api/v1/<procedure>` (e.g. `sign-up`).
 */
export const appRouter = mergeRouters(authRouter, productFeedbacksRouter);

/** Success status per procedure path; procedures not listed respond `200`. */
export const successStatusByPath: Record<string, number> = {
  ...authSuccessStatus,
  ...productFeedbacksSuccessStatus,
};

export type AppRouter = typeof appRouter;
