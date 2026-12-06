import { motion } from "framer-motion";
import { EASE_SILK, VIEWPORT } from "../lib/motion";

/** A small cube drawn in three strokes: the site's chapter mark. */
export function CubeMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" focusable="false">
      <path d="M12 2.8 20.2 7.4v9.2L12 21.2 3.8 16.6V7.4Z" />
      <path d="M3.8 7.4 12 12l8.2-4.6M12 12v9.2" />
    </svg>
  );
}

/**
 * The section heading (h2): the cube mark, the chapter number in gold, the name.
 * The outline of the page stays "Our Story", "Where Things Break", …
 */
export function ChapterHead({ n, title, id, className = "" }: { n?: string; title: string; id?: string; className?: string }) {
  return (
    <motion.h2
      id={id}
      className={`chapter text-bone ${className}`}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.8, ease: EASE_SILK }}
    >
      <CubeMark className="size-6 text-ice" />
      {n && (
        <span aria-hidden="true" className="tabular-nums text-gold">
          {n}
        </span>
      )}
      <span>{title}</span>
    </motion.h2>
  );
}
