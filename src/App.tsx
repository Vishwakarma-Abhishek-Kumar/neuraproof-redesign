import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { mountedPieces, startMounting, useMountedCount, type Piece } from "./lib/mount";
import { startSmoothScroll } from "./lib/smooth";
import { ContactProvider } from "./components/ContactContext";
import { ContactModal } from "./components/ContactModal";
import { Navbar } from "./components/Navbar";
import { Ride } from "./ride/Ride";
import { IceLayer } from "./ice/IceLayer";

/**
 * Everything below the hero, in page order, the footer last. Each is its own
 * download (GSAP comes with the sections that use it) and mounts after the
 * first render: see lib/mount.
 */
const BELOW: Piece[] = [
  () => import("./sections/Story").then((m) => m.Story),
  () => import("./components/Marquee").then((m) => m.Marquee),
  () => import("./sections/Problem").then((m) => m.Problem),
  () => import("./sections/Product").then((m) => m.Product),
  () => import("./sections/Room").then((m) => m.Room),
  () => import("./sections/LocationSection").then((m) => m.LocationSection),
  () => import("./sections/FinalCTA").then((m) => m.FinalCTA),
  () => import("./components/Footer").then((m) => m.Footer),
];
const SECTIONS = BELOW.length - 1;

/** A deep link (/#the-product or /?section=the-product), read once. */
const deepLink = () => {
  const id = location.hash.slice(1) || new URLSearchParams(location.search).get("section");
  // What We're Making is now part of What Your Bar Gains: old links to it land there.
  return id === "what-we-are-making" ? "the-product" : id;
};

export default function App() {
  const mounted = useMountedCount();
  const all = mounted >= BELOW.length;
  const shown = mountedPieces(mounted);
  const Footer = shown[SECTIONS];

  useEffect(() => {
    // The wheel glides instead of jumping, everywhere on the page (see lib/smooth).
    startSmoothScroll();
    // A deep link needs its section at once; otherwise the rest of the page mounts in idle time.
    startMounting(BELOW, Boolean(deepLink()));
    // The loader lifts once the ride's first frame is drawn (see ride/Ride).
  }, []);

  useEffect(() => {
    if (!all) return;
    // The whole page is in: land a deep link on its section. (No global ScrollTrigger.refresh() here:
    // each section's triggers measure themselves as it mounts, below everything already in place, and
    // a refresh resets the scroll position, which would cut short a smooth scroll already under way.)
    const id = deepLink();
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "auto" }), 120);
    return () => clearTimeout(t);
  }, [all]);

  return (
    <MotionConfig reducedMotion="user">
      <ContactProvider>
        <a
          href="#main"
          className="sr-only z-[110] rounded-full bg-gold px-5 py-3 font-[650] text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Navbar />
        <main id="main" className="isolate overflow-x-clip">
          {/* The ice cube from the film's drink, under the sections below the hero (see ice/IceLayer). */}
          <IceLayer />
          <Ride />
          {shown.slice(0, SECTIONS).map((Section, i) => (
            <Section key={i} />
          ))}
          {/* Holds the page's length (and the scrollbar) until the rest is in, so nothing shifts. */}
          {!all && <div aria-hidden="true" className="h-[150svh]" />}
        </main>
        {Footer && <Footer />}
        <ContactModal />
      </ContactProvider>
    </MotionConfig>
  );
}
