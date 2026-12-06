/**
 * Everything below the hero loads and mounts after the first render. Its code
 * downloads once the loader has lifted, and each piece mounts in idle time once
 * the hero's entrance has played. So the first download and the first render
 * (behind the loader) are only the navbar and the hero: on a phone that is what
 * decides how soon the page shows, and nothing else competes with the entrance.
 *
 * Any scroll, tap, click or key press mounts everything left as soon as its
 * code is in, and so does anything that needs a section not there yet (see
 * mountAll). A piece only mounts once its code has arrived, so nothing below
 * the hero ever renders empty and collapses.
 */
import { useSyncExternalStore, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { onRevealed } from "./loader";

/** Loads one deferred piece's code and returns its component. */
export type Piece = () => Promise<ComponentType>;

let pieces: Piece[] = [];
const loaded: ComponentType[] = [];
let count = 0;
let total = Number.POSITIVE_INFINITY;
let started = false;
const subscribers = new Set<() => void>();
const emit = () => subscribers.forEach((f) => f());
const subscribe = (f: () => void) => {
  subscribers.add(f);
  return () => subscribers.delete(f);
};

/** Milliseconds the hero's entrance takes after the loader lifts (Hero: SETTLE and the cube's fall). */
const ENTRANCE = 2400;

const INPUT = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
const onInput = () => void mountAll();

function stopListening() {
  for (const type of INPUT) window.removeEventListener(type, onInput, true);
}

const loading = new Map<number, Promise<void>>();
function load(i: number) {
  let p = loading.get(i);
  if (!p) {
    p = pieces[i]().then((c) => {
      loaded[i] = c;
    });
    loading.set(i, p);
  }
  return p;
}

const idle = (f: () => void) =>
  typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60);

/** Mounts every piece still waiting, as soon as all their code is in. Resolves once they are in the page. */
export async function mountAll() {
  if (!started) return;
  stopListening();
  if (count >= total) return;
  await Promise.all(pieces.map((_, i) => load(i)));
  if (count >= total) return;
  flushSync(() => {
    count = total;
    emit();
  });
}

/**
 * Starts loading and mounting the deferred pieces, in page order. With `now`
 * (a deep link to a section), all of them mount as soon as their code is in.
 */
export function startMounting(list: Piece[], now = false) {
  if (started) return;
  started = true;
  pieces = list;
  total = list.length;
  if (now) {
    void mountAll();
    return;
  }
  for (const type of INPUT) window.addEventListener(type, onInput, { capture: true, passive: true });
  const next = () => {
    if (count >= total) return stopListening();
    void load(count).then(() => {
      if (count < total) {
        count += 1;
        emit();
      }
      idle(next);
    });
  };
  onRevealed(() => {
    // Fetch all their code now, so each piece is ready when its turn comes.
    idle(() => pieces.forEach((_, i) => void load(i)));
    setTimeout(() => idle(next), ENTRANCE);
  });
}

/** How many deferred pieces are mounted so far. */
export const useMountedCount = () => useSyncExternalStore(subscribe, () => count, () => count);

/** The components of the first `n` pieces (all loaded: a piece only counts as mounted once it is). */
export const mountedPieces = (n: number) => loaded.slice(0, n);

/** True once every deferred piece is mounted. */
export const useAllMounted = () => useSyncExternalStore(subscribe, () => count >= total, () => true);
