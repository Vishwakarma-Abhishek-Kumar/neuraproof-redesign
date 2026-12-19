import { motion } from "framer-motion";
import { MAKING } from "../content/site";
import { VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { ChapterHead, Ornament } from "../components/Chapter";
import { Rise } from "../components/AnimatedText";

/**
 * 03 · What We're Making. The intro in display type, then who it is for, set
 * as a printed menu card: a double rule, an ornament, and each audience a line
 * with a dotted leader out to its number and its description beneath.
 */
export function Solution() {
  return (
    <section id="what-we-are-making" aria-labelledby="making-title" className="relative isolate pb-[clamp(4rem,11vw,10rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="03" title={MAKING.title} id="making-title" />

        <div className="mt-10 grid gap-8 md:mt-16 md:gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <Rise className="display-lg lg:col-span-8" stagger={0.05} parts={[MAKING.intro]} />
          <motion.p className="lead text-fog lg:col-span-4 lg:pb-3" variants={fadeUp} custom={2} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            {MAKING.personal}{" "}
            <span className="mt-2 block font-display text-[clamp(2.4rem,3.6vw,3.8rem)] font-[850] leading-none tracking-normal text-gold">{MAKING.personalAccent}</span>
          </motion.p>
        </div>

        {/* The menu card */}
        <div className="relative mt-14 border border-gold/30 p-1.5 md:mt-24 md:p-2">
          <div className="grain border border-gold/15 bg-void-2/60 px-5 pb-8 pt-7 sm:px-8 md:px-12 md:pb-14 md:pt-10 lg:px-16">
            <Ornament className="mx-auto max-w-md" />
            <motion.ol
              aria-label="Who it is for"
              className="mt-8 grid gap-x-16 gap-y-9 md:mt-12 md:grid-cols-2 md:gap-y-12"
              variants={staggerParent(0.08)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
            >
              {MAKING.audiences.map((a, i) => (
                <motion.li key={a.key} variants={fadeUp} custom={i}>
                  <h3 className="flex items-baseline gap-3">
                    <span className="display-sm shrink-0">For {a.who}</span>
                    <span aria-hidden="true" className="leader text-[1.4rem] text-gold" />
                    <span aria-hidden="true" className="chapter shrink-0 text-[1.05rem] tabular-nums text-gold">
                      0{i + 1}
                    </span>
                  </h3>
                  <p className="mt-3 max-w-[40ch] text-[1.125rem] leading-relaxed text-fog">{a.line}</p>
                </motion.li>
              ))}
            </motion.ol>
          </div>
        </div>
      </div>
    </section>
  );
}
