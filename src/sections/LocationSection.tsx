import { motion } from "framer-motion";
import { LOCATION } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";
import { Rise } from "../components/AnimatedText";

/** One bottle of the skyline: where it stands, how wide and tall, how long its neck, and whether it is lit. */
type Bottle = { x: number; w: number; h: number; neck: number; lit?: "gold" | "amber" | "beet" };

// The back-bar again, from the ride: a row of bottles that reads as a small town's skyline at night.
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
  { x: 484, w: 36, h: 100, neck: 0.3, lit: "amber" },
  { x: 526, w: 24, h: 126, neck: 0.5 },
  { x: 556, w: 42, h: 74, neck: 0.22 },
  { x: 604, w: 28, h: 112, neck: 0.4 },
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
 * 05 · Where We Are. Where it started, a small skyline of bottles on the bar,
 * the journey set like a tasting flight with leaders between the stops, and
 * the closing notes.
 */
export function LocationSection() {
  const steps = LOCATION.journeySteps;
  return (
    <section id="where-we-are" aria-labelledby="where-title" className="relative isolate pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="05" title={LOCATION.title} id="where-title" />

        {/* Where it started */}
        <div className="mt-10 grid gap-10 md:mt-16 lg:grid-cols-12 lg:items-end lg:gap-8">
          <motion.p className="display-md max-w-[17ch] lg:col-span-7" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            {LOCATION.origin.before}
            <span className="text-gold">{LOCATION.origin.place}</span>
            {LOCATION.origin.after}
          </motion.p>
          <div className="lg:col-span-5 lg:pb-3">
            <Skyline />
          </div>
        </div>

        {/* Early, and moving */}
        <div className="mt-16 grid gap-6 md:mt-28 lg:grid-cols-12 lg:gap-8">
          <Rise className="display-lg lg:col-span-7" parts={[LOCATION.early]} />
          <motion.p
            className="lead max-w-[34ch] text-fog lg:col-span-5 lg:self-end lg:pb-3"
            variants={fadeUp}
            custom={1}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            {LOCATION.journey}
          </motion.p>
        </div>

        {/* The journey, as a flight: four stops joined by leaders. The words are in the line above, so this is decoration. */}
        <motion.ol
          aria-hidden="true"
          className="mt-12 flex flex-col gap-4 border-y border-line py-6 md:mt-16 lg:flex-row lg:items-baseline lg:gap-5 lg:py-8"
          variants={staggerParent(0.12)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
        >
          {steps.map((s, i) => (
            <motion.li key={s} className="flex flex-1 items-baseline gap-3 lg:gap-4" variants={fadeUp} custom={i}>
              <span className="font-display text-[clamp(1.8rem,2.6vw,2.6rem)] font-[800] leading-none">{s}</span>
              <span className={`leader text-[1.4rem] text-gold ${i === steps.length - 1 ? "lg:hidden" : ""}`} />
              <span className="chapter shrink-0 text-[1rem] tabular-nums text-gold lg:order-first">0{i + 1}</span>
            </motion.li>
          ))}
        </motion.ol>
      </div>

      {/* The closing notes */}
      <div className="container-page grid gap-5 pb-[clamp(3.5rem,10vw,9rem)] pt-10 md:grid-cols-2 md:gap-10 md:pt-14">
        <motion.p className="lead font-[600]" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
          {LOCATION.launching}
        </motion.p>
        <motion.p className="lead text-fog" variants={fadeUp} custom={1} initial="hidden" whileInView="show" viewport={VIEWPORT}>
          {LOCATION.people}
        </motion.p>
      </div>
    </section>
  );
}
