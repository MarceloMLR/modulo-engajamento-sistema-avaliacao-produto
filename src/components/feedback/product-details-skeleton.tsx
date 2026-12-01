import { Skeleton } from "@/components/ui/skeleton";

const REVIEW_PLACEHOLDERS = ["a", "b", "c"];

/** Placeholder for the review form while the session is read. */
export function FeedbackComposerSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-7">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-6 h-8 w-52" />
      <Skeleton className="mt-5 h-28 w-full" />
      <Skeleton className="mt-5 h-11 w-44" />
    </div>
  );
}

/** Mirrors the product details layout while the product and reviews load. */
export function ProductDetailsSkeleton() {
  return (
    <div aria-busy className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <span className="sr-only">Carregando produto…</span>
      <div className="lg:col-span-5">
        <Skeleton className="aspect-[4/3] w-full rounded-2xl lg:aspect-[16/10]" />
        <Skeleton className="mt-6 h-9 w-3/4" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6" />
        <Skeleton className="mt-6 h-10 w-36" />
        <Skeleton className="mt-6 h-44 w-full rounded-2xl" />
      </div>
      <div className="lg:col-span-7">
        <Skeleton className="h-7 w-40" />
        <ul className="mt-6 divide-y divide-border border-border border-y">
          {REVIEW_PLACEHOLDERS.map((key) => (
            <li key={key} className="flex gap-4 py-6">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-2.5 h-3.5 w-20" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <FeedbackComposerSkeleton />
        </div>
      </div>
    </div>
  );
}
