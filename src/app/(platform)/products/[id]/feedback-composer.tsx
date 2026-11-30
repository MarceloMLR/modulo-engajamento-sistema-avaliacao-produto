import { Suspense } from "react";
import { FeedbackComposerSkeleton } from "@/components/feedback/product-details-skeleton";
import { ProductFeedbackForm } from "@/components/feedback/product-feedback-form";
import { SignInPrompt } from "@/components/feedback/sign-in-prompt";
import { getCurrentSession } from "@/server/auth/session";

/**
 * Review form for signed-in people, sign-in prompt for everyone else.
 * Reading the session is request-time data, so it streams behind its own
 * boundary and never holds back the product and the reviews.
 */
export function FeedbackComposer({ productId }: { productId: string }) {
  return (
    <Suspense fallback={<FeedbackComposerSkeleton />}>
      <SessionAwareComposer productId={productId} />
    </Suspense>
  );
}

async function SessionAwareComposer({ productId }: { productId: string }) {
  const session = await getCurrentSession();
  if (!session) return <SignInPrompt />;

  return (
    <ProductFeedbackForm
      productId={productId}
      // Only public fields reach the client: never the email.
      author={{
        id: session.accountId,
        firstName: session.firstName,
        lastName: session.lastName,
      }}
    />
  );
}
