import { useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { LOCATION } from "../content/site";
import { VIEWPORT, fadeUp } from "../lib/motion";
import { glowCss, paintCatchLight, paintGlows, type Glow } from "../lib/ice/paint";
import { useIce, useIceChapter } from "../lib/ice/client";
import { range } from "../lib/ice/util";
import { ChapterHead } from "../components/Chapter";
import { Rise } from "../components/AnimatedText";
import { Thaw } from "../components/Thaw";
import { IceStill } from "../components/IceStill";

const GLOWS: Glow[] = [{ x: 0.2, y: 0.4, rgb: [150, 200, 220], alpha: 0.12, stop: 0.4 }];

type Layout = { w: number; h: number; cx: number; cy: number; size: number; puddleY: number; stops: [number, number][]; d: string; at: number[] };

/** Where things sit in the melting stage, in stage px. */
function layoutFor(w: number, h: number): Layout {
  const size = Math.min(w * 0.17, h * 0.3);
  const cx = w * 0.2;
  const cy = h * 0.4;
  const puddleY = cy + size * 0.55;
  const stops: [number, number][] = [
    [w * 0.34, h * 0.78],
    [w * 0.52, h * 0.64],
    [w * 0.7, h * 0.8],
    [w * 0.87, h * 0.66],
  ];
  // A Catmull-Rom curve from the puddle through the four stops.
  const pts: [number, number][] = [[cx + size * 0.25, puddleY], ...stops];
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  const lens: number[] = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    lens.push(lens[i] + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]));
  }
  const total = lens[lens.length - 1];
  return { w, h, cx, cy, size, puddleY, stops, d, at: lens.slice(1).map((l) => l / total) };
}

/** How far the melt has gone (0–1) for a pin progress. */
const meltAt = (p: number) => range(p, 0.02, 0.88);
const puddleRx = (size: number, melt: number) => size * (0.28 + 0.62 * melt);
/** The cube's size as it melts, as a share of its whole size. */
const meltSize = (melt: number) => 1 - 0.45 * melt;
/** How far the melt had gone in each of the three stills (scripts/render-ice-stills.mjs). */
const STILL_MELT = [meltAt(0.16), meltAt(0.5), meltAt(0.86)];
/** Thresholds (phone scroll progress) at which each of the four steps is reached. */
const STEP_AT = [0.12, 0.38, 0.64, 0.9];

/**
 * Without the live cube: three stills of the melting cube, in the box of the
 * first one. Each shrinks smoothly toward the next (from the cube's base, where
 * it stands in its puddle) and they cross over briefly at the midpoints.
 */
function MeltStill({ melt, sizes }: { melt: MotionValue<number>; sizes: string }) {
  const [a, b, c] = STILL_MELT;
  const ab = (a + b) / 2;
  const bc = (b + c) / 2;
  const w = 0.04;
  const o1 = useTransform(melt, [ab - w, ab + w], [1, 0]);
  const o2 = useTransform(melt, [ab - w, ab + w, bc - w, bc + w], [0, 1, 1, 0]);
  const o3 = useTransform(melt, [bc - w, bc + w], [0, 1]);
  const s1 = useTransform(melt, (m) => meltSize(m) / meltSize(a));
  const s2 = useTransform(melt, (m) => meltSize(m) / meltSize(b));
  const s3 = useTransform(melt, (m) => meltSize(m) / meltSize(c));
  // The base of the cube, in the still's own frame (2.1 cube-widths across).
  const transformOrigin = `50% ${50 + 50 / 2.1}%`;
  // Out of the dark melt stage the stills read too dark on their own: lift them toward clear ice.
  const filter = "brightness(1.55) saturate(0.85)";
  return (
    <>
      <IceStill name="melt-1" sizes={sizes} style={{ opacity: o1, scale: s1, transformOrigin, filter }} />
      <IceStill name="melt-2" sizes={sizes} style={{ opacity: o2, scale: s2, transformOrigin, filter }} />
      <IceStill name="melt-3" sizes={sizes} style={{ opacity: o3, scale: s3, transformOrigin, filter }} />
    </>
  );
}

/**
 * 05 · Where We Are. A pinned chapter: the cube melts as you scroll, and its
 * meltwater runs out across the page through Traveling, Listening, Testing and
 * Learning.
 */
export function LocationSection() {
  const reduce = !!useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ice = useIce();
  const [lay, setLay] = useState<Layout | null>(null);
  const layRef = useRef<Layout | null>(null);
  layRef.current = lay;
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const flow = useTransform(scrollYProgress, (p) => (reduce ? 1 : range(p, 0.08, 0.92)));
  const puddle = useTransform(scrollYProgress, (p) => (lay ? puddleRx(lay.size, reduce ? 1 : meltAt(p)) : 0));
  const puddleRy = useTransform(puddle, (v) => v * 0.16);
  const [reached, setReached] = useState(reduce ? 4 : 0);
  useMotionValueEvent(flow, "change", (v) => {
    if (!lay) return;
    setReached(lay.at.filter((a) => v >= a - 0.01).length);
  });

  // Without the live cube. Wide (touch) screens: the stills melt with the pinned scroll.
  const deskMelt = useTransform(scrollYProgress, (p) => (reduce ? 1 : meltAt(p)));
  // Phones and tablets: the melt runs as the four steps come up the screen.
  const phone = useRef<HTMLDivElement>(null);
  const { scrollYProgress: phoneP } = useScroll({ target: phone, offset: ["start 0.8", "end 0.5"] });
  const phoneMelt = useTransform(phoneP, (p) => (reduce ? 1 : STILL_MELT[0] + p * (STILL_MELT[2] - STILL_MELT[0])));
  const phonePuddle = useTransform(phoneMelt, (m) => 0.35 + 0.55 * m);
  const phoneFlow = useTransform(phoneP, (p) => (reduce ? 1 : p));
  const [phoneReached, setPhoneReached] = useState(reduce ? 4 : 0);
  useMotionValueEvent(phoneFlow, "change", (p) => setPhoneReached(STEP_AT.filter((a) => p >= a).length));
  const still0 = lay ? lay.size * meltSize(STILL_MELT[0]) : 0;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLay(layoutFor(el.clientWidth, el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useIceChapter(ice, () => {
    const el = stage.current;
    const tr = track.current;
    if (!el || !tr) return null;
    let painted = -1;
    const progress = () => {
      const r = tr.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    };
    return {
      id: "where",
      stage: el,
      track: tr,
      interactive: true,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        const l = layRef.current;
        if (!l) return;
        // A little light for the melting ice to bend (backdrop only): the town it comes from, faint and cool.
        paintCatchLight(ctx, l.cx, l.puddleY - l.size * 0.55, l.size, LOCATION.origin.place, getComputedStyle(el).getPropertyValue("--font-display") || "sans-serif", {
          rgb: [191, 230, 242],
          alpha: 0.42,
          scale: 0.5,
        });
        const rx = puddleRx(l.size, reduce ? 1 : meltAt(progress()));
        ctx.fillStyle = "rgba(191, 230, 242, 0.16)";
        ctx.strokeStyle = "rgba(191, 230, 242, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(l.cx, l.puddleY, rx, rx * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      },
      frame: (cube, f) => {
        const l = layRef.current;
        if (!l) return;
        const melt = f.reduce ? 1 : meltAt(f.pin);
        cube.melt = melt * 0.92;
        cube.size = l.size * (1 - 0.45 * melt);
        cube.x = l.cx;
        cube.y = l.puddleY - cube.size * 0.5;
        cube.spin = 0.3 * (1 - melt);
        cube.ease = f.reduce ? 100 : 6;
        if (Math.abs(melt - painted) > 0.04) {
          painted = melt;
          f.repaint();
        }
      },
    };
  });

  return (
    <section id="where-we-are" aria-labelledby="where-title" className="relative isolate bg-void pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="05" title={LOCATION.title} id="where-title" />
        <div className="mt-7 grid gap-8 md:mt-14 md:gap-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <motion.p
            className="display-md max-w-[17ch] lg:col-span-7"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            {LOCATION.origin.before}
            <span className="text-gold">{LOCATION.origin.place}</span>
            {LOCATION.origin.after}
          </motion.p>
          <Thaw
            name="location-bar"
            alt="A curved wooden bar counter with empty stools before service"
            sizes="(min-width: 1024px) 34vw, 92vw"
            className="aspect-[4/3] rounded-[1.25rem] sm:aspect-[3/2] lg:col-span-5 lg:aspect-[4/3] lg:rounded-[1.75rem]"
          />
        </div>
      </div>

      {/* The melt */}
      <div ref={track} data-track="melt" className="relative mt-12 md:mt-24 lg:h-[250svh]">
        <div ref={stage} className="relative lg:sticky lg:top-0 lg:h-[100svh] lg:overflow-hidden" style={{ backgroundImage: glowCss(GLOWS) }}>
          <div className="container-page relative z-20 py-6 md:py-10 lg:absolute lg:inset-x-0 lg:top-[12svh] lg:py-0">
            <div className="lg:ml-auto lg:w-[52%]">
              <Rise className="display-lg" parts={[LOCATION.early]} />
              <motion.p className="lead mt-5 max-w-[34ch] text-frost md:mt-6" variants={fadeUp} custom={1} initial="hidden" whileInView="show" viewport={VIEWPORT}>
                {LOCATION.journey}
              </motion.p>
            </div>
          </div>

          {/* Desktop: meltwater runs from the puddle through the four stops. */}
          {lay && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block" width={lay.w} height={lay.h} focusable="false">
              <motion.ellipse cx={lay.cx} cy={lay.puddleY} rx={puddle} ry={puddleRy} fill="rgba(191,230,242,0.16)" stroke="rgba(191,230,242,0.55)" strokeWidth={1.5} />
              <path d={lay.d} fill="none" stroke="var(--color-ice)" strokeOpacity={0.12} strokeWidth={4} strokeLinecap="round" />
              <motion.path d={lay.d} fill="none" stroke="var(--color-ice)" strokeWidth={3} strokeLinecap="round" style={{ pathLength: flow }} />
            </svg>
          )}
          {lay &&
            LOCATION.journeySteps.map((s, i) => {
              const [x, y] = lay.stops[i];
              const on = i < reached;
              return (
                <div key={s} aria-hidden="true" className="absolute z-20 hidden -translate-x-1/2 lg:block" style={{ left: x, top: y }}>
                  <motion.span
                    className="absolute left-1/2 top-0 block size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice"
                    initial={false}
                    animate={on ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 16 }}
                  />
                  <motion.span
                    className="absolute left-1/2 top-0 block size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ice"
                    initial={false}
                    animate={on ? { scale: [0.3, 1.6], opacity: [0.9, 0] } : { scale: 0.3, opacity: 0 }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                  />
                  <motion.span
                    className="mt-6 flex items-baseline gap-2 whitespace-nowrap"
                    initial={false}
                    animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={{ duration: 0.5 }}
                  >
                    <span className="chapter text-[1rem] text-gold">0{i + 1}</span>
                    <span className="font-display text-[clamp(1.6rem,2.3vw,2.6rem)] font-[800] leading-none">{s}</span>
                  </motion.span>
                </div>
              );
            })}
          {ice && lay && !reduce && (
            <span aria-hidden="true" className="drip absolute z-0 hidden h-3 w-2 rounded-full bg-ice/70 lg:block" style={{ left: lay.cx - 4, top: lay.puddleY - lay.size * 0.2 }} />
          )}

          {!ice && lay && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 hidden lg:block"
              style={{ left: lay.cx - still0 / 2, top: lay.puddleY - still0, width: still0, height: still0 }}
            >
              <MeltStill melt={deskMelt} sizes={`${Math.round(still0)}px`} />
            </div>
          )}

          {/* Phones and tablets: the cube melts beside the four steps, and its meltwater runs down past them. */}
          <div ref={phone} aria-hidden="true" className="container-page grid grid-cols-[minmax(0,11fr)_minmax(0,13fr)] gap-x-4 overflow-x-clip pb-8 pt-2 sm:grid-cols-2 sm:gap-x-5 lg:hidden">
            <div className="flex flex-col items-center">
              <div className="relative mt-6 aspect-square w-[min(84%,11.5rem)]">
                {/* The puddle: shallow water, lit at its rim, spreading as the cube melts */}
                <motion.span
                  className="absolute left-1/2 top-full block h-[30%] w-[125%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-ice/45 bg-[radial-gradient(closest-side,rgba(191,230,242,0.34),rgba(191,230,242,0.14)_60%,rgba(191,230,242,0.06))]"
                  style={{ scale: phonePuddle }}
                />
                <MeltStill melt={phoneMelt} sizes="min(38vw, 11.5rem)" />
              </div>
              <span className="relative mt-7 w-[2px] flex-1 rounded-full bg-ice/12">
                <motion.span className="absolute inset-0 origin-top rounded-full bg-ice" style={{ scaleY: phoneFlow }} />
              </span>
            </div>
            <ol className="grid gap-4 sm:gap-5">
              {LOCATION.journeySteps.map((s, i) => {
                const on = i < phoneReached;
                return (
                  <li key={s} className="flex items-baseline gap-3 border-t-[1.5px] border-line pt-4">
                    <span className={`chapter text-[1rem] transition-colors duration-500 ${on ? "text-gold" : "text-frost/50"}`}>0{i + 1}</span>
                    <span className={`font-display text-[clamp(1.6rem,8.5vw,2rem)] font-[800] leading-none transition-colors duration-500 ${on ? "text-bone" : "text-bone/30"}`}>{s}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <div className="container-page grid gap-5 border-t-[1.5px] border-line pb-[clamp(3.5rem,10vw,9rem)] pt-8 md:grid-cols-2 md:gap-10 md:pt-10 lg:mt-0">
        <motion.p className="lead font-[600]" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
          {LOCATION.launching}
        </motion.p>
        <motion.p className="lead text-frost" variants={fadeUp} custom={1} initial="hidden" whileInView="show" viewport={VIEWPORT}>
          {LOCATION.people}
        </motion.p>
      </div>
    </section>
  );
}
