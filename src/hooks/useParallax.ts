import { useLayoutEffect, type RefObject } from "react";
import { gsap, MQ } from "../lib/gsap";

/**
 * Scroll-linked parallax: moves `target` vertically by ±`amount` percent of its own
 * height while `trigger` crosses the viewport. Disabled for reduced motion.
 * The target should be slightly oversized (e.g. scale 1.15 / inset -8%) so edges never show.
 */
export function useParallax(
  trigger: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  amount = 10,
) {
  useLayoutEffect(() => {
    const t = trigger.current;
    const el = target.current;
    if (!t || !el) return;
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      gsap.fromTo(
        el,
        { yPercent: -amount },
        {
          yPercent: amount,
          ease: "none",
          scrollTrigger: { trigger: t, start: "top bottom", end: "bottom top", scrub: 0.6 },
        },
      );
    });
    return () => mm.revert();
  }, [trigger, target, amount]);
}
