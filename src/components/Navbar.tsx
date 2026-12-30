import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { EMAIL, HERO, NAV_LINKS, type SectionId } from "../content/site";
import { useDialog } from "../hooks/useDialog";
import { EASE_SILK } from "../lib/motion";
import { mountAll, useAllMounted } from "../lib/mount";
import { scrollToElement } from "../lib/smooth";
import { Ornament } from "./Chapter";
import { Logo } from "./Logo";
import { SayHelloButton } from "./SayHelloButton";

/** Smooth-scrolls to a section and keeps the URL shareable (/#the-product). */
export function goTo(id: SectionId, smooth = true) {
  const go = () => {
    const el = document.getElementById(id);
    if (!el) return;
    scrollToElement(el, smooth);
    history.replaceState(null, "", `#${id}`);
  };
  // The sections below the hero load after the first render: bring this one in first if need be.
  if (document.getElementById(id)) go();
  else void mountAll().then(go);
}

function useActiveSection() {
  const [active, setActive] = useState<SectionId | null>(null);
  const all = useAllMounted();
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionId);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["hero", ...NAV_LINKS.map((l) => l.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [all]);
  return active;
}

/**
 * The navbar. Always on screen (it never hides on scroll: the ride moves the
 * page by itself) and quiet: transparent over the ride, with a soft fade behind
 * it once the details below are under it, so the links stay readable.
 */
export function Navbar() {
  const reduce = useReducedMotion();
  const active = useActiveSection();
  const [menuOpen, setMenuOpen] = useState(false);
  const overDetails = active !== null && active !== "hero";

  const navigate = (id: SectionId) => {
    setMenuOpen(false);
    // Let the menu close first so the scroll target is measured without the overlay.
    requestAnimationFrame(() => goTo(id, !reduce));
  };

  const capsule = "bg-void/40 text-bone ring-1 ring-inset ring-bone/10 backdrop-blur-md";

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
        {/* A soft fade behind the bar over the details (not over the ride, and not under the open menu). */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-void/90 via-void/55 to-transparent transition-opacity duration-700 ${
            overDetails && !menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <nav aria-label="Primary" className="container-page relative flex h-[4.5rem] items-center justify-between gap-4 md:h-20">
          <a
            href="#hero"
            aria-label="NeuraProof, back to the top"
            onClick={(e) => (e.preventDefault(), navigate("hero"))}
            className="pointer-events-auto relative shrink-0 rounded-full"
          >
            <Logo tone="gold" />
          </a>

          <ul className={`pointer-events-auto hidden items-center rounded-full px-1.5 py-1 xl:flex ${capsule}`}>
            {NAV_LINKS.map((link) => {
              const current = active === link.id;
              return (
                <li key={link.id} className="relative">
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => (e.preventDefault(), navigate(link.id))}
                    aria-current={current ? "true" : undefined}
                    className={`relative flex h-10 items-center whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-[560] transition-colors duration-300 ${
                      current ? "text-gold" : "text-bone/75 hover:text-bone"
                    }`}
                  >
                    {link.label}
                    {current && (
                      <motion.span
                        layoutId="nav-current"
                        aria-hidden="true"
                        className="absolute inset-x-4 bottom-1.5 h-px bg-gold/70"
                        transition={reduce ? { duration: 0 } : { duration: 0.5, ease: EASE_SILK }}
                      />
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="pointer-events-auto flex items-center gap-2">
            {/* Say Hello has its own button in the middle of the page: this one steps aside there. */}
            <div className={`hidden transition-[opacity,visibility] duration-500 sm:block ${active === "contact" ? "invisible opacity-0" : ""}`}>
              <SayHelloButton variant="nav" />
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className={`flex h-11 items-center gap-3 rounded-full pl-5 pr-4 text-[0.9375rem] font-[600] xl:hidden ${capsule}`}
            >
              <span>{menuOpen ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-2.5 w-4">
                <span className={`absolute left-0 top-0 h-[2px] w-full rounded-full bg-current transition-transform duration-500 ${menuOpen ? "translate-y-[4px] rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-current transition-transform duration-500 ${menuOpen ? "-translate-y-[4px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <MenuCard open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={navigate} active={active} />
    </>
  );
}

/**
 * The site menu, set like the house menu: each chapter a line, its number,
 * a dotted leader, and the line it is known by where a price would be.
 */
function MenuCard({
  open,
  onClose,
  onNavigate,
  active,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: SectionId) => void;
  active: SectionId | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useDialog(ref, open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          data-lenis-prevent=""
          className="grain fixed inset-0 z-40 overflow-y-auto bg-void/95 text-bone backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={{ duration: reduce ? 0.2 : 0.45, ease: EASE_SILK }}
        >
          <button
            type="button"
            onClick={onClose}
            className="sr-only left-4 top-24 z-10 rounded-full bg-bone px-5 py-2.5 text-ink focus:not-sr-only focus:fixed"
          >
            Close menu
          </button>
          <div className="container-page flex min-h-full flex-col pb-10 pt-28 md:pt-32">
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col">
              <Ornament className="mb-4 md:mb-6" />
              <ul className="flex flex-col">
                {NAV_LINKS.map((link, i) => {
                  const current = active === link.id;
                  return (
                    <motion.li
                      key={link.id}
                      className="border-b border-line"
                      initial={reduce ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_SILK, delay: 0.1 + i * 0.05 } }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    >
                      <a
                        href={`#${link.id}`}
                        onClick={(e) => (e.preventDefault(), onNavigate(link.id))}
                        aria-current={current ? "true" : undefined}
                        className="group flex items-baseline gap-3 py-3 md:gap-6 md:py-4"
                      >
                        <span aria-hidden="true" className="chapter order-3 w-7 shrink-0 justify-end text-[1rem] text-gold sm:order-none sm:w-10 sm:justify-start md:text-[1.1rem]">
                          {link.scene}
                        </span>
                        <span
                          className={`font-display text-[clamp(2rem,6.4vw,4.4rem)] font-[800] uppercase leading-[0.98] transition-colors duration-300 ${
                            current ? "text-gold" : "group-hover:text-gold"
                          }`}
                        >
                          {link.label}
                          {current && <span aria-hidden="true" className="ml-3 inline-block size-2.5 -translate-y-[0.3em] rounded-full bg-beet align-middle md:size-3" />}
                        </span>
                        <span aria-hidden="true" className="leader text-[1.25rem] text-gold" />
                        <span aria-hidden="true" className="hidden max-w-[16rem] shrink-0 text-right text-[0.95rem] text-fog sm:block">
                          {link.note}
                        </span>
                      </a>
                    </motion.li>
                  );
                })}
              </ul>

              <motion.div
                className="mt-auto flex flex-wrap items-center gap-3 pt-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.45 } }}
                exit={{ opacity: 0 }}
              >
                {/* Close the menu first so only one dialog is open at a time. */}
                <div onClickCapture={onClose}>
                  <SayHelloButton variant="solid" />
                </div>
                <a
                  href={HERO.primaryCta.href}
                  onClick={(e) => (e.preventDefault(), onNavigate("the-product"))}
                  className="inline-flex h-14 items-center gap-2 rounded-full border-[1.5px] border-bone/30 px-6 font-[600] transition-colors hover:border-gold hover:text-gold"
                >
                  {HERO.primaryCta.label} <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2} />
                </a>
                <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-1.5 px-2 font-[550] text-fog underline-offset-4 hover:text-gold hover:underline">
                  {EMAIL} <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
