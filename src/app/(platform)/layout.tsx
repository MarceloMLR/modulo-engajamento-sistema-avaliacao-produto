import { SiteHeader } from "@/components/layout/site-header";

/**
 * Base layout for the platform pages (home, product details): sticky header
 * plus a centered content column that every feature page renders into.
 * Auth screens (`/auth/*`) keep their own full-screen layout.
 */
export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="brand-backdrop flex min-h-dvh flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-6 sm:px-6 sm:pt-12 sm:pb-8">
        {children}
      </main>
    </div>
  );
}
