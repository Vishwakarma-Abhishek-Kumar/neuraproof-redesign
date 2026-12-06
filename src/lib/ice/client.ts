/**
 * The page side of the ice: loads the engine (three.js) after the page has
 * finished loading, and lets sections register their chapter. No three.js here.
 */
import { useEffect, useRef } from "react";
import type { ChapterDef, Engine } from "./types";
import { useMediaQuery } from "../../hooks/useMediaQuery";

let engine: Promise<Engine | null> | null = null;

export function loadIce(): Promise<Engine | null> {
  engine ??= new Promise((resolve) => {
    const go = () =>
      Promise.all([import("./engine"), document.fonts.ready])
        .then(([m]) => resolve(m.createEngine()))
        .catch(() => resolve(null));
    const idle = () => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 300));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });
  return engine;
}

/** The 3D cube runs on desktop-sized screens with a mouse or trackpad. */
export const useIce = () => useMediaQuery("(min-width: 1024px) and (hover: hover) and (pointer: fine)");

/**
 * Registers a chapter while `enabled`. `make` is called once the engine is ready;
 * read changing values through refs inside it.
 */
export function useIceChapter(enabled: boolean, make: () => ChapterDef | null) {
  const latest = useRef(make);
  latest.current = make;
  useEffect(() => {
    if (!enabled) return;
    let off: (() => void) | undefined;
    let cancelled = false;
    void loadIce().then((e) => {
      if (!e || cancelled) return;
      const def = latest.current();
      if (def) off = e.register(def);
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, [enabled]);
}

/** Ask the engine to repaint a chapter's backdrop every frame for a while. */
export function repaintIce(id: string, ms: number) {
  void engine?.then((e) => e?.repaintFor(id, ms));
}
