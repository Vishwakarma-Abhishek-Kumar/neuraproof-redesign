import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { STORY } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp } from "../lib/motion";
import { glowCss, paintGlows, type Glow } from "../lib/ice/paint";
import { glassShape, type Glass } from "../lib/ice/glass";
import { useIce, useIceChapter } from "../lib/ice/client";
import { fall, range } from "../lib/ice/util";
import { ChapterHead, CubeMark } from "../components/Chapter";
import { Freeze, Rise } from "../components/AnimatedText";
import { Thaw } from "../components/Thaw";
import { IceStill, useScrollFall } from "../components/IceStill";

const GLOWS: Glow[] = [{ x: 0.78, y: 0.62, rgb: [200, 129, 58], alpha: 0.2, stop: 0.38 }];

/** The back of the glass and the drink: behind the cube (and painted into its backdrop). */
function GlassBack({ g, w, h }: { g: Glass; w: number; h: number }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0" width={w} height={h} focusable="false">
      <defs>
        <linearGradient id="drink" x1="0" y1={g.surfaceY} x2="0" y2={g.bottom} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c8813a" />
          <stop offset="1" stopColor="#6e3f14" />
        </linearGradient>
      </defs>
      <path d={g.drink} fill="url(#drink)" />
      <path d={g.surface} fill="#f2c060" fillOpacity="0.9" />
      <path d={g.backRim} fill="none" stroke="#efe8dd" strokeOpacity="0.45" strokeWidth="2" />
    </svg>
  );
}

/** The front of the glass: over the cube. */
function GlassFront({ g, w, h, splash }: { g: Glass; w: number; h: number; splash: number }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" width={w} height={h} focusable="false">
      <path d={g.drinkFront} fill="#c8813a" fillOpacity="0.42" />
      <path d={g.walls} fill="none" stroke="#efe8dd" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
      <path d={g.frontRim} fill="none" stroke="#efe8dd" strokeOpacity="0.8" strokeWidth="2.25" />
      <path d={g.base} fill="none" stroke="#efe8dd" strokeOpacity="0.5" strokeWidth="2" />
      <path d={g.shine} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="5" strokeLinecap="round" />
      {splash > 0 && (
        <motion.ellipse
          key={splash}
          cx={g.cx}
          cy={g.surfaceY}
          rx={g.rxSurface * 0.5}
          ry={g.rySurface * 0.5}
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          initial={{ scale: 0.6, opacity: 0.9 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{ transformOrigin: `${g.cx}px ${g.surfaceY}px` }}
        />
      )}
    </svg>
  );
}

/**
 * No live cube (phones, touch screens): the same glass, drawn in its own box
 * under the words, and a still of the cube that drops into it with a splash.
 */
function StillGlass({ reduce }: { reduce: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [splash, setSplash] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const g = size.w ? glassShape(size.w / 2, size.h * 0.97, Math.min(size.w * 0.74, size.h * 0.8, 360)) : null;
  const cube = g ? g.rx * 0.95 : 0;
  const rest = g ? g.surfaceY + cube * 0.12 : 0;
  // It starts at the top of its own box (never over the words above) and fades in as it falls.
  const fallStyle = useScrollFall(box, reduce, {
    drop: `${Math.max(0, Math.round(rest - cube * 0.5))}px`,
    offset: ["start 0.92", "start 0.32"],
    fade: 0.3,
    onLand: () => setSplash((s) => s + 1),
  });
  return (
    <div ref={box} aria-hidden="true" className="relative h-[clamp(18rem,78vw,26rem)] lg:col-span-5 lg:h-[34rem]">
      {g && (
        <>
          <GlassBack g={g} w={size.w} h={size.h} />
          <motion.div className="absolute z-10" style={{ left: g.cx - cube / 2, top: rest - cube / 2, width: cube, height: cube, ...fallStyle }}>
            <div className={reduce ? "absolute inset-0" : "ice-bob"}>
              <IceStill name="glass" sizes={`${Math.round(cube)}px`} />
            </div>
          </motion.div>
          <GlassFront g={g} w={size.w} h={size.h} splash={reduce ? 0 : splash} />
        </>
      )}
    </div>
  );
}

/** The bridge between the guest and the drink: a line drawn across, a small cube crossing it. */
function Bridge() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="relative mt-10 flex items-center gap-4 md:mt-16 md:gap-6">
      <span className="chapter shrink-0 text-[1.1rem] text-frost">Guest</span>
      <span className="relative h-px flex-1">
        <motion.span
          className="absolute inset-0 origin-left bg-ice/60"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={VIEWPORT}
          transition={{ duration: 1.4, ease: EASE_SILK }}
        />
        <motion.span
          className="absolute top-1/2 -mt-3 block"
          initial={reduce ? { left: "50%" } : { left: "0%", rotate: 0, opacity: 0 }}
          whileInView={reduce ? { left: "50%" } : { left: "calc(100% - 1.5rem)", rotate: 360, opacity: 1 }}
          viewport={VIEWPORT}
          transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay: 0.5 }}
        >
          <CubeMark className="size-6 text-ice" />
        </motion.span>
      </span>
      <span className="chapter shrink-0 text-[1.1rem] text-gold">Drink</span>
    </div>
  );
}

let landed = false;

/**
 * 01 · Our Story. The cube that fell out of the hero drops into a glass beside
 * "We love bars", with a splash and a clink, and floats there. Then the two
 * photos thaw into view, and the bridge between guest and drink is drawn.
 */
export function Story() {
  const reduce = !!useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const ice = useIce();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [splash, setSplash] = useState(0);
  const glassRef = useRef<Glass | null>(null);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const g = size.w ? glassShape(size.w * 0.77, size.h * 0.86, Math.min(size.w * 0.25, 380)) : null;
  glassRef.current = g;

  useIceChapter(ice && !!g, () => {
    const el = stage.current;
    if (!el) return null;
    let landedAt = -1;
    return {
      id: "story",
      stage: el,
      interactive: true,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        const gl = glassRef.current;
        if (!gl) return;
        const grad = ctx.createLinearGradient(0, gl.surfaceY, 0, gl.bottom);
        grad.addColorStop(0, "#c8813a");
        grad.addColorStop(1, "#6e3f14");
        ctx.fillStyle = grad;
        ctx.fill(new Path2D(gl.drink));
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#f2c060";
        ctx.fill(new Path2D(gl.surface));
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = "#efe8dd";
        ctx.lineWidth = 2;
        ctx.stroke(new Path2D(gl.backRim));
        ctx.globalAlpha = 1;
      },
      frame: (cube, f) => {
        const gl = glassRef.current;
        if (!gl) return;
        cube.size = gl.rx * 0.95;
        cube.x = gl.cx;
        cube.spin = 0.35;
        cube.tilt = 0.5;
        const rest = gl.surfaceY + cube.size * 0.12;
        if (f.reduce) {
          cube.y = rest;
          return;
        }
        // Scroll brings it down from above the stage; at rest it splashes and bobs.
        const t = range(f.pass, 0.12, 0.42);
        if (t < 1) {
          landedAt = -1;
          landed = false;
          cube.y = -cube.size + (rest + cube.size) * t * t;
          return;
        }
        if (landedAt < 0) {
          landedAt = f.since;
          if (!landed) {
            landed = true;
            f.clink(0.8);
            setSplash((s) => s + 1);
          }
        }
        const after = f.since - landedAt;
        cube.y = rest + fall(after, -cube.size * 0.18, 7, 0.32) + Math.sin(f.since * 1.6) * 2;
      },
    };
  });

  return (
    <section id="our-story" aria-labelledby="our-story-title" className="relative isolate bg-void pb-[clamp(3.5rem,10vw,10rem)] text-bone">
      {/* The opening and the glass */}
      <div
        ref={stage}
        className="container-page relative grid items-center gap-6 pt-[clamp(3rem,8vw,7rem)] md:gap-10 lg:min-h-[min(54rem,96svh)] lg:grid-cols-12"
        style={{ backgroundImage: glowCss(GLOWS) }}
      >
        <div className="relative z-20 lg:col-span-7">
          <ChapterHead n="01" title={STORY.title} id="our-story-title" />
          <p className="display-lg mt-7 max-w-[13ch] md:mt-14">
            <Rise as="span" stagger={0.05} parts={[STORY.opening]} />{" "}
            <Freeze text={STORY.openingAccent} className="text-[1.15em]" delay={0.7} />
          </p>
        </div>
        {!ice && <StillGlass reduce={reduce} />}
        {g && ice && (
          <>
            <GlassBack g={g} w={size.w} h={size.h} />
            <GlassFront g={g} w={size.w} h={size.h} splash={reduce ? 0 : splash} />
          </>
        )}
      </div>

      <div className="container-page">
        {/* Two photos and the line about what bars are for */}
        <div className="mt-10 grid gap-6 md:mt-24 lg:grid-cols-12 lg:gap-8">
          <Thaw
            name="story-service"
            alt="A bartender hands a drink across the bar to a smiling guest"
            sizes="(min-width: 1024px) 56vw, 92vw"
            position="50% 40%"
            className="aspect-[4/3] rounded-[1.25rem] lg:col-span-7 lg:aspect-[7/5] lg:rounded-[1.75rem]"
          />
          <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:gap-10 lg:py-2">
            <motion.p className="display-sm max-w-[18ch] text-bone" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
              {STORY.places}
            </motion.p>
            <Thaw
              name="story-laughter"
              alt="Friends laughing together at a bar table"
              sizes="(min-width: 1024px) 32vw, 92vw"
              position="50% 40%"
              delay={0.15}
              className="aspect-[3/2] rounded-[1.25rem] sm:w-4/5 sm:self-end lg:w-[88%] lg:rounded-[1.75rem]"
            />
          </div>
        </div>

        {/* The analog world */}
        <div className="mt-14 grid md:mt-32 lg:grid-cols-12">
          <motion.p
            className="text-[clamp(1.35rem,2.3vw,2.2rem)] font-[520] leading-[1.28] tracking-[-0.02em] text-frost lg:col-span-8 lg:col-start-5"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            <span className="text-bone">{STORY.analog[0]}</span> <span className="text-gold">{STORY.analog[1]}</span> {STORY.analog[2]}
          </motion.p>
        </div>

        {/* The bridge */}
        <div className="mt-16 md:mt-36 lg:grid lg:grid-cols-12">
          <div className="lg:col-span-9">
            <motion.p className="chapter text-[1.1rem] text-ice" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
              {STORY.building}
            </motion.p>
            <Rise className="display-lg mt-5 max-w-[16ch] md:mt-6" parts={[STORY.bridge]} />
            <Bridge />
          </div>
        </div>
      </div>
    </section>
  );
}
