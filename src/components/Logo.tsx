/**
 * The original NeuraProof logo: the gold artwork on night blocks, and an all-ink
 * version (scripts/brand-assets.mjs) on white, gold and amber blocks.
 */
export function Logo({ tone = "ink", className = "h-[26px] md:h-[30px]" }: { tone?: "gold" | "ink"; className?: string }) {
  return (
    <img
      src={tone === "gold" ? "/brand/logo.svg" : "/brand/logo-ink.svg"}
      alt="NeuraProof"
      width={445}
      height={100}
      className={`aspect-[445/100] w-auto ${className}`}
    />
  );
}

/** The mark alone. */
export function LogoMark({ className = "" }: { className?: string }) {
  return <img src="/brand/icon.svg" alt="" aria-hidden="true" width={512} height={512} className={className} />;
}
