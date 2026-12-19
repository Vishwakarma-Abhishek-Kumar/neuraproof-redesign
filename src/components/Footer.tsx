import { ArrowUp, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { COMPANY, CONTACT, EMAIL, NAV_LINKS, PRODUCT } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { Rise } from "./AnimatedText";
import { BottleMark } from "./Chapter";
import { Logo } from "./Logo";
import { SayHelloButton } from "./SayHelloButton";
import { goTo } from "./Navbar";

/** The back page of the menu: the sign-off, an index of the chapters with leaders, and the wordmark in a gold outline. */
export function Footer() {
  const reduce = useReducedMotion();
  const year = new Date().getFullYear();
  return (
    <footer id="contact" aria-labelledby="footer-title" className="relative isolate overflow-x-clip border-t border-gold/25 bg-void-2 pt-[clamp(3.5rem,9vw,8rem)] text-bone">
      <div className="container-page">
        <div className="grid gap-12 md:gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <Logo tone="gold" className="h-8 md:h-10" />
            <Rise as="h2" id="footer-title" className="display-lg mt-8 md:mt-10" parts={[CONTACT.heading]} />
            <motion.div
              className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8 md:mt-10"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.9, ease: EASE_SILK, delay: 0.3 }}
            >
              <SayHelloButton variant="solid" />
              <a
                href={`mailto:${EMAIL}`}
                className="group inline-flex items-center gap-1.5 text-lg font-[600] underline decoration-bone/25 decoration-1 underline-offset-[6px] transition-colors hover:text-gold hover:decoration-gold"
              >
                {EMAIL}
                <ArrowUpRight aria-hidden="true" className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2} />
              </a>
            </motion.div>
          </div>

          {/* The index: each chapter a line, a dotted leader out to its number */}
          <nav aria-label="Footer" className="lg:col-span-5 lg:col-start-8 lg:pt-4">
            <motion.ul
              className="border-t border-line"
              variants={staggerParent(0.06)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
            >
              {NAV_LINKS.filter((l) => l.id !== "contact").map((l, i) => (
                <motion.li key={l.id} className="border-b border-line" variants={fadeUp} custom={i}>
                  <a
                    href={`#${l.id}`}
                    onClick={(e) => (e.preventDefault(), goTo(l.id, !reduce))}
                    className="group flex min-h-12 items-baseline gap-3 py-3 text-[1.125rem] font-[600] transition-colors duration-300 hover:text-gold"
                  >
                    <span>{l.label}</span>
                    <span aria-hidden="true" className="leader text-[1.1rem] text-gold" />
                    <span aria-hidden="true" className="chapter shrink-0 text-[1rem] tabular-nums text-gold">
                      {l.scene}
                    </span>
                  </a>
                </motion.li>
              ))}
            </motion.ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col-reverse items-start gap-5 border-t border-line py-7 text-[0.9375rem] font-[550] text-fog md:mt-28 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {COMPANY.venture}
          </p>
          <span aria-hidden="true" className="inline-flex items-center gap-2 text-fog">
            <BottleMark className="h-4 w-auto text-gold/70" />
            {PRODUCT.signoff}
          </span>
          <a
            href="#hero"
            onClick={(e) => (e.preventDefault(), goTo("hero", !reduce))}
            className="group inline-flex items-center gap-2 rounded-full transition-colors hover:text-gold"
          >
            Back to top
            <ArrowUp aria-hidden="true" className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5" strokeWidth={2} />
          </a>
        </div>
      </div>

      {/* The wordmark across the foot of the page, drawn in a warm gold outline */}
      <div aria-hidden="true" className="pointer-events-none select-none pb-[2.5vw] pt-[1vw]">
        <p className="outline-mark whitespace-nowrap text-center font-display text-[16.5vw] font-[850] uppercase leading-[0.92]">NeuraProof</p>
      </div>
    </footer>
  );
}
