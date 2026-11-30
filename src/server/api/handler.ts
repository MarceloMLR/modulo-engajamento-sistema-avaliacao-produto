import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, SIGN_UP_PATH } from "./root";
import type { Context } from "./trpc";

export const API_ENDPOINT = "/api/v1";

/**
 * Builds the `/api/v1/*` handler. tRPC maps a non-batched mutation call to
 * `POST /api/v1/<procedure>` with the input as the raw JSON body, which gives
 * us `POST /api/v1/sign-up` as required by the spec.
 */
export function createApiHandler(createContext: () => Context) {
  return (req: Request) =>
    fetchRequestHandler({
      endpoint: API_ENDPOINT,
      req,
      router: appRouter,
      createContext,
      onError({ error, path }) {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(`[api] ${path ?? "unknown"} failed`, error);
        }
      },
      responseMeta({ type, errors, info }) {
        const isSignUp = info?.calls.some((call) => call.path === SIGN_UP_PATH);
        if (type === "mutation" && errors.length === 0 && isSignUp) {
          return { status: 201 };
        }
        return {};
      },
    });
}
