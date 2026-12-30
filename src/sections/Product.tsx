import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { BottleWine, ChevronLeft, Info, LibraryBig, MessagesSquare, MoonStar, Star, Zap, type LucideIcon } from "lucide-react";
import { DEMO, GAINS, PRODUCT } from "../content/site";
import { VIEWPORT, fadeUp } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";
import { AppChips, AppMark, AppTabs } from "../components/product/AppUI";
import { CalloutStage } from "../components/product/CalloutStage";

const ICONS: Record<string, LucideIcon> = {
  conversations: MessagesSquare,
  library: LibraryBig,
  overnight: MoonStar,
  current: Zap,
  promotion: Star,
  yield: BottleWine,
};

const PANEL = "panel p-5 md:p-6";

/** Fades up as it comes into view. */
function Reveal({ children, className, i = 0 }: { children: ReactNode; className?: string; i?: number }) {
  return (
    <motion.div className={className} variants={fadeUp} custom={i} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>
      {children}
    </motion.div>
  );
}

/** A finding on a card, set with its figure large. `wide`: alone in its row, so it is centred. */
function Proof({ figure, text, wide = false }: { figure: string; text: string; wide?: boolean }) {
  return (
    <p className={`panel flex h-full flex-col gap-x-8 gap-y-3 p-6 sm:flex-row sm:items-center md:p-9 ${wide ? "lg:justify-center lg:gap-x-12 lg:py-11" : ""}`}>
      <span className="font-display text-[clamp(4rem,7vw,7rem)] font-[800] leading-[0.9] text-gold">{figure}</span>{" "}
      <span className={wide ? "lead max-w-[34ch] lg:text-[1.6rem] lg:leading-[1.35]" : "lead max-w-[26ch]"}>{text}</span>
    </p>
  );
}

/* ── Three ways: the app's screens ─────────────────────────────────── */

function ExplorePreview(_: { live: boolean }) {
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

const PREVIEW = { explore: ExplorePreview, tune: TunePreview, ask: AskPreview };

function WayCard({ way, live }: { way: (typeof PRODUCT.ways)[number]; live: boolean }) {
  const Preview = PREVIEW[way.key];
  return (
    <article className={`group flex h-full flex-col gap-5 transition-[border-color] duration-500 ease-[var(--ease-silk)] hover:border-gold/40 ${PANEL}`}>
      <div aria-hidden="true" className="relative flex min-h-[13.5rem] flex-col overflow-hidden rounded-[1.35rem] bg-[#07090d] p-4 text-[#E8ECF4] ring-1 ring-white/10">
        {way.key === "ask" && (
          <img src={DEMO.photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover blur-[10px] brightness-[0.32]" />
        )}
        <div className="relative flex flex-1 flex-col">
          <Preview live={live} />
        </div>
      </div>
      <div className="px-1 pb-1">
        <h4 className="display-sm">{way.title}</h4>
        <p className="mt-1.5 font-[600] text-gold">{way.sub}.</p>
        <p className="mt-3 text-fog">{way.line}</p>
      </div>
    </article>
  );
}

function Ingredients() {
  const [openTip, setOpenTip] = useState(true);
  const reduce = useReducedMotion();
  const f = DEMO.featuredIngredient;
  return (
    <div className={`h-full text-[#E8ECF4] ${PANEL}`}>
      <h4 className="text-[1.5rem] font-[700] leading-tight tracking-[-0.02em] text-white">{DEMO.name}</h4>
      <p className="mt-1 text-white/80">{DEMO.description}</p>
      <p className="mb-3 mt-6 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">Ingredients</p>
      <ul className="flex flex-wrap gap-x-1 gap-y-1 leading-relaxed">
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
              name
            )}
            {i < DEMO.ingredients.length - 1 && <span className="ml-1 text-white/40">·</span>}
          </li>
        ))}
      </ul>
      <motion.div
        id="ingredient-tip"
        initial={false}
        animate={{ height: openTip ? "auto" : 0, opacity: openTip ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : 0.5 }}
        className="overflow-hidden"
      >
        <div className="mt-6 flex items-center gap-4 rounded-[1.1rem] border border-app-deep bg-[rgba(12,22,48,0.9)] p-4">
          <img src={f.image} alt="" width={64} height={64} loading="lazy" className="size-16 shrink-0 rounded-xl" />
          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">{f.name}</p>
            <p className="mt-1 text-[0.96875rem] leading-snug">{f.text}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function TasteProfile() {
  return (
    <div className={`h-full text-[#E8ECF4] ${PANEL}`}>
      <h4 className="mb-6 font-sans text-[0.7rem] font-bold uppercase tracking-[0.14em] text-app">Taste Profile</h4>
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
    </div>
  );
}

/**
 * Explore, Tune and Ask in one row. Under Explore, the detail behind a drink
 * (its ingredients, then its taste); under Ask, what sets it apart. In reading
 * order (and stacked) the detail follows Explore directly.
 */
function Ways() {
  const grid = useRef<HTMLDivElement>(null);
  const live = useInView(grid, { amount: 0.2 });
  const [explore, tune, ask] = PRODUCT.ways;
  return (
    <div ref={grid} className="mt-8 grid grid-cols-1 gap-4 md:mt-14 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      <Reveal className="relative lg:col-start-1 lg:row-start-1">
        <WayCard way={explore} live={live} />
        {/* Ties the card to the detail under it */}
        <span aria-hidden="true" className="absolute left-10 top-full hidden h-5 w-0.5 bg-gold/60 lg:block" />
      </Reveal>
      <Reveal className="lg:col-start-1 lg:row-start-2">
        <Ingredients />
      </Reveal>
      <Reveal className="lg:col-start-2 lg:row-start-2" i={1}>
        <TasteProfile />
      </Reveal>
      <Reveal className="lg:col-start-2 lg:row-start-1" i={1}>
        <WayCard way={tune} live={live} />
      </Reveal>
      <Reveal className="lg:col-start-3 lg:row-start-1" i={2}>
        <WayCard way={ask} live={live} />
      </Reveal>
      <Reveal className="md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-2" i={2}>
        <p className="panel display-sm flex h-full flex-col justify-center gap-3 p-6 leading-[1.12] md:p-8 xl:text-[2.4rem]">
          <span className="text-fog">{GAINS.chatbot[0]}</span> <span className="text-gold">{GAINS.chatbot[1]}</span>
        </p>
      </Reveal>
    </div>
  );
}

/* ── Section ───────────────────────────────────────────────────────── */

/**
 * 03 · What Your Bar Gains. First the guest's side: the phone, with its
 * features called out, beside the headline, and the three ways to find a drink.
 * Then the bar's: six benefits, and what they are worth. On the plain page, so
 * the pour in Our Story stays special. The app keeps its own blue interface.
 */
export function Product() {
  const { discover, team, example } = GAINS;
  return (
    <section id="the-product" aria-labelledby="the-product-title" className="relative isolate pb-[clamp(3.5rem,11vw,10rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="03" title={GAINS.title} id="the-product-title" />

        {/* The phone, beside the headline */}
        <div className="mt-10 grid grid-cols-1 gap-12 md:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-8">
          <Reveal className="lg:pt-6">
            <h3 className="display-md">
              {discover.headline[0]} <span className="text-gold">{discover.headline[1]}</span>
            </h3>
            <p className="lead mt-6 max-w-[34ch] text-fog md:mt-8">
              <span className="font-[650] text-bone">{discover.hook}</span> {discover.text}
            </p>
          </Reveal>
          <CalloutStage />
        </div>

        {/* Three ways */}
        <div className="mt-20 md:mt-32">
          <Reveal>
            <h3 className="display-md">
              {GAINS.waysTitle[0]} <span className="text-gold">{GAINS.waysTitle[1]}</span>
            </h3>
          </Reveal>
          <Ways />
          <Reveal className="mt-4 lg:mt-5">
            <Proof {...GAINS.guestProof} wide />
          </Reveal>
        </div>

        {/* For the bar. The ice cube stands to the right of the heading. */}
        <div className="mt-28 md:mt-52 lg:mt-40">
          <motion.div className="lg:max-w-[62%]" variants={fadeUp} initial="hidden" whileInView="show" viewport={VIEWPORT}>
            <h3 id="team-title" className="display-md">
              {team.headline[0]} <span className="text-gold">{team.headline[1]}</span>
            </h3>
            <p className="lead mt-6 max-w-[46ch] text-fog">{team.text}</p>
          </motion.div>
          <ul className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {team.benefits.map((b, i) => {
              const Icon = ICONS[b.icon];
              return (
                <motion.li
                  key={b.icon}
                  className="panel p-6 transition-[border-color] duration-500 hover:border-gold/40 md:p-8"
                  variants={fadeUp}
                  custom={i % 3}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.3 }}
                >
                  <span className="icon-tile">
                    <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
                  </span>
                  <h4 className="display-sm mt-6">{b.title}</h4>
                  <p className="mt-3 max-w-[40ch] text-[1.0625rem] leading-relaxed text-fog">{b.line}</p>
                </motion.li>
              );
            })}
          </ul>
          <Reveal className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
            <Proof {...GAINS.barProof} />
            <div className="panel p-6 md:p-9">
              <p className="pill h-8 border-gold/40 px-3.5 text-[0.8125rem] text-gold">{example.label}</p>
              <p className="lead mt-4 max-w-[44ch] text-fog">
                {example.text} <strong className="font-[700] text-bone">{example.figure}</strong> {example.after}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
