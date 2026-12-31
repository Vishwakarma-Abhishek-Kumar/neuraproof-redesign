import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EMAIL, HELLO } from "../content/site";
import { VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { SayHelloButton } from "../components/SayHelloButton";

/**
 * The closing area (not in the menu): the pour from The Mix again, now blurred
 * and dark, with the question, the button and the address centred on it. At
 * most a screen tall, and the footer joins straight on.
 *
 * The ice cube's layer below is opaque, so the photo is laid over it as light
 * (`screen`: its darks add nothing) and the cube and its glass show through. That
 * needs the section to have no stacking context of its own: no `isolate` here.
 */
export function FinalCTA() {
  return (
    <section id="contact" aria-labelledby="contact-title" data-ice="cheers" className="relative scroll-mt-[-5.5rem] overflow-x-clip text-bone">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen">
        <img src="/images/cocktail-pour-blur.webp" alt="" width={960} height={641} loading="lazy" decoding="async" className="h-full w-full object-cover object-[72%_50%] opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#000,transparent_30%,transparent_80%,rgb(0_0_0/0.6)),radial-gradient(60%_60%_at_50%_52%,rgb(0_0_0/0.72),rgb(0_0_0/0.25))]" />
      </div>

      <div className="container-page relative flex min-h-[min(100svh,60rem)] flex-col items-center justify-center py-20">
        <motion.div
          className="flex max-w-[60rem] flex-col items-center text-center [text-shadow:0_0_1rem_var(--color-void),0_0_0.3rem_var(--color-void)]"
          variants={staggerParent(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <motion.h2 id="contact-title" className="font-display text-[clamp(2.5rem,min(7vw,13svh),7.5rem)] font-[800] leading-[1] tracking-[-0.004em]" variants={fadeUp}>
            {HELLO.headline[0]} <span className="block text-gold">{HELLO.headline[1]}</span>
          </motion.h2>
          <motion.p className="lead mt-6 max-w-[44ch] text-pretty font-[600]" variants={fadeUp}>
            {HELLO.text}
          </motion.p>
          <motion.div className="mt-9 [text-shadow:none]" variants={fadeUp}>
            <SayHelloButton variant="giant" />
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
