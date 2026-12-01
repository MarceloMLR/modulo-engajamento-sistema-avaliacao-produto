import { Star } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STARS = [1, 2, 3, 4, 5];

/** Shown instead of the review form to people who are not signed in. */
export function SignInPrompt() {
  return (
    <section
      aria-labelledby="sign-in-prompt-title"
      className="brand-surface relative overflow-hidden rounded-2xl px-6 py-7 text-brand-foreground sm:px-8 sm:py-8"
    >
      <div aria-hidden className="flex gap-1 text-brand-accent/70">
        {STARS.map((star) => (
          <Star key={star} className="size-5" />
        ))}
      </div>
      <h2
        id="sign-in-prompt-title"
        className="mt-4 font-bold text-xl tracking-[-0.01em]"
      >
        Entre para avaliar este produto
      </h2>
      <p className="mt-1.5 max-w-[52ch] text-brand-muted text-sm leading-relaxed">
        Qualquer pessoa pode ler as avaliações. Para publicar a sua, entre na
        sua conta.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/auth/sign-in"
          className={cn(
            buttonVariants(),
            "h-10 bg-brand-accent px-5 font-semibold text-brand hover:bg-brand-accent/90 focus-visible:ring-brand-accent/50",
          )}
        >
          Entrar
        </Link>
        <Link
          href="/auth/sign-up"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "h-10 px-4 text-brand-foreground hover:bg-white/10 hover:text-brand-foreground dark:hover:bg-white/10",
          )}
        >
          Criar conta
        </Link>
      </div>
    </section>
  );
}
