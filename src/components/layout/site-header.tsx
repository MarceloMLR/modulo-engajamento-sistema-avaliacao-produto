import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAccount, HeaderAccountSkeleton } from "./header-account";

/**
 * Platform header: brand and navigation on the left, theme and account on the
 * right. Everything but the account area is static.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-border/70 border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            aria-label="Avaliação de Produto, página inicial"
            className="shrink-0 rounded-lg text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-foreground"
          >
            <Logo />
          </Link>
          <nav aria-label="Principal" className="hidden sm:block">
            <Link
              href="/"
              className="rounded-md px-2 py-1.5 font-medium text-muted-foreground text-sm outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Produtos
            </Link>
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <span aria-hidden className="h-6 w-px bg-border" />
          <Suspense fallback={<HeaderAccountSkeleton />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
