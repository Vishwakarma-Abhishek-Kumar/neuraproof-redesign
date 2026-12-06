/**
 * The clink: a short glassy tone, synthesised (no audio file). Off until the
 * visitor turns sound on, and only ever played in answer to something they did.
 */
let ctx: AudioContext | null = null;
let on = false;
const subs = new Set<(on: boolean) => void>();

function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export const sound = {
  get on() {
    return on;
  },
  set(value: boolean) {
    on = value;
    if (on) audio();
    subs.forEach((fn) => fn(on));
  },
  subscribe(fn: (on: boolean) => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
};

export function clink(strength = 1) {
  if (!on) return;
  const c = audio();
  const t = c.currentTime;
  const out = c.createGain();
  out.gain.value = 0.16 * Math.min(1, strength);
  out.connect(c.destination);
  [2380, 3760, 5190, 6880].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = f * (0.985 + Math.random() * 0.03);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1 / (i + 1), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42 - i * 0.07);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.45);
  });
}
