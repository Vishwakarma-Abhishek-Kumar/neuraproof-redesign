import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ImageName } from "../content/images.generated";
import { useParallax } from "../hooks/useParallax";
import { Picture } from "./Picture";

type ThawProps = {
  name: ImageName;
  alt: string;
  sizes: string;
  className?: string;
  position?: string;
  priority?: boolean;
  /** Parallax travel in percent of the frame (0 for none). */
  parallax?: number;
  delay?: number;
  /** How much of the frame must show before it thaws. */
  amount?: number;
};

/**
 * A photo that thaws into view: it arrives frosted (blurred, bright, drained of
 * colour) and clears as it enters the viewport, drifting slightly with scroll.
 */
export function Thaw({ name, alt, sizes, className = "", position, priority, parallax = 7, delay = 0, amount = 0.25 }: ThawProps) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useParallax(frame, layer, parallax);

  return (
    <div ref={frame} className={`relative isolate overflow-hidden bg-void-2 ${className}`}>
      <motion.div
        ref={layer}
        className={`absolute ${parallax ? "-inset-y-[8%] inset-x-0" : "inset-0"}`}
        initial={reduce ? false : { filter: "blur(18px) brightness(1.6) saturate(0.25)", scale: 1.08 }}
        whileInView={{ filter: "blur(0px) brightness(1) saturate(1)", scale: 1 }}
        viewport={{ once: true, amount }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay }}
      >
        <Picture name={name} alt={alt} sizes={sizes} priority={priority} position={position} className="block h-full w-full" imgClassName="h-full w-full object-cover" />
      </motion.div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/10" />
    </div>
  );
}
