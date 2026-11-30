import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Shared by the loaded grid and its skeletons so the layout never shifts. */
export const PRODUCT_GRID_CLASS_NAME =
  "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <Skeleton className="mt-4 h-5 w-2/3" />
      <Skeleton className="mt-2.5 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-4/5" />
    </div>
  );
}

export function ProductCardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
    <li key={index}>
      <ProductCardSkeleton />
    </li>
  ));
}

/** Loading state of the whole listing (first page). */
export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div aria-busy="true">
      <span className="sr-only">Carregando produtos</span>
      <ul className={cn(PRODUCT_GRID_CLASS_NAME, className)}>
        <ProductCardSkeletons count={count} />
      </ul>
    </div>
  );
}
