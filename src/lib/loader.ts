/**
 * The page loader (markup and styles inline in index.html, so it shows before
 * any JavaScript). A thin gold line fills as the page loads; once the film's
 * first frame is drawn and the two web fonts are in, it lifts and the page is revealed. The
 * page stays hidden until then, so nothing on it shifts as the fonts swap in.
 */
import { useSyncExternalStore } from "react";

const html = document.documentElement;
let revealed = !html.classList.contains("np-loading");
let started = false;
const subscribers = new Set<() => void>();
// Tells the inline fail-safe that the app is running and will lift the loader itself.
(window as Window & { __npApp?: boolean }).__npApp = true;

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** How full the loader's line is (0 to 1). */
export function setLoadProgress(p: number) {
  html.style.setProperty("--np-p", String(p));
}

function reveal() {
  if (revealed) return;
  revealed = true;
  html.classList.add("np-reveal");
  html.classList.remove("np-loading");
  subscribers.forEach((f) => f());
  window.setTimeout(() => {
    document.getElementById("np-loader")?.remove();
    html.classList.remove("np-reveal");
  }, 1000);
}

/**
 * Lifts the loader once the fonts are in: never sooner than `min` ms after the
 * page started loading (so it never just flashes), never later than `max` ms
 * after this call. Call it once the app has rendered.
 */
export function finishLoading({ min = 450, max = 2500 } = {}) {
  if (started || revealed) return;
  started = true;
  setLoadProgress(0.72);
  const fonts = document.fonts
    ? Promise.all([
        document.fonts.load('800 1em "Big Shoulders Display Variable"'),
        document.fonts.load('400 1em "Bricolage Grotesque Variable"'),
      ]).catch(() => undefined)
    : Promise.resolve();
  void Promise.race([Promise.all([fonts, wait(min - performance.now())]), wait(max)]).then(async () => {
    setLoadProgress(1);
    // Let the line finish filling before the loader lifts.
    await wait(160);
    reveal();
  });
}

const subscribe = (f: () => void) => {
  subscribers.add(f);
  return () => subscribers.delete(f);
};

/** Calls `f` once the loader has lifted (at once if it already has). */
export function onRevealed(f: () => void) {
  if (revealed) return f();
  const once = () => {
    subscribers.delete(once);
    f();
  };
  subscribers.add(once);
}

/** True once the loader has lifted: entrance animations above the fold wait for it. */
export const useRevealed = () => useSyncExternalStore(subscribe, () => revealed, () => true);
