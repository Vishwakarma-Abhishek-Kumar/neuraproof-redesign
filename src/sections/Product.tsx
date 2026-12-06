import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ChevronLeft, HeartHandshake, Info, Martini, ScrollText, Star, Users, Zap, type LucideIcon } from "lucide-react";
import { DEMO, PRODUCT } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp, staggerParent } from "../lib/motion";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ChapterHead } from "../components/Chapter";
import { Rise } from "../components/AnimatedText";
import { Logo } from "../components/Logo";
import { AppChips, AppMark, AppTabs } from "../components/product/AppUI";
import { CalloutStage } from "../components/product/CalloutStage";

const ICONS: Record<string, LucideIcon> = {
  guests: Users,
  craft: Martini,
  hospitality: HeartHandshake,
  updates: Zap,
  menus: ScrollText,
  highlight: Star,
};

/** Phones: a row of cards you swipe sideways, out to the screen edges. From md the caller lays it out as a grid. */
const SWIPE_ROW =
  "-mx-[clamp(1.25rem,4.5vw,4.5rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4.5vw,4.5rem)] pb-4 [scrollbar-width:none] md:mx-0 md:overflow-visible md:px-0 md:pb-0";

function Signoff() {
  return (
    <div className="mt-12 flex items-center gap-4 md:mt-20 md:gap-6" aria-hidden="true">
      <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-line" />
      <span className="chapter text-[1rem] text-frost">{PRODUCT.signoff}</span>
      <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-line" />
    </div>
  );
}

/** Three cards; on hover a glint crosses them and the icon turns like a cube. */
function Trio({ items, label }: { items: readonly { icon: string; title: string; line: string }[]; label: string }) {
  const swipe = useMediaQuery("(max-width: 767.98px)");
  return (
    <motion.ul
      aria-label={label}
      tabIndex={swipe ? 0 : undefined}
      className={`${SWIPE_ROW} md:grid md:grid-cols-3 md:gap-5`}
      variants={staggerParent(0.1)}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {items.map((it) => {
        const Icon = ICONS[it.icon];
        return (
          <motion.li
            key={it.title}
            variants={fadeUp}
            className="group relative isolate w-[78%] shrink-0 snap-center overflow-hidden rounded-[1.5rem] border-[1.5px] border-line bg-void-2 p-6 transition-colors duration-500 hover:border-ice/50 sm:w-[55%] md:w-auto md:p-8"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 -z-10 w-1/3 -skew-x-[20deg] bg-gradient-to-r from-transparent via-ice/12 to-transparent transition-transform duration-[1100ms] ease-[var(--ease-silk)] group-hover:translate-x-[460%] motion-reduce:hidden"
            />
            <span className="mb-7 flex size-12 items-center justify-center rounded-[30%] border-[1.5px] border-ice/35 text-ice transition-transform duration-500 ease-[var(--ease-clink)] group-hover:rotate-90">
              <Icon aria-hidden="true" className="size-6 transition-transform duration-500 ease-[var(--ease-clink)] group-hover:-rotate-90" strokeWidth={1.6} />
            </span>
            <h4 className="display-sm">{it.title}</h4>
            <p className="mt-3 text-frost">{it.line}</p>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

function BlockTitle({ title, accent, lede }: { title: string; accent?: string; lede: string }) {
  return (
    <div className="grid gap-5 md:gap-8 lg:grid-cols-12 lg:items-end">
      <Rise as="h3" className="display-md lg:col-span-7" parts={accent ? [title, { br: true }, { text: accent, className: "text-gold" }] : [title]} />
      <motion.p className="lead text-frost lg:col-span-4 lg:col-start-9" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
        {lede}
      </motion.p>
    </div>
  );
}

/* ── Three ways: mini app previews ─────────────────────────────────── */

function ExplorePreview() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <AppMark className="h-6 w-5" />
      <AppTabs />
      <div className="overflow-hidden border-t border-white/15 pt-3 [mask-image:linear-gradient(90deg,#000_75%,transparent)]">
        <div className="flex w-max transition-transform duration-[1.6s] ease-[var(--ease-silk)] group-hover:-translate-x-16">
          <AppChips />
        </div>
      </div>
    </div>
  );
}

function TunePreview({ live }: { live: boolean }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  // Gently cycle the selections while visible to show refinement at work.
  useEffect(() => {
    if (!live || reduce) return;
    const id = setInterval(() => setStep((s) => (s + 1) % 3), 1800);
    return () => clearInterval(id);
  }, [live, reduce]);

  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className="relative mb-1 flex items-center justify-center">
        <ChevronLeft aria-hidden="true" className="absolute left-0 size-4" />
        <p className="text-[0.9rem] font-semibold">{DEMO.tune.title}</p>
      </div>
      {DEMO.tune.groups.map((g, gi) => {
        const selectedIdx = g.options.indexOf(g.selected);
        const idx = reduce || !live ? selectedIdx : (selectedIdx + step * (gi === 0 ? 1 : 2)) % g.options.length;
        return (
          <div key={g.label}>
            <p className="mb-2 mt-3 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-app">{g.label}</p>
            <div className="flex flex-wrap gap-2">
              {g.options.map((o, oi) => (
                <span
                  key={o}
                  className={`rounded-lg border px-3 py-1.5 text-[0.75rem] transition-colors duration-500 ${
                    oi === idx ? "border-[#2F6BFF] bg-[#2F6BFF] text-white" : "border-white/45 text-[#E8ECF4]"
                  }`}
                >
                  {o}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AskPreview({ live }: { live: boolean }) {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(reduce ? DEMO.ask.query.length : 0);
  useEffect(() => {
    if (!live || reduce) return;
    setTyped(0);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= DEMO.ask.query.length) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, [live, reduce]);

  return (
    <div className="relative flex flex-1 flex-col justify-center">
      <p className="mb-4 text-center text-[1.5rem] font-[650] leading-[1.05] text-white">
        {DEMO.ask.title[0]}
        <br />
        {DEMO.ask.title[1]}
      </p>
      <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-app">{DEMO.ask.hint}</p>
      <div className="min-h-[2.9rem] rounded-[0.6rem] border border-app-deep bg-[rgba(10,18,40,0.85)] px-3.5 py-3 text-[0.78rem] text-[#E8ECF4]">
        <span className="sr-only">{DEMO.ask.query}</span>
        <span aria-hidden="true">
          {DEMO.ask.query.slice(0, typed)}
          {typed < DEMO.ask.query.length && <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-app" />}
        </span>
      </div>
    </div>
  );
}

function DiscoveryWays() {
  const grid = useRef<HTMLDivElement>(null);
  const live = useInView(grid, { amount: 0.4 });
  const swipe = useMediaQuery("(max-width: 767.98px)");
  const ways = PRODUCT.ways;
  return (
    <div className="mt-16 md:mt-40">
      <BlockTitle title={ways.title} accent={ways.titleAccent} lede={ways.lede} />
      <div
        ref={grid}
        role="list"
        aria-label={ways.title}
        tabIndex={swipe ? 0 : undefined}
        className={`${SWIPE_ROW} mt-8 md:mt-16 md:grid md:grid-cols-3 md:gap-5`}
      >
        {ways.items.map((w, i) => (
          <motion.article
            key={w.key}
            role="listitem"
            className="group flex w-[84%] shrink-0 snap-center flex-col gap-5 rounded-[1.75rem] border-[1.5px] border-line bg-void-2 p-5 text-bone transition-[transform,border-color] duration-500 ease-[var(--ease-silk)] hover:-translate-y-2 hover:border-ice/40 sm:w-[60%] md:w-auto md:p-6"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 1, ease: EASE_SILK, delay: i * 0.1 }}
          >
            <div
              aria-hidden="true"
              className="relative flex min-h-[13.5rem] flex-col overflow-hidden rounded-[1.35rem] bg-[#07090d] p-4 text-[#E8ECF4] ring-1 ring-white/10 transition-[box-shadow] duration-500 group-hover:ring-ice/50"
            >
              {w.key === "ask" && (
                <img src={DEMO.photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover blur-[10px] brightness-[0.32]" />
              )}
              <div className="relative flex flex-1 flex-col">
                {w.key === "explore" && <ExplorePreview />}
                {w.key === "tune" && <TunePreview live={live} />}
                {w.key === "ask" && <AskPreview live={live} />}
              </div>
            </div>
            <header className="flex items-center gap-4 px-1">
              <span className="chapter flex size-11 shrink-0 items-center justify-center rounded-[30%] bg-gold text-[1.05rem] text-ink">0{i + 1}</span>
              <div>
                <h4 className="display-sm leading-none">{w.title}</h4>
                <p className="mt-1.5 text-[0.9375rem] font-[550] text-gold">{w.sub}</p>
              </div>
            </header>
            <p className="px-1 pb-2 text-frost">{w.line}</p>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

/* ── Go deeper ─────────────────────────────────────────────────────── */

function GoDeeper() {
  const reduce = useReducedMotion();
  const drinkFrame = useRef<HTMLDivElement>(null);
  const drinkIn = useInView(drinkFrame, { once: true, amount: 0.25 });
  const [openTip, setOpenTip] = useState(true);
  const f = DEMO.featuredIngredient;
  return (
    <div className="mt-16 md:mt-40">
      <BlockTitle title={PRODUCT.deeper.title} lede={PRODUCT.deeper.lede} />
      <div className="mt-8 grid gap-4 md:mt-16 lg:grid-cols-12 lg:gap-5">
        {/* Drink photo, poured in */}
        <div ref={drinkFrame} className="relative hidden aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-void-2 lg:col-span-3 lg:block">
          <motion.img
            src={DEMO.photo}
            alt={`${DEMO.name} cocktail`}
            width={720}
            height={964}
            loading="lazy"
            className="h-full w-full object-cover"
            initial={reduce ? false : { filter: "blur(18px) brightness(1.6) saturate(0.25)", scale: 1.08 }}
            animate={!reduce && drinkIn ? { filter: "blur(0px) brightness(1) saturate(1)", scale: 1 } : undefined}
            transition={{ duration: 1.6, ease: EASE_SILK }}
          />
        </div>

        {/* Ingredients */}
        <motion.div
          className="rounded-[1.75rem] border-[1.5px] border-line bg-void-2 p-6 text-[#E8ECF4] md:p-8 lg:col-span-5"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <h4 className="text-[1.5rem] font-[700] tracking-[-0.02em] text-white">{DEMO.name}</h4>
          <p className="mt-1 text-white/80">{DEMO.description}</p>
          <p className="mb-3 mt-6 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">Ingredients</p>
          <ul className="flex flex-wrap gap-x-1 gap-y-1 text-[1.05rem] leading-relaxed">
            {DEMO.ingredients.map((name, i) => (
              <li key={name} className="flex items-baseline">
                {name === f.name ? (
                  <button
                    type="button"
                    aria-expanded={openTip}
                    aria-controls="ingredient-tip"
                    onClick={() => setOpenTip((o) => !o)}
                    className="inline-flex items-baseline gap-1 rounded text-white underline decoration-app decoration-dotted underline-offset-4"
                  >
                    {name}
                    <Info aria-hidden="true" className="size-3.5 translate-y-0.5 text-app" />
                  </button>
                ) : (
                  <span>
                    {name}
                    <sup aria-hidden="true" className="ml-0.5 text-[0.65rem] text-white/60">
                      ⓘ
                    </sup>
                  </span>
                )}
                {i < DEMO.ingredients.length - 1 && <span className="ml-1 text-white/40">·</span>}
              </li>
            ))}
          </ul>
          <motion.div
            id="ingredient-tip"
            initial={false}
            animate={{ height: openTip ? "auto" : 0, opacity: openTip ? 1 : 0 }}
            transition={{ duration: 0.6, ease: EASE_SILK }}
            className="overflow-hidden"
          >
            <div className="relative mt-6 flex items-center gap-4 rounded-[1.1rem] border border-app-deep bg-[rgba(12,22,48,0.9)] p-4">
              <img src={f.image} alt={f.name} width={64} height={64} loading="lazy" className="size-16 shrink-0 rounded-xl" />
              <div>
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">{f.name}</p>
                <p className="mt-1 leading-snug">{f.text}</p>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Taste profile */}
        <motion.div
          className="rounded-[1.75rem] border-[1.5px] border-line bg-void-2 p-6 text-[#E8ECF4] md:p-8 lg:col-span-4"
          variants={fadeUp}
          custom={1}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <p className="mb-6 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">Taste Profile</p>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-6">
            {DEMO.tasteProfile.map(([label, level], i) => (
              <div key={label}>
                <dt className="mb-2 text-[0.95rem] text-app">{label}</dt>
                <dd className="grid grid-cols-3 gap-1">
                  <span className="sr-only">{`${level} out of 3`}</span>
                  {[0, 1, 2].map((n) => (
                    <motion.span
                      key={n}
                      aria-hidden="true"
                      className="h-2.5 rounded-[3px] bg-[rgba(91,147,255,0.14)]"
                      initial={false}
                      whileInView={n < level ? { backgroundColor: "#3B7BFF", boxShadow: "0 0 10px rgba(59,123,255,0.35)" } : undefined}
                      viewport={{ once: true, amount: 1 }}
                      transition={{ duration: 0.5, delay: 0.2 + i * 0.06 + n * 0.12 }}
                    />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </div>
    </div>
  );
}

/* ── Section ───────────────────────────────────────────────────────── */

/** 04 · The Product. The cube becomes a clear block of ice holding the app screen; the app keeps its own blue interface. */
export function Product() {
  return (
    <section id="the-product" aria-labelledby="the-product-title" className="relative isolate bg-void pb-[clamp(3.5rem,11vw,10rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="04" title="The Product" id="the-product-title" />

        {/* Masthead */}
        <div className="mt-8 flex flex-col gap-6 border-b-[1.5px] border-line pb-8 md:mt-12 md:flex-row md:items-end md:justify-between md:gap-8 md:pb-10">
          <div>
            <Logo tone="gold" className="h-10 md:h-14" />
            <p className="lead mt-5 font-[600]">{PRODUCT.tagline}</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {PRODUCT.pillars.map((p) => (
              <li key={p} className="pill border-ice/35 text-ice">
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 grid gap-5 md:mt-20 md:gap-8 lg:grid-cols-12 lg:items-end">
          <Rise as="h3" className="display-lg lg:col-span-8" parts={[PRODUCT.title, " ", { text: PRODUCT.titleAccent, className: "text-gold" }]} />
          <motion.p className="lead text-frost lg:col-span-4" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            {PRODUCT.lede}
          </motion.p>
        </div>

        <CalloutStage />

        <div className="mt-12 md:mt-28">
          <Trio items={PRODUCT.values} label={`${PRODUCT.title} ${PRODUCT.titleAccent}`} />
        </div>
        <Signoff />

        <DiscoveryWays />
        <GoDeeper />

        <div className="mt-16 md:mt-40">
          <BlockTitle title={PRODUCT.operate.title} lede={PRODUCT.operate.lede} />
          <div className="mt-8 md:mt-16">
            <Trio items={PRODUCT.operate.items} label={PRODUCT.operate.title} />
          </div>
        </div>
        <Signoff />
      </div>
    </section>
  );
}
