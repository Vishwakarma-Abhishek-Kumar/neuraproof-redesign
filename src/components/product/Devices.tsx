import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { DEMO, ROOM } from "../../content/site";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { AppScreen } from "./AppUI";
import { CocktailSplit, WhiskySplit } from "./SplitScreens";

/** The scene is drawn at this width (px), each device this far from its left, and scaled to the space it has. */
const SCENE = { w: 1380, phone: 24, tablet: 380, kiosk: 948 };
const HEIGHT = 866;
/** The table, from its back edge to the foot of its front one. */
const TABLE = 170;

/** An app screen at `w` by `h`, drawn `k` times its size. */
function Screen({ w, h, k, radius, children }: { w: number; h: number; k: number; radius: number; children: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-[#14100c]" style={{ width: w * k, height: h * k, borderRadius: radius }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${k})` }}>
        {children}
      </div>
    </div>
  );
}

const SHELL = "bg-void-2 shadow-[0_0_0_1.5px_rgb(239_232_221/0.2)]";

/** One device on the table, its foot `up` from the scene's bottom, with its shadow and its reflection in the varnish. */
function Standing({ left, up, z, children }: { left: number; up: number; z: number; children: ReactNode }) {
  return (
    <div className="absolute" style={{ left, bottom: up, zIndex: z }}>
      <div className="absolute inset-x-0 top-full h-[78px] overflow-hidden opacity-30 [mask-image:linear-gradient(#000,transparent)]">
        <div className="-scale-y-100 blur-[2px]">{children}</div>
      </div>
      <div className="absolute -inset-x-[7%] -bottom-[17px] h-[36px] rounded-[50%] bg-black/75 blur-[11px]" />
      <div className="absolute -bottom-[4px] inset-x-[5%] h-[9px] rounded-[50%] bg-black/90 blur-[3px]" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The low metal dock that holds the phone or the tablet upright. */
function Dock({ w }: { w: number }) {
  return (
    <div
      className="relative mx-auto -mt-[12px] h-[24px] rounded-[7px_7px_4px_4px] bg-[linear-gradient(90deg,#15110e,#4a4038_50%,#15110e)] shadow-[inset_0_1.5px_0_rgb(255_225_185/0.35)]"
      style={{ width: w }}
    />
  );
}

function Phone() {
  return (
    <>
      <div className={`rounded-[42px] p-[9px] ${SHELL}`}>
        <Screen w={290} h={654} k={0.85} radius={33}>
          <AppScreen fill />
        </Screen>
      </div>
      <Dock w={150} />
    </>
  );
}

function Tablet() {
  return (
    <>
      <div className={`rounded-[34px] p-[14px] ${SHELL}`}>
        <Screen w={560} h={852} k={0.8} radius={20}>
          <CocktailSplit />
        </Screen>
      </div>
      <Dock w={250} />
    </>
  );
}

function Kiosk() {
  return (
    <>
      <div className={`relative rounded-[26px] px-[16px] pb-[42px] pt-[42px] ${SHELL}`}>
        <span className="absolute left-1/2 top-[18px] size-[7px] -translate-x-1/2 rounded-full bg-bone/25" />
        <Screen w={560} h={882} k={0.68} radius={10}>
          <WhiskySplit />
        </Screen>
      </div>
      {/* Its stand */}
      <div className="mx-auto h-[60px] w-[76px] bg-[linear-gradient(90deg,#0b0908,#2a2521_45%,#0b0908)]" />
      <div className="mx-auto h-[14px] w-[250px] rounded-t-[8px] bg-[linear-gradient(90deg,#14110f,#37312b_50%,#14110f)]" />
    </>
  );
}

/** Each device: its size as drawn (px), how far up the table it stands, its caption on phones, and what it shows. */
const DEVICES = [
  { key: "phone", View: Phone, w: 265, h: 586, up: 80, caption: ROOM.captions[0], alt: `the ${DEMO.name} cocktail` },
  { key: "tablet", View: Tablet, w: 476, h: 722, up: 90, caption: ROOM.captions[1], alt: `the ${DEMO.name} cocktail beside the guest’s wishlist` },
  { key: "kiosk", View: Kiosk, w: 413, h: 758, up: 102, caption: ROOM.captions[2], alt: "a list of whiskies to browse beside the guest’s wishlist" },
] as const;

function Table({ sizes }: { sizes: string }) {
  return (
    <img
      src="/images/bar-table-1840.webp"
      srcSet="/images/bar-table-920.webp 920w, /images/bar-table-1840.webp 1840w"
      sizes={sizes}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-x-0 bottom-0 w-full max-w-none object-cover"
      style={{ height: TABLE }}
    />
  );
}

/** A little bar light on the wall behind them. */
const GLOW = "absolute inset-0 bg-[radial-gradient(50%_65%_at_50%_82%,rgb(200_129_58/0.17),transparent_75%)]";

/**
 * The menu on a guest's phone, the bar's tablet and a kiosk. From an upright
 * tablet up they stand side by side on a bar table, one picture to assistive
 * tech; on phones they are shown one at a time, to swipe between.
 */
export function Devices() {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const oneByOne = useMediaQuery("(max-width: 743.98px)");

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return <div ref={host}>{width > 0 && (oneByOne ? <Swipe width={width} /> : <Scene width={width} />)}</div>;
}

function Scene({ width }: { width: number }) {
  const k = Math.min(1, width / SCENE.w);
  const scene: CSSProperties = { width: SCENE.w, height: HEIGHT, marginLeft: -SCENE.w / 2, transform: `scale(${k})` };
  return (
    <div role="img" aria-label={`The NeuraProof menu on three devices: ${DEVICES.map((d) => `a ${d.key} showing ${d.alt}`).join(", ")}`} className="relative overflow-x-clip" style={{ height: HEIGHT * k }}>
      <div className={GLOW} />
      <div aria-hidden="true" className="absolute bottom-0 left-1/2 origin-bottom" style={scene}>
        <Table sizes={`${Math.round(SCENE.w * k)}px`} />
        {DEVICES.map(({ key, View, up }, i) => (
          <Standing key={key} left={SCENE[key]} up={up} z={2 - i}>
            <View />
          </Standing>
        ))}
      </div>
    </div>
  );
}

/** How long each device stays before the next comes in (ms). */
const STAY = 3500;

/**
 * One device at a time, as wide as the screen allows, with its caption and a row
 * of dots. While on screen it moves on by itself, round and round, until the
 * guest takes over: a swipe, a tap or a dot stops it for good. A finger only
 * scrolling the page past it just holds it. Reduced motion: it never starts.
 */
function Swipe({ width }: { width: number }) {
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  // A little room over the tallest, so its top edge is not cut off.
  const tallest = Math.max(...DEVICES.map((d) => (d.h + d.up) * fit(d, width))) + 16;
  const reduce = useReducedMotion();
  const seen = useInView(row, { amount: 0.5 });
  const [held, setHeld] = useState(false);
  const [taken, setTaken] = useState(false);
  const touchedAt = useRef(0);
  const show = (i: number) => row.current?.scrollTo({ left: i * width, behavior: reduce ? "auto" : "smooth" });

  useEffect(() => {
    if (!seen || held || taken || reduce) return;
    const id = setTimeout(() => row.current?.scrollTo({ left: ((at + 1) % DEVICES.length) * width, behavior: "smooth" }), STAY);
    return () => clearTimeout(id);
  }, [at, seen, held, taken, reduce, width]);

  const letGo = () => {
    setHeld(false);
    if (Math.abs((row.current?.scrollLeft ?? 0) - touchedAt.current) > 8) setTaken(true);
  };
  return (
    <div role="group" aria-roledescription="carousel" aria-label="The menu on a phone, a tablet and a kiosk">
      <ul
        ref={row}
        tabIndex={0}
        onTouchStart={() => {
          touchedAt.current = row.current?.scrollLeft ?? 0;
          setHeld(true);
        }}
        onTouchEnd={letGo}
        onTouchCancel={letGo}
        onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && setTaken(true)}
        onFocus={() => setTaken(true)}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / width))}
        className="flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-[1.25rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {DEVICES.map(({ key, View, w, h, up, caption, alt }) => {
          const k = fit({ w, h, up }, width);
          return (
            <li key={key} className="relative w-full shrink-0 snap-center snap-always">
              <div role="img" aria-label={`${caption}: the NeuraProof menu showing ${alt}`} className="relative overflow-hidden" style={{ height: tallest }}>
                <div className={GLOW} />
                <div aria-hidden="true" className="absolute bottom-0 left-1/2 origin-bottom" style={{ width: width / k, height: tallest / k, marginLeft: -width / k / 2, transform: `scale(${k})` }}>
                  <Table sizes={`${Math.round(width)}px`} />
                  <Standing left={(width / k - w) / 2} up={up} z={1}>
                    <View />
                  </Standing>
                </div>
              </div>
              <p className="mt-3 text-center font-[600] text-bone">{caption}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-1 flex justify-center">
        {DEVICES.map((d, i) => (
          <button key={d.key} type="button" onClick={() => (setTaken(true), show(i))} aria-label={`Show: ${d.caption}`} aria-current={at === i ? "true" : undefined} className="flex size-11 items-center justify-center">
            <span className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${at === i ? "w-5 bg-gold" : "w-2 bg-bone/30"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** How far a device is scaled on a phone `width` wide: to fill it, but short enough that its caption and the dots are on screen too. */
const fit = (d: { w: number; h: number; up: number }, width: number) => Math.min(1.1, (width - 20) / d.w, 620 / (d.h + d.up));
