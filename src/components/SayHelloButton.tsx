import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useContact } from "./ContactContext";
import { FINAL_CTA } from "../content/site";
import { useFinePointer } from "../hooks/useMediaQuery";

type Variant = "nav" | "solid" | "giant";
export type ButtonTone = "gold" | "bone" | "glass";

const SIZE: Record<Variant, string> = {
  nav: "h-12 gap-2 px-5 text-[0.9375rem] xl:pr-2",
  solid: "h-14 gap-3 pl-7 pr-2 text-[1.0625rem]",
  giant: "h-20 gap-4 pl-10 pr-3 text-[1.35rem] md:h-24 md:pl-12 md:text-[1.6rem]",
};
const CHIP: Record<Variant, string> = {
  nav: "size-8 max-xl:hidden",
  solid: "size-10",
  giant: "size-14 md:size-[4.5rem]",
};
const TONE: Record<ButtonTone, string> = {
  gold: "bg-gold text-ink",
  bone: "bg-bone text-ink",
  glass: "bg-void/45 text-bone ring-1 ring-inset ring-bone/30 backdrop-blur-md",
};

/**
 * "Say Hello": opens the contact dialog. On hover or keyboard focus a glint runs
 * across it like bar light across a brass rail, and the arrow nudges toward you.
 * The giant version also leans gently toward the pointer.
 */
export function SayHelloButton({ variant = "solid", tone = "gold", label = FINAL_CTA.action, className = "" }: { variant?: Variant; tone?: ButtonTone; label?: string; className?: string }) {
  const { open } = useContact();
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const magnetic = variant === "giant" && fine && !reduce;
  const ref = useRef<HTMLButtonElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 18, mass: 0.6 });
  const y = useSpring(my, { stiffness: 220, damping: 18, mass: 0.6 });

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={open}
      whileTap={{ scale: 0.97 }}
      style={magnetic ? { x, y } : undefined}
      onPointerMove={
        magnetic
          ? (e) => {
              const r = ref.current?.getBoundingClientRect();
              if (!r) return;
              mx.set((e.clientX - (r.left + r.width / 2)) * 0.12);
              my.set((e.clientY - (r.top + r.height / 2)) * 0.18);
            }
          : undefined
      }
      onPointerLeave={magnetic ? () => (mx.set(0), my.set(0)) : undefined}
      aria-haspopup="dialog"
      className={`group relative isolate inline-flex shrink-0 items-center justify-between overflow-hidden rounded-full font-[650] tracking-[-0.01em] ${SIZE[variant]} ${TONE[tone]} ${className}`}
    >
      {/* The glint */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 -z-10 w-1/3 -skew-x-[24deg] bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-0 transition-[transform,opacity] duration-[900ms] ease-[var(--ease-silk)] group-hover:translate-x-[420%] group-hover:opacity-100 group-focus-visible:translate-x-[420%] group-focus-visible:opacity-100 motion-reduce:hidden"
      />
      <span className="relative whitespace-nowrap">{label}</span>
      <span
        aria-hidden="true"
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-gold ${CHIP[variant]}`}
      >
        <ArrowUpRight
          className="size-[45%] transition-transform duration-500 ease-[var(--ease-silk)] group-hover:-translate-y-[12%] group-hover:translate-x-[12%] group-focus-visible:-translate-y-[12%] group-focus-visible:translate-x-[12%]"
          strokeWidth={2.25}
        />
      </span>
    </motion.button>
  );
}
