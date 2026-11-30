import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Produtos",
};

const PLACEHOLDER_CARDS = ["a", "b", "c", "d", "e", "f"];

/**
 * Home skeleton: title plus placeholder cards.
 * FOUNDATION SKELETON: the home feature replaces it with the product listing.
 */
export default function HomePage() {
  return (
    <section>
      <header className="mb-8">
        <h1 className="font-bold text-3xl tracking-[-0.02em]">Produtos</h1>
        <p className="mt-2 text-muted-foreground">
          Veja o que as pessoas estão dizendo sobre cada produto.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {PLACEHOLDER_CARDS.map((key) => (
          <div key={key} className="rounded-xl border border-border p-4">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="mt-4 h-5 w-2/3" />
            <Skeleton className="mt-2 h-4 w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
