import { motion } from "framer-motion";
import { STORY } from "../content/site";
import { silk } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";

const PHOTO = "/images/cocktail-pour";
const WIDTHS = [800, 1200, 1600, 2000];
const srcSet = (ext: string) => WIDTHS.map((w) => `${PHOTO}-${w}.${ext} ${w}w`).join(", ");
/** Stacked, the photo is cropped to the glass, so it is drawn about twice as wide as the screen. */
const SIZES = "(min-width: 64rem) and (min-aspect-ratio: 6/5) 100vw, 200vw";

/**
 * The Mix, its opening. A drink being poured, edge to edge, with the words on
 * its dark left side. The words are there at once; the photo fades in.
 * On phones and upright tablets (no `spread`) the glass sits above the words.
 *
 * The panel is opaque, so the ice cube keeps off the screen while it goes by
 * (`data-ice-cover`, see ice/beats).
 */
export function Story() {
  return (
    <div data-ice-cover="" className="relative isolate overflow-hidden bg-void">
      <div className="absolute inset-x-0 top-0 -z-10 h-[62svh] bg-void spread:h-full">
        <motion.picture initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.1 }} transition={silk(1.1)}>
          <source type="image/avif" srcSet={srcSet("avif")} sizes={SIZES} />
          <img
            src={`${PHOTO}-1600.webp`}
            srcSet={srcSet("webp")}
            sizes={SIZES}
            width={2000}
            height={1336}
            alt="A cocktail being strained over large clear ice, with a twist of orange on the rim of the glass."
            className="h-full w-full object-cover object-[76%_50%] spread:object-[70%_45%]"
          />
        </motion.picture>
        {/* Stacked: the photo sinks into the page under the words. Spread: its left side goes a little darker. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px top-0 bg-[linear-gradient(180deg,rgb(5_4_3/0.88),rgb(5_4_3/0.62)_17%,transparent_32%,transparent_48%,var(--color-void)_97%)] spread:bg-[linear-gradient(90deg,rgb(5_4_3/0.86),rgb(5_4_3/0.7)_30%,rgb(5_4_3/0.28)_50%,transparent_64%),linear-gradient(180deg,rgb(5_4_3/0.5),transparent_24%)]"
        />
      </div>

      <div className="container-page flex min-h-[100svh] flex-col pb-14 pt-24 spread:min-h-[max(100svh,38rem)] spread:pb-[clamp(3rem,9svh,6rem)] spread:pt-28">
        <ChapterHead of="the-mix" id="the-mix-title" className="spread:max-w-[46%]" />

        <div className="mt-auto pt-[34svh] spread:my-auto spread:max-w-[46%] spread:pt-8">
          <p className="lead font-[600] text-gold">{STORY.brandLine}</p>
          <h3 className="mt-3 font-display text-[clamp(3.1rem,15.4vw,7.5rem)] font-[800] leading-[0.98] tracking-[-0.005em] spread:mt-4 spread:text-[clamp(4rem,min(7.7vw,17svh),8.5rem)]">
            {STORY.headline.map((line) => (
              <span key={line} className="block whitespace-nowrap">
                {line}{" "}
              </span>
            ))}
          </h3>
          <p className="lead mt-5 max-w-[36ch] text-bone/85 spread:mt-7">
            <span className="font-[650] text-bone">{STORY.hook}</span> {STORY.body}
          </p>
          <p className="lead mt-4 max-w-[36ch] font-[600] text-bone">{STORY.keep}</p>
        </div>
      </div>
    </div>
  );
}
