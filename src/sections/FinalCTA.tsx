import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EMAIL, FINAL_CTA } from "../content/site";
import { EASE_SILK, VIEWPORT } from "../lib/motion";
import { Rise } from "../components/AnimatedText";
import { Ornament } from "../components/Chapter";
import { SayHelloButton } from "../components/SayHelloButton";

/**
 * The last question, set big on the last page of the menu, under a warm light,
 * with the way to say hello right beneath it.
 */
export function FinalCTA() {
  return (
    <section aria-labelledby="final-cta-title" data-ice="cheers" className="relative isolate overflow-x-clip text-bone">
      {/* A warm light low on the page, and the faintest gold where the drink would be */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_50%_at_72%_70%,rgb(200_129_58/0.2),transparent_70%),radial-gradient(30%_30%_at_88%_82%,rgb(242_192_96/0.1),transparent_70%)]"
      />
      <div className="container-page flex min-h-[86svh] flex-col justify-center py-[clamp(4.5rem,12vw,10rem)] md:min-h-[100svh]">
        <Ornament className="mb-10 max-w-xs md:mb-14" />
        <h2 id="final-cta-title" className="font-display">
          <Rise as="span" className="display-xl block" stagger={0.07} parts={[FINAL_CTA.lines[0], { br: true }, FINAL_CTA.lines[1]]} />
          <Rise
            as="span"
            className="mt-[0.06em] block text-[clamp(5rem,min(24vw,40svh),28rem)] font-[850] leading-[0.92]"
            delay={0.45}
            parts={[{ text: FINAL_CTA.accent, className: "text-gold" }]}
          />
        </h2>
        <motion.div
          className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8 md:mt-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 1, ease: EASE_SILK, delay: 0.5 }}
        >
          <SayHelloButton variant="giant" className="w-full sm:w-auto" />
          <a href={`mailto:${EMAIL}`} className="group inline-flex items-center gap-1.5 text-lg font-[550] text-fog transition-colors hover:text-gold">
            {EMAIL}
            <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
