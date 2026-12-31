import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EMAIL, NAV_LINKS, type SectionId } from "../content/site";
import { useDialog } from "../hooks/useDialog";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { EASE_SILK } from "../lib/motion";
import { mountAll, useAllMounted } from "../lib/mount";
import { scrollToElement } from "../lib/smooth";
import { Ornament } from "./Chapter";
import { Logo } from "./Logo";
import { SayHelloButton } from "./SayHelloButton";

/** Smooth-scrolls to a section and keeps the URL shareable (/#the-mix). */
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
    ["hero", ...NAV_LINKS.map((l) => l.id), "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [all]);
  return active;
}

/** Whether the closing area is on screen: it has its own Say Hello, so the header's steps aside. */
function useClosingOnScreen() {
  const [on, setOn] = useState(false);
  const all = useAllMounted();
  useEffect(() => {
    const el = document.getElementById("contact");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [all]);
  return on;
}

/**
 * The navbar. Always on screen (it never hides on scroll: the ride moves the
 * page by itself). Over the ride it is clear and shows both lines of each item;
 * after it, it shrinks to the names alone on a dark bar. The whole menu shows
 * from 744px (an upright iPad mini); below that, a Menu button opens it.
 */
export function Navbar() {
  const reduce = useReducedMotion();
  const active = useActiveSection();
  const closing = useClosingOnScreen();
  const [menuOpen, setMenuOpen] = useState(false);
  const compact = active !== null && active !== "hero";

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const navigate = (id: SectionId) => {
    setMenuOpen(false);
    // Let the menu close first so the scroll target is measured without the overlay.
    requestAnimationFrame(() => goTo(id, !reduce));
  };

  // Turned sideways or widened past the phone layout, the full menu is in the bar: the overlay goes.
  const phone = useMediaQuery("(max-width: 743.98px)");
  useEffect(() => {
    if (!phone) setMenuOpen(false);
  }, [phone]);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
        {/* Over the ride, a soft fade so the menu reads on any shot; after it, a dark bar (neither under the open menu). */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-void/80 to-transparent transition-opacity duration-500 ${compact || menuOpen ? "opacity-0" : "opacity-100"}`}
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 border-b border-line bg-void/90 backdrop-blur-md transition-opacity duration-500 ${compact && !menuOpen ? "opacity-100" : "opacity-0"}`}
        />
        <nav
          aria-label="Primary"
          className={`relative mx-auto flex w-full max-w-[100rem] items-center justify-between gap-4 px-5 transition-[height] duration-500 ease-[var(--ease-silk)] tab:px-6 xl:px-[4.5vw] ${compact ? "h-16" : "h-[4.5rem] tab:h-20"}`}
        >
          <a
            href="#hero"
            aria-label="NeuraProof, back to the top"
            onClick={(e) => (e.preventDefault(), navigate("hero"))}
            className="pointer-events-auto relative flex min-h-12 shrink-0 items-center"
          >
            <Logo tone="gold" />
          </a>

          <ul className="pointer-events-auto hidden items-center gap-5 tab:flex lg:gap-8 xl:gap-10">
            {NAV_LINKS.map((link) => {
              const current = active === link.id;
              return (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => (e.preventDefault(), navigate(link.id))}
                    aria-current={current ? "true" : undefined}
                    className="group flex min-h-12 flex-col justify-center whitespace-nowrap"
                  >
                    <span className={`relative self-start text-[0.9375rem] font-[500] leading-[1.4] transition-colors duration-300 xl:text-base xl:leading-[1.4] ${current ? "text-gold" : "text-bone group-hover:text-gold"}`}>
                      {link.label}
                      {current && (
                        <motion.span
                          layoutId="nav-current"
                          aria-hidden="true"
                          className="absolute inset-x-0 -bottom-1 h-0.5 bg-gold"
                          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: EASE_SILK }}
                        />
                      )}
                    </span>
                    <span
                      className={`overflow-hidden text-[0.8125rem] font-[400] leading-[1.4] text-fog transition-[max-height,opacity] duration-500 ease-[var(--ease-silk)] ${compact ? "max-h-0 w-0 opacity-0" : "max-h-6 opacity-100"}`}
                    >
                      {link.sub}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="pointer-events-auto flex shrink-0 items-center">
            <div className={`hidden transition-[opacity,visibility] duration-500 tab:block ${closing ? "invisible opacity-0" : ""}`}>
              <SayHelloButton variant="nav" />
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className="flex h-12 items-center gap-3 rounded-full bg-void/40 pl-5 pr-4 text-[0.9375rem] font-[600] text-bone ring-1 ring-inset ring-bone/15 backdrop-blur-md tab:hidden"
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

      <MenuCard open={menuOpen} onClose={closeMenu} onNavigate={navigate} active={active} />
    </>
  );
}

/**
 * The phone's menu, set like the house menu: each section a line, a dotted
 * leader out to its number where a price would be, and its second line under it.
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
          {/* The Close button people see is in the header, outside this dialog: this one is for screen readers. */}
          <button
            type="button"
            onClick={onClose}
            className="sr-only"
          >
            Close menu
          </button>
          <div className="container-page flex min-h-full flex-col pb-10 pt-24">
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col">
              <Ornament className="mb-2" />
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
                        className="group block py-4"
                      >
                        <span className="flex items-baseline gap-3">
                          <span className={`font-display text-[clamp(2rem,9.5vw,3rem)] font-[800] uppercase leading-none transition-colors duration-300 ${current ? "text-gold" : "group-hover:text-gold"}`}>
                            {link.label}
                          </span>
                          <span aria-hidden="true" className="leader text-[1.25rem] text-gold" />
                          <span aria-hidden="true" className="chapter shrink-0 text-[1.1rem] tabular-nums text-gold">
                            {link.n}
                          </span>
                        </span>
                        <span className="mt-1.5 block text-[0.9375rem] leading-snug text-fog">{link.sub}</span>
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
