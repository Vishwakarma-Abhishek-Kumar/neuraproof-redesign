import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { MAKING } from "../content/site";
import type { ImageName } from "../content/images.generated";
import { EASE_SILK, VIEWPORT, fadeUp } from "../lib/motion";
import { boxIn, glowCss, paintGlows, paintImage, type Glow } from "../lib/ice/paint";
import { repaintIce, useIce, useIceChapter } from "../lib/ice/client";
import { range } from "../lib/ice/util";
import { ChapterHead } from "../components/Chapter";
import { Freeze, Rise } from "../components/AnimatedText";
import { Picture } from "../components/Picture";
import { Thaw } from "../components/Thaw";
import { IceStill } from "../components/IceStill";
import { useIsDesktop } from "../hooks/useMediaQuery";

type AudienceKey = (typeof MAKING.audiences)[number]["key"];

const PHOTO: Record<AudienceKey, { image: ImageName; alt: string; position?: string }> = {
  guests: { image: "audience-guests", alt: "Three guests raise their glasses in a toast at the bar", position: "50% 35%" },
  staff: { image: "audience-staff", alt: "Two bartenders mixing drinks behind a busy bar", position: "50% 40%" },
  bars: { image: "audience-bars", alt: "A dimly lit bar with stools and back-lit shelves of bottles" },
  brands: { image: "audience-brands", alt: "Rows of spirit bottles glowing on a back bar", position: "50% 45%" },
};
const GLOWS: Glow[] = [{ x: 0.5, y: 0.5, rgb: [200, 129, 58], alpha: 0.14, stop: 0.5 }];
const WHO = MAKING.audiences.map((a) => a.who);

/**
 * Without the live cube: the split cube from Where Things Break turns and closes
 * up, etched, as the scroll brings it in (`progress` 0 to 1), and comes apart
 * again when you scroll back up.
 */
function ReformStill({ progress, reduce, sizes }: { progress: MotionValue<number>; reduce: boolean; sizes: string }) {
  const p = useTransform(progress, (v) => (reduce ? 1 : v));
  const split = useTransform(p, [0.5, 0.85], [1, 0]);
  const etched = useTransform(p, [0.5, 0.85], [0, 1]);
  const rotate = useTransform(p, [0, 1], [-14, 0]);
  const scale = useTransform(p, [0, 1], [0.9, 1]);
  return (
    <motion.div className="absolute inset-0" style={{ rotate, scale }}>
      <div className={reduce ? "absolute inset-0" : "ice-bob"}>
        <IceStill name="split" sizes={sizes} style={{ opacity: split }} />
        <IceStill name="etched" sizes={sizes} style={{ opacity: etched, filter: "brightness(1.55) contrast(1.08)" }} />
      </div>
    </motion.div>
  );
}

/**
 * 03 · What We're Making. The broken cube comes back together, and now each of
 * its four sides is etched with one audience. Scroll (or point at) an audience
 * and the cube turns that face to you, over that audience's photo.
 */
export function Solution() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cubeBox = useRef<HTMLDivElement>(null);
  const photos = useRef<(HTMLDivElement | null)[]>([]);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const ice = useIce();
  const reduce = !!useReducedMotion();
  // Below lg the audiences are a row of cards you swipe: all lit, none "active".
  const wide = useIsDesktop();
  // Without the live cube, the re-forming still follows the scroll: on a phone as it comes up the
  // screen; on a wide screen with the chapter, as the live cube would (re-formed by 0.22 of the pass).
  const phoneCube = useRef<HTMLDivElement>(null);
  const { scrollYProgress: phoneReform } = useScroll({ target: phoneCube, offset: ["start 0.95", "start 0.5"] });
  const { scrollYProgress: pass } = useScroll({ target: track, offset: ["start end", "end start"] });
  const wideReform = useTransform(pass, [0.04, 0.22], [0, 1]);
  const [inView, setInView] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const active = pointed ?? inView;
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setInView(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => repaintIce("making", 800), [active]);

  useIceChapter(ice, () => {
    const el = stage.current;
    const tr = track.current;
    if (!el || !tr) return null;
    return {
      id: "making",
      stage: el,
      track: tr,
      interactive: true,
      etch: WHO,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        photos.current.forEach((p) => paintImage(ctx, el, p?.querySelector("img")));
      },
      frame: (cube, f) => {
        const box = boxIn(el, cubeBox.current);
        if (!box) return;
        cube.x = box.cx;
        cube.y = box.cy;
        cube.size = Math.min(box.w, box.h) * 0.42;
        // It arrives broken (as Where Things Break left it) and re-forms as the stage comes in.
        const reform = range(f.pass, 0.04, 0.22);
        cube.split = 1 - reform;
        cube.crack = 1 - reform;
        cube.etch = range(f.pass, 0.2, 0.27);
        cube.face = reform > 0.6 ? activeRef.current : -1;
        cube.faceTilt = [0.16, 0.42];
        cube.ease = f.reduce ? 100 : 4;
      },
    };
  });

  return (
    <section id="what-we-are-making" aria-labelledby="making-title" className="relative isolate bg-void pb-10 pt-[clamp(3rem,8vw,7rem)] text-bone md:pb-20 lg:pb-0">
      <div className="container-page">
        <ChapterHead n="03" title={MAKING.title} id="making-title" />
        <div className="mt-7 grid gap-6 md:mt-14 md:gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <Rise className="display-lg lg:col-span-8" stagger={0.05} parts={[MAKING.intro]} />
          <motion.p className="lead text-frost lg:col-span-4 lg:pb-3" variants={fadeUp} custom={2} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            {MAKING.personal}{" "}
            <span className="mt-2 block">
              <Freeze text={MAKING.personalAccent} className="text-[clamp(2.4rem,3.6vw,3.8rem)] leading-none" color="#bfe6f2" delay={0.4} />
            </span>
          </motion.p>
        </div>
        {/* No live cube (phones, tablets): the broken cube re-forms, an audience etched on its face. */}
        {!ice && (
          <div aria-hidden="true" className="flex justify-center overflow-x-clip pb-12 pt-16 sm:py-16 lg:hidden">
            <div ref={phoneCube} className="relative size-[clamp(9rem,42vw,13rem)]">
              <div className="absolute inset-[-45%] rounded-full bg-[radial-gradient(closest-side,rgba(242,192,96,0.2),rgba(200,129,58,0.08)_55%,transparent)]" />
              <ReformStill progress={phoneReform} reduce={reduce} sizes="clamp(9rem, 42vw, 13rem)" />
            </div>
          </div>
        )}
      </div>

      <div ref={track} className="container-page relative grid lg:mt-20 lg:grid-cols-12 lg:gap-8">
        <motion.ol
          aria-label="Who it is for"
          tabIndex={wide ? undefined : 0}
          className="-mx-[clamp(1.25rem,4.5vw,4.5rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4.5vw,4.5rem)] pb-2 [scrollbar-width:none] lg:col-span-6 lg:mx-0 lg:block lg:overflow-visible lg:px-0 lg:pb-0"
          initial={wide ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: EASE_SILK }}
        >
          {MAKING.audiences.map((a, i) => {
            const look = PHOTO[a.key];
            const on = i === active || !wide;
            return (
              <li
                key={a.key}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-i={i}
                onPointerEnter={() => setPointed(i)}
                onPointerLeave={() => setPointed(null)}
                className="group relative w-[80%] shrink-0 snap-center sm:w-[46%] max-lg:rounded-[1.5rem] max-lg:border-[1.5px] max-lg:border-line max-lg:bg-void-2 max-lg:p-4 lg:flex lg:min-h-[62svh] lg:w-auto lg:items-center lg:border-t-[1.5px] lg:border-line lg:last:border-b-[1.5px]"
              >
                <motion.div
                  className="grid gap-3 lg:gap-5"
                  initial={wide ? { opacity: 0, y: 30 } : false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.9, ease: EASE_SILK }}
                >
                  <span className={`chapter text-[1.1rem] transition-colors duration-500 ${on ? "text-gold" : "text-frost"}`}>0{i + 1}</span>
                  <h3 className={`display-md transition-[color,font-weight] duration-700 ${on ? "font-[850] text-bone" : "font-[600] text-bone/70"}`}>For {a.who}</h3>
                  <p className="max-w-md text-[1.075rem] leading-relaxed text-frost max-lg:pb-1">{a.line}</p>
                  <Thaw name={look.image} alt={look.alt} sizes="(min-width: 640px) 44vw, 76vw" position={look.position} amount={0.05} className="order-first mb-2 aspect-[3/2] rounded-[1rem] lg:hidden" />
                </motion.div>
              </li>
            );
          })}
        </motion.ol>

        {/* The stage: the active audience's photo, and the cube */}
        <div className="hidden lg:col-span-6 lg:block">
          <div ref={stage} className="sticky top-0 h-[100svh]" style={{ backgroundImage: glowCss(GLOWS) }}>
            {MAKING.audiences.map((a, i) => {
              const look = PHOTO[a.key];
              return (
                <div
                  key={a.key}
                  ref={(el) => {
                    photos.current[i] = el;
                  }}
                  className={`absolute inset-x-[4%] inset-y-[12%] overflow-hidden rounded-[1.75rem] transition-opacity duration-700 ${i === active ? "opacity-100" : "opacity-0"}`}
                >
                  <Picture
                    name={look.image}
                    alt={i === active ? look.alt : ""}
                    sizes="46vw"
                    position={look.position}
                    className="block h-full w-full"
                    imgClassName="h-full w-full object-cover brightness-[0.6]"
                  />
                </div>
              );
            })}
            <div ref={cubeBox} aria-hidden="true" className="absolute inset-0" />
            {!ice && (
              <div aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2">
                <ReformStill progress={wideReform} reduce={reduce} sizes="21vw" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
