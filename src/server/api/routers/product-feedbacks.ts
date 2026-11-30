import { createTRPCRouter } from "../trpc";

/** Success status per procedure path (default is `200`). */
export const productFeedbacksSuccessStatus: Record<string, number> = {};

/** Product feedback procedures, implemented by the feedback feature. */
export const productFeedbacksRouter = createTRPCRouter({});
