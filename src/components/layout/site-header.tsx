import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * Platform header.
 *
 * FOUNDATION SKELETON: the sign-in feature owns the final design and adds the
 * account area ("Entrar" button or avatar + name + email).
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-border border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Página inicial">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
