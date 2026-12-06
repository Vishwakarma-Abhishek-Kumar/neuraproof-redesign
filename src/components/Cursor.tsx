import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useFinePointer } from "../hooks/useMediaQuery";

const INTERACTIVE = "a, button, [role='button'], [data-cursor], label, summary, input, textarea";

/**
 * An ice chip. It trails the pointer and tumbles as it moves (it turns with
 * your speed, and settles back square when you stop), opens into a frosted
 * pane over anything clickable, carries a word where an element asks for one
 * (data-cursor="…"), and throws off splinters on every click. Fine pointers
 * only, never with reduced motion. Writes straight to the DOM.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const enabled = fine && !reduce;
  const root = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = root.current;
    const c = chip.current;
    const l = label.current;
    if (!enabled || !host || !c || !l) return;
    document.documentElement.classList.add("has-cursor");

    const goal = { x: -100, y: -100, s: 1 };
    const cur = { x: -100, y: -100, s: 1, r: 45 };
    let spin = 0;
    let raf = 0;
    let running = false;

    const tick = () => {
      const dx = goal.x - cur.x;
      const dy = goal.y - cur.y;
      cur.x += dx * 0.28;
      cur.y += dy * 0.28;
      cur.s += (goal.s - cur.s) * 0.2;
      // Tumble with horizontal speed; ease back to a diamond (45°) when it rests or opens.
      const speed = Math.hypot(dx, dy);
      spin += dx * 0.9;
      const rest = host.dataset.mode ? 0 : 45;
      spin *= 0.86;
      cur.r += (rest + spin - cur.r) * 0.2;
      host.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
      c.style.transform = `rotate(${cur.r.toFixed(2)}deg) scale(${cur.s.toFixed(3)})`;
      if (speed < 0.1 && Math.abs(goal.s - cur.s) < 0.005 && Math.abs(rest - cur.r) < 0.1) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    let lastTarget: Element | null = null;
    const inspect = (el: Element | null) => {
      if (el === lastTarget) return;
      lastTarget = el;
      const t = el?.closest?.(INTERACTIVE) ?? null;
      const word = t?.getAttribute("data-cursor") ?? "";
      const text = !!t && (t.matches("input, textarea") || !!t.closest("[role='dialog'] form"));
      goal.s = word ? 5.2 : t && !text ? 2.9 : text ? 0.55 : 1;
      host.dataset.mode = word ? "word" : t && !text ? "hover" : "";
      l.textContent = word;
      wake();
    };
    const onMove = (e: PointerEvent) => {
      goal.x = e.clientX;
      goal.y = e.clientY;
      host.style.opacity = "1";
      inspect(e.target as Element | null);
      wake();
    };
    // Scrolling moves the page under a still pointer: re-read what is there now.
    const onScroll = () => {
      if (goal.x < 0) return;
      inspect(document.elementFromPoint(goal.x, goal.y));
    };
    const onDown = (e: PointerEvent) => {
      for (let i = 0; i < 5; i++) {
        const s = document.createElement("span");
        s.className = "cursor-shard";
        s.style.left = `${e.clientX}px`;
        s.style.top = `${e.clientY}px`;
        host.parentElement?.appendChild(s);
        const a = (i / 5) * Math.PI * 2 + Math.random() * 0.9;
        const d = 18 + Math.random() * 22;
        const r = (Math.random() - 0.5) * 300;
        s.animate(
          [
            { transform: "translate(-50%,-50%) rotate(45deg) scale(1)", opacity: 0.9 },
            { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 10}px)) rotate(${r}deg) scale(0.4)`, opacity: 0 },
          ],
          { duration: 520 + Math.random() * 200, easing: "cubic-bezier(0.22,1,0.36,1)" },
        ).finished.then(
          () => s.remove(),
          () => s.remove(),
        );
      }
      goal.s *= 0.82;
      wake();
    };
    const onLeave = () => (host.style.opacity = "0");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]">
      <div ref={root} className="cursor-ice absolute left-0 top-0 opacity-0 transition-opacity duration-300">
        <div ref={chip} className="cursor-chip -ml-[6px] -mt-[6px] size-3 rounded-[3px]" />
        <span ref={label} className="cursor-word absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[1.05rem] font-[800] uppercase" />
      </div>
    </div>
  );
}
