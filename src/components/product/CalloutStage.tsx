import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PRODUCT } from "../../content/site";
import { EASE_SILK } from "../../lib/motion";
import { boxIn, glowCss, paintGlows, paintImage, paintTexts, type Glow } from "../../lib/ice/paint";
import { repaintIce, useIce, useIceChapter } from "../../lib/ice/client";
import { easeInOut, range } from "../../lib/ice/util";
import { PhoneMockup } from "./AppUI";

type Side = "left" | "right" | "bottom";
const SIDE: Record<string, Side> = { name: "left", taste: "left", ribbon: "right", drink: "right", price: "right", spirit: "bottom" };
// Nudge labels slightly off their targets (as on the original flyer) so lines read as leaders.
const NUDGE: Record<string, number> = { name: 18, taste: 22, ribbon: -18, drink: -40, price: -6, spirit: 0 };
const GLOWS: Glow[] = [{ x: 0.5, y: 0.45, rgb: [91, 147, 255], alpha: 0.1, stop: 0.42 }];
/** Space between the phone and the inside of the ice block. */
const MARGIN = 26;

type Point = { target: string; label: string; n: number; side: Side; lx: number; ly: number; tx: number; ty: number };

/**
 * The phone with six annotated features. On desktop the cube arrives in front of
 * it and becomes a clear block of ice holding the screen; each label is joined
 * to its feature by a line that draws in. On small screens the phone carries
 * numbered markers and the labels become a numbered list.
 */
export function CalloutStage() {
  const stage = useRef<HTMLDivElement>(null);
  const ice = useIce();
  const [points, setPoints] = useState<Point[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      if (window.innerWidth < 1024) return setPoints([]);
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
          ribbon: [r.l + r.w * 0.48, r.t + r.h * 0.55],
          drink: [p.l + p.w * 0.62, p.t + p.h * 0.6],
          price: [r.r + 8, r.t + r.h * 0.5],
          spirit: [r.l + r.w * 0.4, r.b + 6],
        };
        const [tx, ty] = anchors[c.target];
        const side = SIDE[c.target];
        if (side === "bottom") return [{ ...c, n: i + 1, side, tx, ty, lx: tx + 90, ly: p.b + 58 }];
        const lx = side === "left" ? p.l - 92 : p.r + 92;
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

  useIceChapter(ice, () => {
    const el = stage.current;
    if (!el) return null;
    return {
      id: "product",
      stage: el,
      paint: (ctx, w, h) => {
        paintGlows(ctx, w, h, GLOWS);
        // The phone, simplified, so the ice refracts it while the block forms.
        const fig = el.querySelector("figure");
        const b = boxIn(el, fig);
        if (!fig || !b) return;
        ctx.fillStyle = "#0e0c0a";
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 46);
        ctx.fill();
        const screen = boxIn(el, fig.firstElementChild);
        if (screen) {
          ctx.fillStyle = "#07090d";
          ctx.beginPath();
          ctx.roundRect(screen.x, screen.y, screen.w, screen.h, 35);
          ctx.fill();
        }
        fig.querySelectorAll("img").forEach((img) => {
          if (!img.complete) img.addEventListener("load", () => repaintIce("product", 50), { once: true });
          paintImage(ctx, el, img);
        });
        paintTexts(ctx, el, [fig]);
      },
      frame: (cube, f) => {
        const phone = boxIn(el, el.querySelector("figure"));
        if (!phone) return;
        // As the stage comes in, the cube turns square-on and stretches into a slab around the phone.
        const t = f.reduce ? 1 : easeInOut(range(f.pass, 0.1, 0.36));
        const blockW = phone.w + MARGIN * 2;
        const blockH = phone.h + MARGIN * 2;
        const start = phone.w * 0.85;
        cube.x = phone.cx;
        cube.y = phone.cy;
        cube.size = start + (blockW - start) * t;
        cube.shape = [1, 1 + (blockH / blockW - 1) * t, 1 - 0.8 * t];
        cube.face = 0;
        // A slight angle stays, so the block's side edges catch the light.
        cube.faceTilt = [0.05 + 0.23 * (1 - t), -0.09 + 0.59 * (1 - t)];
        cube.clear = range(t, 0.8, 1);
        cube.tilt = 0.12;
        cube.ease = f.reduce ? 100 : 9;
      },
    };
  });

  const path = ({ side, lx, ly, tx, ty }: Point) => {
    if (side === "bottom") return `M ${lx - 12} ${ly} H ${tx} V ${ty}`;
    const sx = side === "left" ? lx + 14 : lx - 14;
    const mx = sx + (tx - sx) * 0.45;
    return `M ${sx} ${ly} H ${mx} L ${tx} ${ty}`;
  };

  return (
    <div className="mt-8 md:mt-14 lg:mt-20">
      <div ref={stage} className="relative mx-auto max-w-5xl py-4 md:py-10 lg:pb-28 lg:pt-14" style={{ backgroundImage: ice ? glowCss(GLOWS) : undefined }}>
        <PhoneMockup />
        {points.length > 0 && (
          <>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible" width={box.w} height={box.h}>
              {points.map((pt, i) => (
                <g key={pt.target}>
                  <motion.path
                    d={path(pt)}
                    fill="none"
                    stroke="var(--color-ice)"
                    strokeOpacity={0.7}
                    strokeWidth={1.5}
                    initial={{ pathLength: 0, opacity: 0 }}
                    whileInView={{ pathLength: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 1.1, ease: EASE_SILK, delay: 0.9 + i * 0.12 }}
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
                    transition={{ duration: 0.5, delay: 1.7 + i * 0.12 }}
                  />
                </g>
              ))}
            </svg>
            {points.map((pt, i) => (
              <motion.span
                key={pt.target}
                aria-hidden="true"
                className={`absolute z-20 max-w-[11rem] text-[1.0625rem] font-[600] leading-snug text-bone ${
                  pt.side === "left" ? "-translate-x-full -translate-y-1/2 text-right" : pt.side === "right" ? "-translate-y-1/2" : "-translate-y-1/2 whitespace-nowrap"
                }`}
                style={{ left: pt.lx, top: pt.ly }}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.8, delay: 1.5 + i * 0.12 }}
              >
                <span className="mr-2 inline-flex size-6 items-center justify-center rounded-[30%] bg-gold align-[0.1em] text-[0.7rem] font-[750] text-ink">{pt.n}</span>
                {pt.label}
              </motion.span>
            ))}
          </>
        )}
      </div>

      {/* Accessible list (always present for assistive tech; visible on small screens) */}
      <ol className="mx-auto mt-8 grid max-w-md gap-x-6 gap-y-3 sm:grid-cols-2 md:mt-10 lg:sr-only">
        {PRODUCT.callouts.map((c, i) => (
          <li key={c.target} className="flex items-baseline gap-3 border-b-[1.5px] border-line pb-3 font-[550]">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-[30%] bg-gold text-[0.7rem] font-[750] text-ink">{i + 1}</span>
            {c.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
