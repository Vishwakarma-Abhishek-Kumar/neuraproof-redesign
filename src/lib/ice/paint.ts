/**
 * Helpers for painting, in 2D, what the page shows behind the cube, so the ice
 * refracts the real thing. Everything is measured from the DOM, relative to the
 * chapter's stage. No three.js here.
 */
export const VOID = "#050403";

export type Glow = { x: number; y: number; rgb: [number, number, number]; alpha: number; stop: number };

const rgba = ([r, g, b]: Glow["rgb"], a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;

/** CSS background-image for a set of glows (circle, farthest-corner, like the canvas version). */
/** Laid over a section's glows: they fade to the page colour at its top and bottom edges. */
const EDGE_FADE = `linear-gradient(to bottom, ${VOID} 0%, rgba(5, 4, 3, 0) 14%, rgba(5, 4, 3, 0) 86%, ${VOID} 100%)`;

/**
 * A section's glows as CSS backgrounds. They fade out toward its top and bottom,
 * so a glow never stops in a hard line where the next section begins.
 */
export const glowCss = (glows: Glow[]) =>
  [EDGE_FADE, ...glows.map((g) => `radial-gradient(circle farthest-corner at ${g.x * 100}% ${g.y * 100}%, ${rgba(g.rgb, g.alpha)} 0%, ${rgba(g.rgb, 0)} ${g.stop * 100}%)`)].join(", ");

export function paintGlows(ctx: CanvasRenderingContext2D, w: number, h: number, glows: Glow[], base = VOID) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (const g of [...glows].reverse()) {
    const cx = g.x * w;
    const cy = g.y * h;
    const r = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, rgba(g.rgb, g.alpha));
    grad.addColorStop(g.stop, rgba(g.rgb, 0));
    grad.addColorStop(1, rgba(g.rgb, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

/** Opacity of an element including its ancestors up to the stage. */
function opacityOf(el: Element, stage: HTMLElement) {
  let o = 1;
  for (let n: Element | null = el; n && n !== stage; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
  return o;
}

/** Every word under `roots`, at its exact position, font, weight, colour and tracking. */
export function paintTexts(ctx: CanvasRenderingContext2D, stage: HTMLElement, roots: (Element | null)[]) {
  const origin = stage.getBoundingClientRect();
  const range = document.createRange();
  ctx.textBaseline = "alphabetic";
  for (const root of roots) {
    if (!root) continue;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue ?? "";
      const el = node.parentElement;
      if (!text.trim() || !el) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden") continue;
      const alpha = opacityOf(el, stage);
      if (alpha < 0.01) continue;
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      ctx.fillStyle = cs.color;
      ctx.globalAlpha = alpha;
      const m = ctx.measureText(text);
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      // Words wrapped over several lines: draw each line's part only when the node is a single word.
      const r = rects[0];
      if (!r || rects.length > 1) continue;
      const baseline = r.top - origin.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      ctx.fillText(text, r.left - origin.left, baseline);
    }
  }
  ctx.globalAlpha = 1;
  range.detach();
}

/** An <img> as the page shows it: object-fit cover, its object-position, filter and opacity. */
export function paintImage(ctx: CanvasRenderingContext2D, stage: HTMLElement, img: HTMLImageElement | null | undefined, alpha = 1) {
  if (!img || !img.complete || !img.naturalWidth) return;
  const o = stage.getBoundingClientRect();
  const r = img.getBoundingClientRect();
  const cs = getComputedStyle(img);
  const [px, py] = (cs.objectPosition || "50% 50%").split(" ").map((v) => parseFloat(v) / 100);
  const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const sw = r.width / scale;
  const sh = r.height / scale;
  const sx = (img.naturalWidth - sw) * (isNaN(px) ? 0.5 : px);
  const sy = (img.naturalHeight - sh) * (isNaN(py) ? 0.5 : py);
  ctx.save();
  ctx.globalAlpha = alpha * opacityOf(img, stage);
  if (cs.filter && cs.filter !== "none") ctx.filter = cs.filter;
  ctx.drawImage(img, sx, sy, sw, sh, r.left - o.left, r.top - o.top, r.width, r.height);
  ctx.restore();
}

/** Position of an element's box relative to the stage. */
export function boxIn(stage: HTMLElement, el: Element | null | undefined) {
  if (!el) return null;
  const o = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, cx: r.left - o.left + r.width / 2, cy: r.top - o.top + r.height / 2 };
}

/**
 * Something bright for a resting cube to bend: a warm glow and the gold word,
 * painted only into the refraction backdrop (never onto the page), right
 * behind the cube. Inside the ice it reads as gold light, as when the cube
 * sits over the headline, while the real words stay uncovered.
 */
export function paintCatchLight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  text: string,
  family: string,
  { rgb = [242, 192, 96], alpha = 1, scale = 0.92 }: { rgb?: [number, number, number]; alpha?: number; scale?: number } = {},
) {
  ctx.save();
  const c = rgb.join(", ");
  const g = ctx.createRadialGradient(x, y, 0, x, y, size * 0.95);
  g.addColorStop(0, `rgba(${c}, ${0.38 * alpha})`);
  g.addColorStop(1, `rgba(${c}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.font = `850 ${Math.round(size * scale)}px ${family}`;
  ctx.fillStyle = `rgba(${c}, ${alpha})`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}
