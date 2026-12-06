import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { PHILOSOPHY } from "../content/site";
import { getVelocity, onVelocity } from "../lib/velocity";
import { CubeMark } from "./Chapter";

/**
 * The live site's philosophy strip, set in tall condensed type between two
 * hairlines. It drifts on its own, runs faster with scroll speed, turns round
 * when you scroll back up, and leans (skews) into the motion. The dividing
 * cubes turn slowly. Animates only while on screen.
 */
export function Marquee() {
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current;
    const host = section.current;
    if (reduce || !el || !host) return;
    let half = el.scrollWidth / 2;
    const ro = new ResizeObserver(() => (half = el.scrollWidth / 2));
    ro.observe(el);

    let x = 0;
    let dir = -1;
    let skew = 0;
    let raf = 0;
    let last = 0;
    let off: (() => void) | null = null;

    const tick = (t: number) => {
      const dt = last ? Math.min(48, t - last) : 16.7;
      last = t;
      const v = getVelocity();
      if (Math.abs(v) > 0.6) dir = v > 0 ? -1 : 1;
      const speed = 0.045 + Math.min(Math.abs(v) * 0.045, 1.1);
      x += dir * speed * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      skew += (Math.max(-10, Math.min(10, -v * 0.32)) - skew) * 0.15;
      el.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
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
  }, [reduce]);

  const row = (dup: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={dup || undefined}>
      {PHILOSOPHY.map((item, i) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span className={`px-[clamp(1rem,2vw,2rem)] font-display text-[clamp(2.6rem,7.4vw,7rem)] font-[800] uppercase leading-[1.05] ${i % 3 === 2 ? "text-gold" : ""}`}>{item}</span>
          <CubeMark className="turn-slow h-[clamp(1.2rem,2.4vw,2.2rem)] w-auto shrink-0 text-ice/70" />
        </li>
      ))}
    </ul>
  );

  return (
    <section ref={section} aria-label="What we believe" className="relative isolate border-y-[1.5px] border-line bg-void py-[clamp(1.25rem,3vw,2.5rem)] text-bone">
      {reduce ? (
        <ul className="container-page flex flex-wrap justify-center gap-x-6 gap-y-2">
          {PHILOSOPHY.map((item) => (
            <li key={item} className="font-display text-[clamp(1.75rem,3.8vw,3.4rem)] font-[800] uppercase leading-tight">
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
    </section>
  );
}
