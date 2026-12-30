import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EMAIL, HELLO } from "../content/site";
import { VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";
import { SayHelloButton } from "../components/SayHelloButton";

/**
 * 06 · Say Hello. The page ends where it began: the pour from Our Story, now
 * blurred and dark, with the question, the button and the address centred on it.
 *
 * The ice cube's layer below is opaque, so the photo is laid over it as light
 * (`screen`: its darks add nothing) and the cube and its glass show through. That
 * needs the section to have no stacking context of its own: no `isolate` here.
 */
export function FinalCTA() {
  return (
    <section id="contact" aria-labelledby="contact-title" data-ice="cheers" className="relative overflow-x-clip text-bone">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen">
        <img src="/images/cocktail-pour-blur.webp" alt="" width={960} height={641} loading="lazy" decoding="async" className="h-full w-full object-cover object-[72%_50%] opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#000,transparent_30%,transparent_80%,rgb(0_0_0/0.6)),radial-gradient(60%_60%_at_50%_52%,rgb(0_0_0/0.72),rgb(0_0_0/0.25))]" />
      </div>

      <div className="container-page relative flex min-h-[100svh] flex-col pb-44 lg:pb-[clamp(4rem,9vw,8rem)] pt-[clamp(3rem,8vw,7rem)]">
        <ChapterHead n="06" title={HELLO.title} id="contact-title" />

        <motion.div
          className="m-auto flex max-w-[60rem] flex-col items-center pt-14 text-center [text-shadow:0_0_1rem_var(--color-void),0_0_0.3rem_var(--color-void)] md:pt-16"
          variants={staggerParent(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <motion.h3 className="font-display text-[clamp(2.9rem,7vw,7.5rem)] font-[800] leading-[1] tracking-[-0.004em]" variants={fadeUp}>
            {HELLO.headline[0]} <span className="block text-gold">{HELLO.headline[1]}</span>
          </motion.h3>
          <motion.p className="lead mt-7 max-w-[44ch] text-pretty text-bone/80 md:mt-9" variants={fadeUp}>
            {HELLO.proof.before}
            <strong className="font-[750] text-gold">{HELLO.proof.stat}</strong>
            {HELLO.proof.after}
          </motion.p>
          <motion.p className="lead mt-4 max-w-[44ch] text-pretty font-[600]" variants={fadeUp}>
            {HELLO.start}
          </motion.p>
          <motion.div className="mt-10 [text-shadow:none] md:mt-12" variants={fadeUp}>
            <SayHelloButton variant="giant" label={HELLO.action} />
          </motion.div>
          <motion.a
            href={`mailto:${EMAIL}`}
            className="group mt-6 inline-flex items-center gap-1.5 text-lg font-[600] text-bone/85 transition-colors hover:text-gold"
            variants={fadeUp}
          >
            {EMAIL}
            <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}
