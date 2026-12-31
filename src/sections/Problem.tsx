import { motion } from "framer-motion";
import { ChartNoAxesColumnIncreasing, ScrollText, Users, type LucideIcon } from "lucide-react";
import { PROBLEM } from "../content/site";
import { EASE_SILK, VIEWPORT } from "../lib/motion";
import { BottleMark, ChapterHead } from "../components/Chapter";
import { Fade } from "../components/Fade";
import { StatFigure, StatText } from "../components/Stat";

const ICONS: Record<string, LucideIcon> = { time: Users, menu: ScrollText, money: ChartNoAxesColumnIncreasing };

const srcSet = (ext: string) => [640, 960, 1536].map((w) => `${PROBLEM.photo.src}-${w}.${ext} ${w}w`).join(", ");
const SIZES = "(min-width: 100rem) 46rem, (min-width: 64rem) 48vw, 92vw";

/**
 * A leader that never reaches its price: the dotted line breaks off short of
 * the bottle at the end, which is left faint. Where things break, in menu terms.
 * The ice cube lands just past the break (see ice/beats), so it needs clear
 * space above it.
 */
function BrokenLeader() {
  return (
    <motion.div aria-hidden="true" data-ice="break" className="flex items-center gap-4" initial="hidden" whileInView="show" viewport={VIEWPORT}>
      <motion.span
        className="block h-1 w-[58%] bg-[radial-gradient(circle,var(--color-fog)_1.4px,transparent_1.9px)] bg-[length:11px_4px] bg-repeat-x opacity-60"
        variants={{ hidden: { clipPath: "inset(0 100% 0 0)" }, show: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.6, ease: EASE_SILK } } }}
      />
      <span className="flex-1" />
      <BottleMark className="h-6 w-auto text-bone/20 md:h-7" />
    </motion.div>
  );
}

/**
 * 01 · On the Rocks. The turn of the story beside a picture, the three gaps, a
 * card each, then the opportunity in them, with the two findings behind it.
 */
export function Problem() {
  const { opportunity } = PROBLEM;
  return (
    <section id="on-the-rocks" aria-labelledby="problem-title" className="relative isolate pb-[clamp(2rem,4.7vw,4rem)] pt-[clamp(2rem,5.3vw,4.7rem)] text-bone">
      <div className="container-page">
        <ChapterHead of="on-the-rocks" id="problem-title" />

        {/* The opening */}
        <div className="mt-8 grid gap-8 md:mt-12 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="lg:col-span-6 lg:pr-6">
            <h3 className="display-md">
              {PROBLEM.headline[0]} <span className="text-gold">{PROBLEM.headline[1]}</span>
            </h3>
            <p className="lead mt-6 max-w-[42ch] text-mist md:mt-8">{PROBLEM.intro}</p>
          </div>
          <Fade className="overflow-hidden rounded-[1.75rem] bg-void-2 lg:col-span-6">
            {/* The frame has the photo's own shape, so no screen crops a menu away */}
            <picture>
              <source type="image/avif" srcSet={srcSet("avif")} sizes={SIZES} />
              <img
                src={`${PROBLEM.photo.src}-960.webp`}
                srcSet={srcSet("webp")}
                sizes={SIZES}
                width={1536}
                height={1024}
                loading="lazy"
                decoding="async"
                alt={PROBLEM.photo.alt}
                className="aspect-[3/2] w-full object-cover"
              />
            </picture>
          </Fade>
        </div>

        {/* The three gaps: a row from lg, stacked below that */}
        <ul className="mt-10 grid gap-4 md:mt-14 lg:grid-cols-3 lg:gap-5">
          {PROBLEM.gaps.map((g) => {
            const Icon = ICONS[g.key];
            return (
              <li key={g.key} className="panel p-6 md:p-8 lg:p-6 xl:p-8">
                <span className="icon-tile">
                  <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
                </span>
                <h4 className="display-sm mt-6">{g.title}</h4>
                <p className="card-text mt-4 max-w-[62ch] max-tab:text-[1.0625rem]">{g.text}</p>
              </li>
            );
          })}
        </ul>

        {/* The opportunity */}
        <div className="panel mt-4 border-gold/35 p-6 md:p-10 lg:mt-5">
          <h4 className="chapter text-[1.1rem] text-gold">{opportunity.title}</h4>
          <p className="display-sm mt-4 max-w-[34ch] text-balance leading-[1.1]">{opportunity.text}</p>
          <ul className="mt-8 grid gap-8 border-t border-line pt-8 tab:grid-cols-2 tab:gap-0 tab:divide-x tab:divide-line">
            {opportunity.stats.map((stat) => (
              <li key={stat.figure} className="tab:first:pr-8 tab:last:pl-8 xl:first:pr-12 xl:last:pl-12">
                <StatFigure>{stat.figure}</StatFigure>
                <StatText stat={stat} className="mt-4 max-w-[46ch]" />
              </li>
            ))}
          </ul>
        </div>

        {/* Clear space above the line for the ice cube to land in */}
        <div className="mt-[clamp(6.5rem,23vmin,14rem)]">
          <BrokenLeader />
        </div>
      </div>
    </section>
  );
}
