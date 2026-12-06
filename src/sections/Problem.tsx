import { useEffect, useRef, useState } from "react";
import { motion, useAnimate, useReducedMotion, useScroll, useMotionValueEvent } from "framer-motion";
import { PROBLEM } from "../content/site";
import { EASE_SILK } from "../lib/motion";
import { boxIn, glowCss, paintGlows, paintImage, type Glow } from "../lib/ice/paint";
import { repaintIce, useIce, useIceChapter } from "../lib/ice/client";
import { ChapterHead } from "../components/Chapter";
import { Picture } from "../components/Picture";
import { IceStill } from "../components/IceStill";
import { useIsDesktop } from "../hooks/useMediaQuery";

const GLOWS: Glow[] = [{ x: 0.74, y: 0.5, rgb: [120, 160, 190], alpha: 0.1, stop: 0.42 }];
const BEATS = PROBLEM.beats.length;
// Ingredient names from the live product demo: the "unfamiliar ingredients" a guest meets.
const FLOATING = [
  { w: "Yellow Chartreuse", cls: "left-[6%] top-[18%] -rotate-6" },
  { w: "Amaro", cls: "right-[10%] top-[14%] rotate-3" },
  { w: "Beet Shrub", cls: "right-[4%] top-[52%] rotate-6" },
  { w: "Tarragon-Green Apple", cls: "left-[2%] top-[64%] -rotate-3" },
  { w: "Mezcal", cls: "left-[24%] bottom-[10%] rotate-2" },
  { w: "Aperol", cls: "right-[18%] bottom-[14%] -rotate-6" },
];
/** Beats during which the guest is looking at the menu. */
const MENU_FROM = 2;
const MENU_TO = 5;

const CRACKS = ["intact", "cracked", "split"] as const;

/**
 * No live cube (phones, touch screens): stills of the cube over the menu,
 * intact, cracked, then split, with a jolt and a flash each time it breaks.
 */
function CrackStill({ stage, reduce }: { stage: number; reduce: boolean }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const seen = useRef(stage);
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    const broke = stage > seen.current;
    seen.current = stage;
    if (!broke || reduce) return;
    setFlash((n) => n + 1);
    void animate(scope.current, { x: [0, -9, 8, -5, 3, 0], rotate: [0, -3, 2.5, -1, 0] }, { duration: 0.5, ease: "easeOut" });
  }, [stage, reduce, animate, scope]);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10 aspect-square w-[min(40%,11.5rem)] -translate-x-1/2 -translate-y-1/2 sm:w-[min(44%,15rem)] lg:w-[min(48%,17rem)]">
      <div className="absolute inset-[-35%] rounded-full bg-[radial-gradient(closest-side,rgba(191,230,242,0.2),transparent)] lg:bg-[radial-gradient(closest-side,rgba(191,230,242,0.14),transparent)]" />
      <div ref={scope} className="absolute inset-0">
        {CRACKS.map((n, i) => (
          <IceStill key={n} name={n} sizes="min(40vw, 17rem)" style={{ opacity: i === stage ? 1 : 0, transition: reduce ? "none" : "opacity 0.3s ease-out" }} />
        ))}
      </div>
      {flash > 0 && (
        <motion.span
          key={flash}
          className="absolute inset-[-20%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.42),transparent)]"
          initial={{ scale: 0.5, opacity: 1 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      )}
    </div>
  );
}

/**
 * 02 · Where Things Break. A pinned chapter: the story is told beat by beat on
 * the left, and on the right the cube cracks a little more with each beat, over
 * the menu the guest is struggling with, until "That is a missed moment." splits
 * it in two.
 */
export function Problem() {
  const reduce = !!useReducedMotion();
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cubeBox = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const ice = useIce();
  const [beat, setBeat] = useState(0);
  const beatRef = useRef(0);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });

  // Without the live cube: on a pinned wide screen it breaks with the beats; on a
  // phone, as the menu photo comes up the screen (cracked near the bottom, split by the middle).
  const desktop = useIsDesktop();
  const block = useRef<HTMLDivElement>(null);
  const { scrollYProgress: blockP } = useScroll({ target: block, offset: ["start end", "end start"] });
  const [phoneCrack, setPhoneCrack] = useState(0);
  useMotionValueEvent(blockP, "change", (p) => setPhoneCrack(p < 0.3 ? 0 : p < 0.48 ? 1 : 2));
  const crack = desktop ? (beat < 3 ? 0 : beat < BEATS - 1 ? 1 : 2) : phoneCrack;

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const b = Math.min(BEATS - 1, Math.floor(p * BEATS * 0.999));
    if (b !== beatRef.current) {
      beatRef.current = b;
      setBeat(b);
    }
  });

  const menuOn = beat >= MENU_FROM && beat <= MENU_TO;
  useEffect(() => repaintIce("problem", 900), [menuOn]);

  useIceChapter(ice, () => {
    const el = stage.current;
    const tr = track.current;
    if (!el || !tr) return null;
    return {
      id: "problem",
      stage: el,
      track: tr,
      interactive: true,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        paintImage(ctx, el, photo.current?.querySelector("img"));
      },
      frame: (cube, f) => {
        const box = boxIn(el, cubeBox.current);
        if (!box) return;
        cube.x = box.cx;
        cube.y = box.cy;
        cube.size = Math.min(box.w, box.h) * 0.62;
        const b = beatRef.current;
        // Pristine at "Bars have never been better", a crack per beat, split at the last one.
        cube.crack = Math.min(1, b / (BEATS - 1.5));
        cube.split = b === BEATS - 1 ? 1 : 0;
        cube.ease = 3.2;
        cube.spin = b === BEATS - 1 ? 0.15 : 0.45;
        if (f.reduce) cube.ease = 100;
      },
    };
  });

  return (
    <section ref={track} id="where-things-break" aria-labelledby="problem-title" className="relative bg-void text-bone lg:h-[640svh]">
      <div ref={stage} className="relative lg:sticky lg:top-0 lg:h-[100svh] lg:overflow-hidden" style={{ backgroundImage: glowCss(GLOWS) }}>
        <div className="container-page relative grid h-full gap-8 py-[clamp(3.5rem,10vw,8rem)] md:gap-12 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-0">
          {/* The story */}
          <div className="relative z-20 lg:col-span-5">
            <ChapterHead n="02" title={PROBLEM.title} id="problem-title" />
            <ol className="mt-7 space-y-4 md:mt-10 md:space-y-5 lg:mt-12 lg:space-y-[clamp(0.5rem,1.4vh,1.1rem)]">
              {PROBLEM.beats.map((b, i) => {
                const now = i === beat;
                const past = i < beat;
                const missed = b.text === "That is a missed moment.";
                return (
                  <li
                    key={b.text}
                    aria-current={now ? "step" : undefined}
                    className={`transition-[opacity,color] duration-700 ${now ? "opacity-100" : past ? "lg:opacity-40" : "lg:opacity-20"}`}
                  >
                    {missed ? (
                      <p className="font-display text-[clamp(2.4rem,3.8vw,4.2rem)] font-[850] leading-[0.92]">
                        That is a <span className="text-ice">missed moment.</span>
                      </p>
                    ) : b.emphasis ? (
                      <p className="font-display text-[clamp(1.9rem,2.7vw,3rem)] font-[780] leading-[0.95]">{b.text}</p>
                    ) : (
                      <p className="max-w-md text-[1.0625rem] leading-relaxed text-frost lg:text-[clamp(0.98rem,1.1vw,1.1rem)]">{b.text}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* The guest's menu, and the cube cracking in front of it */}
          <div ref={block} className="relative h-[21rem] sm:h-[32rem] lg:col-span-7 lg:h-[78svh]">
            <div
              ref={photo}
              className={`absolute inset-y-[4%] inset-x-0 overflow-hidden rounded-[1.25rem] sm:inset-[6%] sm:rounded-[1.5rem] transition-opacity duration-700 ${menuOn || !ice ? "opacity-100" : "opacity-0"}`}
            >
              <Picture
                name="problem-menu"
                alt=""
                sizes="(min-width: 1024px) 50vw, 92vw"
                className="block h-full w-full"
                imgClassName="h-full w-full object-cover brightness-[0.72] saturate-[0.8] lg:brightness-[0.55] lg:saturate-[0.7]"
              />
            </div>
            <div ref={cubeBox} aria-hidden="true" className="absolute inset-0" />
            {!ice && <CrackStill stage={crack} reduce={reduce} />}
            {FLOATING.map((f, i) => (
              <motion.span
                key={f.w}
                aria-hidden="true"
                className={`absolute z-20 whitespace-nowrap rounded-full border border-ice/40 bg-void/70 px-3 py-1.5 text-[0.8125rem] font-[600] text-ice backdrop-blur-sm ${f.cls}`}
                initial={false}
                animate={beat === 3 || (reduce && beat >= 3 && beat <= 4) ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.8, y: 10 }}
                transition={{ duration: 0.6, ease: EASE_SILK, delay: beat === 3 ? i * 0.07 : 0 }}
              >
                {f.w}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
