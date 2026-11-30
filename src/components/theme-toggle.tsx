"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

/**
 * Switches between light and dark. Icons are toggled with CSS (`dark:`), so the
 * server and client render the same markup and there is no hydration mismatch.
 */
export function ThemeToggle() {
  const { setTheme } = useTheme();
  // Decide from the theme actually applied to the page, which is what the
  // person sees (resolvedTheme can lag behind the system preference).
  const toggle = () => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      aria-label="Alternar tema claro/escuro"
      title="Alternar tema claro/escuro"
      onClick={toggle}
      className="rounded-full text-muted-foreground hover:text-foreground"
    >
      <Moon className="size-5 dark:hidden" />
      <Sun className="hidden size-5 dark:block" />
    </Button>
  );
}
