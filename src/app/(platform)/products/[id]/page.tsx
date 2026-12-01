import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { FeedbackList } from "@/components/feedback/feedback-list";
import { ProductDetailsSkeleton } from "@/components/feedback/product-details-skeleton";
import { ProductImage } from "@/components/feedback/product-image";
import { RatingSummary } from "@/components/feedback/rating-summary";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fingerprintFeedbacks } from "@/server/product-ai-summaries/feedbacks-fingerprint";
import { loadProductDetails } from "@/server/product-feedbacks/load-product-details";
import { createSupabaseProductFeedbackRepository } from "@/server/product-feedbacks/supabase-product-feedback-repository";
import { getProductRepository } from "@/server/products/get-product-repository";
import { AiSummary } from "./ai-summary";
import { FeedbackComposer } from "./feedback-composer";

/** Per-request memo: metadata and the page share one product lookup. */
const findProduct = cache((id: string) => getProductRepository().findById(id));

export async function generateMetadata({
  params,
}: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await findProduct(id);
  return { title: product?.name ?? "Produto não encontrado" };
}

/**
 * Product details: the product, the AI summary of the reviews, every review
 * (newest first) and then the review form (signed in) or a sign-in prompt
 * (anonymous).
 *
 * With Cache Components, `params` is runtime data, so everything that depends
 * on it streams in behind Suspense; the build only prerenders the skeleton.
 */
export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <>
      <Link
        href="/"
        className="-ml-1 mb-4 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-muted-foreground text-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" />
        Todos os produtos
      </Link>
      <Suspense fallback={<ProductDetailsSkeleton />}>
        {params.then(({ id }) => (
          <ProductDetails id={id} />
        ))}
      </Suspense>
    </>
  );
}

async function ProductDetails({ id }: { id: string }) {
  const details = await loadProductDetails(id, {
    products: { findById: findProduct },
    feedbacks: createSupabaseProductFeedbackRepository(),
  });
  if (!details) notFound();

  const { product, feedbacks, summary } = details;
  const sourceHash = fingerprintFeedbacks(feedbacks);
  // Request-time clock for relative dates ("há 2 dias").
  await io();
  const now = new Date();

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-24">
          <ProductImage name={product.name} imageUrl={product.imageUrl} />
          <h1 className="mt-6 text-balance font-bold text-3xl leading-tight tracking-[-0.02em] sm:text-[2.25rem]">
            {product.name}
          </h1>
          {product.description && (
            <p className="mt-3 max-w-[60ch] whitespace-pre-line text-pretty text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          )}
          <a
            href={product.externalLink}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-6 h-10 px-4 font-semibold",
            )}
          >
            Ver produto
            <ExternalLink />
            <span className="sr-only"> (abre em uma nova aba)</span>
          </a>
          <RatingSummary summary={summary} className="mt-8" />
        </div>
      </div>

      <div className="lg:col-span-7">
        {feedbacks.length > 0 && (
          <AiSummary
            key={sourceHash}
            product={product}
            feedbacks={feedbacks}
            sourceHash={sourceHash}
            className="mb-10"
          />
        )}

        <section aria-labelledby="reviews-title">
          <h2
            id="reviews-title"
            className="mb-6 flex items-baseline gap-2.5 font-bold text-xl tracking-[-0.01em]"
          >
            Avaliações
            {summary.count > 0 && (
              <span className="font-medium text-base text-muted-foreground tabular-nums">
                {summary.count.toLocaleString("pt-BR")}
              </span>
            )}
          </h2>
          <FeedbackList feedbacks={feedbacks} now={now} />
        </section>

        <div className="mt-8">
          <FeedbackComposer productId={product.id} />
        </div>
      </div>
    </div>
  );
}
