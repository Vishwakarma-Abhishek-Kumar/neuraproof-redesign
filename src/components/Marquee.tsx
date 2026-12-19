import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { PHILOSOPHY } from "../content/site";
import { getVelocity, onVelocity } from "../lib/velocity";
import { BottleMark } from "./Chapter";

/**
 * The live site's philosophy strip, set like the specials board over a bar:
 * tall condensed type between double hairlines, a small bottle between lines.
 * It drifts slowly on its own and a little faster while the page scrolls. It
 * runs only while on screen, can be paused, and stands still (wrapped) with
 * reduced motion.
 */
export function Marquee() {
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = track.current;
    const host = section.current;
    if (reduce || paused || !el || !host) return;
    let half = el.scrollWidth / 2;
    const ro = new ResizeObserver(() => (half = el.scrollWidth / 2));
    ro.observe(el);

    // Carry on from wherever it was paused.
    const m = /translate3d\((-?[\d.]+)px/.exec(el.style.transform);
    let x = m ? Number(m[1]) : 0;
    let raf = 0;
    let last = 0;
    let off: (() => void) | null = null;

    const tick = (t: number) => {
      const dt = last ? Math.min(48, t - last) : 16.7;
      last = t;
      const speed = 0.04 + Math.min(Math.abs(getVelocity()) * 0.02, 0.4);
      x -= speed * dt;
      if (x <= -half) x += half;
      el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        off ??= onVelocity(() => {});
        last = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        off?.();
        off = null;
      }
    });
    io.observe(host);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      off?.();
    };
  }, [reduce, paused]);

  const row = (dup: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={dup || undefined}>
      {PHILOSOPHY.map((item, i) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span className={`px-[clamp(1rem,2vw,2rem)] font-display text-[clamp(2.4rem,6.4vw,6rem)] font-[800] uppercase leading-[1.05] ${i % 3 === 2 ? "text-gold" : ""}`}>
            {item}
          </span>
          <BottleMark className="h-[clamp(1.1rem,2vw,1.8rem)] w-auto shrink-0 text-amber/80" />
        </li>
      ))}
    </ul>
  );

  return (
    <section ref={section} aria-label="What we believe" className="relative isolate py-[clamp(1.5rem,4vw,3.5rem)] text-bone">
      <div className="border-y border-gold/25 py-1.5">
        <div className="border-y border-line py-[clamp(0.75rem,2vw,1.75rem)]">
          {reduce ? (
            <ul className="container-page flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {PHILOSOPHY.map((item, i) => (
                <li key={item} className={`font-display text-[clamp(1.75rem,3.8vw,3.4rem)] font-[800] uppercase leading-tight ${i % 3 === 2 ? "text-gold" : ""}`}>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <div className="overflow-hidden">
              <div ref={track} className="flex w-max will-change-transform">
                {row(false)}
                {row(true)}
              </div>
            </div>
          )}
        </div>
      </div>
      {!reduce && (
        <div className="container-page mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            aria-label="Pause the moving strip"
            className="flex size-9 items-center justify-center rounded-full text-fog ring-1 ring-inset ring-line transition-colors hover:text-gold hover:ring-gold/40"
          >
            {paused ? <Play aria-hidden="true" className="size-3.5" strokeWidth={2} /> : <Pause aria-hidden="true" className="size-3.5" strokeWidth={2} />}
          </button>
        </div>
      )}
    </section>
  );
}
