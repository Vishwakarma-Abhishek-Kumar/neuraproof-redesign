import { motion } from "framer-motion";
import { useEffect } from "react";
import { LOCATION } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";
import { loadHandFont } from "../lib/handFont";

/** One bottle of the skyline: where it stands, how wide and tall, how long its neck, and whether it is lit. */
type Bottle = { x: number; w: number; h: number; neck: number; lit?: "gold" | "amber" | "beet" };

// The back-bar again, from the ride: a row of bottles that reads as a small town's skyline at night.
// The right end of the line is left clear: the ice cube comes to rest there (see ice/beats).
const SKYLINE: Bottle[] = [
  { x: 0, w: 26, h: 70, neck: 0.42 },
  { x: 32, w: 34, h: 104, neck: 0.3, lit: "amber" },
  { x: 72, w: 22, h: 132, neck: 0.5 },
  { x: 100, w: 40, h: 88, neck: 0.22 },
  { x: 146, w: 28, h: 150, neck: 0.46, lit: "gold" },
  { x: 180, w: 36, h: 112, neck: 0.32 },
  { x: 222, w: 24, h: 78, neck: 0.4 },
  { x: 252, w: 44, h: 124, neck: 0.26, lit: "beet" },
  { x: 302, w: 26, h: 166, neck: 0.5 },
  { x: 334, w: 34, h: 96, neck: 0.3 },
  { x: 374, w: 22, h: 120, neck: 0.48, lit: "gold" },
  { x: 402, w: 40, h: 84, neck: 0.24 },
  { x: 448, w: 30, h: 142, neck: 0.44 },
];
const BASE = 172;
const WIDTH = 632;

/** A bottle outline standing on the baseline: body, rounded shoulders, neck, lip. */
function bottlePath({ x, w, h, neck }: Bottle) {
  const top = BASE - h;
  const shoulder = top + h * neck;
  const nw = Math.max(6, w * 0.3);
  const nx = x + (w - nw) / 2;
  const r = Math.min(8, w * 0.3);
  return [
    `M ${x} ${BASE}`,
    `V ${shoulder + r}`,
    `Q ${x} ${shoulder} ${nx} ${shoulder - r * 0.4}`,
    `V ${top + 4}`,
    `H ${nx - 1.5} V ${top} H ${nx + nw + 1.5} V ${top + 4} H ${nx + nw}`,
    `V ${shoulder - r * 0.4}`,
    `Q ${x + w} ${shoulder} ${x + w} ${shoulder + r}`,
    `V ${BASE}`,
  ].join(" ");
}

const LIT = { gold: "var(--color-gold)", amber: "var(--color-amber)", beet: "var(--color-beet)" } as const;

/** The skyline of bottles on a hairline, rising in one after another. Decoration only. */
function Skyline() {
  return (
    <motion.svg
      aria-hidden="true"
      data-ice="skyline"
      focusable="false"
      viewBox={`-4 -4 ${WIDTH + 8} ${BASE + 6}`}
      preserveAspectRatio="xMidYMax meet"
      className="block h-auto w-full overflow-visible"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      variants={staggerParent(0.05)}
    >
      {SKYLINE.map((b) => {
        const d = bottlePath(b);
        return (
          <motion.g key={b.x} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE_SILK } } }}>
            {b.lit && <path d={d} fill={LIT[b.lit]} fillOpacity={0.22} />}
            <path d={d} fill="none" stroke={b.lit ? LIT[b.lit] : "var(--color-bone)"} strokeOpacity={b.lit ? 0.85 : 0.28} strokeWidth={1.25} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {b.lit && (
              <rect x={b.x + b.w * 0.22} y={BASE - b.h * 0.42} width={b.w * 0.56} height={Math.min(22, b.h * 0.18)} rx={1.5} fill={LIT[b.lit]} fillOpacity={0.55} />
            )}
          </motion.g>
        );
      })}
      <line x1={-4} x2={WIDTH + 4} y1={BASE} y2={BASE} stroke="var(--color-gold)" strokeOpacity={0.4} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </motion.svg>
  );
}

/**
 * 05 · Where We Are. Centred and narrow: the headline in the brand's hand
 * lettering, the Niles town sign in black and white, a few
 * lines about us, and a small skyline of bottles on the bar to close.
 */
export function LocationSection() {
  useEffect(loadHandFont, []);
  const { headline, photo } = LOCATION;
  return (
    <section id="where-we-are" aria-labelledby="where-title" className="relative isolate pb-[clamp(3.5rem,10vw,9rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="05" title={LOCATION.title} id="where-title" />

        <motion.h3
          className="mt-14 text-balance text-center font-hand text-[clamp(2.6rem,6.4vw,7rem)] leading-[1.06] md:mt-24"
          variants={staggerParent(0.25)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <motion.span className="block" variants={fadeUp}>
            {headline[0]}
          </motion.span>{" "}
          <motion.span className="block text-gold" variants={fadeUp}>
            {headline[1]}
          </motion.span>
        </motion.h3>

        <motion.img
          {...photo}
          sizes="(min-width: 60rem) 52rem, 92vw"
          loading="lazy"
          decoding="async"
          className="mx-auto mt-12 h-auto w-full max-w-[52rem] rounded-[1.5rem] ring-1 ring-bone/10 md:mt-16"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        />

        <motion.div
          className="mx-auto mt-10 max-w-[38rem] space-y-6 text-pretty text-center text-[1.0625rem] leading-relaxed text-fog md:mt-14 md:text-[1.1875rem]"
          variants={staggerParent(0.12)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          <motion.p className="font-[600] text-bone" variants={fadeUp}>
            {LOCATION.origin}
          </motion.p>
          <motion.p variants={fadeUp}>{LOCATION.love}</motion.p>
          <motion.p variants={fadeUp}>
            {LOCATION.early} <strong className="font-[600] text-bone">{LOCATION.launching}</strong>
          </motion.p>
        </motion.div>

        <div className="mx-auto mt-16 max-w-[44rem] md:mt-24">
          <Skyline />
        </div>
      </div>
    </section>
  );
}
