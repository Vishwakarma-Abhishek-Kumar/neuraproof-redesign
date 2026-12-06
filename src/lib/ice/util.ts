export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where `v` sits between a and b, 0–1. */
export const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * A dropped object settling: starts `from` (relative to rest) and comes to rest
 * at 0 with a little bounce. t in seconds.
 */
export function fall(t: number, from: number, freq = 9.5, damping = 0.55) {
  if (t <= 0) return from;
  const wd = freq * Math.sqrt(1 - damping * damping);
  const k = Math.exp(-damping * freq * t);
  return from * k * (Math.cos(wd * t) + ((damping * freq) / wd) * Math.sin(wd * t));
}
