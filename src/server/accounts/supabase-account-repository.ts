import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  type AccountRepository,
  EmailAlreadyInUseError,
} from "./account-repository";

/** Postgres error code for unique constraint violations. */
const UNIQUE_VIOLATION = "23505";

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

export function createSupabaseAccountRepository(): AccountRepository {
  return {
    async create(account) {
      const { error } = await getSupabaseClient().from("accounts").insert({
        id: account.id,
        first_name: account.firstName,
        last_name: account.lastName,
        email: account.email,
        password: account.passwordHash,
        active: account.active,
      });

      if (!error) return;
      if (error.code === UNIQUE_VIOLATION) throw new EmailAlreadyInUseError();
      throw new Error(`Failed to create account: ${error.message}`);
    },
  };
}
