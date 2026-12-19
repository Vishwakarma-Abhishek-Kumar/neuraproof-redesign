/**
 * Which build of the 3D scenes (the ride, the ice) a device gets: small
 * screens, touch, few cores or little memory get the lighter one. Every other
 * machine, integrated graphics included, gets the full look (bloom and all)
 * and, if its frames run slow, draws it at fewer pixels (see createResolution).
 * Decided once per page.
 */
let lite: boolean | null = null;

export function isLite() {
  if (lite === null) {
    lite =
      window.matchMedia("(max-width: 900px), (pointer: coarse)").matches ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  }
  return lite;
}

/**
 * The screen's own frame interval (16.7 ms at 60 Hz, 8.3 at 120), measured
 * once per page while the scenes load: the quick end of 40 frames, so frames
 * the loading slows do not count. Until it is known, Infinity.
 */
let screenPace = Infinity;
let measuring = false;
function measureScreen() {
  if (measuring) return;
  measuring = true;
  const gaps: number[] = [];
  let last = 0;
  const step = (now: number) => {
    if (last && now - last < 250) gaps.push(now - last);
    last = now;
    if (gaps.length < 40) {
      requestAnimationFrame(step);
      return;
    }
    gaps.sort((a, b) => a - b);
    screenPace = Math.min(screenPace, gaps[Math.floor(gaps.length * 0.1)]);
  };
  requestAnimationFrame(step);
}

type Resolution = {
  /** The pixel ratio to draw at now (apply it before the first frame). */
  readonly ratio: number;
  /** Call once a frame while drawing. */
  tick: (now: number) => void;
  /** After a pause (out of view, hidden tab): the next interval is not a frame. */
  reset: () => void;
};

/**
 * Draws at the most pixels the machine keeps up with. `levels` are pixel
 * ratios, sharpest first (keep them few and close: every level below the
 * first is a softer picture). Frames are judged in windows of about a second:
 *
 * - Down a level when over a third of a window's frames run slow: well past
 *   the screen's pace (so a screen capped at 30 fps is not slow), never under
 *   25 ms, always over 45 ms.
 * - Back up after three windows in a row with nearly every frame on time; a
 *   step up that does not hold goes straight back down, and that level waits
 *   twice as long before it is tried again (three tries, then not this visit).
 *
 * Every visit starts at the sharpest level: nothing is remembered, so a slow
 * moment (another app busy, a throttled window) never leaves the page soft.
 */
export function createResolution(levels: number[], apply: (ratio: number) => void): Resolution {
  measureScreen();
  let level = 0;
  let last = 0;
  let quietUntil = 0;
  let pace = Infinity;
  const stretch: number[] = [];
  let span = 0;
  let good = 0;
  const fails = levels.map(() => 0);
  /** The level just stepped up to, on trial until it has held for a while. */
  let trial = -1;
  let held = 0;

  function set(next: number) {
    level = next;
    apply(levels[level]);
    // Resizing the buffers is a hitch of its own: not judged.
    quietUntil = -1;
    stretch.length = 0;
    span = 0;
    good = 0;
    held = 0;
  }

  function judge() {
    const n = stretch.length;
    const sorted = [...stretch].sort((a, b) => a - b);
    pace = Math.min(pace, screenPace, sorted[Math.floor(n * 0.05)]);
    const slowAt = Math.min(45, Math.max(pace * 1.6, 25));
    const onTime = Math.max(pace * 1.25, 20);
    const slow = stretch.filter((d) => d > slowAt).length;
    const quick = stretch.filter((d) => d <= onTime).length;
    stretch.length = 0;
    span = 0;

    const onTrial = trial === level;
    // On trial, any real share of slow frames means the step up did not hold.
    if (slow > n * (onTrial ? 0.15 : 1 / 3)) {
      if (onTrial) {
        fails[level]++;
        trial = -1;
      }
      if (level < levels.length - 1) set(level + 1);
      return;
    }
    if (onTrial && ++held >= 8) trial = -1;
    good = quick >= n * 0.95 ? good + 1 : 0;
    const up = level - 1;
    if (up >= 0 && fails[up] < 3 && good >= 3 * 2 ** fails[up]) {
      trial = up;
      set(up);
    }
  }

  return {
    get ratio() {
      return levels[level];
    },
    tick(now: number) {
      const dt = now - last;
      last = now;
      // A gap (a hidden tab, a stall while something loads) is not a frame rate.
      if (dt > 250 || dt <= 0) return;
      if (quietUntil === -1) quietUntil = now + 600;
      if (!quietUntil) quietUntil = now + 2000;
      if (now < quietUntil) return;
      stretch.push(dt);
      span += dt;
      if (span >= 1000 && stretch.length >= 20) judge();
    },
    reset() {
      last = 0;
      if (quietUntil !== 0) quietUntil = -1;
      stretch.length = 0;
      span = 0;
    },
  };
}
