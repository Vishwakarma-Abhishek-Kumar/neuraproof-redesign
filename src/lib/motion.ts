import { cubicBezier, type Transition, type Variants } from "framer-motion";

/** Shared easing curves (mirror the CSS tokens). */
export const EASE_SILK = [0.22, 1, 0.36, 1] as const;
/** Slow in, slow out: water setting into ice. */
export const EASE_FREEZE = [0.65, 0, 0.35, 1] as const;

/**
 * EASE_FREEZE for a font-weight ramp, in whole steps of `step` weight units.
 * Each new weight of a variable font is a fresh font instance and a slow layout
 * (60-100 ms on a fast desktop), so a continuous ramp stutters; stepped weights
 * are instanced once, cached, and shared by every letter on the same ramp.
 */
export function freezeSteps(from: number, to: number, step = 25) {
  const ease = cubicBezier(...EASE_FREEZE);
  const n = Math.max(1, Math.round(Math.abs(to - from) / step));
  return (t: number) => Math.round(ease(t) * n) / n;
}

/** Something small and hard landing: a quick fall, a small bounce. */
export const CLINK: Transition = { type: "spring", stiffness: 420, damping: 19, mass: 0.9 };

export const silk = (duration = 1, delay = 0): Transition => ({ duration, delay, ease: EASE_SILK });

/** Viewport options used by every whileInView reveal. */
export const VIEWPORT = { once: true, amount: 0.35 } as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: silk(0.9, i * 0.08) }),
};

export const staggerParent = (stagger = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren } },
});
