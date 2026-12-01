import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { readSessionFromRequest, type Session } from "@/server/auth/session";
import { appRouter, successStatusByPath } from "./root";
import type { Repositories } from "./trpc";

export const API_ENDPOINT = "/api/v1";

export type ApiHandlerOptions = {
  /** Overrides how the session is read from the request (used by tests). */
  readSession?: (req: Request) => Promise<Session | null>;
};

/**
 * Builds the `/api/v1/*` handler. tRPC maps a non-batched mutation call to
 * `POST /api/v1/<procedure>` with the input as the raw JSON body, which gives
 * us e.g. `POST /api/v1/sign-up` as required by the specs.
 */
export function createApiHandler(
  createRepositories: () => Repositories,
  { readSession = readSessionFromRequest }: ApiHandlerOptions = {},
) {
  return (req: Request) =>
    fetchRequestHandler({
      endpoint: API_ENDPOINT,
      req,
      router: appRouter,
      createContext: async ({ req, resHeaders }) => ({
        ...createRepositories(),
        req,
        resHeaders,
        session: await readSession(req),
      }),
      onError({ error, path }) {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(`[api] ${path ?? "unknown"} failed`, error);
        }
      },
      responseMeta({ type, errors, info }) {
        const calls = info?.calls ?? [];
        const path = calls.length === 1 ? calls[0]?.path : undefined;
        const status = path ? successStatusByPath[path] : undefined;
        if (type === "mutation" && errors.length === 0 && status) {
          return { status };
        }
        return {};
      },
    });
}
