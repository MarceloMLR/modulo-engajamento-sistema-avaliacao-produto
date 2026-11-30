import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProductNotFound() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20"
      >
        <PackageSearch className="size-6" />
      </span>
      <h1 className="mt-6 font-bold text-2xl tracking-[-0.02em]">
        Produto não encontrado
      </h1>
      <p className="mt-2 text-muted-foreground leading-relaxed">
        O link pode estar incompleto ou o produto foi removido.
      </p>
      <Link
        href="/"
        className={cn(buttonVariants(), "mt-7 h-11 px-6 font-semibold")}
      >
        Ver todos os produtos
      </Link>
    </section>
  );
}
