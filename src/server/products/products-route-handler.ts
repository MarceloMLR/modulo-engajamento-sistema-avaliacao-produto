import { createHash, timingSafeEqual } from "node:crypto";
import { type ZodError, z } from "zod";
import {
  listProductsQuerySchema,
  PRODUCTS_BATCH_MAX,
} from "@/lib/validation/product";
import { type CreateProductsResult, createProducts } from "./create-products";
import { listProducts } from "./list-products";
import type { ProductRepository } from "./product-repository";

export type ProductsRouteDependencies = {
  /** Resolved per request so a missing configuration only fails that request. */
  getProducts: () => ProductRepository;
  /** Defaults to `process.env.PRODUCTS_ADMIN_TOKEN`. */
  getAdminToken?: () => string | undefined;
  generateId?: () => string;
};

type ErrorBody = {
  error: {
    message: string;
    fieldErrors?: Record<string, string[] | undefined>;
    rejected?: CreateProductsResult["rejected"];
  };
};

const errorResponse = (
  status: number,
  error: ErrorBody["error"],
  init?: ResponseInit,
) => Response.json({ error } satisfies ErrorBody, { ...init, status });

const validationError = (error: ZodError) =>
  errorResponse(400, {
    message: "Invalid request",
    fieldErrors: z.flattenError(error).fieldErrors,
  });

/** Never leak internal details (database messages, stack traces) to clients. */
const internalError = (operation: string, error: unknown) => {
  console.error(`[api] products ${operation} failed`, error);
  return errorResponse(500, { message: "Internal server error" });
};

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/**
 * Compares two secrets in constant time. Hashing first gives both buffers the
 * same length, so neither the content nor the length of the token leaks.
 */
function secretsMatch(provided: string, expected: string): boolean {
  return timingSafeEqual(sha256(provided), sha256(expected));
}

function readBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization");
  const match = header?.match(/^Bearer[ \t]+(\S+)[ \t]*$/i);
  return match?.[1] ?? null;
}

/**
 * Builds `GET` and `POST` for `/api/v1/products`. Kept apart from `route.ts`
 * so tests can inject an in-memory repository and the admin token.
 */
export function createProductsRouteHandlers({
  getProducts,
  getAdminToken = () => process.env.PRODUCTS_ADMIN_TOKEN,
  generateId,
}: ProductsRouteDependencies) {
  return {
    /** Public listing, newest first: `?limit=1..50&cursor=<nextCursor>`. */
    async GET(req: Request): Promise<Response> {
      const { searchParams } = new URL(req.url);
      const query = listProductsQuerySchema.safeParse({
        limit: searchParams.get("limit") || undefined,
        cursor: searchParams.get("cursor") || undefined,
      });
      if (!query.success) return validationError(query.error);

      try {
        const page = await listProducts(query.data, {
          products: getProducts(),
        });
        return Response.json(page);
      } catch (error) {
        return internalError("list", error);
      }
    },

    /**
     * Batch insertion, protected by `Authorization: Bearer <PRODUCTS_ADMIN_TOKEN>`.
     * The body is a JSON array; each item is validated on its own. Responds
     * `201` when something was created, `200` when every valid item was
     * skipped, and `400` when no item is valid.
     */
    async POST(req: Request): Promise<Response> {
      const adminToken = getAdminToken();
      if (!adminToken) {
        return errorResponse(503, {
          message: "Product creation is not configured",
        });
      }

      const token = readBearerToken(req);
      if (!token || !secretsMatch(token, adminToken)) {
        return errorResponse(
          401,
          { message: "Invalid or missing bearer token" },
          { headers: { "WWW-Authenticate": "Bearer" } },
        );
      }

      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return errorResponse(400, { message: "Malformed JSON body" });
      }

      if (!Array.isArray(body)) {
        return errorResponse(400, {
          message: "Body must be a JSON array of products",
        });
      }
      if (body.length === 0 || body.length > PRODUCTS_BATCH_MAX) {
        return errorResponse(400, {
          message: `Send between 1 and ${PRODUCTS_BATCH_MAX} products`,
        });
      }

      let result: CreateProductsResult;
      try {
        result = await createProducts(body, {
          products: getProducts(),
          generateId,
        });
      } catch (error) {
        return internalError("create", error);
      }

      if (result.rejected.length === body.length) {
        return errorResponse(400, {
          message: "No valid products in the request",
          rejected: result.rejected,
        });
      }
      return Response.json(result, {
        status: result.created.length > 0 ? 201 : 200,
      });
    },
  };
}
