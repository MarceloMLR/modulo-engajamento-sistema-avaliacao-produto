import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Conta criada",
};

export default function SignUpSuccessPage() {
  return (
    <div className="brand-backdrop flex min-h-dvh flex-1 flex-col">
      <header className="flex items-center justify-between px-6 pt-6 sm:px-10">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <section className="w-full max-w-[24rem] rounded-2xl border border-border bg-card/80 p-8 text-center shadow-[0_24px_60px_-24px_rgb(16_32_30/0.3)] backdrop-blur-sm">
          <span
            aria-hidden
            className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20"
          >
            <span className="flex size-9 items-center justify-center rounded-full border-2 border-primary text-primary">
              <Check className="size-5" strokeWidth={2.5} />
            </span>
          </span>

          <h1 className="mt-6 font-bold text-2xl tracking-[-0.02em]">
            Conta criada!
          </h1>
          <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
            Tudo pronto. Em breve você vai poder cadastrar os produtos da sua
            empresa e acompanhar o que os clientes dizem sobre eles.
          </p>

          <Link
            href="/auth/sign-up"
            className={cn(
              buttonVariants(),
              "mt-7 h-11 w-full font-semibold text-[0.9375rem] hover:bg-primary/90",
            )}
          >
            Criar outra conta
          </Link>
        </section>
      </main>
    </div>
  );
}
