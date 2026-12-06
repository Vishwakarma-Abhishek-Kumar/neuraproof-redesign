/**
 * The contract between the page (React, main bundle) and the ice engine (three.js,
 * lazy chunk). Nothing here imports three.
 */

/** What a chapter asks the cube to be this frame. Positions are CSS px inside the chapter's stage. */
export type CubeState = {
  x: number;
  y: number;
  size: number;
  /** Shape multipliers (the product block is a tall, thin slab). */
  shape: [number, number, number];
  /** 0–1: cracks spreading from one impact point. */
  crack: number;
  /** 0–1: the two halves drifting apart along the last crack. */
  split: number;
  /** 0–1: rounded, slumped, wet. */
  melt: number;
  /** 0–1: the four etched audience faces. */
  etch: number;
  /** 0–1: straight through the front and back faces the slab becomes see-through. */
  clear: number;
  /** -1 turns freely; 0–3 turns that face to the front. */
  face: number;
  faceTilt: [number, number];
  /** Idle turn speed multiplier. */
  spin: number;
  /** How much it leans toward the pointer. */
  tilt: number;
  visible: boolean;
  /** Per-second rate at which crack/split/melt/etch/clear/shape follow their targets. */
  ease: number;
};

export type Frame = {
  /** Stage size in CSS px. */
  w: number;
  h: number;
  /** 0 when the track's top meets the bottom of the viewport, 1 when its bottom leaves the top. */
  pass: number;
  /** 0 when the track's top reaches the top of the viewport, 1 when its bottom reaches the bottom. */
  pin: number;
  dt: number;
  /** Seconds since this chapter became the active one. */
  since: number;
  reduce: boolean;
  /** Give the cube a spin (radians per second). */
  kick(x: number, y: number): void;
  clink(strength?: number): void;
  /** Repaint the backdrop (call when what is behind the cube changes). */
  repaint(): void;
};

export type ChapterDef = {
  id: string;
  /** The element the canvas covers (must be positioned). */
  stage: HTMLElement;
  /** The element whose scroll range drives `pass`/`pin` (defaults to the stage). */
  track?: HTMLElement;
  /** z-index of the canvas inside the stage (0 puts it behind the stage's content). */
  layer?: number;
  /** Drag to spin, click to chip. */
  interactive?: boolean;
  /** Words etched on the four side faces. */
  etch?: readonly string[];
  /** Paint exactly what the page shows behind the canvas (ctx is in CSS px). */
  paint(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  enter?(cube: CubeState, f: Frame): void;
  frame(cube: CubeState, f: Frame): void;
};

export type Engine = {
  register(def: ChapterDef): () => void;
  /** Repaint a chapter's backdrop every frame for a while (cross-fades behind the cube). */
  repaintFor(id: string, ms: number): void;
};
