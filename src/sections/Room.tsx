import { type ReactNode } from "react";
import { Martini, Plug, TabletSmartphone, type LucideIcon } from "lucide-react";
import { ROOM } from "../content/site";
import { ChapterHead } from "../components/Chapter";
import { Fade } from "../components/Fade";
import { useContact } from "../components/ContactContext";
import { Devices } from "../components/product/Devices";

/** One column, on a card: its icon and name, then its text. From lg the names share a row, so the texts start level. */
function Column({ icon: Icon, title, tag, children }: { icon: LucideIcon; title: string; tag?: string; children: ReactNode }) {
  return (
    <li className="panel p-6 md:p-8 lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-y-4 lg:p-6 xl:p-8">
      <div>
        <div className="flex items-start justify-between gap-4">
          <span className="icon-tile">
            <Icon aria-hidden="true" className="size-7" strokeWidth={1.5} />
          </span>
          {tag && <span className="pill h-7 border-gold/45 px-3 text-[0.8125rem] text-gold">{tag}</span>}
        </div>
        <h4 className="display-sm mt-6">{title}</h4>
      </div>
      <div className="card-text mt-4 max-w-[62ch] lg:mt-0">{children}</div>
    </li>
  );
}

/**
 * 03 · The House. The same menu on a phone, a tablet and a kiosk, then
 * three cards: the devices, the venues, and what it will connect to.
 */
export function Room() {
  const { open } = useContact();
  const { devices, venues, integrations } = ROOM;
  return (
    <section id="the-house" aria-labelledby="the-house-title" className="relative isolate pb-[clamp(2.3rem,6vw,5.3rem)] pt-[clamp(2rem,5.3vw,4.7rem)] text-bone">
      <div className="container-page">
        <ChapterHead of="the-house" id="the-house-title" />

        <div className="mt-8 md:mt-12">
          <h3 className="display-lg">
            {ROOM.headline[0]} <span className="text-gold">{ROOM.headline[1]}</span>
          </h3>
          <p className="lead mt-5 max-w-[34ch] text-mist md:mt-6 md:max-w-none">{ROOM.intro}</p>
        </div>

        <Fade className="mt-8 md:mt-12">
          <Devices />
        </Fade>

        <ul className="mt-8 grid gap-4 md:mt-12 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:gap-x-5 lg:gap-y-0">
          <Column icon={TabletSmartphone} title={devices.title}>
            <p>{devices.text}</p>
          </Column>
          <Column icon={Martini} title={venues.title}>
            <ul className="space-y-3">
              {venues.items.map((v) => (
                <li key={v.name}>
                  <strong className="font-[650] text-bone">{v.name}:</strong> {v.line}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.9375rem] text-fog">
              {venues.kiosk}{" "}
              <button type="button" onClick={open} aria-haspopup="dialog" className="font-[600] text-gold underline decoration-gold/40 underline-offset-4 transition-colors hover:decoration-gold">
                {venues.kioskAsk}
              </button>
            </p>
          </Column>
          <Column icon={Plug} title={integrations.title} tag={integrations.tag}>
            <p>
              {integrations.text} <strong className="font-[650] text-bone">{integrations.payments}</strong>
            </p>
          </Column>
        </ul>
      </div>
    </section>
  );
}
