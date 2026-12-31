import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUp, BottleWine, ChevronLeft, Info, LibraryBig, MessagesSquare, MoonStar, Star, Zap, type LucideIcon } from "lucide-react";
import { DEMO, GAINS, PRODUCT } from "../content/site";
import { Fade } from "../components/Fade";
import { StatFigure, StatText } from "../components/Stat";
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

/* ── Three ways: the app's screens ─────────────────────────────────── */

/** The app's Tune screen, whole: every group, with one choice lit in each. It steps through a few settings while in view. */
function TunePreview({ live }: { live: boolean }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const { title, groups, picks, hint } = DEMO.tune;
  useEffect(() => {
    if (!live || reduce) return;
    const id = setInterval(() => setStep((s) => (s + 1) % picks.length), 2800);
    return () => clearInterval(id);
  }, [live, reduce, picks.length]);
  const pick = picks[step];

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-start gap-2">
        <ChevronLeft className="mt-1 size-5 shrink-0" />
        <p className="font-[Playfair_Display,Georgia,Cambria,serif] text-[1.3rem] leading-[1.15] text-white">{title}</p>
      </div>
      <p className="mt-4 rounded-xl border border-[#4a3d28] bg-[#1d1914] px-3.5 py-2.5 text-[0.78rem] leading-snug text-white/70">
        <span className="font-semibold text-white">Current: </span>
        {pick.slice(0, 3).join(" + ")}
      </p>
      <div className="flex flex-1 flex-col justify-evenly">
        {groups.map((g, gi) => (
          <div key={g.label} className="mt-4">
            <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#d9b06a]">{g.label}</p>
            <div className={`grid gap-1.5 ${g.options.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
              {g.options.map((o) => (
                <span
                  key={o}
                  className={`flex min-h-9 items-center justify-center rounded-xl border px-1 py-1.5 text-center text-[0.75rem] font-medium leading-tight transition-colors duration-500 ${
                    o === pick[gi] ? "border-[#e6b565] bg-[#e6b565] text-[#14100c]" : "border-[#4a3d28] text-[#f3ece1]"
                  }`}
                >
                  {o}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <span className="text-[0.85rem] font-medium">Reset</span>
        <span className="text-center text-[0.65rem] leading-tight text-white/60">
          {hint[0]}
          <br />
          {hint[1]}
        </span>
        <span className="rounded-full bg-[#e6b565] px-4 py-2 text-[0.85rem] font-semibold text-[#14100c]">Done</span>
      </div>
    </div>
  );
}

/** The app's Ask screen: its suggestions over the drink's photo, and the box, where a guest's question types itself. */
function AskPreview({ live }: { live: boolean }) {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const { title, hint, prompts, placeholder, query } = DEMO.ask;
  useEffect(() => {
    if (!live || reduce) return;
    setTyped(0);
    let i = 0;
    let id = 0;
    // The empty box first, long enough to read it.
    const wait = window.setTimeout(() => {
      id = window.setInterval(() => {
        i += 1;
        setTyped(i);
        if (i >= query.length) clearInterval(id);
      }, 45);
    }, 1600);
    return () => {
      clearTimeout(wait);
      clearInterval(id);
    };
  }, [live, reduce, query.length]);

  return (
    <div className="relative flex flex-1 flex-col">
      <div className="relative">
        <ChevronLeft className="absolute left-0 top-1 size-5" />
        <p className="px-6 text-center font-[Playfair_Display,Georgia,Cambria,serif] text-[1.45rem] leading-[1.15] text-[#f3ece1]">
          {title[0]}
          <br />
          {title[1]}
        </p>
      </div>
      <div className="my-auto py-8">
        <p className="mb-2.5 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#b3a792]">{hint}</p>
        <div className="flex flex-col gap-2">
          {prompts.map((p) => (
            <span key={p} className="rounded-2xl border border-[#4a3d28] bg-[#1d1914]/90 px-3.5 py-2.5 text-[0.82rem] leading-snug text-[#f3ece1]">
              {p}
            </span>
          ))}
        </div>
      </div>
      <div className="flex min-h-[7.5rem] flex-col justify-between rounded-2xl border border-[#c9a35c] bg-[#352c25] p-3.5 text-[0.82rem] leading-snug">
        {typed === 0 ? (
          <span className="text-[#a99e90]">{placeholder}</span>
        ) : (
          <span className="text-[#f3ece1]">
            {query.slice(0, typed)}
            {typed < query.length && <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-gold" />}
          </span>
        )}
        <span className="flex size-9 items-center justify-center self-end rounded-full bg-[#e6b565] text-white">
          <ArrowUp className="size-5" strokeWidth={2.25} />
        </span>
      </div>
    </div>
  );
}

type Way = (typeof PRODUCT.ways)[number];
const way = (key: Way["key"]) => PRODUCT.ways.find((w) => w.key === key) as Way;

function WayText({ of }: { of: Way }) {
  return (
    <div className="px-1 pt-1">
      <h4 className="display-sm">{of.title}</h4>
      <p className="mt-1.5 font-[600] text-gold">{of.sub}.</p>
      <p className="card-text mt-3 max-w-[58ch]">{of.line}</p>
    </div>
  );
}

const SCREEN = "relative overflow-hidden rounded-[1.35rem] bg-[#14110e] font-[Poppins,sans-serif] text-[#f3ece1] ring-1 ring-white/10";
const LABEL = "font-[Poppins,sans-serif] text-[0.75rem] font-bold uppercase tracking-[0.05em] text-[#7ec4b6]";
const DETAIL = "text-[1.125rem] leading-[1.5] text-[#a99c89]";

/**
 * Explore: its words, then the app's detail screen for one drink, set as the app
 * sets it: a small photo in the corner, its taste, its ingredients, how it's made
 * and why. Upright tablets split it into two columns.
 */
function ExploreCard() {
  const [openTip, setOpenTip] = useState(false);
  const reduce = useReducedMotion();
  const f = DEMO.featuredIngredient;
  return (
    <article className={`flex h-full flex-col gap-5 ${PANEL}`}>
      <WayText of={way("explore")} />
      <Fade className="flex flex-1">
        <div className={`${SCREEN} flex w-full flex-1 flex-col justify-between gap-y-6 px-3 pb-6 tab:max-lg:grid tab:max-lg:grid-cols-2 tab:max-lg:gap-x-8`}>
          <img
            src={DEMO.photo}
            alt={`${DEMO.name} cocktail`}
            width={720}
            height={964}
            loading="lazy"
            decoding="async"
            className="absolute right-0 top-0 h-40 w-[34%] object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_35%),linear-gradient(#000_60%,transparent)] tab:max-lg:w-[17%]"
          />
          <div>
            <div className="relative flex min-h-40 items-start pt-6">
              <ChevronLeft aria-hidden="true" className="-ml-1 mt-1 size-5 shrink-0" />
              <div className="ml-2 w-[62%] tab:max-lg:w-auto">
                <h5 className="font-[Poppins,sans-serif] text-[1.4rem] font-bold leading-[1.2] text-white">{DEMO.name}</h5>
                <p className="mt-1.5 text-[1.125rem] leading-[1.4] text-[#a99c89]">{DEMO.description}</p>
              </div>
            </div>
            <TasteProfile />
          </div>
          <div className="contents tab:max-lg:flex tab:max-lg:flex-col tab:max-lg:gap-y-6 tab:max-lg:pt-44">
            <div>
              <h6 className={`${LABEL} mb-2`}>Ingredients</h6>
              <ul className={`flex flex-wrap gap-x-4 ${DETAIL}`}>
                {DEMO.ingredients.map((name) => (
                  <li key={name}>
                    {name === f.name ? (
                      <button type="button" aria-expanded={openTip} aria-controls="ingredient-tip" onClick={() => setOpenTip((o) => !o)} className="inline-flex items-start gap-1 rounded">
                        {name}
                        <Info aria-hidden="true" className="mt-0.5 size-3.5" />
                      </button>
                    ) : (
                      name
                    )}
                  </li>
                ))}
              </ul>
              <motion.div
                id="ingredient-tip"
                initial={false}
                animate={{ height: openTip ? "auto" : 0, opacity: openTip ? 1 : 0 }}
                transition={{ duration: reduce ? 0 : 0.5 }}
                className="overflow-hidden"
                aria-hidden={!openTip}
              >
                <div className="mt-4 flex items-center gap-3 rounded-[1rem] border border-[#4a3d28] bg-[#1d1914] p-3">
                  <img src={f.image} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-xl" />
                  <div>
                    <p className={LABEL}>{f.name}</p>
                    <p className="mt-1 text-[0.875rem] leading-snug">{f.text}</p>
                  </div>
                </div>
              </motion.div>
            </div>
            <div>
              <h6 className={`${LABEL} mb-2`}>How it’s made</h6>
              <p className={DETAIL}>{DEMO.howItsMade}</p>
            </div>
            <div>
              <h6 className={`${LABEL} mb-2`}>Why this drink</h6>
              <p className={DETAIL}>{DEMO.whyThisDrink}</p>
            </div>
          </div>
        </div>
      </Fade>
    </article>
  );
}

function TasteProfile() {
  return (
    <div className="mt-4">
      <h6 className={`${LABEL} mb-4`}>Taste Profile</h6>
      <dl className="grid grid-cols-2 gap-x-[30px] gap-y-[27px] px-2">
        {DEMO.tasteProfile.map(([label, level], i) => (
          <div key={label}>
            <dt className="mb-1 text-[0.875rem] leading-[1.5] text-[#7ec4b6]">{label}</dt>
            <dd className="grid grid-cols-3 gap-1">
              <span className="sr-only">{`${level} out of 3`}</span>
              {[0, 1, 2].map((n) => (
                <motion.span
                  key={n}
                  aria-hidden="true"
                  className="h-3 rounded-[2px] bg-[#3b2a17]"
                  initial={false}
                  whileInView={n < level ? { backgroundColor: "#d98a3c" } : undefined}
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
 * Three columns, five boxes: Explore, one long box with the detail behind a
 * drink; Ask, over what sets it apart; Tune, over what diners say. Words first,
 * then the picture. Upright tablets give Explore the full width, the rest in twos.
 */
function Ways() {
  const grid = useRef<HTMLDivElement>(null);
  const live = useInView(grid, { amount: 0.1 });
  return (
    <div ref={grid} className="mt-8 grid grid-cols-1 gap-4 md:mt-12 tab:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[1fr_auto] lg:gap-5">
      <div className="tab:max-lg:col-span-2 lg:row-span-2">
        <ExploreCard />
      </div>

      <article className={`flex flex-col gap-5 tab:max-lg:col-start-1 tab:max-lg:row-start-2 lg:col-start-2 lg:row-start-1 ${PANEL}`}>
        <WayText of={way("ask")} />
        <Fade className="flex flex-1">
          <div aria-hidden="true" className={`${SCREEN} flex min-h-[29rem] flex-1 flex-col p-4`}>
            <img src={DEMO.photo} alt="" loading="lazy" className="absolute -right-[12%] top-0 h-[70%] w-[85%] object-cover opacity-45 [mask-image:linear-gradient(to_right,transparent,#000_45%),linear-gradient(#000_45%,transparent)] [mask-composite:intersect]" />
            <AskPreview live={live} />
          </div>
        </Fade>
      </article>
      <p className="panel display-sm flex flex-col justify-center gap-3 p-6 leading-[1.12] tab:max-lg:col-start-1 tab:max-lg:row-start-3 md:p-8 lg:col-start-2 lg:row-start-2">
        <span className="text-fog">{GAINS.chatbot[0]}</span> <span className="text-gold">{GAINS.chatbot[1]}</span>
      </p>

      <article className={`flex flex-col gap-5 tab:max-lg:col-start-2 tab:max-lg:row-start-2 lg:col-start-3 lg:row-start-1 ${PANEL}`}>
        <WayText of={way("tune")} />
        <Fade className="flex flex-1">
          <div aria-hidden="true" className={`${SCREEN} flex flex-1 flex-col p-4`}>
            <TunePreview live={live} />
          </div>
        </Fade>
      </article>
      <div className="panel flex flex-col justify-center p-6 tab:max-lg:col-start-2 tab:max-lg:row-start-3 md:p-8 lg:col-start-3 lg:row-start-2">
        <StatFigure>{GAINS.guestProof.figure}</StatFigure>
        <StatText stat={GAINS.guestProof} className="mt-4" />
      </div>
    </div>
  );
}

/* ── Section ───────────────────────────────────────────────────────── */

/**
 * The Mix, after its opening. First the guest's side: the phone, with its
 * features called out, beside the headline, and the three ways to find a drink.
 * Then the bar's: six benefits, and what they are worth. On the plain page, so
 * the pour above stays special. The app's screens keep their own colours: these three are its newer, warm black theme.
 */
export function Product() {
  const { discover, team, example } = GAINS;
  return (
    <div className="container-page pb-[clamp(3rem,7.5vw,6.5rem)] pt-[clamp(3rem,8vw,7rem)]">
      {/* The phone, beside the headline */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-8">
        <div className="lg:pt-6">
          <h3 className="display-md">
            {discover.headline[0]} <span className="text-gold">{discover.headline[1]}</span>
          </h3>
          <p className="lead mt-6 max-w-[34ch] text-mist md:mt-8">
            <span className="font-[650] text-bone">{discover.hook}</span> {discover.text}
          </p>
        </div>
        <CalloutStage />
      </div>

      {/* Three ways */}
      <div className="mt-20 md:mt-28">
        <h3 className="display-md">
          {GAINS.waysTitle[0]} <span className="text-gold">{GAINS.waysTitle[1]}</span>
        </h3>
        <Ways />
      </div>

      {/* For the bar. The ice cube stands to the right of the heading. */}
      <div className="mt-28 md:mt-44 lg:mt-40">
        <div className="lg:max-w-[62%]">
          <h3 id="team-title" className="display-md">
            {team.headline[0]} <span className="text-gold">{team.headline[1]}</span>
          </h3>
          <p className="lead mt-6 max-w-[46ch] text-mist">{team.text}</p>
        </div>
        <ul className="mt-10 grid gap-4 md:mt-14 tab:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {team.benefits.map((b) => {
            const Icon = ICONS[b.icon];
            return (
              <li key={b.icon} className="panel p-6 transition-[border-color] duration-500 hover:border-gold/40 md:p-8">
                <span className="icon-tile">
                  <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
                </span>
                <h4 className="display-sm mt-6">{b.title}</h4>
                <p className="card-text mt-3 max-w-[40ch]">{b.line}</p>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
          <div className="panel flex flex-col justify-center gap-x-8 gap-y-4 p-6 tab:flex-row tab:items-center tab:justify-start md:p-9">
            <StatFigure>{GAINS.barProof.figure}</StatFigure>
            <StatText stat={GAINS.barProof} className="max-w-[36ch]" />
          </div>
          <div className="panel p-6 md:p-9">
            <h4 className="display-sm">{example.title}</h4>
            <p className="card-text mt-4 max-w-[54ch]">
              {example.text} <strong className="font-[700] text-gold">{example.figure}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
