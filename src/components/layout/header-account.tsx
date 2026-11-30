import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getCurrentSession } from "@/server/auth/session";
import { AccountBadge } from "./account-badge";

/**
 * Account area of the header. Reads the session cookie, so it must render
 * inside `<Suspense>` (Cache Components): the rest of the header stays in the
 * static shell and only this part streams in per request.
 */
export async function HeaderAccount() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <Link
        href="/auth/sign-in"
        className={cn(
          buttonVariants(),
          "h-9 px-4 font-semibold hover:bg-primary/90",
        )}
      >
        Entrar
      </Link>
    );
  }

  return <AccountBadge session={session} />;
}

/** Placeholder with the shape of the signed-in badge while the session loads. */
export function HeaderAccountSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <span className="sr-only">Carregando sua conta</span>
      <div aria-hidden className="hidden flex-col items-end gap-1.5 sm:flex">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-36" />
      </div>
      <Skeleton aria-hidden className="size-10 rounded-full" />
    </div>
  );
}
