/**
 * The ride plays itself, slowly, by scrolling the page — so the scrollbar, the
 * keyboard and links all keep working, and the page's scroll position is the
 * one truth about where the film is. The moment the visitor scrolls, they take
 * the wheel; once they let go for a moment, the drift resumes.
 *
 * Telling our own scrolling from theirs: after each step we remember where we
 * put the page. Any scroll that lands somewhere else came from the visitor.
 */

export type Autopilot = ReturnType<typeof createAutopilot>;

type Options = {
  /** Scroll range of the ride, in page pixels. */
  range: () => { top: number; length: number };
  /** Seconds the whole ride takes when it plays itself. */
  seconds: number;
  /** How long the visitor must leave the wheel alone before the drift resumes. */
  resumeAfter?: number;
};

export function createAutopilot({ range, seconds, resumeAfter = 2.2 }: Options) {
  let playing = true;
  let lastInput = -Infinity;
  let expected = -1;
  let carry = 0;
  let jump: { from: number; to: number; t: number; dur: number } | null = null;
  const subs = new Set<() => void>();
  const emit = () => subs.forEach((f) => f());

  const onScroll = () => {
    if (expected < 0 || Math.abs(window.scrollY - expected) > 2) {
      // The visitor moved the page (wheel, keys, scrollbar, a link): they are driving now.
      lastInput = performance.now() / 1000;
      expected = -1;
      jump = null;
    }
  };
  const onInput = () => {
    lastInput = performance.now() / 1000;
    jump = null;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onInput, { passive: true });
  window.addEventListener("touchstart", onInput, { passive: true });

  const scrollTo = (y: number) => {
    const top = Math.round(y);
    expected = top;
    window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
  };

  return {
    get playing() {
      return playing;
    },
    /** True while the visitor is steering (or has just let go). */
    get steering() {
      return performance.now() / 1000 - lastInput < resumeAfter;
    },
    setPlaying(on: boolean) {
      playing = on;
      lastInput = -Infinity;
      emit();
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => void subs.delete(f);
    },
    /** Glide to a point of the ride (0–1), e.g. a chapter. */
    seek(progress: number, reduce = false) {
      const { top, length } = range();
      const to = top + Math.min(1, Math.max(0, progress)) * length;
      if (reduce) return scrollTo(to);
      jump = { from: window.scrollY, to, t: 0, dur: Math.min(2.2, 0.6 + Math.abs(to - window.scrollY) / 4000) };
      lastInput = -Infinity;
    },
    /** Call once a frame with the seconds since the last one. */
    tick(dt: number, inView: boolean) {
      const { top, length } = range();
      if (jump) {
        jump.t += dt / jump.dur;
        const t = Math.min(1, jump.t);
        const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        scrollTo(jump.from + (jump.to - jump.from) * e);
        if (t >= 1) jump = null;
        return;
      }
      if (!playing || !inView || this.steering) return;
      const y = window.scrollY;
      if (y < top - 4 || y >= top + length - 1) return;
      carry += (length / seconds) * Math.min(dt, 0.1);
      if (carry < 1) return;
      const step = Math.floor(carry);
      carry -= step;
      scrollTo(Math.min(top + length, y + step));
    },
    dispose() {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchstart", onInput);
      subs.clear();
    },
  };
}
