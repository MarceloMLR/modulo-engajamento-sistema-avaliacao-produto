import { ThemeToggle } from "@/components/theme-toggle";
import { BrandPanel } from "./brand-panel";

/**
 * Auth screens: brand panel on the left, form on the app surface on the right.
 * On small screens the brand panel shrinks to logo + headline above the form.
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-2">
      <BrandPanel />

      <main className="relative flex flex-1 flex-col px-6 pb-12 sm:px-10 lg:border-white/[0.06] lg:dark:border-l">
        <div className="flex justify-end pt-4 lg:pt-6">
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[25rem] py-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
