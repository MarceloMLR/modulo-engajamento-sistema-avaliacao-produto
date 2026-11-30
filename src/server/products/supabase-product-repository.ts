import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { decodeProductCursor, encodeProductCursor } from "@/lib/product-cursor";
import type { Product, ProductRepository } from "./product-repository";

const PRODUCT_COLUMNS =
  "id, name, description, image_url, external_link, score, created_at, updated_at";

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  external_link: string;
  score: number | string | null;
  created_at: string;
  updated_at: string;
};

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

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    externalLink: row.external_link,
    score: row.score === null ? null : Number(row.score),
    // Kept exactly as returned by Postgres (microseconds) so cursors stay exact.
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSupabaseProductRepository(): ProductRepository {
  return {
    async list({ limit, cursor }) {
      let query = getSupabaseClient()
        .from("products")
        .select(PRODUCT_COLUMNS)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        // One extra row tells whether there is a next page.
        .limit(limit + 1);

      if (cursor) {
        // Values are validated by decodeProductCursor (timestamp and nanoid
        // alphabet only) and double-quoted, so they cannot inject PostgREST syntax.
        const { createdAt, id } = decodeProductCursor(cursor);
        query = query.or(
          `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt."${id}")`,
        );
      }

      const { data, error } = await query.overrideTypes<
        ProductRow[],
        { merge: false }
      >();
      if (error) throw new Error(`Failed to list products: ${error.message}`);

      const rows = data ?? [];
      const items = rows.slice(0, limit).map(toProduct);
      const last = items.at(-1);
      const nextCursor =
        rows.length > limit && last ? encodeProductCursor(last) : null;

      return { items, nextCursor };
    },

    async findById(id) {
      const { data, error } = await getSupabaseClient()
        .from("products")
        .select(PRODUCT_COLUMNS)
        .eq("id", id)
        .maybeSingle()
        .overrideTypes<ProductRow | null, { merge: false }>();
      if (error) throw new Error(`Failed to find product: ${error.message}`);

      return data ? toProduct(data) : null;
    },

    async create(product) {
      const { error } = await getSupabaseClient().from("products").insert({
        id: product.id,
        name: product.name,
        description: product.description,
        image_url: product.imageUrl,
        external_link: product.externalLink,
      });
      if (error) throw new Error(`Failed to create product: ${error.message}`);
    },
  };
}
