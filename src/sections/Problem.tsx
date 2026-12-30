import { motion } from "framer-motion";
import { ChartNoAxesColumnIncreasing, ScrollText, Users, type LucideIcon } from "lucide-react";
import { PROBLEM } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp } from "../lib/motion";
import { BottleMark, ChapterHead } from "../components/Chapter";

const ICONS: Record<string, LucideIcon> = { time: Users, menu: ScrollText, money: ChartNoAxesColumnIncreasing };

/** Served by Unsplash, as on the live site (see CREDITS.md). */
const photo = (w: number) => `${PROBLEM.photo.src}?auto=format&fit=crop&w=${w}&q=75`;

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
 * 02 · Where Things Break. The turn of the story beside a picture of what the
 * guest is missing, then the three gaps, a card each.
 */
export function Problem() {
  return (
    <section id="where-things-break" aria-labelledby="problem-title" className="relative isolate pb-[clamp(3rem,7vw,6rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="02" title={PROBLEM.title} id="problem-title" />

        {/* The opening */}
        <div className="mt-10 grid gap-10 md:mt-16 lg:grid-cols-12 lg:items-center lg:gap-8">
          <motion.div className="lg:col-span-6 lg:pr-6" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            <h3 className="display-md">
              {PROBLEM.headline[0]} <span className="text-gold">{PROBLEM.headline[1]}</span>
            </h3>
            <p className="lead mt-6 max-w-[42ch] text-fog md:mt-8">{PROBLEM.intro}</p>
          </motion.div>
          <motion.div
            className="overflow-hidden rounded-[1.75rem] bg-void-2 lg:col-span-6"
            variants={fadeUp}
            custom={1}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
          >
            <img
              src={photo(1200)}
              srcSet={[600, 900, 1200, 1600, 2000].map((w) => `${photo(w)} ${w}w`).join(", ")}
              sizes="(min-width: 100rem) 46rem, (min-width: 64rem) 48vw, 92vw"
              width={1200}
              height={727}
              loading="lazy"
              alt={PROBLEM.photo.alt}
              className="aspect-[3/2] w-full object-cover object-[60%_50%]"
            />
          </motion.div>
        </div>

        {/* The three gaps: a row from lg (the first says the most, so it is wider); on tablets, each has its name at the side */}
        <ul className="mt-14 grid gap-4 md:mt-20 lg:grid-cols-[1.3fr_1fr_1fr] lg:gap-5">
          {PROBLEM.gaps.map((g, i) => {
            const Icon = ICONS[g.key];
            return (
              <motion.li
                key={g.key}
                variants={fadeUp}
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.2 }}
                className="panel p-6 md:p-8 md:max-lg:grid md:max-lg:grid-cols-[13rem_1fr] md:max-lg:gap-8"
              >
                <div>
                  <span className="icon-tile">
                    <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
                  </span>
                  <h4 className="display-sm mt-6">{g.title}</h4>
                </div>
                <div className="mt-4 max-w-[58ch] space-y-4 text-[1.0625rem] leading-relaxed text-fog md:max-lg:mt-0">
                  <p>{g.text}</p>
                  {g.proof && (
                    <p className="text-bone">
                      {g.proof[0]} <strong className="font-[700] text-gold">{g.proof[1]}</strong> {g.proof[2]}
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ul>

        <div className="mt-[clamp(8.5rem,32vmin,20rem)]">
          <BrokenLeader />
        </div>
      </div>
    </section>
  );
}
