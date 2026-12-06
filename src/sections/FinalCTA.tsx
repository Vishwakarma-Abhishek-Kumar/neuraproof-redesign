import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EMAIL, FINAL_CTA } from "../content/site";
import { EASE_SILK, VIEWPORT } from "../lib/motion";
import { boxIn, glowCss, paintCatchLight, paintGlows, type Glow } from "../lib/ice/paint";
import { useIce, useIceChapter } from "../lib/ice/client";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { fall, range } from "../lib/ice/util";
import { Freeze, Rise } from "../components/AnimatedText";
import { SayHelloButton } from "../components/SayHelloButton";
import { IceStill, STILL_CLEAR, useScrollFall, useSpot } from "../components/IceStill";

const GLOWS: Glow[] = [
  { x: 0.78, y: 0.66, rgb: [200, 129, 58], alpha: 0.32, stop: 0.36 },
  { x: 0.05, y: 0.1, rgb: [120, 150, 190], alpha: 0.07, stop: 0.45 },
];
/**
 * Between these shares of the way through the screen the fresh cube falls in
 * (and rises back out, scrolling up): once the question fills the screen, so it
 * comes from above the top edge and never falls through the chapter before.
 */
const DROP_FROM = 0.4;
const DROP_TO = 0.52;

/** Where the cube lands: in the open space right of "STORY?". On narrow screens it tucks behind the word (the text stays on top). */
function landSpot(el: HTMLElement, word: HTMLElement | null, clear = 0.64) {
  const a = boxIn(el, word);
  if (!a) return null;
  const w = el.clientWidth;
  const free = w - a.x - (a.x + a.w);
  const size = Math.round(Math.min(440, Math.max(200, Math.min(a.h * 1.15, free * 0.8))));
  return { x: Math.min(w - size * 0.42, a.x + a.w + Math.max(free * 0.5, size * clear)), y: a.y + a.h * 0.45, size };
}

/**
 * The last question. A fresh cube drops in behind "STORY?" and lands with a
 * clink: the gold word stands in front of it, and the ice holds the bar light.
 */
export function FinalCTA() {
  const stage = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const ice = useIce();
  const reduce = !!useReducedMotion();
  // Large touch screens get no live cube: the still lands where it would have.
  const desk = useMediaQuery("(min-width: 1024px)");
  const wide = useSpot(!ice && desk, stage, () => (stage.current ? landSpot(stage.current, word.current, STILL_CLEAR) : null), [word]);
  const wideBox = useRef<HTMLDivElement>(null);
  const wideFall = useScrollFall(wideBox, reduce);
  const phoneBox = useRef<HTMLDivElement>(null);
  const phoneFall = useScrollFall(phoneBox, reduce);

  useIceChapter(ice, () => {
    const el = stage.current;
    if (!el) return null;
    let landedAt = -1;
    let paintedAt = NaN;
    const spot = () => landSpot(el, word.current);
    const family = getComputedStyle(el).getPropertyValue("--font-display") || "sans-serif";
    return {
      id: "cta",
      stage: el,
      layer: 0,
      interactive: true,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        const s = spot();
        if (s) paintCatchLight(ctx, s.x, s.y, s.size, FINAL_CTA.accent, family);
        paintedAt = s?.x ?? NaN;
      },
      frame: (cube, f) => {
        const s = spot();
        if (!s) return;
        // "STORY?" widens as its letters freeze to full weight: keep the light behind the cube.
        if (!(Math.abs(s.x - paintedAt) < 2)) f.repaint();
        cube.size = s.size;
        cube.x = s.x;
        const rest = s.y;
        cube.spin = 0.45;
        cube.ease = f.reduce ? 100 : 6;
        if (f.reduce) {
          cube.y = rest;
          return;
        }
        // The scroll brings it down from above the stage (and takes it back up); at rest it bounces and clinks.
        const t = range(f.pass, DROP_FROM, DROP_TO);
        if (t < 1) {
          landedAt = -1;
          // From just above the top of the screen, wherever the stage is.
          const top = window.innerHeight - f.pass * (f.h + window.innerHeight);
          const from = -top - cube.size * 0.8;
          cube.y = from + (rest - from) * t * t;
          return;
        }
        if (landedAt < 0) {
          landedAt = f.since;
          f.clink(0.7);
        }
        cube.y = rest + fall(f.since - landedAt, -cube.size * 0.2, 7, 0.32);
      },
    };
  });

  return (
    <section aria-labelledby="final-cta-title" className="relative isolate overflow-x-clip bg-void text-bone">
      <div ref={stage} className="relative isolate flex min-h-[86svh] items-center py-[clamp(4.5rem,12vw,10rem)] md:min-h-[100svh]" style={{ backgroundImage: glowCss(GLOWS) }}>
        {wide && (
          <div ref={wideBox} aria-hidden="true" className="pointer-events-none absolute hidden lg:block" style={{ left: wide.x - wide.size / 2, top: wide.y - wide.size / 2, width: wide.size, height: wide.size }}>
            <motion.div className="relative size-full" style={wideFall}>
              <div className="ice-bob">
                <IceStill name="hero" sizes={`${wide.size}px`} />
              </div>
            </motion.div>
          </div>
        )}
        <div className="container-page relative z-10 w-full">
          {/* No live cube (phones, tablets): a fresh one drops in above the question. */}
          {!ice && (
            <div ref={phoneBox} aria-hidden="true" className="mb-8 flex justify-end md:mb-12 lg:hidden">
              <motion.div className="relative mr-[11%] size-[clamp(6rem,27vw,9.5rem)]" style={phoneFall}>
                <div className="ice-bob">
                  <IceStill name="hero" sizes="clamp(6rem, 27vw, 9.5rem)" />
                </div>
              </motion.div>
            </div>
          )}
          <h2 id="final-cta-title" className="pointer-events-none font-display">
            <Rise as="span" className="display-xl block" stagger={0.07} parts={[FINAL_CTA.lines[0], { br: true }, FINAL_CTA.lines[1]]} />
            {/* Size set here so the gap above is measured in the big word's own em */}
            <span ref={word} className="mt-[0.06em] inline-block text-[clamp(5rem,min(24vw,40svh),28rem)] leading-[0.92]">
              <Freeze text={FINAL_CTA.accent} weight={850} delay={0.7} stagger={0.08} />
            </span>
          </h2>
          <motion.div
            className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8 md:mt-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 1, ease: EASE_SILK, delay: 0.5 }}
          >
            <SayHelloButton variant="giant" className="w-full sm:w-auto" />
            <a href={`mailto:${EMAIL}`} className="group inline-flex items-center gap-1.5 text-lg font-[550] text-frost transition-colors hover:text-gold">
              {EMAIL}
              <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
