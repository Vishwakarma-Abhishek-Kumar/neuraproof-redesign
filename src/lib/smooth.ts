/**
 * Smooth scrolling for the whole page (Lenis): a turn of the wheel glides
 * instead of jumping a notch at a time. It moves the page's real scroll
 * position, so everything that reads window.scrollY (the ride, the ice, the
 * reveals, ScrollTrigger) simply follows, and links, keys and the scrollbar keep
 * working. Touch keeps the device's own scrolling; with reduced motion Lenis
 * stands aside. Scrollers inside the page (the menu, the dialog) scroll as
 * they are (data-lenis-prevent, or any element that can scroll that way).
 */
import Lenis from "lenis";
import "lenis/dist/lenis.css";

let lenis: Lenis | null = null;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/*
 * The glide is stepped here, not by Lenis's own loop, and anything drawn from
 * the scroll position (the ice, the ride) calls syncScroll first in its frame:
 * the page moves, then the 3D is drawn for where it now is. Otherwise, when a
 * glide starts its frame can fall after theirs, and the cube trails the words it
 * sits beside by a frame, a small shudder all the way down.
 */
let raf = 0;
/** The next step starts the glide's clock afresh (after an idle spell its last time is stale). */
let fresh = true;

function step(time: number) {
  if (!lenis) return;
  if (fresh) {
    lenis.time = time - 1000 / 60;
    fresh = false;
  }
  // Called more than once in a frame (same timestamp), the later calls move nothing.
  lenis.raf(time);
}

function loop(time: number) {
  raf = 0;
  step(time);
  if (lenis?.isScrolling) raf = requestAnimationFrame(loop);
  else fresh = true;
}

function wake() {
  if (raf || !lenis) return;
  fresh = true;
  raf = requestAnimationFrame(loop);
}

/** Call at the start of any frame that reads the scroll position: brings the glide up to this frame first. */
export function syncScroll(now: number) {
  if (lenis?.isScrolling === "smooth") step(now);
}

export function startSmoothScroll() {
  if (lenis) return;
  lenis = new Lenis({
    // A glide that settles in about a quarter of a second: smooth, never behind the hand.
    lerp: 0.1,
    wheelMultiplier: 0.9,
    autoRaf: false,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
  lenis.on("virtual-scroll", wake);
  if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis;
}

/** Brings an element to the top of the screen (minding the navbar's scroll padding): a glide, or at once. */
export function scrollToElement(el: HTMLElement, smooth: boolean) {
  if (!lenis || lenis.prefersReducedMotion) {
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    return;
  }
  const distance = Math.abs(el.getBoundingClientRect().top);
  lenis.scrollTo(el, smooth ? { duration: Math.min(2.4, 0.9 + distance / 6000), easing: easeInOut, force: true } : { immediate: true, force: true });
  wake();
}

/** Lets a glide in progress go: something else (the ride's own seek) is about to move the page. */
export function settleScroll() {
  if (lenis?.isScrolling === "smooth") lenis.scrollTo(window.scrollY, { immediate: true, force: true });
}

/** Holds the page still under an open dialog, and lets it go again. */
export function holdScroll(on: boolean) {
  if (on) lenis?.stop();
  else lenis?.start();
}
