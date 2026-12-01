"use client";

import Link from "next/link";
import { useState } from "react";
import type { ProductSummary } from "@/lib/product-summary";

/** First visible character of the name, for the image placeholder. */
function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase("pt-BR") ?? "?";
}

/** Shown when a product has no image or its image fails to load. */
function ProductMonogram({ name }: { name: string }) {
  return (
    <div className="brand-surface flex size-full items-center justify-center">
      <span
        aria-hidden
        className="select-none font-bold text-7xl text-brand-accent tracking-[-0.04em] opacity-90"
      >
        {initialOf(name)}
      </span>
    </div>
  );
}

/**
 * Product in the home grid. The name is the link to the details page; its
 * `::after` stretches over the whole card so the image is clickable too.
 */
export function ProductCard({ product }: { product: ProductSummary }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/8">
        {showImage ? (
          // External product images: a plain <img> avoids configuring
          // next/image remotePatterns for arbitrary hosts.
          // biome-ignore lint/performance/noImgElement: see comment above
          <img
            src={product.imageUrl ?? undefined}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <ProductMonogram name={product.name} />
        )}
      </div>

      {/* Long marketplace titles are clamped here; the details page shows them in full. */}
      <h2 className="mt-4 line-clamp-2 font-semibold text-base leading-snug tracking-[-0.01em]">
        <Link
          href={`/products/${encodeURIComponent(product.id)}`}
          className="outline-none transition-colors after:absolute after:-inset-2 after:rounded-2xl after:content-[''] group-hover:text-primary focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          {product.name}
        </Link>
      </h2>

      {product.description && (
        <p className="mt-1.5 line-clamp-2 text-muted-foreground text-sm leading-relaxed">
          {product.description}
        </p>
      )}
    </article>
  );
}
