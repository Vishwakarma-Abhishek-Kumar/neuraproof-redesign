import { motion } from "framer-motion";
import { STORY } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp } from "../lib/motion";
import { BottleMark, ChapterHead } from "../components/Chapter";
import { Rise } from "../components/AnimatedText";

/**
 * The bridge between the guest and the drink, drawn as a menu's dotted leader:
 * it runs out from a small open ring (the guest) to a bottle (the drink).
 */
function Bridge() {
  return (
    <motion.div aria-hidden="true" className="mt-10 flex items-center gap-4 md:mt-14 md:gap-6" initial="hidden" whileInView="show" viewport={VIEWPORT}>
      <span className="size-3 shrink-0 rounded-full border-[1.5px] border-bone/70 md:size-3.5" />
      <motion.span
        className="block h-1 flex-1 bg-[radial-gradient(circle,var(--color-gold)_1.4px,transparent_1.9px)] bg-[length:11px_4px] bg-repeat-x opacity-80"
        variants={{ hidden: { clipPath: "inset(0 100% 0 0)" }, show: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.8, ease: EASE_SILK, delay: 0.3 } } }}
      />
      <motion.span
        className="shrink-0"
        variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_SILK, delay: 1.6 } } }}
      >
        <BottleMark className="h-7 w-auto text-beet md:h-9" />
      </motion.span>
    </motion.div>
  );
}

/**
 * 01 · Our Story. After the ride the house lights come up a little: the first
 * page of the menu, set in large type with plenty of room, read top to bottom.
 */
export function Story() {
  return (
    <section
      id="our-story"
      aria-labelledby="our-story-title"
      className="relative isolate pb-[clamp(4rem,11vw,10rem)] pt-[clamp(4rem,10vw,9rem)] text-bone"
    >
      {/* The house lights, up a little */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80svh] bg-[radial-gradient(70%_60%_at_50%_0%,rgb(200_129_58/0.14),rgb(200_129_58/0.04)_45%,transparent_75%)]"
      />

      <div className="container-page">
        <ChapterHead n="01" title={STORY.title} id="our-story-title" />

        {/* The opening */}
        <p data-ice="glass" className="display-lg mt-10 max-w-[13ch] md:mt-16">
          <Rise as="span" stagger={0.05} parts={[STORY.opening]} />{" "}
          <Rise as="span" delay={0.55} parts={[{ text: STORY.openingAccent, className: "text-gold" }]} />
        </p>

        {/* What bars are for, and the analog world */}
        <div className="mt-14 grid gap-10 md:mt-24 lg:grid-cols-12 lg:gap-8">
          <motion.p
            className="display-sm max-w-[20ch] text-bone lg:col-span-5 lg:col-start-2"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            {STORY.places}
          </motion.p>
          <motion.p
            className="max-w-[36ch] text-[clamp(1.2rem,1.6vw,1.5rem)] leading-[1.5] tracking-[-0.01em] text-fog lg:col-span-5 lg:col-start-8 lg:pt-2"
            variants={fadeUp}
            custom={1}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            <span className="text-bone">{STORY.analog[0]}</span> <span className="text-gold">{STORY.analog[1]}</span> {STORY.analog[2]}
          </motion.p>
        </div>

        {/* The bridge */}
        <div className="mt-16 border-t border-line pt-10 md:mt-28 md:pt-14 lg:grid lg:grid-cols-12 lg:gap-8">
          <motion.p
            className="chapter text-[1.05rem] text-amber lg:col-span-3 lg:pt-4"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            {STORY.building}
          </motion.p>
          <div className="mt-5 lg:col-span-9 lg:mt-0">
            <Rise className="display-lg max-w-[16ch]" parts={[STORY.bridge]} />
            <Bridge />
          </div>
        </div>
      </div>
    </section>
  );
}
