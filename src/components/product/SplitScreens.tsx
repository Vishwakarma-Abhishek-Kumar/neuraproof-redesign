import type { ReactNode } from "react";
import { ChevronDown, Heart, Menu, SlidersHorizontal, Sparkles } from "lucide-react";
import { DEMO } from "../../content/site";
import { BottleMark } from "../Chapter";
import { AppMark } from "./AppUI";

/**
 * The app on a wide screen (its tablet layout): the header, categories and
 * chips run across the top; under them the menu, with the guest's wishlist
 * docked on the right. Pictures only: the frames they sit in are one image to
 * assistive tech.
 */

/** The app's newer theme: warm black and gold. */
const ACCENT = "#e6b565";

function Thumb({ tint }: { tint?: string }) {
  if (!tint) return <img src={DEMO.photo} alt="" className="size-full rounded-xl object-cover object-[50%_45%]" />;
  return (
    <span className="flex size-full items-center justify-center rounded-xl bg-white/[0.06]" style={{ color: tint }}>
      <BottleMark className="h-[74%] w-auto" />
    </span>
  );
}

function Like({ on, className = "size-6" }: { on: boolean; className?: string }) {
  return <Heart className={`shrink-0 ${className}`} strokeWidth={1.7} color={on ? ACCENT : "#fff"} fill={on ? ACCENT : "none"} />;
}

function Wishlist() {
  const saved = [{ name: DEMO.name, note: DEMO.spirit, tint: undefined as string | undefined }, ...DEMO.whisky.list.filter((d) => d.liked).map((d) => ({ name: d.name, note: d.spirit, tint: d.tint }))];
  return (
    <div className="flex w-[34%] shrink-0 flex-col border-l border-white/15 pl-4">
      <div className="relative flex h-12 items-center justify-center text-[1.05rem] font-semibold text-white">
        Wishlist
        <span className="absolute right-0 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#e6b565] px-1.5 text-[0.8rem] font-bold text-[#14100c]">{saved.length}</span>
      </div>
      <ul className="mt-2 flex flex-col gap-3">
        {saved.map((d) => (
          <li key={d.name} className="rounded-2xl border border-[#4a3d28] bg-[#1d1914] p-3">
            <div className="flex items-start justify-between">
              <span className="block size-14">
                <Thumb tint={d.tint} />
              </span>
              <Like on className="size-5" />
            </div>
            <p className="mt-2 text-[0.98rem] font-semibold leading-tight text-white">{d.name}</p>
            <p className="mt-1 text-[0.85rem] text-[#d9b06a]">{d.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Shell({ category, tab, chips, children }: { category: string; tab: string; chips: string[]; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-[#14100c] px-5 font-sans text-[#f3ece1]">
      <div className="flex items-center justify-between pb-4 pt-5 text-[1.1rem]">
        <AppMark className="h-8 w-7" />
        <span>{DEMO.appName}</span>
        <Menu className="size-6" strokeWidth={1.7} />
      </div>
      <div className="flex items-center gap-4 pb-4">
        <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#e6b565] px-4 py-1.5 text-[1.05rem] font-semibold text-[#d9b06a]">
          {category} <ChevronDown className="size-4" strokeWidth={2.5} />
        </span>
        <span className="h-7 w-px bg-white/20" />
        <span className="border-b-2 border-[#e6b565] pb-0.5 text-[1rem] font-medium text-[#d9b06a]">{tab}</span>
      </div>
      <div className="flex gap-2 overflow-hidden whitespace-nowrap border-t border-white/15 py-3.5">
        {chips.map((c) => (
          <span key={c} className="shrink-0 rounded-full border border-white/45 px-3.5 py-1.5 text-[0.92rem]">
            {c}
          </span>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 gap-4 pb-5">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-12 shrink-0 items-center justify-center gap-6 text-[1.05rem] font-semibold text-white">
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-5 text-[#e6b565]" /> Tune
            </span>
            <span className="h-5 w-px bg-white/20" />
            <span className="inline-flex items-center gap-2">
              <Sparkles className="size-5 text-[#e6b565]" /> Ask
            </span>
          </div>
          <div className="mt-2 flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
        <Wishlist />
      </div>
    </div>
  );
}

/** The tablet: one cocktail's card, filling the menu's side. */
export function CocktailSplit() {
  return (
    <Shell category={DEMO.category} tab={DEMO.tab} chips={DEMO.chips}>
      <div className="relative isolate flex-1 overflow-hidden rounded-[1.5rem] bg-[#120d0a] p-5">
        <img src={DEMO.photo} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.6)_0%,transparent_28%,transparent_70%,rgba(0,0,0,0.7)_100%)]" />
        <span className="absolute right-[3.7rem] top-[3.7rem] -translate-y-1/2 translate-x-1/2 rotate-45 whitespace-nowrap bg-gradient-to-r from-[#E2A940] to-[#F2C060] px-16 py-1.5 text-[0.62rem] font-extrabold uppercase tracking-[0.1em] text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]">
          {DEMO.ribbon}
        </span>
        <p className="max-w-[12ch] text-[1.5rem] font-semibold leading-[1.08] text-white">{DEMO.name}</p>
        <p className="mt-1.5 text-[1rem] leading-tight text-white/85">{DEMO.description}</p>
        <span className="absolute right-5 top-[56%]">
          <Like on className="size-8" />
        </span>
        <div className="absolute inset-x-5 bottom-5 flex items-end justify-between">
          <div>
            <div className="border-l-2 border-[#F2C060] pl-3 text-[1.1rem] leading-snug">
              {DEMO.tasteCues.map((t) => (
                <span key={t} className="block">
                  {t}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[1.1rem] font-bold uppercase tracking-[0.04em]">{DEMO.spirit}</p>
          </div>
          <span className="text-[1.4rem] font-semibold">{DEMO.price}</span>
        </div>
      </div>
    </Shell>
  );
}

/** The kiosk: Explore, on whisky, with several drinks to browse. */
export function WhiskySplit() {
  const { category, tab, chips, list } = DEMO.whisky;
  return (
    <Shell category={category} tab={tab} chips={chips}>
      <ul className="flex flex-1 flex-col gap-2.5 overflow-hidden">
        {list.map((d) => (
          <li key={d.name} className="flex min-h-0 flex-1 items-center gap-3 rounded-2xl border border-[#4a3d28] bg-[#1d1914] px-3 py-2">
            <span className="block h-[4.6rem] w-14 shrink-0">
              <Thumb tint={d.tint} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[1.1rem] font-semibold leading-tight text-white">{d.name}</span>
              <span className="mt-0.5 block text-[0.9rem] leading-tight text-white/65">{d.from}</span>
              <span className="mt-1 block text-[0.9rem] leading-tight text-[#d9b06a]">{d.taste}</span>
            </span>
            <span className="self-start pt-1">
              <Like on={d.liked} className="size-5" />
            </span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
