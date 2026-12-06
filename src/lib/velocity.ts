/**
 * One shared, smoothed scroll velocity for every liquid on the page.
 * A single rAF loop runs only while the page is actually moving, then stops.
 * Velocity is in px per 60fps frame (positive = scrolling down).
 */
type Listener = (v: number) => void;

const listeners = new Set<Listener>();
let v = 0;
let lastY = 0;
let lastT = 0;
let raf = 0;
let running = false;

function frame(t: number) {
  const y = window.scrollY;
  const dt = Math.min(64, Math.max(1, t - lastT));
  const inst = ((y - lastY) / dt) * 16.7;
  lastY = y;
  lastT = t;
  v += (inst - v) * 0.12;
  if (Math.abs(v) < 0.04 && Math.abs(inst) < 0.04) {
    v = 0;
    listeners.forEach((fn) => fn(0));
    running = false;
    return;
  }
  listeners.forEach((fn) => fn(v));
  raf = requestAnimationFrame(frame);
}

function kick() {
  if (running || !listeners.size) return;
  running = true;
  lastT = performance.now() - 16.7;
  raf = requestAnimationFrame(frame);
}

/** Subscribe to scroll velocity. Returns an unsubscribe function. */
export function onVelocity(fn: Listener) {
  if (!listeners.size) {
    lastY = window.scrollY;
    window.addEventListener("scroll", kick, { passive: true });
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) {
      window.removeEventListener("scroll", kick);
      cancelAnimationFrame(raf);
      running = false;
      v = 0;
    }
  };
}

export const getVelocity = () => v;
