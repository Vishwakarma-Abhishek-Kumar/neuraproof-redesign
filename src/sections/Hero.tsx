import { Fragment, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { HERO } from "../content/site";
import { EASE_SILK, freezeSteps } from "../lib/motion";
import { boxIn, glowCss, paintCatchLight, paintGlows, paintTexts, type Glow } from "../lib/ice/paint";
import { useIce, useIceChapter } from "../lib/ice/client";
import { fall, range } from "../lib/ice/util";
import { SayHelloButton } from "../components/SayHelloButton";
import { goTo } from "../components/Navbar";
import { useRevealed } from "../lib/loader";
import { IceStill, STILL_CLEAR, fallIn, useSpot } from "../components/IceStill";

/** Seconds until the headline has settled and the cube may drop in. */
const SETTLE = 2.15;
const ACCENT = `${HERO.accent}.`;
/** The accent word sets from hairline to heavy in cached weight steps (see freezeSteps). */
const STORY_WEIGHT = freezeSteps(100, 850);
const GLOWS: Glow[] = [
  { x: 0.74, y: 0.5, rgb: [200, 129, 58], alpha: 0.26, stop: 0.44 },
  { x: 0.08, y: 0, rgb: [120, 150, 190], alpha: 0.07, stop: 0.5 },
];
let dropped = false;

/** Where the cube rests on a wide screen: in the open space right of "STORY.", clear of every word. */
function restSpot(stage: HTMLElement, word: HTMLElement | null, row: HTMLElement | null, clear = 0.64) {
  const a = boxIn(stage, word);
  const r = boxIn(stage, row);
  if (!a || !r) return null;
  const free = r.x + r.w - (a.x + a.w);
  const size = Math.round(Math.min(400, Math.max(180, Math.min(stage.clientWidth * 0.21, stage.clientHeight * 0.38, free * 0.78))));
  return { x: Math.min(r.x + r.w - size * 0.5, a.x + a.w + Math.max(free * 0.5, size * clear)), y: a.y + a.h * 0.4, size };
}

/** Fades up once `go` (the loader has lifted). */
const fadeIn = (delay: number, go: boolean) => ({
  initial: { opacity: 0, y: 14 },
  animate: go ? { opacity: 1, y: 0 } : undefined,
  transition: { duration: 0.9, ease: EASE_SILK, delay },
});

/** Words that rise out of their own line, one after another. */
function RiseLine({ text, delay, reduce, go }: { text: string; delay: number; reduce: boolean; go: boolean }) {
  return text.split(" ").map((word, i, all) => (
    <Fragment key={i}>
      <span className="-mb-[0.26em] -mt-[0.12em] inline-block overflow-hidden pb-[0.26em] pt-[0.12em] align-top">
        <motion.span
          className="inline-block"
          initial={reduce ? false : { y: "150%", rotate: 4 }}
          animate={go ? { y: "0%", rotate: 0 } : undefined}
          transition={{ duration: 1.05, ease: EASE_SILK, delay: delay + i * 0.08 }}
        >
          {word}
        </motion.span>
      </span>
      {i < all.length - 1 ? " " : null}
    </Fragment>
  ));
}

/**
 * The opening. Near-black, one warm bar light. "STORY." freezes from a hairline
 * to full weight, letter by letter; then the ice cube drops in front of it. On
 * desktop the cube is live WebGL: the headline refracts through it, and you can
 * spin it, tilt it and chip it. Scrolling on, it falls toward Our Story.
 */
export function Hero() {
  const reduce = !!useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const paintRoot = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const ctaRow = useRef<HTMLDivElement>(null);
  const ice = useIce();
  const revealed = useRevealed();
  const [settled, setSettled] = useState(reduce);
  // Large touch screens get no live cube either: the still goes where it would have rested.
  const wide = useSpot(!ice && settled, section, () => (section.current ? restSpot(section.current, anchor.current, ctaRow.current, STILL_CLEAR) : null), [anchor, ctaRow]);

  useEffect(() => {
    if (reduce) return setSettled(true);
    if (!revealed) return;
    const t = setTimeout(() => setSettled(true), SETTLE * 1000);
    return () => clearTimeout(t);
  }, [reduce, revealed]);

  useIceChapter(ice && settled, () => {
    const stage = section.current;
    if (!stage) return null;
    const rest = () => restSpot(stage, anchor.current, ctaRow.current);
    const family = getComputedStyle(stage).getPropertyValue("--font-display") || "sans-serif";
    let paintedAt = NaN;
    return {
      id: "hero",
      stage,
      interactive: true,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        paintTexts(ctx, stage, [paintRoot.current]);
        const r = rest();
        if (r) paintCatchLight(ctx, r.x, r.y, r.size, ACCENT, family);
        paintedAt = r?.x ?? NaN;
      },
      enter: (_cube, f) => {
        if (!dropped && !f.reduce) f.kick(1.1, 2.2);
      },
      frame: (cube, f) => {
        const r = rest();
        if (!r) return;
        if (!(Math.abs(r.x - paintedAt) < 2)) f.repaint();
        cube.size = r.size;
        cube.x = r.x;
        // First visit: it drops in and lands with a clink. Leaving: it falls on toward Our Story.
        let drop = 0;
        if (!dropped && !f.reduce) {
          drop = fall(f.since, -f.h * 1.15);
          if (f.since > 0.26 && f.since - f.dt <= 0.26) f.clink(0.6);
          if (f.since > 2.5) dropped = true;
        }
        const leave = f.reduce ? 0 : range(f.pass, 0.5, 1);
        cube.y = r.y + drop + leave * leave * f.h * 0.9;
      },
    };
  });

  return (
    <section
      ref={section}
      id="hero"
      aria-labelledby="hero-title"
      className="relative isolate overflow-x-clip bg-void text-bone"
      style={{ backgroundImage: glowCss(GLOWS) }}
    >
      <div className="container-page relative flex min-h-[100svh] flex-col pb-8 pt-28 md:pt-32 lg:pb-10 lg:pt-24">
        <motion.p className="pill h-auto min-h-10 w-fit gap-2 whitespace-normal px-3.5 py-2 text-[clamp(0.8125rem,3.6vw,0.9375rem)] leading-snug text-frost sm:gap-[0.6rem] sm:whitespace-nowrap sm:px-4" {...fadeIn(reduce ? 0 : 0.1, revealed)}>
          <span aria-hidden="true" className="size-2 rounded-full bg-gold" />
          {HERO.eyebrow}
        </motion.p>

        {/* No live cube (phones, touch screens): a still drops into the open space under the pill. */}
        {!ice && (
          <div aria-hidden="true" className="flex min-h-[7.5rem] flex-1 items-center justify-end pt-8 lg:hidden">
            <motion.div className="relative mr-[11%] size-[clamp(6.5rem,28vw,10rem)]" {...fallIn(reduce, { delay: 1.15, go: revealed })}>
              <div className="ice-bob">
                <IceStill name="hero" sizes="clamp(6.5rem, 28vw, 10rem)" eager />
              </div>
            </motion.div>
          </div>
        )}

        <h1 id="hero-title" className="mt-auto pt-12 font-display lg:pt-8">
          <span className="sr-only">
            {HERO.lines.join(" ")} {ACCENT}
          </span>
          <span ref={paintRoot} aria-hidden="true" className="block select-none">
            <span className="block text-[clamp(3rem,15.5vw,6rem)] font-[760] leading-[1] tracking-[-0.005em] lg:text-[clamp(4rem,min(9.4vw,13svh),11.5rem)]">
              <RiseLine text={HERO.lines[0]} delay={reduce ? 0 : 0.2} reduce={reduce} go={revealed} />
            </span>
            <span className="block text-[clamp(3rem,15.5vw,6rem)] font-[760] leading-[1] tracking-[-0.005em] lg:text-[clamp(4rem,min(9.4vw,13svh),11.5rem)]">
              <RiseLine text={HERO.lines[1]} delay={reduce ? 0 : 0.42} reduce={reduce} go={revealed} />
            </span>
            <span className="block whitespace-nowrap text-[clamp(5rem,30vw,10rem)] leading-[0.88] tracking-[-0.01em] text-gold lg:text-[clamp(8rem,min(27.5vw,36svh),32rem)]">
              <span ref={anchor} className="inline-block">
              {ACCENT.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={reduce ? false : { fontWeight: 100, color: "#efe8dd", opacity: 0 }}
                  animate={revealed ? { fontWeight: 850, color: "#f2c060", opacity: 1 } : undefined}
                  transition={{
                    fontWeight: { duration: 1.25, ease: STORY_WEIGHT, delay: 0.75 + i * 0.09 },
                    color: { duration: 1.1, ease: "easeOut", delay: 0.95 + i * 0.09 },
                    opacity: { duration: 0.4, delay: 0.65 + i * 0.09 },
                  }}
                >
                  {ch}
                </motion.span>
              ))}
              </span>
            </span>
          </span>
        </h1>

        <div ref={ctaRow} className="relative z-20 mt-8 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <motion.p className="lead max-w-[27ch] text-frost" {...fadeIn(reduce ? 0 : 1.5, revealed)}>
            {HERO.support}
          </motion.p>
          <motion.div className="flex flex-col gap-3 sm:flex-row sm:items-center" {...fadeIn(reduce ? 0 : 1.65, revealed)}>
            <SayHelloButton variant="solid" className="w-full sm:w-auto" />
            <a
              href={HERO.primaryCta.href}
              onClick={(e) => (e.preventDefault(), goTo("the-product", !reduce))}
              className="group inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-bone/25 px-6 font-[600] text-bone transition-colors duration-300 hover:border-bone"
            >
              {HERO.primaryCta.label}
              <ArrowDown aria-hidden="true" className="size-4 transition-transform duration-500 group-hover:translate-y-0.5" strokeWidth={2} />
            </a>
          </motion.div>
        </div>
      </div>
      {wide && (
        <div aria-hidden="true" className="pointer-events-none absolute hidden lg:block" style={{ left: wide.x - wide.size / 2, top: wide.y - wide.size / 2, width: wide.size, height: wide.size }}>
          <motion.div className="relative size-full" {...fallIn(reduce, { delay: 0.1 })}>
            <div className="ice-bob">
              <IceStill name="hero" sizes={`${wide.size}px`} eager />
            </div>
          </motion.div>
        </div>
      )}
    </section>
  );
}
