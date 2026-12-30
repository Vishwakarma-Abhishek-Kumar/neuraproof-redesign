import { motion } from "framer-motion";
import { type ReactNode } from "react";
import { Martini, Plug, TabletSmartphone, type LucideIcon } from "lucide-react";
import { ROOM } from "../content/site";
import { VIEWPORT, fadeUp } from "../lib/motion";
import { ChapterHead } from "../components/Chapter";
import { useContact } from "../components/ContactContext";
import { Devices } from "../components/product/Devices";

/** One column, on a card: its icon and name, then its text. From lg the names share a row, so the texts start level. */
function Column({ icon: Icon, title, i, children }: { icon: LucideIcon; title: string; i: number; children: ReactNode }) {
  return (
    <motion.li
      variants={fadeUp}
      custom={i}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      className="panel p-6 md:p-8 md:max-lg:grid md:max-lg:grid-cols-[13rem_1fr] md:max-lg:gap-8 lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-y-4"
    >
      <div>
        <span className="icon-tile">
          <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
        </span>
        <h4 className="display-sm mt-6">{title}</h4>
      </div>
      <div className="mt-4 max-w-[58ch] text-[1.0625rem] leading-relaxed text-fog md:mt-0">{children}</div>
    </motion.li>
  );
}

/**
 * 04 · Fits Your Room. The same menu on a phone, a tablet and a kiosk, then
 * three columns: the devices, the venues, and what it will connect to.
 */
export function Room() {
  const { open } = useContact();
  const { devices, venues, integrations } = ROOM;
  return (
    <section id="your-room" aria-labelledby="your-room-title" className="relative isolate pb-[clamp(3.5rem,9vw,8rem)] pt-[clamp(3rem,8vw,7rem)] text-bone">
      <div className="container-page">
        <ChapterHead n="04" title={ROOM.title} id="your-room-title" />

        <motion.div
          className="mt-10 md:mt-16"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          <h3 className="display-lg">
            {ROOM.headline[0]} <span className="text-gold">{ROOM.headline[1]}</span>
          </h3>
          <p className="lead mt-5 max-w-[34ch] text-fog md:mt-6 md:max-w-none">{ROOM.intro}</p>
        </motion.div>

        <motion.div className="mt-12 md:mt-16" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>
          <Devices />
        </motion.div>

        <ul className="mt-10 grid gap-4 md:mt-14 lg:mt-20 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:gap-x-5 lg:gap-y-0">
          <Column icon={TabletSmartphone} title={devices.title} i={0}>
            <p>{devices.text}</p>
          </Column>
          <Column icon={Martini} title={venues.title} i={1}>
            <ul className="space-y-3">
              {venues.items.map((v) => (
                <li key={v.name}>
                  <strong className="font-[650] text-bone">{v.name}:</strong> {v.line}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.9375rem]">
              {venues.kiosk}{" "}
              <button type="button" onClick={open} aria-haspopup="dialog" className="font-[600] text-gold underline decoration-gold/40 underline-offset-4 transition-colors hover:decoration-gold">
                {venues.kioskAsk}
              </button>
            </p>
          </Column>
          <Column icon={Plug} title={integrations.title} i={2}>
            <p>
              {integrations.text} <strong className="font-[650] text-bone">{integrations.payments}</strong>
            </p>
          </Column>
        </ul>
      </div>
    </section>
  );
}
