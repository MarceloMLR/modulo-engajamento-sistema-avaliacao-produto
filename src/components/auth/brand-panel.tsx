import { BellRing, ChartNoAxesCombined, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StarRating } from "@/components/rating/star-rating";

const BENEFITS = [
  {
    icon: ChartNoAxesCombined,
    title: "Nota média de cada produto",
    description: "Acompanhe a evolução das notas à medida que chegam",
  },
  {
    icon: Sparkles,
    title: "Análise com inteligência artificial",
    description: "Elogios, reclamações e temas recorrentes resumidos",
  },
  {
    icon: BellRing,
    title: "Alertas de queda na nota",
    description: "Saiba quando um produto começar a ser mal avaliado",
  },
];

/** Left side of auth screens: brand, value proposition and a customer result. */
export function BrandPanel() {
  return (
    <aside className="brand-surface relative flex flex-col overflow-hidden text-brand-foreground lg:sticky lg:top-0 lg:h-dvh">
      <div className="px-6 pt-6 sm:px-10 lg:px-12 lg:pt-8">
        <Logo />
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-10 lg:px-12 lg:py-12">
        <h2 className="max-w-[18ch] font-bold text-[2rem] leading-[1.12] tracking-[-0.02em] sm:text-[2.5rem] lg:text-[2.75rem]">
          Entenda o que seus clientes dizem sobre{" "}
          <span className="text-brand-accent">cada produto</span>
        </h2>
        <p className="mt-4 max-w-[46ch] text-base text-brand-muted leading-relaxed">
          Reúna as avaliações dos seus produtos em um só lugar, acompanhe a nota
          média e descubra o que melhorar.
        </p>

        <ul className="mt-10 hidden space-y-5 lg:block">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3.5">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5"
              >
                <Icon className="size-4 text-brand-accent" />
              </span>
              <span>
                <span className="block font-medium text-sm">{title}</span>
                <span className="block text-brand-muted text-sm">
                  {description}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <figure className="mx-6 mb-8 hidden rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm sm:mx-10 lg:mx-12 lg:mb-10 lg:block">
        <div className="flex items-center justify-between gap-3">
          <StarRating value={4.6} className="text-star" />
          <span className="text-brand-muted text-xs">
            Nota média: 3,8 → <span className="text-brand-accent">4,6</span>
          </span>
        </div>
        <blockquote className="mt-3 text-[0.9375rem] leading-relaxed">
          “As avaliações mostraram que o problema era a embalagem, não o
          produto. Corrigimos em uma semana e a nota da linha inteira subiu.”
        </blockquote>
        <figcaption className="mt-4 flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-8 items-center justify-center rounded-full bg-brand-accent/20 font-semibold text-brand-accent text-xs"
          >
            RN
          </span>
          <span>
            <span className="block font-medium text-sm">Rafael Nunes</span>
            <span className="block text-brand-muted text-xs">
              Gerente de Produto, Casa Viva Utilidades
            </span>
          </span>
        </figcaption>
      </figure>
    </aside>
  );
}
