import { NAV_LINKS, type SectionId } from "../content/site";

/**
 * A small bottle in silhouette, with a cut-out label: the site's mark, after the
 * back-bar of The Night Shelf. Twice as tall as it is wide; size it by height.
 */
export function BottleMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 24" className={className} fill="currentColor" fillRule="evenodd" focusable="false">
      <path d="M4.1 1h3.8v1.5h-.5v4.3c0 1.6 3.1 2.4 3.1 5.2v9.4c0 .9-.7 1.6-1.6 1.6H3.1c-.9 0-1.6-.7-1.6-1.6V12c0-2.8 3.1-3.6 3.1-5.2V2.5h-.5ZM3.4 14v4.6h5.2V14Z" />
    </svg>
  );
}

/** A menu's ornament: a hairline, the bottle mark, a hairline. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-4 ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/35" />
      <BottleMark className="h-5 w-auto text-gold/80" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/35" />
    </div>
  );
}

/**
 * The section heading (h2), set like a heading on a printed menu: the bottle
 * mark, "01 — On the Rocks · The problem", and a hairline out to the right.
 * Number and names come from the menu (NAV_LINKS), so they always match it.
 */
export function ChapterHead({ of, id, className = "" }: { of: SectionId; id?: string; className?: string }) {
  const link = NAV_LINKS.find((l) => l.id === of);
  if (!link) return null;
  return (
    <div className={`flex items-center gap-5 md:gap-7 ${className}`}>
      <h2 id={id} className="chapter shrink-0 text-[clamp(1.1rem,1.6vw,1.35rem)] text-bone">
        <BottleMark className="h-[1.15em] w-auto text-gold" />
        <span aria-hidden="true" className="tabular-nums text-gold">
          {link.n}
        </span>
        <span aria-hidden="true" className="-mx-1 text-amber">
          —
        </span>
        <span>{link.label}</span>
        <span className="-ml-1 font-sans text-[0.8em] font-[450] normal-case tracking-normal text-fog">
          <span aria-hidden="true">· </span>
          {link.sub}
        </span>
      </h2>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  );
}
