import { createSupabaseAccountRepository } from "@/server/accounts/supabase-account-repository";
import { createApiHandler } from "@/server/api/handler";

const handler = createApiHandler(() => ({
  accounts: createSupabaseAccountRepository(),
}));

export { handler as GET, handler as POST };
