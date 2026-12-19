import { motion } from "framer-motion";
import { PROBLEM } from "../content/site";
import { EASE_SILK, VIEWPORT, fadeUp } from "../lib/motion";
import { BottleMark, ChapterHead } from "../components/Chapter";

const MISSED = "That is a missed moment.";
const MISSED_LEAD = "That is a ";

/**
 * A leader that never reaches its price: the dotted line breaks off short of
 * the bottle at the end, which is left faint. Where things break, in menu terms.
 */
function BrokenLeader() {
  return (
    <motion.div aria-hidden="true" data-ice="break" className="flex items-center gap-4" initial="hidden" whileInView="show" viewport={VIEWPORT}>
      <motion.span
        className="block h-1 w-[58%] bg-[radial-gradient(circle,var(--color-fog)_1.4px,transparent_1.9px)] bg-[length:11px_4px] bg-repeat-x opacity-60"
        variants={{ hidden: { clipPath: "inset(0 100% 0 0)" }, show: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.6, ease: EASE_SILK } } }}
      />
      <span className="flex-1" />
      <BottleMark className="h-7 w-auto text-bone/20 md:h-9" />
    </motion.div>
  );
}

/**
 * 02 · Where Things Break. The story told plainly, one beat at a time: the
 * turns in display type, the detail in body type, set in from the left like a
 * dish's description under its name.
 */
export function Problem() {
  return (
    <section id="where-things-break" aria-labelledby="problem-title" className="relative isolate pb-[clamp(4rem,11vw,10rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="02" title={PROBLEM.title} id="problem-title" />

        <ol className="mt-10 grid gap-8 md:mt-16 md:gap-12 lg:grid-cols-12 lg:gap-x-8">
          {PROBLEM.beats.map((b) => {
            const missed = b.text === MISSED;
            const body = !b.emphasis;
            return (
              <motion.li
                key={b.text}
                className={
                  missed
                    ? "lg:col-span-10 lg:col-start-2"
                    : body
                      ? "lg:col-span-6 lg:col-start-6"
                      : "lg:col-span-9 lg:col-start-2"
                }
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={VIEWPORT}
              >
                {missed ? (
                  <>
                    <div className="mb-10 md:mb-14">
                      <BrokenLeader />
                    </div>
                    <p className="display-lg">
                      {MISSED_LEAD}
                      <span className="text-beet">{b.text.slice(MISSED_LEAD.length)}</span>
                    </p>
                  </>
                ) : b.emphasis ? (
                  <p className="display-md max-w-[24ch]">{b.text}</p>
                ) : (
                  <p className="max-w-[38ch] text-[clamp(1.15rem,1.5vw,1.4rem)] leading-[1.5] tracking-[-0.01em] text-fog">{b.text}</p>
                )}
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
