import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ArrowDown, ArrowUpRight, Volume2, VolumeX } from "lucide-react";
import { EMAIL, HERO, NAV_LINKS, type SectionId } from "../content/site";
import { useDialog } from "../hooks/useDialog";
import { CLINK, EASE_SILK } from "../lib/motion";
import { sound } from "../lib/sound";
import { useIce } from "../lib/ice/client";
import { Logo } from "./Logo";
import { SayHelloButton } from "./SayHelloButton";
import { mountAll, useAllMounted } from "../lib/mount";

/** Smooth-scrolls to a section and keeps the URL shareable (/#the-product). */
export function goTo(id: SectionId, smooth = true) {
  const go = () => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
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

const useSound = () => useSyncExternalStore(sound.subscribe, () => sound.on, () => false);

export function Navbar() {
  const reduce = useReducedMotion();
  const active = useActiveSection();
  const ice = useIce();
  const soundOn = useSound();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    // Hide while reading down the page; return on the way back up.
    if (y > 640 && y > prev + 2 && !menuOpen) setHidden(true);
    else if (y < prev - 2 || y <= 640) setHidden(false);
    setScrolled(y > 24);
  });

  const navigate = (id: SectionId) => {
    setMenuOpen(false);
    // Let the menu close first so the scroll target is measured without the overlay.
    requestAnimationFrame(() => goTo(id, !reduce));
  };

  const capsule = "bg-void/55 text-bone ring-1 ring-inset ring-bone/12 backdrop-blur-md";

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        initial={false}
        animate={{ y: hidden ? "-110%" : "0%" }}
        transition={{ duration: 0.55, ease: EASE_SILK }}
      >
        <nav aria-label="Primary" className="container-page flex h-[4.5rem] items-center justify-between gap-4 md:h-20">
          <a
            href="#hero"
            aria-label="NeuraProof, back to the top"
            onClick={(e) => (e.preventDefault(), navigate("hero"))}
            className={`relative shrink-0 rounded-full transition-opacity duration-500 ${scrolled && !menuOpen ? "opacity-90" : ""}`}
          >
            <Logo tone="gold" />
          </a>

          <ul className={`hidden items-center rounded-[1.1rem] p-1 xl:flex ${capsule}`}>
            {NAV_LINKS.map((link) => {
              const current = active === link.id;
              return (
                <li key={link.id} className="relative">
                  {current && (
                    <motion.span
                      layoutId="nav-ice"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[0.8rem] bg-ice/[0.13] ring-1 ring-inset ring-ice/35"
                      transition={reduce ? { duration: 0 } : CLINK}
                    />
                  )}
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => (e.preventDefault(), navigate(link.id))}
                    aria-current={current ? "true" : undefined}
                    className={`relative flex h-10 items-center whitespace-nowrap rounded-[0.8rem] px-4 text-[0.9375rem] font-[560] transition-colors duration-300 ${
                      current ? "text-bone" : "text-bone/70 hover:text-bone"
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            {ice && (
              <button
                type="button"
                onClick={() => sound.set(!soundOn)}
                aria-pressed={soundOn}
                aria-label="Clink sound"
                title={soundOn ? "Sound on" : "Sound off"}
                className={`flex size-11 items-center justify-center rounded-[0.9rem] transition-colors duration-300 hover:text-gold ${capsule}`}
              >
                {soundOn ? <Volume2 aria-hidden="true" className="size-[1.15rem]" strokeWidth={1.8} /> : <VolumeX aria-hidden="true" className="size-[1.15rem] opacity-70" strokeWidth={1.8} />}
              </button>
            )}
            <div className="hidden sm:block">
              <SayHelloButton variant="nav" />
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className={`flex h-11 items-center gap-3 rounded-[0.9rem] pl-5 pr-4 text-[0.9375rem] font-[600] xl:hidden ${capsule}`}
            >
              <span>{menuOpen ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-2.5 w-4">
                <span className={`absolute left-0 top-0 h-[2px] w-full rounded-full bg-current transition-transform duration-500 ${menuOpen ? "translate-y-[4px] rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-current transition-transform duration-500 ${menuOpen ? "-translate-y-[4px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </nav>
      </motion.header>

      <CornerCube active={active} hidden={menuOpen} onOpen={() => setMenuOpen(true)} />
      <FrostMenu open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={navigate} active={active} />
    </>
  );
}

const CHAPTERS = NAV_LINKS.map((l) => ({ id: l.id, n: l.scene || "06", label: l.label }));

/**
 * Desktop only: a small glass cube in the corner that turns a quarter each time
 * you enter a new chapter, showing that chapter's number. It opens the menu.
 */
function CornerCube({ active, hidden, onOpen }: { active: SectionId | null; hidden: boolean; onOpen: () => void }) {
  const reduce = useReducedMotion();
  const i = CHAPTERS.findIndex((c) => c.id === active);
  // The cube keeps turning the same way (no unwinding), so track total quarter-turns.
  const [turns, setTurns] = useState(0);
  const last = useRef(i);
  useEffect(() => {
    if (i < 0 || i === last.current) return;
    setTurns((t) => t + (i - Math.max(0, last.current)));
    last.current = i;
  }, [i]);
  const show = i >= 0 && !hidden;
  const at = Math.max(0, i);
  // Which chapter each of the four faces shows: the faces next to the front one show the neighbours.
  const faceLabel = (k: number) => {
    const d = (((k - turns) % 4) + 4) % 4;
    const j = at + (d === 3 ? -1 : d);
    return CHAPTERS[j]?.n ?? "";
  };
  const chapter = CHAPTERS[at];

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          onClick={onOpen}
          aria-label={`Chapter ${chapter.n}, ${chapter.label}. Open the menu`}
          data-cursor="Menu"
          className="group fixed bottom-5 left-3 z-30 hidden items-center rounded-[0.95rem] bg-void/55 p-1.5 text-bone ring-1 ring-inset ring-bone/12 backdrop-blur-md min-[1440px]:flex"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.5, ease: EASE_SILK }}
        >
          <span aria-hidden="true" className="relative block size-10 [perspective:420px]">
            <motion.span
              className="absolute inset-0 block [transform-style:preserve-3d]"
              initial={false}
              animate={{ rotateY: -turns * 90, rotateX: -14 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 15 }}
            >
              {[0, 1, 2, 3].map((k) => (
                <span
                  key={k}
                  className="absolute inset-0 flex items-center justify-center rounded-[0.55rem] border-[1.5px] border-ice/45 bg-[linear-gradient(150deg,rgb(191_230_242/0.26),rgb(191_230_242/0.06)_55%,rgb(191_230_242/0.14))] font-display text-[1.15rem] font-[800] text-bone backdrop-blur-[2px] transition-colors duration-300 group-hover:border-gold/70"
                  style={{ transform: `rotateY(${k * 90}deg) translateZ(20px)` }}
                >
                  {faceLabel(k)}
                </span>
              ))}
              <span className="absolute inset-0 rounded-[0.55rem] border-[1.5px] border-ice/30 bg-ice/[0.1]" style={{ transform: "rotateX(90deg) translateZ(20px)" }} />
            </motion.span>
          </span>
          {/* The chapter name slides out on hover or focus, so the cube never covers the text it floats over. */}
          <span className="relative h-5 max-w-0 overflow-hidden text-left text-[0.9375rem] font-[600] opacity-0 transition-[max-width,opacity,margin] duration-500 ease-[var(--ease-silk)] group-hover:ml-3.5 group-hover:mr-1.5 group-hover:max-w-[16rem] group-hover:opacity-100 group-focus-visible:ml-3.5 group-focus-visible:mr-1.5 group-focus-visible:max-w-[16rem] group-focus-visible:opacity-100">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={chapter.id}
                className="block whitespace-nowrap"
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE_SILK }}
              >
                {chapter.label}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** The menu frosts over the page like breath on cold glass; the chapters rise in. */
function FrostMenu({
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
          className="frost fixed inset-0 z-40 overflow-y-auto bg-void/85 text-bone backdrop-blur-xl"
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
            <ul className="flex flex-col">
              {NAV_LINKS.map((link, i) => {
                const current = active === link.id;
                return (
                  <motion.li
                    key={link.id}
                    className="border-b-[1.5px] border-line first:border-t-[1.5px]"
                    initial={reduce ? false : { opacity: 0, y: 34 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_SILK, delay: 0.12 + i * 0.05 } }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  >
                    <a
                      href={`#${link.id}`}
                      onClick={(e) => (e.preventDefault(), onNavigate(link.id))}
                      aria-current={current ? "true" : undefined}
                      className="group flex items-center gap-4 py-3 md:gap-8 md:py-4"
                    >
                      <span aria-hidden="true" className="chapter w-8 text-[1.05rem] text-gold md:w-12">
                        {link.scene || "06"}
                      </span>
                      <span className="font-display text-[clamp(2.4rem,8vw,5.5rem)] font-[800] uppercase leading-[0.95] transition-[transform,color] duration-500 ease-[var(--ease-silk)] group-hover:translate-x-3 group-hover:text-ice">
                        {link.label}
                      </span>
                      {current && <span aria-hidden="true" className="size-3 shrink-0 rotate-45 rounded-[2px] bg-ice md:size-4" />}
                      <span aria-hidden="true" className="ml-auto hidden text-right text-[0.95rem] text-frost sm:block">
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
              animate={{ opacity: 1, transition: { delay: 0.5 } }}
              exit={{ opacity: 0 }}
            >
              {/* Close the menu first so only one dialog is open at a time. */}
              <div onClickCapture={onClose}>
                <SayHelloButton variant="solid" />
              </div>
              <a
                href={HERO.primaryCta.href}
                onClick={(e) => (e.preventDefault(), onNavigate("the-product"))}
                className="inline-flex h-14 items-center gap-2 rounded-full border-[1.5px] border-bone/30 px-6 font-[600] transition-colors hover:border-bone"
              >
                {HERO.primaryCta.label} <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2} />
              </a>
              <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-1.5 px-2 font-[550] text-frost underline-offset-4 hover:text-gold hover:underline">
                {EMAIL} <ArrowUpRight aria-hidden="true" className="size-4" />
              </a>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
