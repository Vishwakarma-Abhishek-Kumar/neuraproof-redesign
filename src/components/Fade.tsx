import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { silk } from "../lib/motion";

/** Pictures fade in as they come into view; the words around them are simply there. */
export function Fade({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.15 }} transition={silk(0.9)}>
      {children}
    </motion.div>
  );
}
