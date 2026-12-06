import { ArrowUp, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { COMPANY, CONTACT, EMAIL, NAV_LINKS, PRODUCT } from "../content/site";
import { CLINK, EASE_SILK, VIEWPORT } from "../lib/motion";
import { Rise } from "./AnimatedText";
import { CubeMark } from "./Chapter";
import { Logo } from "./Logo";
import { SayHelloButton } from "./SayHelloButton";
import { goTo } from "./Navbar";

/** The sign-off: links stacked like ice in a glass, and the wordmark frozen into the bottom of the page. */
export function Footer() {
  const reduce = useReducedMotion();
  const year = new Date().getFullYear();
  return (
    <footer id="contact" aria-labelledby="footer-title" className="relative isolate overflow-x-clip border-t-[1.5px] border-line bg-void-2 pt-[clamp(3.5rem,9vw,8rem)] text-bone">
      <div className="container-page">
        <div className="grid gap-10 md:gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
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
                className="group inline-flex items-center gap-1.5 text-lg font-[600] underline decoration-bone/25 decoration-2 underline-offset-[6px] transition-colors hover:text-gold hover:decoration-gold"
              >
                {EMAIL}
                <ArrowUpRight aria-hidden="true" className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2} />
              </a>
            </motion.div>
          </div>

          <nav aria-label="Footer" className="lg:col-span-4 lg:col-start-9 lg:pt-20">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:items-start">
              {NAV_LINKS.filter((l) => l.id !== "contact").map((l, i) => (
                <motion.li
                  key={l.id}
                  initial={reduce ? false : { opacity: 0, y: -28, rotate: i % 2 ? 4 : -4 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={VIEWPORT}
                  transition={{ ...CLINK, delay: 0.1 + i * 0.06 }}
                >
                  <a
                    href={`#${l.id}`}
                    onClick={(e) => (e.preventDefault(), goTo(l.id, !reduce))}
                    className="group inline-flex h-12 items-center gap-3 rounded-[0.9rem] border-[1.5px] border-line pl-1.5 pr-5 font-[600] transition-colors duration-300 hover:border-ice/50 hover:bg-ice/[0.06]"
                  >
                    <span className="chapter flex size-9 items-center justify-center rounded-[30%] bg-bone/[0.08] text-[0.95rem] text-gold transition-transform duration-500 ease-[var(--ease-clink)] group-hover:rotate-90">
                      <span className="transition-transform duration-500 ease-[var(--ease-clink)] group-hover:-rotate-90">{l.scene}</span>
                    </span>
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col-reverse items-start gap-5 border-t-[1.5px] border-line py-7 text-[0.9375rem] font-[550] text-frost md:mt-28 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {COMPANY.venture}
          </p>
          <span aria-hidden="true" className="inline-flex items-center gap-2 text-fog">
            <CubeMark className="size-4 text-ice/70" />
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

      {/* The wordmark, frozen into the bottom edge of the page */}
      <div aria-hidden="true" className="pointer-events-none select-none pb-[2.5vw] pt-[1vw]">
        <p className="frozen-mark whitespace-nowrap text-center font-display text-[16.5vw] font-[850] uppercase leading-[0.92]">NeuraProof</p>
      </div>
    </footer>
  );
}
