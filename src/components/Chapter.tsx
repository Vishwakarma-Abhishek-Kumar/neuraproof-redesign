import { motion } from "framer-motion";
import { EASE_SILK, VIEWPORT } from "../lib/motion";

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
 * The section heading (h2), set like a heading on a printed menu:
 * the bottle mark, "01 — Our Story", and a hairline drawn out to the right.
 * The outline of the page stays "Our Story", "Where Things Break", …
 */
export function ChapterHead({ n, title, id, className = "" }: { n?: string; title: string; id?: string; className?: string }) {
  return (
    <motion.div className={`flex items-center gap-5 md:gap-7 ${className}`} initial="hidden" whileInView="show" viewport={VIEWPORT}>
      <motion.h2
        id={id}
        className="chapter shrink-0 text-[clamp(1.1rem,1.6vw,1.35rem)] text-bone"
        variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_SILK } } }}
      >
        <BottleMark className="h-[1.15em] w-auto text-gold" />
        {n && (
          <span aria-hidden="true" className="tabular-nums text-gold">
            {n}
          </span>
        )}
        {n && (
          <span aria-hidden="true" className="-mx-1 text-amber">
            —
          </span>
        )}
        <span>{title}</span>
      </motion.h2>
      <motion.span
        aria-hidden="true"
        className="h-px flex-1 origin-left bg-line"
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.4, ease: EASE_SILK, delay: 0.2 } } }}
      />
    </motion.div>
  );
}
