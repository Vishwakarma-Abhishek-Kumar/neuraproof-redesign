import { Fragment, type ComponentType, type ElementType, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { EASE_SILK, VIEWPORT } from "../lib/motion";

// motion.create() must not run per render (it would remount the element), so cache per tag.
type MotionBlock = ComponentType<HTMLMotionProps<"div">>;
const motionCache = new Map<ElementType, MotionBlock>();
function motionTag(tag: ElementType): MotionBlock {
  let c = motionCache.get(tag);
  if (!c) {
    c = motion.create(tag as string) as unknown as MotionBlock;
    motionCache.set(tag, c);
  }
  return c;
}

/** A run of words (optionally styled), one inline element moved as a single word, or a line break. */
export type TextPart = string | { text: string; className?: string } | { node: ReactNode; className?: string } | { br: true };

type RiseProps = {
  parts: TextPart[];
  as?: ElementType;
  className?: string;
  id?: string;
  stagger?: number;
  delay?: number;
  /** "view": when scrolled into view. "mount": straight away. */
  trigger?: "view" | "mount";
};

/**
 * Words that rise quietly out of their own line, one after another, like a menu
 * being read down the page. The real text stays in the DOM in reading order;
 * with reduced motion it is simply there.
 */
export function Rise({ parts, as: Tag = "p", className, id, stagger = 0.06, delay = 0, trigger = "view" }: RiseProps) {
  const reduce = useReducedMotion();
  const MotionTag = motionTag(Tag);
  type Item = { w: ReactNode; cls?: string; br?: boolean };
  const items = parts.flatMap((part): Item[] => {
    if (typeof part !== "string" && "br" in part) return [{ w: null, br: true }];
    if (typeof part !== "string" && "node" in part) return [{ w: part.node, cls: part.className }];
    const text = typeof part === "string" ? part : part.text;
    const cls = typeof part === "string" ? undefined : part.className;
    return text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((w) => ({ w, cls }));
  });
  const when = trigger === "view" ? { initial: "hidden", whileInView: "show", viewport: VIEWPORT } : { initial: "hidden", animate: "show" };

  let n = 0;
  return (
    <MotionTag id={id} className={className} {...when} transition={{ staggerChildren: stagger, delayChildren: delay }}>
      {items.map(({ w, cls, br }, idx) => {
        if (br) return <br key={idx} />;
        if (typeof w === "string" && /^\s+$/.test(w)) return <Fragment key={idx}> </Fragment>;
        n++;
        return (
          <span key={idx} className="-mb-[0.26em] -mt-[0.12em] inline-block overflow-hidden pb-[0.26em] pt-[0.12em] align-top">
            <motion.span
              className={`inline-block ${cls ?? ""}`}
              variants={{
                hidden: reduce ? { y: "0%" } : { y: "110%", opacity: 0 },
                show: { y: "0%", opacity: 1, transition: { duration: 1, ease: EASE_SILK } },
              }}
            >
              {w}
            </motion.span>
          </span>
        );
      })}
    </MotionTag>
  );
}
