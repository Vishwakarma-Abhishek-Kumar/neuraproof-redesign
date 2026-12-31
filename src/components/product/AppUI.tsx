import { ChevronDown, Heart, Menu, SlidersHorizontal, Sparkles } from "lucide-react";
import { DEMO } from "../../content/site";

/**
 * Faithful re-creations of the NeuraProof app screens shown on the live site.
 * They wear the app's newer warm black and gold theme, so the product is depicted
 * as it is — the editorial frame around them changes, the app does not.
 */

export function AppMark({ className = "size-6" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 bg-[#F2C060] ${className}`}
      style={{ mask: "url(/product/logo-mark.svg) center / contain no-repeat", WebkitMask: "url(/product/logo-mark.svg) center / contain no-repeat" }}
    />
  );
}

export function AppTabs() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#e6b565] px-3.5 py-1.5 text-[0.9rem] font-semibold text-[#d9b06a]">
        {DEMO.category} <ChevronDown aria-hidden="true" className="size-3" strokeWidth={2.5} />
      </span>
      <span aria-hidden="true" className="h-6 w-px bg-white/20" />
      <span className="border-b-2 border-[#e6b565] pb-0.5 text-[0.82rem] font-medium text-[#d9b06a]">{DEMO.tab}</span>
    </div>
  );
}

export function AppChips({ className = "" }: { className?: string }) {
  return (
    <div className={`flex gap-1.5 overflow-hidden whitespace-nowrap [mask-image:linear-gradient(90deg,#000_72%,transparent)] ${className}`}>
      {DEMO.chips.map((c) => (
        <span key={c} className="shrink-0 rounded-full border border-white/45 px-2.5 py-1 text-[0.7rem] text-[#f3ece1]">
          {c}
        </span>
      ))}
    </div>
  );
}

/** Small numbered marker used to key callouts on small screens. */
function Marker({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute z-10 flex size-6 items-center justify-center rounded-full bg-gold text-[0.7rem] font-[750] text-ink shadow xl:hidden"
      data-marker
    >
      {n}
    </span>
  );
}

/**
 * The app open on the demo drink. `fill`: it takes its frame's full height.
 * `markers`: numbered for the callouts, on small screens.
 */
export function AppScreen({ fill = false, markers = false }: { fill?: boolean; markers?: boolean }) {
  return (
    <div className={`bg-[#14100c] font-sans text-[#f3ece1] ${fill ? "flex h-full flex-col" : "overflow-hidden rounded-[2.2rem]"}`}>
      <div className="flex items-center justify-between px-5 pb-3 pt-4 text-[0.95rem]">
        <AppMark className="h-6 w-5" />
        <span>{DEMO.appName}</span>
        <Menu aria-hidden="true" className="size-5" strokeWidth={1.7} />
      </div>
      <div className="px-4 pb-3">
        <AppTabs />
      </div>
      <AppChips className="border-t border-white/15 px-4 py-2.5" />
      <div className="flex items-center justify-center gap-5 pb-3 pt-1 text-[0.9rem] font-semibold text-white">
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal aria-hidden="true" className="size-4 text-[#e6b565]" /> Tune
        </span>
        <span aria-hidden="true" className="h-4 w-px bg-white/20" />
        <span className="inline-flex items-center gap-2">
          <Sparkles aria-hidden="true" className="size-4 text-[#e6b565]" /> Ask
        </span>
      </div>

      <div className={`relative isolate mx-2.5 mb-2.5 overflow-hidden rounded-[1.35rem] bg-[#120d0a] px-5 pt-4 ${fill ? "flex-1" : "min-h-[22rem] sm:min-h-[27rem]"}`}>
        <img
          src={DEMO.photo}
          alt={`${DEMO.name} cocktail`}
          width={720}
          height={964}
          loading="lazy"
          decoding="async"
          data-callout="drink"
          className={`absolute inset-0 -z-20 h-full w-full object-cover ${fill ? "object-[50%_50%]" : "object-[50%_60%]"}`}
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.55)_0%,transparent_26%,transparent_72%,rgba(0,0,0,0.6)_100%)]" />
        <span className="relative block" style={{ left: "52%", top: "9rem" }}>
          {markers && <Marker n={4} />}
        </span>

        {/* Centred on a square in the corner, so its words are in the middle of the part that shows */}
        <span
          data-callout="ribbon"
          className="absolute right-[3.4rem] top-[3.4rem] -translate-y-1/2 translate-x-1/2 whitespace-nowrap rotate-45 bg-gradient-to-r from-[#E2A940] to-[#F2C060] px-14 py-1.5 text-center text-[0.56rem] font-extrabold uppercase leading-[1.2] tracking-[0.1em] text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]"
        >
          {DEMO.ribbon}
        </span>
        <span className="absolute right-[2.95rem] top-[1.45rem]">
          {markers && <Marker n={3} />}
        </span>

        <p data-callout="name" className="relative pr-[5.25rem] font-sans [text-wrap:wrap] text-[1.2rem] font-semibold leading-[1.12] tracking-normal text-white">
          <span className="absolute -left-5 top-1">
            {markers && <Marker n={1} />}
          </span>
          {DEMO.name}
        </p>
        <p className="mt-1 text-[0.9rem] leading-tight text-white/80">{DEMO.description}</p>

        <Heart aria-hidden="true" className="absolute right-5 top-[57%] size-7 text-white" strokeWidth={1.6} />

        <div className="absolute inset-x-5 bottom-4 flex items-end justify-between">
          <div>
            <div data-callout="taste" className="relative border-l-2 border-[#F2C060] pl-2.5 text-[0.9rem] leading-normal">
              <span className="absolute -left-7 top-2">
                {markers && <Marker n={2} />}
              </span>
              {DEMO.tasteCues.map((t) => (
                <span key={t} className="block">
                  {t}
                </span>
              ))}
            </div>
            <div data-callout="spirit" className="relative mt-3 text-[0.95rem] font-bold uppercase tracking-[0.04em]">
              {DEMO.spirit}
              <span className="absolute -right-7 top-0">
                {markers && <Marker n={6} />}
              </span>
            </div>
          </div>
          <span data-callout="price" className="relative text-lg font-semibold">
            <span className="absolute -left-7 top-0.5">
              {markers && <Marker n={5} />}
            </span>
            {DEMO.price}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PhoneMockup() {
  return (
    <figure
      className="relative z-[1] mx-auto w-[18.5rem] max-tab:[zoom:0.84] rounded-[2.9rem] bg-void-2 p-[11px] shadow-[0_0_0_1.5px_rgb(239_232_221/0.16),0_60px_90px_-40px_rgb(0_0_0/0.8)] tab:w-[20.5rem] xl:w-[18.5rem] 2xl:w-[20.5rem]"
      aria-label={`NeuraProof menu app showing the ${DEMO.name} cocktail`}
    >
      <AppScreen markers />
    </figure>
  );
}
