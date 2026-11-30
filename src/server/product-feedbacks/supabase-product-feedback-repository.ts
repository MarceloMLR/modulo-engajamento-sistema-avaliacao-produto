import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  AuthorNotFoundError,
  type ProductFeedback,
  type ProductFeedbackRepository,
  ProductNotFoundError,
} from "./product-feedback-repository";

const TABLE = "products_feedbacks";
/** Postgres error code for foreign key violations. */
const FOREIGN_KEY_VIOLATION = "23503";
/** Constraint name set in the migration for `created_by -> accounts(id)`. */
const AUTHOR_FOREIGN_KEY = "products_feedbacks_created_by_fkey";

/**
 * Embeds the author through the `created_by` foreign key (PostgREST resource
 * embedding, aliased as `author`). Only public fields: never the email.
 */
const FEEDBACK_COLUMNS =
  "id, product_id, score, comment, created_at, author:created_by(id, first_name, last_name)";

export type ProductFeedbackRow = {
  id: string;
  product_id: string;
  score: number;
  comment: string;
  created_at: string;
  author: { id: string; first_name: string; last_name: string } | null;
};

type DatabaseError = { code?: string; message: string; details?: string };

let client: SupabaseClient | undefined;

function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variables",
    );
  }

  // Server-side client with the secret key: bypasses RLS, never expose it to the browser.
  client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function mapProductFeedbackRow(
  row: ProductFeedbackRow,
): ProductFeedback {
  return {
    id: row.id,
    productId: row.product_id,
    score: row.score,
    comment: row.comment,
    // PostgREST returns `timestamptz` with an offset; normalize to ISO 8601 UTC.
    createdAt: new Date(row.created_at).toISOString(),
    author: {
      id: row.author?.id ?? "",
      firstName: row.author?.first_name ?? "",
      lastName: row.author?.last_name ?? "",
    },
  };
}

/**
 * Maps an insert error to a domain error. A foreign key violation is how a
 * missing product is detected: atomically, without an extra lookup.
 */
export function toCreateError(error: DatabaseError): Error {
  if (error.code === FOREIGN_KEY_VIOLATION) {
    const text = `${error.message} ${error.details ?? ""}`;
    return text.includes(AUTHOR_FOREIGN_KEY) || text.includes("(created_by)")
      ? new AuthorNotFoundError()
      : new ProductNotFoundError();
  }
  return new Error(`Failed to create product feedback: ${error.message}`);
}

export function createSupabaseProductFeedbackRepository(): ProductFeedbackRepository {
  return {
    async create(feedback) {
      const { error } = await getSupabaseClient().from(TABLE).insert({
        id: feedback.id,
        product_id: feedback.productId,
        score: feedback.score,
        comment: feedback.comment,
        created_by: feedback.createdBy,
      });

      if (error) throw toCreateError(error);
    },

    async listByProduct(productId) {
      const { data, error } = await getSupabaseClient()
        .from(TABLE)
        .select(FEEDBACK_COLUMNS)
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .overrideTypes<ProductFeedbackRow[], { merge: false }>();

      if (error) {
        throw new Error(`Failed to list product feedbacks: ${error.message}`);
      }
      return (data ?? []).map(mapProductFeedbackRow);
    },
  };
}
