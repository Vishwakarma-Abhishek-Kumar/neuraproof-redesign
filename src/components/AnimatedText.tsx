import { Fragment, type ComponentType, type ElementType, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { EASE_SILK, VIEWPORT, freezeSteps } from "../lib/motion";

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
 * Words that rise out of their own line, one after another. The real text stays
 * in the DOM in reading order; with reduced motion it is simply there.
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
                hidden: reduce ? { y: "0%" } : { y: "150%", rotate: 3 },
                show: { y: "0%", rotate: 0, transition: { duration: 1, ease: EASE_SILK } },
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

type FreezeProps = {
  text: string;
  className?: string;
  /** Final weight (Big Shoulders runs 100–900). */
  weight?: number;
  /** Colour it settles to. */
  color?: string;
  delay?: number;
  stagger?: number;
  trigger?: "view" | "mount";
};

/**
 * Kinetic type: letters set from a hairline to full weight one after another,
 * like water freezing. Uses the variable weight axis of Big Shoulders.
 */
export function Freeze({ text, className = "", weight = 850, color = "#f2c060", delay = 0, stagger = 0.07, trigger = "view" }: FreezeProps) {
  const reduce = useReducedMotion();
  return (
    <span className={`inline-block font-display ${className}`}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        className="inline-block whitespace-nowrap"
        initial="hidden"
        {...(trigger === "view" ? { whileInView: "show", viewport: VIEWPORT } : { animate: "show" })}
      >
        {text.split("").map((ch, i) => (
          <motion.span
            key={i}
            className="inline-block whitespace-pre"
            variants={{
              hidden: reduce ? { fontWeight: weight, color } : { fontWeight: 100, color: "#efe8dd", opacity: 0.25 },
              show: {
                fontWeight: weight,
                color,
                opacity: 1,
                transition: {
                  fontWeight: { duration: 1.2, ease: freezeSteps(100, weight), delay: delay + i * stagger },
                  color: { duration: 1, ease: "easeOut", delay: delay + 0.2 + i * stagger },
                  opacity: { duration: 0.4, delay: delay + i * stagger },
                },
              },
            }}
          >
            {ch}
          </motion.span>
        ))}
      </motion.span>
    </span>
  );
}
