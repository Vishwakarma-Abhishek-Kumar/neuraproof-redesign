/**
 * The ride's script: one night at The Night Shelf, 79.5 seconds long when it
 * plays by itself. Everything is written in seconds and read as progress
 * (0 to 1) through the ride, so scrolling and autoplay drive the same film.
 *
 * Every line of copy here is lifted verbatim from src/content/site.ts.
 */
import { DEMO, HERO, PROBLEM, PRODUCT, STORY } from "../content/site";
import { CHOSEN_HEIGHT, CHOSEN_POS, CITY, EYE, avenueZ, crossX } from "./layout";

export const LENGTH = 79.5;
/** Seconds to progress. */
export const at = (s: number) => s / LENGTH;

/* ── Chapters (the control bar's marks) ─────────────────────────────── */

export type Chapter = { id: string; label: string; s: number; /** the still that stands for it with reduced motion */ still: number };
export const CHAPTERS: Chapter[] = [
  { id: "street", label: "The street", s: 0, still: 1.5 },
  { id: "inside", label: "Inside", s: 7.5, still: 12 },
  { id: "bar", label: "The bar", s: 17.5, still: 20.5 },
  { id: "menu", label: "The menu", s: 24.5, still: 26.5 },
  { id: "lost", label: "Lost", s: 30.5, still: 37.5 },
  { id: "ask", label: "Ask", s: 42, still: 52 },
  { id: "found", label: "Found", s: 54, still: 58 },
  { id: "pour", label: "The pour", s: 60, still: 63.9 },
  { id: "together", label: "Together", s: 66, still: 69.5 },
  { id: "last-call", label: "Last call", s: 72, still: LENGTH },
];

/* ── Story beats: the timing of things in the world ─────────────────── */

export const BEATS = {
  doorOpen: [5, 7],
  /** The guest's tablet lights up. */
  screenOn: [24.3, 25.6],
  lostFlicker: [31.5, 41.5],
  explore: [46, 48.5],
  tune: [48.5, 51],
  ask: [51, 54],
  typing: [51.2, 53.4],
  beam: [54, 59.7],
  ignite: [59.1, 60.1],
  /** The bartender reaches down the aisle for the bottle, lifts it out, turns to the counter with it. */
  reach: [60, 60.8],
  lift: [60.8, 61.6],
  turn: [61.6, 62.8],
  tilt: [62.8, 63.5],
  pour: [63.5, 65.8],
  /** Righted and set down on the counter; he lets go. */
  settle: [65.8, 66.6],
  release: [66.5, 67],
  raise: [67.1, 69.3],
  lean: [66.8, 69.5],
  lastCall: [75.7, 77.1],
} as const satisfies Record<string, readonly [number, number]>;

/** 0 before the beat, 1 after it, linear through it. */
export const beat = (s: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (s - a) / (b - a)));

/* ── Text on screen ─────────────────────────────────────────────────── */

export type Cue =
  | { kind: "title"; from: number; to: number; pos: Pos; parts: Part[]; h1?: boolean }
  | { kind: "line"; from: number; to: number; pos: Pos; parts: Part[]; sub?: string }
  | { kind: "small"; from: number; to: number; pos: Pos; text: string }
  | { kind: "ask"; from: number; to: number; pos: Pos }
  | { kind: "ways"; from: number; to: number; pos: Pos }
  | { kind: "drink"; from: number; to: number; pos: Pos }
  | { kind: "end"; from: number; to: number; pos: Pos };
export type Pos = "left" | "center" | "low" | "right" | "top";
export type Part = string | { text: string; tone: "gold" | "beet" };

const p = PROBLEM.beats.map((b) => b.text);

export const CUES: Cue[] = [
  { kind: "title", from: -1, to: 3.8, pos: "left", h1: true, parts: [`${HERO.lines[0]} ${HERO.lines[1]} `, { text: `${HERO.accent}.`, tone: "gold" }] },
  { kind: "small", from: 4.1, to: 6.9, pos: "left", text: HERO.eyebrow },
  { kind: "line", from: 8.3, to: 12.1, pos: "left", parts: [`${STORY.opening} `, { text: STORY.openingAccent, tone: "gold" }] },
  { kind: "small", from: 12.4, to: 17.1, pos: "right", text: STORY.places },
  { kind: "line", from: 17.8, to: 20.9, pos: "left", parts: [p[0]] },
  { kind: "small", from: 21.1, to: 24.3, pos: "left", text: p[1] },
  { kind: "line", from: 24.7, to: 27.4, pos: "right", parts: ["Then the guest opens the menu."] },
  { kind: "line", from: 27.5, to: 30.3, pos: "right", parts: [{ text: "That is where things often break.", tone: "beet" }] },
  { kind: "small", from: 31.5, to: 34.9, pos: "center", text: p[3].split(". ")[0] + "." },
  { kind: "line", from: 35.1, to: 38.3, pos: "low", parts: [p[5]] },
  { kind: "line", from: 38.5, to: 41.8, pos: "center", parts: [{ text: p[6], tone: "beet" }] },
  { kind: "line", from: 42.5, to: 45.9, pos: "left", parts: [`${PRODUCT.title} `, { text: PRODUCT.titleAccent, tone: "gold" }] },
  { kind: "ways", from: 46.1, to: 53.9, pos: "top" },
  { kind: "ask", from: 50.9, to: 54.1, pos: "center" },
  { kind: "small", from: 54.7, to: 59.3, pos: "left", text: PRODUCT.values[0].title },
  { kind: "drink", from: 60.5, to: 65.7, pos: "right" },
  { kind: "line", from: 66.5, to: 71.3, pos: "left", parts: [{ text: PRODUCT.values[1].title, tone: "gold" }], sub: PRODUCT.values[1].line },
  { kind: "line", from: 72.3, to: 75.5, pos: "center", parts: [HERO.support] },
  { kind: "end", from: 76.7, to: LENGTH + 1, pos: "low" },
];

export const ASK = DEMO.ask;

/* ── The beam: the route the guest's question finds through the city ── */

const y = CITY.top + 0.022;
/** Corners of the route, then a climb around the chosen bottle. */
export const BEAM_ROUTE: [number, number, number][] = [
  [crossX(6), y, CITY.z0 + 0.35],
  [crossX(6), y, CITY.z0 - 0.1],
  [crossX(6) + 0.05, y, avenueZ(0) + 0.02],
  [crossX(6) + 0.3, y, avenueZ(0)],
  [crossX(10) - 0.12, y, avenueZ(0)],
  [crossX(10), y, avenueZ(0) - 0.12],
  [crossX(10), y, avenueZ(2) + 0.12],
  [crossX(10) - 0.12, y, avenueZ(2)],
  [crossX(8) + 0.12, y, avenueZ(2)],
  [crossX(8), y, avenueZ(2) + 0.12],
  [crossX(8), y, CHOSEN_POS.z - 0.02],
  [CHOSEN_POS.x + 0.07, y + 0.02, CHOSEN_POS.z + 0.02],
];
/** The helix around the chosen bottle, appended to the route by the world. */
export const BEAM_HELIX = { x: CHOSEN_POS.x, z: CHOSEN_POS.z, r: 0.072, y0: y + 0.02, y1: CITY.top + CHOSEN_HEIGHT * 0.95, turns: 1.6 };

/* ── Camera ─────────────────────────────────────────────────────────── */

export type V3 = [number, number, number];
export type CamKey = { s: number; pos: V3; at: V3; fov: number };

/** Hand-placed shots. The beam chase (54–59.7 s) is filled in from the beam's own path. */
export const CAMERA: CamKey[] = [
  { s: 0, pos: [0.6, 1.6, 44], at: [0, 2.7, 10], fov: 38 },
  { s: 2.5, pos: [0.4, 1.62, 30], at: [0, 2.5, 10], fov: 38 },
  { s: 5, pos: [0.1, 1.62, 17.5], at: [0, 2.0, 10], fov: 40 },
  { s: 6.5, pos: [0, 1.6, 12], at: [0, 1.6, 6], fov: 42 },
  { s: 8.5, pos: [0, 1.62, 8.6], at: [-0.4, 1.5, 4], fov: 45 },
  { s: 12, pos: [-1.1, 1.68, 5.6], at: [-2.2, 1.3, 2.2], fov: 45 },
  { s: 15.5, pos: [0.2, 1.66, 2.6], at: [0.2, 1.5, -3], fov: 45 },
  { s: 19.5, pos: [0, 1.95, 0.6], at: [0, 1.5, -4.4], fov: 48 },
  { s: 23, pos: [0.9, 1.75, -0.4], at: [0.3, 1.35, -3.6], fov: 46 },
  { s: 25.5, pos: [1.42, 1.6, -1.36], at: [0.5, 1.2, -2.1], fov: 40 },
  { s: 28, pos: [0.98, 1.46, -1.56], at: [0.45, 1.22, -3.2], fov: 48 },
  { s: 29.5, pos: [0.4, 1.36, -2.55], at: [0.3, 1.22, -3.9], fov: 56 },
  { s: 30.7, pos: [0.28, 1.25, -3.25], at: [0.27, 1.2, -4.3], fov: 62 },
  { s: 31.9, pos: [crossX(6), EYE, -3.62], at: [0.4, EYE + 0.01, -4.6], fov: 64 },
  { s: 33.3, pos: [0.5, EYE, avenueZ(0)], at: [1.6, EYE + 0.012, avenueZ(0)], fov: 64 },
  { s: 35.1, pos: [crossX(8) - 0.15, EYE, avenueZ(0) - 0.01], at: [crossX(8) + 0.05, EYE + 0.01, -4.6], fov: 64 },
  { s: 36.5, pos: [crossX(8), EYE + 0.002, avenueZ(1) + 0.11], at: [0.6, EYE + 0.012, avenueZ(1) - 0.04], fov: 64 },
  { s: 38.7, pos: [0.2, EYE + 0.003, avenueZ(1)], at: [-1.2, EYE + 0.02, avenueZ(1)], fov: 64 },
  { s: 40.7, pos: [crossX(4), EYE + 0.005, avenueZ(1) + 0.03], at: [crossX(4) - 0.1, EYE + 0.2, avenueZ(1) + 0.4], fov: 62 },
  { s: 42.3, pos: [crossX(4), CITY.top + 0.2, avenueZ(1) + 0.16], at: [-0.4, CITY.top + 0.15, -4.5], fov: 58 },
  { s: 44.5, pos: [-0.5, 1.62, -2.95], at: [0.1, 1.3, -5.6], fov: 52 },
  { s: 48.5, pos: [0.15, 1.7, -2.85], at: [0.4, 1.26, -5.7], fov: 50 },
  { s: 52, pos: [0.75, 1.66, -2.95], at: [0.55, 1.24, -5.5], fov: 50 },
  { s: 53.8, pos: [0.42, 1.42, -3.0], at: [crossX(6), CITY.top, -3.6], fov: 58 },
  // 54–59.7: the beam chase, generated (see world/beam.ts → chaseKeys)
  // Street level in the avenue beside the lit bottle: the bartender's hand comes down the aisle for it.
  { s: 60.1, pos: [CHOSEN_POS.x + 0.42, EYE + 0.03, avenueZ(0)], at: [CHOSEN_POS.x, CITY.top + 0.2, CHOSEN_POS.z + 0.02], fov: 60 },
  // Rising with the bottle as it leaves the shelf.
  { s: 61.4, pos: [CHOSEN_POS.x + 0.42, 1.5, avenueZ(0) - 0.04], at: [CHOSEN_POS.x - 0.02, 1.52, CHOSEN_POS.z + 0.22], fov: 54 },
  // Out over the counter, side on, as he turns to it.
  { s: 62.6, pos: [2.4, 1.62, -2.5], at: [1.05, 1.45, -3.0], fov: 46 },
  // The pour, framed wide from beside the guest: him to the waist, the glass, never below its rim.
  { s: 63.8, pos: [1.7, 1.52, -1.22], at: [0.84, 1.3, -2.39], fov: 44 },
  { s: 65.5, pos: [1.46, 1.47, -1.36], at: [0.74, 1.23, -2.29], fov: 44 },
  { s: 67.1, pos: [1.05, 1.42, -1.25], at: [0.3, 1.3, -2.4], fov: 44 },
  { s: 69.5, pos: [1.9, 1.6, -0.2], at: [0, 1.35, -2.3], fov: 40 },
  { s: 72, pos: [1.4, 1.75, 1.8], at: [0, 1.4, -2.3], fov: 42 },
  { s: 74.5, pos: [0.3, 1.75, 6.5], at: [0, 1.5, -1.5], fov: 44 },
  { s: 76.5, pos: [0, 1.85, 11.6], at: [-0.8, 2.2, 5], fov: 44 },
  { s: LENGTH, pos: [-1.3, 2.0, 19.5], at: [-2.6, 3.4, 10], fov: 42 },
];

/* ── The look: fog, light and depth range through the night ─────────── */

export type Look = {
  s: number;
  fog: number;
  /** 0 = the street's blue night, 1 = the room's amber haze, 2 = the city's violet haze. */
  tint: number;
  room: number;
  near: number;
  far: number;
};
export const LOOK: Look[] = [
  { s: 0, fog: 0.012, tint: 0, room: 1, near: 0.05, far: 160 },
  { s: 6.25, fog: 0.014, tint: 0, room: 1, near: 0.05, far: 160 },
  { s: 8.5, fog: 0.032, tint: 1, room: 1, near: 0.03, far: 60 },
  { s: 24.5, fog: 0.032, tint: 1, room: 1, near: 0.02, far: 50 },
  { s: 29.5, fog: 0.09, tint: 1.4, room: 0.6, near: 0.01, far: 30 },
  { s: 31.7, fog: 0.62, tint: 2, room: 0.22, near: 0.003, far: 10 },
  { s: 41.5, fog: 0.62, tint: 2, room: 0.22, near: 0.003, far: 10 },
  { s: 44.5, fog: 0.3, tint: 2, room: 0.22, near: 0.005, far: 14 },
  { s: 53, fog: 0.3, tint: 2, room: 0.22, near: 0.005, far: 14 },
  { s: 54.3, fog: 0.55, tint: 2, room: 0.2, near: 0.003, far: 10 },
  { s: 59.9, fog: 0.5, tint: 2, room: 0.22, near: 0.003, far: 10 },
  { s: 61.9, fog: 0.2, tint: 1.6, room: 0.45, near: 0.006, far: 20 },
  { s: 64.5, fog: 0.1, tint: 1.2, room: 0.8, near: 0.005, far: 20 },
  { s: 66.7, fog: 0.032, tint: 1, room: 1, near: 0.02, far: 60 },
  { s: 74.5, fog: 0.032, tint: 1, room: 1, near: 0.03, far: 60 },
  { s: 76.9, fog: 0.012, tint: 0, room: 1, near: 0.05, far: 160 },
  { s: LENGTH, fog: 0.012, tint: 0, room: 1, near: 0.05, far: 160 },
];
