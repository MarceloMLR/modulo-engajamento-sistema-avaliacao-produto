import { SiteHeader } from "@/components/layout/site-header";

/**
 * Base layout for the platform pages (home, product details).
 * Auth screens (`/auth/*`) keep their own full-screen layout.
 */
export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>
    </div>
  );
}
