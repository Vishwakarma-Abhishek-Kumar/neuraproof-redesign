import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionProps,
  type MotionStyle,
  type TargetAndTransition,
} from "framer-motion";

/**
 * Rendered stills of the ice cube (scripts/render-ice-stills.mjs), for screens
 * that get no live 3D cube: phones, tablets and touch screens.
 */
export type StillName = "hero" | "glass" | "intact" | "cracked" | "split" | "etched" | "melt-1" | "melt-2" | "melt-3";

/** How many cube-widths across each still is framed (the cube sits in the middle). */
const FRAME: Record<StillName, number> = {
  hero: 2.1,
  glass: 2.1,
  intact: 1.9,
  cracked: 1.9,
  split: 1.9,
  etched: 2.1,
  "melt-1": 2.1,
  "melt-2": 2.1,
  "melt-3": 2.1,
};

const src = (name: StillName, w: number) => `${import.meta.env.BASE_URL}ice/${name}-${w}.webp`;

/**
 * One still, centred on its parent. Give the parent `relative` and the cube's
 * own size: the image overhangs it by the transparent frame around the cube.
 * `sizes` is the cube's rendered width.
 */
export function IceStill({ name, sizes, eager, style }: { name: StillName; sizes: string; eager?: boolean; style?: MotionStyle }) {
  const f = FRAME[name];
  return (
    <motion.img
      src={src(name, 640)}
      srcSet={`${src(name, 320)} 320w, ${src(name, 640)} 640w`}
      // The image is wider than the cube by its frame.
      sizes={`calc(${f} * ${sizes})`}
      width={640}
      height={640}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className="pointer-events-none absolute left-1/2 top-1/2 h-auto max-w-none -translate-x-1/2 -translate-y-1/2 select-none"
      style={{ width: `${f * 100}%`, ...style }}
    />
  );
}

export type Spot = { x: number; y: number; size: number };

/**
 * How far (in cube sizes) a still's centre keeps from the word it sits beside.
 * More than the live cube needs: a still is caught corner-on, at its widest.
 */
export const STILL_CLEAR = 0.82;

/**
 * Where a still goes when it has to sit beside measured text (on large touch
 * screens, where the live cube would have been): recomputed whenever the stage
 * or a watched element (a word that changes weight as it animates) resizes, and
 * once the fonts are in.
 */
export function useSpot(enabled: boolean, stage: RefObject<HTMLElement | null>, compute: () => Spot | null, watch: RefObject<HTMLElement | null>[] = []) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => live && setFonts(true));
    return () => {
      live = false;
    };
  }, []);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!enabled || !el) return;
    const update = () => setSpot(compute());
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const w of watch) if (w.current) ro.observe(w.current);
    return () => ro.disconnect();
    // `compute` and `watch` read refs; it is re-run on these changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, fonts]);
  return enabled ? spot : null;
}

/**
 * A cube let go from above: it falls, bounces once and settles. Once `go` (on
 * load), or when it scrolls into view (`inView`). Nothing moves with reduced motion.
 */
export function fallIn(reduce: boolean, { delay = 0, inView = false, go = true } = {}): MotionProps {
  if (reduce) return {};
  const to: TargetAndTransition = {
    y: ["-170%", "0%", "-10%", "0%"],
    opacity: 1,
    rotate: 0,
    transition: {
      y: { duration: 1.05, times: [0, 0.58, 0.79, 1], ease: ["easeIn", "easeOut", "easeIn"], delay },
      opacity: { duration: 0.3, delay },
      rotate: { duration: 1.05, ease: [0.22, 1, 0.36, 1], delay },
    },
  };
  const from = { y: "-170%", opacity: 0, rotate: -16 };
  if (inView) return { initial: from, whileInView: to, viewport: { once: true, amount: 0.8 } };
  return { initial: from, animate: go ? to : undefined };
}

type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/**
 * A cube that falls with the scroll: it comes down from `drop` above its rest
 * (accelerating, like the live cube) as `target` moves up the screen, lands with
 * a small bounce, and rises back out the way it came when you scroll up.
 * `target` must not be the moving element itself.
 */
export function useScrollFall(
  target: RefObject<HTMLElement | null>,
  reduce: boolean,
  {
    drop = "170%",
    offset = ["start 0.95", "start 0.45"],
    fade = 0.12,
    onLand,
  }: { drop?: string; offset?: ScrollOffset; fade?: number; onLand?: () => void } = {},
): MotionStyle {
  const { scrollYProgress: t } = useScroll({ target, offset });
  const bounce = useMotionValue(0);
  const amount = parseFloat(drop);
  const unit = drop.endsWith("%") ? "%" : "px";
  const y = useTransform(() => (reduce ? `0${unit}` : `${-amount * (1 - t.get() ** 2) + bounce.get()}${unit}`));
  const rotate = useTransform(t, (p) => (reduce ? 0 : -16 * (1 - p)));
  const opacity = useTransform(t, (p) => (reduce ? 1 : Math.min(1, p / fade)));
  const down = useRef(false);
  useMotionValueEvent(t, "change", (p) => {
    if (reduce) return;
    if (p >= 0.999 && !down.current) {
      down.current = true;
      animate(bounce, [0, -amount * 0.06, 0], { duration: 0.42, ease: ["easeOut", "easeIn"] });
      onLand?.();
    } else if (p < 0.97) down.current = false;
  });
  return { y, rotate, opacity };
}
