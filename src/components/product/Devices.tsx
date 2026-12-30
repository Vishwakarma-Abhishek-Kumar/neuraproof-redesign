import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DEMO } from "../../content/site";
import { AppScreen } from "./AppUI";

/** The scene is drawn at one of these widths (px) and scaled to the space it has: spread out, or on phones, overlapping. */
const SPREAD = { w: 1380, phone: 40, tablet: 404, kiosk: 978 };
const HUDDLE = { w: 880, phone: 0, tablet: 196, kiosk: 512 };
const HEIGHT = 866;
/** The table, from its back edge to the foot of its front one. */
const TABLE = 170;

/** The app at `w` by `h`, drawn `k` times its size. */
function Screen({ w, h, k, radius }: { w: number; h: number; k: number; radius: number }) {
  return (
    <div className="relative overflow-hidden bg-[#07090d]" style={{ width: w * k, height: h * k, borderRadius: radius }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${k})` }}>
        <AppScreen fill />
      </div>
    </div>
  );
}

const SHELL = "bg-void-2 shadow-[0_0_0_1.5px_rgb(239_232_221/0.2)]";

/** One device on the table, its foot `up` from the scene's bottom, with its shadow and its reflection in the varnish. */
function Standing({ left, up, z, children }: { left: number; up: number; z: number; children: ReactNode }) {
  return (
    <div className="absolute" style={{ left, bottom: up, zIndex: z }}>
      <div className="absolute inset-x-0 top-full h-[78px] overflow-hidden opacity-30 [mask-image:linear-gradient(#000,transparent)]">
        <div className="-scale-y-100 blur-[2px]">{children}</div>
      </div>
      <div className="absolute -inset-x-[7%] -bottom-[17px] h-[36px] rounded-[50%] bg-black/75 blur-[11px]" />
      <div className="absolute -bottom-[4px] inset-x-[5%] h-[9px] rounded-[50%] bg-black/90 blur-[3px]" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The low metal dock that holds the phone or the tablet upright. */
function Dock({ w }: { w: number }) {
  return (
    <div
      className="relative mx-auto -mt-[12px] h-[24px] rounded-[7px_7px_4px_4px] bg-[linear-gradient(90deg,#15110e,#4a4038_50%,#15110e)] shadow-[inset_0_1.5px_0_rgb(255_225_185/0.35)]"
      style={{ width: w }}
    />
  );
}

/**
 * The same menu on a guest's phone, the bar's tablet and a kiosk, standing
 * side by side on a bar table. One picture to assistive tech.
 */
export function Devices() {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const at = width >= 700 ? SPREAD : HUDDLE;
  const k = Math.min(1, width / at.w);
  const scene: CSSProperties = { width: at.w, height: HEIGHT, marginLeft: -at.w / 2, transform: `scale(${k})` };

  return (
    <div
      ref={host}
      role="img"
      aria-label={`The NeuraProof menu showing the ${DEMO.name} cocktail on a phone, a tablet and a kiosk`}
      className="relative overflow-x-clip"
      style={{ height: HEIGHT * k }}
    >
      {/* A little bar light on the wall behind them */}
      <div className="absolute inset-0 bg-[radial-gradient(50%_65%_at_50%_82%,rgb(200_129_58/0.17),transparent_75%)]" />
      {width > 0 && (
        <div aria-hidden="true" className="absolute bottom-0 left-1/2 origin-bottom" style={scene}>
          <img
            src="/images/bar-table-1840.webp"
            srcSet="/images/bar-table-920.webp 920w, /images/bar-table-1840.webp 1840w"
            sizes={`${Math.round(at.w * k)}px`}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-x-0 bottom-0 w-full max-w-none"
            style={{ height: TABLE }}
          />
          <Standing left={at.phone} up={80} z={2}>
            <div className={`rounded-[42px] p-[9px] ${SHELL}`}>
              <Screen w={290} h={654} k={0.85} radius={33} />
            </div>
            <Dock w={150} />
          </Standing>
          <Standing left={at.tablet} up={90} z={1}>
            <div className={`rounded-[34px] p-[14px] ${SHELL}`}>
              <Screen w={400} h={620} k={1.1} radius={20} />
            </div>
            <Dock w={250} />
          </Standing>
          <Standing left={at.kiosk} up={102} z={0}>
            <div className={`relative rounded-[26px] px-[16px] pb-[42px] pt-[42px] ${SHELL}`}>
              <span className="absolute left-1/2 top-[18px] size-[7px] -translate-x-1/2 rounded-full bg-bone/25" />
              <Screen w={290} h={600} k={1} radius={10} />
            </div>
            {/* Its stand */}
            <div className="mx-auto h-[60px] w-[76px] bg-[linear-gradient(90deg,#0b0908,#2a2521_45%,#0b0908)]" />
            <div className="mx-auto h-[14px] w-[250px] rounded-t-[8px] bg-[linear-gradient(90deg,#14110f,#37312b_50%,#14110f)]" />
          </Standing>
        </div>
      )}
    </div>
  );
}
