/**
 * The ride: a night at The Night Shelf, in one unbroken shot. It plays by
 * itself like a film; scrolling takes the wheel (forwards or backwards) and the
 * drift resumes when you let go. The page's scroll position is the film's
 * position, so links, the keyboard and the scrollbar all just work.
 *
 * The 3D engine (three.js) loads on its own after the page shell. Until it is
 * ready the loader stays up; if WebGL is not available, the section collapses to
 * a still title card and the rest of the page carries the story.
 */
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowDown, Pause, Play, RotateCcw, VolumeX } from "lucide-react";
import { DEMO, HERO, PRODUCT } from "../content/site";
import { finishLoading, setLoadProgress } from "../lib/loader";
import { createResolution, isLite } from "../lib/gpu";
import { settleScroll, syncScroll } from "../lib/smooth";
import { goTo } from "../components/Navbar";
import { SayHelloButton } from "../components/SayHelloButton";
import { createAutopilot, type Autopilot } from "./autopilot";
import { ASK, BEATS, CHAPTERS, CUES, LENGTH, type Cue, type Part } from "./script";
import type { Engine } from "./engine";
import type { Soundscape } from "./soundscape";
import "./ride.css";

/** Screens of scroll the film takes: enough that a turn of the wheel moves it on gently, not in leaps. */
const SCREENS = 18;
/** Real seconds per film second when it plays by itself: a little slower than written, so it never hurries. */
const PACE = 1.4;
/** How quickly the camera catches up with the scroll (per second). The scroll itself already glides (lib/smooth), so this only rounds off what is left: any lower and the film trails the hand. */
const FOLLOW = 4.5;
/** What the bar says the film is doing. */
const STATUS = { playing: "Playing", paused: "Paused", steering: "You’re steering" } as const;
const pad = (n: number) => String(n).padStart(2, "0");

function Words({ parts }: { parts: Part[] }) {
  let i = 0;
  return (
    <>
      {parts.map((part, k) => {
        const text = typeof part === "string" ? part : part.text;
        const tone = typeof part === "string" ? undefined : part.tone;
        return (
          <span key={k} className={tone ? `tone-${tone}` : undefined}>
            {text.split(/(\s+)/).map((w, j) =>
              /^\s+$/.test(w) || !w ? (
                w
              ) : (
                <span key={j} className="w" style={{ ["--i" as string]: i++ }}>
                  {w}
                </span>
              ),
            )}
          </span>
        );
      })}
    </>
  );
}

function CueView({ cue, i }: { cue: Cue; i: number }) {
  const common = { "data-cue": i, "data-pos": cue.pos, "data-kind": cue.kind, className: "cue" } as const;
  switch (cue.kind) {
    case "title":
      return (
        <div {...common}>
          <p className="cue-title">
            <Words parts={cue.parts} />
          </p>
        </div>
      );
    case "line":
      return (
        <div {...common}>
          <p className="cue-line">
            <Words parts={cue.parts} />
          </p>
          {cue.sub && (
            <p className="cue-small cue-sub">
              <Words parts={[cue.sub]} />
            </p>
          )}
        </div>
      );
    case "small":
      return (
        <div {...common}>
          <p className="cue-small">
            <Words parts={[cue.text]} />
          </p>
        </div>
      );
    case "ways":
      return (
        <div {...common}>
          <ol className="cue-ways">
            {PRODUCT.ways.map((w, k) => (
              <li key={w.key} data-way={k}>
                <span className="n">0{k + 1}</span>
                <span className="t">{w.title}</span>
                <span className="s">{w.sub}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "ask":
      return (
        <div {...common}>
          <div className="cue-ask">
            <p className="q">
              {ASK.title[0]} {ASK.title[1]}
            </p>
            <p className="hint">{ASK.hint}</p>
            <p className="field">
              <span data-typed="" />
              <span className="caret" />
            </p>
          </div>
        </div>
      );
    case "drink":
      return (
        <div {...common}>
          <div className="cue-drink">
            <p className="eyebrow">{PRODUCT.deeperTitle}</p>
            <div className="card">
              <span className="ribbon">{DEMO.ribbon}</span>
              <p className="name">{DEMO.name}</p>
              <p className="desc">{DEMO.description}</p>
              <p className="meta">
                {DEMO.tasteCues.map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
                <span className="spirit">{DEMO.spirit}</span>
                <span className="price">{DEMO.price}</span>
              </p>
            </div>
          </div>
        </div>
      );
    case "end":
      return null;
  }
}

export function Ride() {
  const reduce = useReducedMotion() ?? false;
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const nowRef = useRef<HTMLSpanElement>(null);
  const nowN = useRef<HTMLSpanElement>(null);
  const nowName = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const pilotRef = useRef<Autopilot | null>(null);
  const soundRef = useRef<Soundscape | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [ended, setEnded] = useState(false);
  /** The chapter the pointer (or focus) is on in the bar: its name shows in place of the current one. */
  const [peek, setPeek] = useState<number | null>(null);

  useEffect(() => {
    const sec = section.current;
    const st0 = stage.current;
    if (!sec || !st0) return;
    const st: HTMLDivElement = st0;
    let disposed = false;
    let engine: Engine | null = null;
    let raf = 0;
    let inView = true;
    const range = () => ({ top: sec.offsetTop, length: Math.max(1, sec.offsetHeight - st.offsetHeight) });
    const progress = () => {
      const { top, length } = range();
      return Math.min(1, Math.max(0, (window.scrollY - top) / length));
    };
    const pilot = createAutopilot({ range, seconds: LENGTH * PACE });
    pilotRef.current = pilot;
    const startPlaying = !reduce && !location.hash && !new URLSearchParams(location.search).get("section");
    pilot.setPlaying(false);

    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0 });
    io.observe(sec);

    const cueEls = [...st.querySelectorAll<HTMLElement>("[data-cue]")];
    const typed = st.querySelector<HTMLElement>("[data-typed]");
    const ways = [...st.querySelectorAll<HTMLElement>("[data-way]")];
    const segs = [...(bar.current?.querySelectorAll<HTMLElement>("[data-seg]") ?? [])];
    const fills = segs.map((b) => b.querySelector<HTMLElement>(".seg-fill"));
    const on = new Array(CUES.length).fill(false);
    let typedLen = -1;
    let wayOn = -2;
    let chapterOn = -1;
    let fillOn = -1;
    let endOn = false;
    let cam = progress();
    let last = performance.now();
    let lastStill = -1;
    let status = "";
    if (bar.current) bar.current.dataset.state = "paused";
    // If the film runs slow here, it is drawn at fewer pixels: smooth beats sharp (the look stays).
    let res: ReturnType<typeof createResolution> | null = null;

    const resize = () => engine?.resize(st.clientWidth, st.clientHeight);
    const ro = new ResizeObserver(resize);
    ro.observe(st);

    function texts(s: number) {
      CUES.forEach((c, i) => {
        const show = s >= c.from && s < c.to;
        if (show === on[i]) return;
        on[i] = show;
        const el = cueEls.find((e) => e.dataset.cue === String(i));
        if (el) el.toggleAttribute("data-on", show);
      });
      // The question types itself as the film runs (and un-types when you scroll back).
      const tt = Math.min(1, Math.max(0, (s - BEATS.typing[0]) / (BEATS.typing[1] - BEATS.typing[0])));
      const n = Math.round(tt * ASK.query.length);
      if (typed && n !== typedLen) {
        typedLen = n;
        typed.textContent = ASK.query.slice(0, n);
      }
      const w = s < BEATS.explore[0] ? -1 : s < BEATS.tune[0] ? 0 : s < BEATS.ask[0] ? 1 : 2;
      if (w !== wayOn) {
        wayOn = w;
        ways.forEach((el, k) => el.toggleAttribute("data-active", k === w));
      }
      const end = s >= CUES[CUES.length - 1].from;
      if (end !== endOn) {
        endOn = end;
        setEnded(end);
      }
    }

    /** The bar follows the scroll: which chapter it is in (named, numbered), and how far through it. */
    function track(t: number) {
      const ch = CHAPTERS.reduce((a, c, k) => (t >= c.s ? k : a), 0);
      if (ch !== chapterOn) {
        const first = chapterOn < 0;
        chapterOn = ch;
        fillOn = -1;
        segs.forEach((b, k) => {
          b.toggleAttribute("data-done", k < ch);
          if (k === ch) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
          const f = fills[k];
          if (f && k !== ch) f.style.transform = `scaleX(${k < ch ? 1 : 0})`;
        });
        if (nowN.current) nowN.current.textContent = pad(ch + 1);
        if (nowName.current) nowName.current.textContent = CHAPTERS[ch].label;
        if (!first && !reduce)
          nowRef.current?.animate?.([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], {
            duration: 450,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          });
      }
      const from = CHAPTERS[ch].s;
      const to = CHAPTERS[ch + 1]?.s ?? LENGTH;
      const f = Math.min(1, Math.max(0, (t - from) / (to - from)));
      if (Math.abs(f - fillOn) > 0.0005) {
        fillOn = f;
        const el = fills[ch];
        if (el) el.style.transform = `scaleX(${f})`;
      }
    }
    track(cam * LENGTH);

    function loop(now: number) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      syncScroll(now);
      pilot.tick(dt, inView);
      // The sound fades as the film scrolls off the screen (into On the Rocks) and comes back with it.
      if (soundRef.current) {
        const { top, length } = range();
        const bottom = top + length + st.offsetHeight - window.scrollY;
        soundRef.current.setPresence(bottom / window.innerHeight);
      }
      const target = progress();
      track(target * LENGTH);
      const next = pilot.playing ? (pilot.steering ? "steering" : "playing") : "paused";
      if (next !== status) {
        status = next;
        if (statusRef.current) statusRef.current.textContent = STATUS[next];
        if (bar.current) bar.current.dataset.state = next;
      }
      if (!inView || !engine) {
        res?.reset();
        return;
      }
      if (!reduce) res?.tick(now);
      let s: number;
      if (reduce) {
        // Reduced motion: no flight. Each chapter is one still frame; the text still follows the scroll.
        const t = target * LENGTH;
        const ch = CHAPTERS.reduce((a, c) => (t >= c.s ? c : a), CHAPTERS[0]);
        s = ch.still;
        if (s !== lastStill) {
          lastStill = s;
          engine.canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        }
        texts(t);
      } else {
        cam += (target - cam) * (1 - Math.exp(-FOLLOW * dt));
        if (Math.abs(target - cam) < 0.00002) cam = target;
        s = cam * LENGTH;
        texts(s);
      }
      engine.frame(s, now / 1000);
      soundRef.current?.update(s);
    }

    async function boot() {
      setLoadProgress(0.5);
      try {
        await document.fonts?.ready;
        const { createEngine, MAX_RATIO } = await import("./engine");
        if (disposed) return;
        setLoadProgress(0.7);
        const lite = isLite();
        const e = (engine = createEngine({ lite }));
        // One gentle step at most: the film's fine detail (the labels, the faces) is the look.
        const top = Math.min(window.devicePixelRatio, lite ? MAX_RATIO.lite : MAX_RATIO.full);
        res = createResolution([top, top * 0.85], (pr) => e.setPixelRatio(pr));
        e.setPixelRatio(res.ratio);
        st.prepend(engine.canvas);
        resize();
        await engine.warm();
        if (disposed) return;
        setLoadProgress(0.95);
        engine.frame(cam * LENGTH, 0);
        setReady(true);
        raf = requestAnimationFrame(loop);
        finishLoading({ min: 300, max: 600 });
        if (startPlaying) {
          window.setTimeout(() => {
            if (disposed) return;
            pilot.setPlaying(true);
          }, 1400);
        }
      } catch (err) {
        console.error("The ride could not start:", err);
        if (disposed) return;
        setFailed(true);
        finishLoading();
      }
    }
    void boot();
    const unsub = pilot.subscribe(() => setPlaying(pilot.playing));
    const vis = () => {
      // A hidden tab is not left playing to itself; the loop sets it back when the tab returns.
      if (document.hidden) soundRef.current?.setPresence(0);
      if (document.hidden) cancelAnimationFrame(raf);
      else if (engine) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", vis);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      unsub();
      pilot.dispose();
      document.removeEventListener("visibilitychange", vis);
      engine?.canvas.remove();
      engine?.dispose();
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [reduce]);

  const toggleSound = async () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) {
      if (!soundRef.current) {
        const { createSoundscape } = await import("./soundscape");
        soundRef.current = createSoundscape();
      }
      await soundRef.current.start();
    } else soundRef.current?.stop();
  };

  const seekChapter = (s: number) => {
    settleScroll();
    pilotRef.current?.seek(s / LENGTH, reduce);
  };
  const replay = () => {
    settleScroll();
    pilotRef.current?.seek(0, true);
    pilotRef.current?.setPlaying(true);
  };

  return (
    <section
      id="hero"
      ref={section}
      aria-labelledby="ride-title"
      className={`ride ${ready ? "is-ready" : ""} ${failed ? "is-failed" : ""}`}
      style={{ ["--screens" as string]: failed ? 1 : SCREENS }}
    >
      <div ref={stage} className="ride-stage">
        <div className="ride-poster" aria-hidden="true" />
        <h1 id="ride-title" className="sr-only">
          {HERO.lines[0]} {HERO.lines[1]} {HERO.accent}.
        </h1>
        {/* Straight there: a glide would race through the whole film. */}
        {!failed && (
          <a href="#on-the-rocks" className="ride-skip" data-ended={ended ? "" : undefined} onClick={(e) => (e.preventDefault(), goTo("on-the-rocks", false))}>
            Skip to content <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2.25} />
          </a>
        )}

        <div className="ride-cues" aria-hidden="true">
          {CUES.map((c, i) => (
            <CueView key={i} cue={c} i={i} />
          ))}
        </div>

        {failed && (
          <div className="ride-fallback">
            <p className="cue-title">
              {HERO.lines[0]} {HERO.lines[1]} <span className="tone-gold">{HERO.accent}.</span>
            </p>
          </div>
        )}

        <div className={`ride-end ${ended || failed ? "is-on" : ""}`} inert={!(ended || failed)}>
          <p className="ride-end-line">{HERO.support}</p>
          <div className="ride-end-actions">
            <SayHelloButton variant="solid" />
            <a href={HERO.primaryCta.href} onClick={(e) => (e.preventDefault(), goTo("how-it-works", !reduce))} className="ride-btn">
              {HERO.primaryCta.label} <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2} />
            </a>
            {!failed && (
              <button type="button" className="ride-btn ghost" onClick={replay}>
                <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} /> Replay
              </button>
            )}
          </div>
        </div>

        {!failed && (
          <div ref={bar} className="ride-bar" role="group" aria-label="Ride controls" data-peek={peek === null ? undefined : ""}>
            <button
              type="button"
              className="ride-play"
              onClick={() => pilotRef.current?.setPlaying(!playing)}
              aria-label={playing ? "Pause the ride" : "Play the ride"}
              aria-pressed={playing}
            >
              {playing ? (
                <Pause aria-hidden="true" className="size-[1.05rem]" fill="currentColor" strokeWidth={0} />
              ) : (
                <Play aria-hidden="true" className="ml-0.5 size-[1.05rem]" fill="currentColor" strokeWidth={0} />
              )}
            </button>
            <div className="ride-chapters">
              <div className="ride-now-row">
                <p className="ride-now" aria-hidden="true">
                  <span ref={nowRef} className="ride-cur">
                    <span ref={nowN} className="n" />
                    <span className="of">/ {pad(CHAPTERS.length)}</span>
                    <span ref={nowName} className="name" />
                  </span>
                  <span className="ride-peek">
                    {peek !== null && (
                      <>
                        <span className="n">{pad(peek + 1)}</span>
                        <span className="of">/ {pad(CHAPTERS.length)}</span>
                        <span className="name">{CHAPTERS[peek].label}</span>
                      </>
                    )}
                  </span>
                </p>
                <span ref={statusRef} className="ride-status" aria-live="off" />
              </div>
              <ol className="ride-segs">
                {CHAPTERS.map((c, k) => (
                  <li key={c.id} style={{ flexGrow: (CHAPTERS[k + 1]?.s ?? LENGTH) - c.s }}>
                    <button
                      type="button"
                      data-seg=""
                      onClick={() => seekChapter(c.s)}
                      onPointerEnter={() => setPeek(k)}
                      onPointerLeave={() => setPeek(null)}
                      onFocus={() => setPeek(k)}
                      onBlur={() => setPeek(null)}
                      aria-label={`Chapter ${k + 1}: ${c.label}`}
                    >
                      <span className="seg" aria-hidden="true">
                        <span className="seg-fill" />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <button type="button" className="ride-sound" onClick={toggleSound} aria-pressed={soundOn} aria-label="Bar sound">
              {soundOn ? (
                <span className="ride-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <VolumeX aria-hidden="true" className="size-4" strokeWidth={2} />
              )}
              <span className="ride-sound-label" aria-hidden="true">
                {soundOn ? "Sound on" : "Sound"}
              </span>
            </button>
          </div>
        )}

        {!failed && (
          <p className={`ride-hint ${ready && playing ? "is-on" : ""}`} aria-hidden="true">
            Scroll to steer
          </p>
        )}
      </div>
    </section>
  );
}
