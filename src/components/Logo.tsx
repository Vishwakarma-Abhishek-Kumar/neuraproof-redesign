/**
 * The NeuraProof logo: the mark and the name in the headline font, in gold, and an all-ink version.
 * The name is drawn as outlines, so it needs no font (the loading screen shows it before any arrive).
 * Its letters are 0.78 of the image's height: 36px tall sets them at 28px.
 */
export function Logo({ tone = "ink", className = "h-[31px] tab:h-8 xl:h-9" }: { tone?: "gold" | "ink"; className?: string }) {
  return (
    <img
      src={tone === "gold" ? "/brand/logo.svg" : "/brand/logo-ink.svg"}
      alt="NeuraProof"
      width={427}
      height={100}
      className={`aspect-[427/100] w-auto ${className}`}
    />
  );
}

/** The mark alone. */
export function LogoMark({ className = "" }: { className?: string }) {
  return <img src="/brand/icon.svg" alt="" aria-hidden="true" width={512} height={512} className={className} />;
}
