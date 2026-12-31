import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PRODUCT } from "../../content/site";
import { EASE_SILK } from "../../lib/motion";
import { Fade } from "../Fade";
import { PhoneMockup } from "./AppUI";

/** Pixels between the phone and its labels. */
const REACH = 52;

type Side = "left" | "right" | "bottom";
const SIDE: Record<string, Side> = { name: "left", taste: "left", ribbon: "right", drink: "right", price: "right", spirit: "bottom" };
// Nudge labels slightly off their targets (as on the original flyer) so lines read as leaders.
const NUDGE: Record<string, number> = { name: 18, taste: 22, ribbon: -18, drink: -40, price: -6, spirit: 0 };

type Point = { target: string; label: string; n: number; side: Side; lx: number; ly: number; tx: number; ty: number };

/**
 * The phone with six annotated features, like the notes on a menu proof. On
 * wide screens each label is joined to its feature by a leader line that draws in.
 * On small screens the phone carries numbered markers and the labels become a
 * short numbered list (which assistive tech always gets); on phones the two
 * share one frame, sized to be seen together.
 */
export function CalloutStage() {
  const stage = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      if (window.innerWidth < 1280) return setPoints([]);
      const s = el.getBoundingClientRect();
      const phone = el.querySelector("figure")?.getBoundingClientRect();
      if (!phone) return;
      const rel = (r: DOMRect) => ({ l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, w: r.width, h: r.height });
      const p = rel(phone);
      const next: Point[] = PRODUCT.callouts.flatMap((c, i): Point[] => {
        const node = el.querySelector(`[data-callout="${c.target}"]`);
        if (!node) return [];
        const r = rel(node.getBoundingClientRect());
        const anchors: Record<string, [number, number]> = {
          name: [r.l - 6, r.t + r.h * 0.5],
          taste: [r.l - 2, r.t + r.h * 0.35],
          // On its outer edge, clear of its words
          ribbon: [r.l + r.w * 0.5 + 11, r.t + r.h * 0.5 - 11],
          drink: [p.l + p.w * 0.62, p.t + p.h * 0.6],
          price: [r.r + 8, r.t + r.h * 0.5],
          spirit: [r.l + r.w * 0.4, r.b + 6],
        };
        const [tx, ty] = anchors[c.target];
        const side = SIDE[c.target];
        if (side === "bottom") return [{ ...c, n: i + 1, side, tx, ty, lx: tx + 90, ly: p.b + 58 }];
        const lx = side === "left" ? p.l - REACH : p.r + REACH;
        return [{ ...c, n: i + 1, side, tx, ty, lx, ly: ty + (NUDGE[c.target] ?? 0) }];
      });
      setBox({ w: s.width, h: s.height });
      setPoints(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const path = ({ side, lx, ly, tx, ty }: Point) => {
    if (side === "bottom") return `M ${lx - 12} ${ly} H ${tx} V ${ty}`;
    const sx = side === "left" ? lx + 14 : lx - 14;
    const mx = sx + (tx - sx) * 0.45;
    return `M ${sx} ${ly} H ${mx} L ${tx} ${ty}`;
  };

  return (
    <div id="how-it-works" className="max-tab:rounded-[1.75rem] max-tab:border-[1.5px] max-tab:border-line max-tab:px-4 max-tab:py-5">
      <div ref={stage} className="relative xl:pb-24">
        <Fade>
          <PhoneMockup />
        </Fade>
        {points.length > 0 && (
          <>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible" width={box.w} height={box.h}>
              {points.map((pt, i) => (
                <g key={pt.target}>
                  <motion.path
                    d={path(pt)}
                    fill="none"
                    stroke="var(--color-gold)"
                    strokeOpacity={0.55}
                    strokeWidth={1.5}
                    initial={{ pathLength: 0, opacity: 0 }}
                    whileInView={{ pathLength: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 1.1, ease: EASE_SILK, delay: 0.2 + i * 0.12 }}
                  />
                  <motion.circle
                    cx={pt.tx}
                    cy={pt.ty}
                    r={5}
                    fill="var(--color-gold)"
                    stroke="var(--color-void)"
                    strokeWidth={2}
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.5, delay: 1 + i * 0.12 }}
                  />
                </g>
              ))}
            </svg>
            {points.map((pt) => (
              <span
                key={pt.target}
                aria-hidden="true"
                className={`absolute z-20 max-w-[8.5rem] text-[0.96875rem] 2xl:max-w-[10rem] 2xl:text-[1.0625rem] font-[600] leading-snug text-bone ${
                  pt.side === "left" ? "-translate-x-full -translate-y-1/2 text-right" : pt.side === "right" ? "-translate-y-1/2" : "-translate-y-1/2 max-w-none whitespace-nowrap 2xl:max-w-none"
                }`}
                style={{ left: pt.lx, top: pt.ly }}
              >
                <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-gold align-[0.1em] text-[0.7rem] font-[750] text-ink">{pt.n}</span>
                {pt.label}
              </span>
            ))}
          </>
        )}
      </div>

      {/* Accessible list (always present for assistive tech; visible on small screens) */}
      <ol className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-x-4 gap-y-2.5 tab:mt-8 tab:gap-x-6 xl:sr-only">
        {PRODUCT.callouts.map((c, i) => (
          <li key={c.target} className="flex items-start gap-2.5 text-[0.875rem] font-[550] leading-snug tab:border-b tab:border-line tab:pb-3 tab:text-base">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold text-[0.7rem] font-[750] text-ink">{i + 1}</span>
            {c.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
