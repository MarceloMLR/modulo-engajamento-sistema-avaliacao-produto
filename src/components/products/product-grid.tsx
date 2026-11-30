"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { RotateCw, Star } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { fetchProductPage } from "@/lib/fetch-product-page";
import type { ProductSummaryPage } from "@/lib/product-summary";
import { ProductCard } from "./product-card";
import {
  PRODUCT_GRID_CLASS_NAME,
  ProductCardSkeletons,
  ProductGridSkeleton,
} from "./product-grid-layout";

type ProductGridProps = {
  /** First page rendered on the server; `null` if it could not be loaded. */
  initialPage: ProductSummaryPage | null;
  pageSize: number;
};

/** Start loading the next page this far before the end of the list. */
const PREFETCH_MARGIN = "0px 0px 800px 0px";
const LOADING_MORE_SKELETONS = 4;

/** Home listing with infinite scroll over `GET /api/v1/products`. */
export function ProductGrid({ initialPage, pageSize }: ProductGridProps) {
  const {
    data,
    status,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["products", "list", { limit: pageSize }],
    queryFn: ({ pageParam, signal }) =>
      fetchProductPage({ limit: pageSize, cursor: pageParam, signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialData: initialPage
      ? { pages: [initialPage], pageParams: [null] }
      : undefined,
    // The server just rendered the first page: don't fetch it again on mount.
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const sentinelRef = useRef<HTMLDivElement>(null);
  const canLoadMore = hasNextPage && !isFetching && !isFetchNextPageError;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canLoadMore) return;

    // Re-created whenever loading finishes, so a sentinel that is still on
    // screen (tall viewports, short pages) triggers the next page right away.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: PREFETCH_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  if (status === "pending") return <ProductGridSkeleton />;

  if (status === "error" && !data) {
    return (
      <LoadError
        message="Não foi possível carregar os produtos."
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const products = data.pages.flatMap((page) => page.items);
  if (products.length === 0) return <EmptyState />;

  return (
    <div>
      <ul className={PRODUCT_GRID_CLASS_NAME} aria-busy={isFetchingNextPage}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
        {isFetchingNextPage && (
          <ProductCardSkeletons count={LOADING_MORE_SKELETONS} />
        )}
      </ul>

      <div ref={sentinelRef} aria-hidden className="h-px" />

      <p aria-live="polite" className="sr-only">
        {isFetchingNextPage
          ? "Carregando mais produtos"
          : `${products.length} produtos carregados`}
      </p>

      {isFetchNextPageError ? (
        <LoadError
          className="mt-10"
          message="Não foi possível carregar mais produtos."
          onRetry={() => void fetchNextPage()}
          retrying={isFetchingNextPage}
        />
      ) : (
        !hasNextPage && (
          <p className="mt-14 text-center text-muted-foreground text-sm">
            Você chegou ao fim da lista.
          </p>
        )
      )}
    </div>
  );
}

function LoadError({
  message,
  onRetry,
  retrying,
  className,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center gap-3 rounded-xl border border-border border-dashed px-6 py-8 text-center ${className ?? ""}`}
    >
      <p className="text-sm">
        {message} Verifique sua conexão e tente de novo.
      </p>
      <Button variant="outline" onClick={onRetry} disabled={retrying}>
        <RotateCw
          data-icon="inline-start"
          className={retrying ? "animate-spin motion-reduce:animate-none" : ""}
        />
        Tentar novamente
      </Button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border border-dashed px-6 py-16 text-center">
      <span
        aria-hidden
        className="brand-surface flex size-14 items-center justify-center rounded-2xl text-star"
      >
        <Star className="size-6 fill-current" />
      </span>
      <h2 className="mt-5 font-semibold text-lg">Nenhum produto por aqui</h2>
      <p className="mt-1.5 max-w-sm text-muted-foreground text-sm">
        Assim que um produto for cadastrado, ele aparece nesta página para
        receber avaliações.
      </p>
    </div>
  );
}
