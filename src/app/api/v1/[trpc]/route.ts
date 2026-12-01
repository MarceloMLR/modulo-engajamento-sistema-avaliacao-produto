import { createSupabaseAccountRepository } from "@/server/accounts/supabase-account-repository";
import { createApiHandler } from "@/server/api/handler";
import { createSupabaseProductFeedbackRepository } from "@/server/product-feedbacks/supabase-product-feedback-repository";

const handler = createApiHandler(() => ({
  accounts: createSupabaseAccountRepository(),
  productFeedbacks: createSupabaseProductFeedbackRepository(),
}));

export { handler as GET, handler as POST };
