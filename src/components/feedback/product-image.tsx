import { cn } from "@/lib/utils";

/** Product picture, or a brand-colored tile with the product's initial. */
export function ProductImage({
  name,
  imageUrl,
  className,
}: {
  name: string;
  imageUrl: string | null;
  className?: string;
}) {
  const frame = cn(
    // A bit flatter on wide screens so the column fits common laptop heights.
    "aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border lg:aspect-[16/10]",
    className,
  );

  if (!imageUrl) {
    return (
      <div
        aria-hidden
        className={cn(frame, "brand-surface flex items-center justify-center")}
      >
        <span className="font-bold text-7xl text-brand-accent/80 tracking-[-0.04em]">
          {name.trim().charAt(0).toUpperCase() || "?"}
        </span>
      </div>
    );
  }

  return (
    <div className={cn(frame, "bg-muted")}>
      {/* biome-ignore lint/performance/noImgElement: external product images, no next/image remotePatterns configured */}
      <img
        src={imageUrl}
        alt={name}
        className="size-full object-cover"
        decoding="async"
      />
    </div>
  );
}
