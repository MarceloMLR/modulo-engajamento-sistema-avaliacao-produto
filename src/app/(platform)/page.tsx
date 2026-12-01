import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductGridSkeleton } from "@/components/products/product-grid-layout";
import type { ProductSummaryPage } from "@/lib/product-summary";
import { PRODUCTS_PAGE_SIZE_DEFAULT } from "@/lib/validation/product";
import { getProductRepository } from "@/server/products/get-product-repository";
import { listProducts } from "@/server/products/list-products";

export const metadata: Metadata = {
  title: "Produtos",
};

/**
 * Public home: the heading is part of the static shell, the product grid
 * streams in at request time behind a skeleton.
 */
export default function HomePage() {
  return (
    <section>
      <header className="mb-10 max-w-2xl">
        <h1 className="font-bold text-3xl tracking-[-0.02em] sm:text-4xl">
          Produtos
        </h1>
        <p className="mt-3 text-muted-foreground sm:text-lg">
          Veja o que as pessoas estão dizendo sobre cada produto.
        </p>
      </header>

      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductListing />
      </Suspense>
    </section>
  );
}

/** Renders the first page on the server; the grid loads the rest on scroll. */
async function ProductListing() {
  // Products change at any time (POST /api/v1/products), so the listing is
  // never prerendered: this keeps the database out of `next build` and the
  // static shell, and makes new products show up immediately.
  await io();

  let initialPage: ProductSummaryPage | null = null;
  try {
    initialPage = await listProducts(
      { limit: PRODUCTS_PAGE_SIZE_DEFAULT },
      { products: getProductRepository() },
    );
  } catch (error) {
    // The grid retries from the browser and shows an error state if it fails.
    console.error("[home] failed to load the first page of products", error);
  }

  return (
    <ProductGrid
      initialPage={initialPage}
      pageSize={PRODUCTS_PAGE_SIZE_DEFAULT}
    />
  );
}
