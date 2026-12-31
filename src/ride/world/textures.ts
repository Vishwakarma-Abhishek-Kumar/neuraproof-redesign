/**
 * Every texture in the ride is painted here, on canvases, at load time: no
 * image files (but for the drink on the tablet). Bottle labels, neon signs,
 * brick, wood, distant windows and the soft glows that stand in for light.
 */
import { CanvasTexture, ClampToEdgeWrapping, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { DEMO } from "../../content/site";

const DISPLAY = '"Big Shoulders Display Variable", "Big Shoulders Display", "Arial Narrow", sans-serif';
const SANS = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

/** A small deterministic random, so the bar is the same bar on every visit. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  return { c, ctx };
}

function texture(c: HTMLCanvasElement, { repeat = false, srgb = true } = {}): Texture {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

/* ── Soft glow ───────────────────────────────────────────────────────── */

export function glowTexture() {
  const { c, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.55)");
  g.addColorStop(0.45, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return texture(c, { srgb: false });
}

/* ── Bottle labels: one atlas, 8 x 8 cells ───────────────────────────── */

export const LABEL_GRID = 8;
export const LABEL_NAMES: [string, string][] = [
  ["Old Marrow", "Bourbon"],
  ["Copper Saint", "Rye whiskey"],
  ["Night Heron", "London dry"],
  ["Ash & Agave", "Mezcal"],
  ["Hollow Oak", "Single malt"],
  ["Velvet Fig", "Amaro"],
  ["Low Tide", "Dark rum"],
  ["Saint Ember", "Añejo"],
  ["Nine Hills", "Blended"],
  ["Paper Moon", "Vermouth"],
  ["Black Tern", "Islay"],
  ["Golden Hour", "Aperitivo"],
  ["Lantern Row", "Cognac"],
  ["Wild Clover", "Genever"],
  ["Pale Horse", "Blanco"],
  ["Grand Larkin", "Liqueur"],
  ["Quiet Harbor", "Navy rum"],
  ["Red Sparrow", "Bitter"],
  ["Smoke Signal", "Peated"],
  ["Orchard Lane", "Calvados"],
  ["Kestrel", "Pot still"],
  ["Moth & Moon", "Absinthe"],
  ["Dune Rose", "Arak"],
  ["Ironbark", "Cask strength"],
];
const LABEL_STYLES = [
  { bg: "#efe2c4", ink: "#2b1a10", rule: "#9c6b2f" },
  { bg: "#1b1410", ink: "#f2c060", rule: "#c8813a" },
  { bg: "#20303a", ink: "#e8eef0", rule: "#8fb5c4" },
  { bg: "#6e1f2b", ink: "#f6e3c8", rule: "#f2c060" },
  { bg: "#f4f0e6", ink: "#14221b", rule: "#3d6b4f" },
  { bg: "#0d0d0f", ink: "#e9e2d6", rule: "#b18a4a" },
  { bg: "#d9a441", ink: "#1a1208", rule: "#1a1208" },
  { bg: "#3a2440", ink: "#f6e3c8", rule: "#f2c060" },
];
/** Cell of the chosen bottle's label. */
export const CHOSEN_LABEL = LABEL_GRID * LABEL_GRID - 1;
export const LABEL_COUNT = LABEL_GRID * LABEL_GRID - 1;

export function labelAtlas() {
  const S = 256;
  const { c, ctx } = canvas(S * LABEL_GRID, S * LABEL_GRID);
  const r = rng(7);
  for (let k = 0; k < LABEL_GRID * LABEL_GRID; k++) {
    const x = (k % LABEL_GRID) * S;
    const y = Math.floor(k / LABEL_GRID) * S;
    const chosen = k === CHOSEN_LABEL;
    const [name, kind] = chosen ? ["Ash & Agave", "Mezcal espadín"] : LABEL_NAMES[k % LABEL_NAMES.length];
    const st = chosen ? { bg: "#140d08", ink: "#f2c060", rule: "#f2c060" } : LABEL_STYLES[Math.floor(r() * LABEL_STYLES.length)];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, S, S);
    ctx.clip();
    ctx.fillStyle = st.bg;
    ctx.fillRect(x, y, S, S);
    // Paper grain
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${0.03 + r() * 0.04})`;
      ctx.fillRect(x + r() * S, y + r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    ctx.strokeStyle = st.rule;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 14, y + 14, S - 28, S - 28);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 22, y + 22, S - 44, S - 44);
    ctx.fillStyle = st.ink;
    ctx.textAlign = "center";
    const style = Math.floor(r() * 3);
    ctx.font = style === 0 ? `italic 600 22px ${SERIF}` : `700 18px ${SANS}`;
    ctx.fillText(style === 0 ? "Est. 18" + Math.floor(40 + r() * 59) : "No. " + (k + 3), x + S / 2, y + 64);
    const size = name.length > 10 ? 44 : 54;
    ctx.font = `800 ${chosen ? 50 : size}px ${DISPLAY}`;
    const words = name.split(" ");
    if (words.length > 1 && name.length > 9) {
      const mid = Math.ceil(words.length / 2);
      ctx.fillText(words.slice(0, mid).join(" ").toUpperCase(), x + S / 2, y + 124);
      ctx.fillText(words.slice(mid).join(" ").toUpperCase(), x + S / 2, y + 168);
    } else {
      ctx.fillText(name.toUpperCase(), x + S / 2, y + 146);
    }
    ctx.fillRect(x + S / 2 - 34, y + 186, 68, 2);
    ctx.font = `italic 500 20px ${SERIF}`;
    ctx.fillText(kind, x + S / 2, y + 214);
    ctx.restore();
  }
  return texture(c);
}

/**
 * The chosen bottle's own label, large enough to read when the bartender holds
 * it up: it wraps 200 degrees round the bottle, its middle facing the guest.
 */
export function chosenLabelTexture() {
  const W = 1024;
  const H = 400;
  const { c, ctx } = canvas(W, H);
  const r = rng(23);
  ctx.fillStyle = "#17110c";
  ctx.fillRect(0, 0, W, H);
  // Paper grain and a little wear at the edges.
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? "255,236,200" : "0,0,0"},${0.02 + r() * 0.04})`;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  const gold = "#e3b25c";
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(150, 18, W - 300, H - 36);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(162, 30, W - 324, H - 60);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // A small sun over the name.
  ctx.beginPath();
  ctx.arc(W / 2, 78, 16, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    ctx.fillRect(W / 2 + Math.cos(a) * 24 - 1, 78 + Math.sin(a) * 24 - 1, 2 + Math.abs(Math.cos(a)) * 5, 2 + Math.abs(Math.sin(a)) * 5);
  }
  ctx.font = `800 104px ${DISPLAY}`;
  ctx.fillText("ASH & AGAVE", W / 2, 206);
  ctx.fillRect(W / 2 - 120, 232, 240, 2);
  ctx.font = `italic 500 44px ${SERIF}`;
  ctx.fillText("Mezcal espadín", W / 2, 286);
  ctx.font = `600 22px ${SANS}`;
  const small = "HECHO A MANO  ·  REPOSADO  ·  47% ALC/VOL";
  ctx.fillText(small.split("").join(String.fromCharCode(8202)), W / 2, 338);
  // The back of the label (seen through the bottle): batch notes.
  ctx.font = `italic 400 20px ${SERIF}`;
  ctx.textAlign = "left";
  ["Lote 07", "Botella 412", "Destilado dos veces"].forEach((t, i) => ctx.fillText(t, 22, 140 + i * 30));
  ctx.textAlign = "right";
  ["Est. 1931", "Oaxaca", "750 ml"].forEach((t, i) => ctx.fillText(t, W - 22, 140 + i * 30));
  return texture(c);
}

/* ── Neon ────────────────────────────────────────────────────────────── */

/**
 * A neon sign: `lit` draws glowing tubes, otherwise dead glass tubes. The
 * texture has a transparent background, so it can sit on any wall.
 */
export function neonSign(lines: { text: string; size: number; font?: "display" | "script"; color?: string }[], tube: string, lit: boolean, w = 1024, h = 256) {
  const { c, ctx } = canvas(w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const total = lines.reduce((s, l) => s + l.size * 1.08, 0);
  let y = h / 2 - total / 2;
  for (const l of lines) {
    y += (l.size * 1.08) / 2;
    ctx.font = l.font === "script" ? `italic 700 ${l.size}px ${SERIF}` : `800 ${l.size}px ${DISPLAY}`;
    const color = l.color ?? tube;
    const draw = (width: number, style: string, blur = 0, glow = style) => {
      ctx.shadowColor = glow;
      ctx.shadowBlur = blur;
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeText(l.text, w / 2, y);
    };
    if (lit) {
      draw(l.size * 0.16, color, l.size * 0.55);
      draw(l.size * 0.1, color, l.size * 0.25);
      draw(l.size * 0.045, "#fff8ee", l.size * 0.08, color);
    } else {
      draw(l.size * 0.09, "rgba(90,82,80,0.22)");
      draw(l.size * 0.03, "rgba(200,190,180,0.12)");
    }
    y += (l.size * 1.08) / 2;
  }
  return texture(c);
}

/* ── Brick, wood, plaster ────────────────────────────────────────────── */

export function brickTexture() {
  const W = 512;
  const { c, ctx } = canvas(W, W);
  const r = rng(3);
  ctx.fillStyle = "#17100d";
  ctx.fillRect(0, 0, W, W);
  const bh = 32;
  const bw = 96;
  for (let row = 0; row < W / bh; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let col = -1; col < W / bw + 1; col++) {
      const l = 14 + r() * 16;
      ctx.fillStyle = `hsl(${8 + r() * 14}, ${26 + r() * 18}%, ${l}%)`;
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(0,0,0,${r() * 0.18})`;
        ctx.fillRect(col * bw + off + r() * bw, row * bh + r() * bh, 2 + r() * 10, 2 + r() * 5);
      }
    }
  }
  const t = texture(c, { repeat: true });
  return t;
}

export function woodTexture(seed = 5, base: [number, number, number] = [24, 52, 16]) {
  const W = 512;
  const { c, ctx } = canvas(W, W);
  const r = rng(seed);
  const [h, s, l] = base;
  ctx.fillStyle = `hsl(${h},${s}%,${l}%)`;
  ctx.fillRect(0, 0, W, W);
  for (let i = 0; i < 180; i++) {
    const y = r() * W;
    ctx.strokeStyle = `hsla(${h + r() * 8},${s}%,${l + (r() - 0.5) * 12}%,${0.25 + r() * 0.4})`;
    ctx.lineWidth = 0.5 + r() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 3 + (r() - 0.5) * 2);
    ctx.stroke();
  }
  // Plank seams
  for (let y = 0; y < W; y += 64) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, y, W, 2);
  }
  return texture(c, { repeat: true });
}

/* ── The street's far buildings: windows, mostly dark ───────────────── */

export function windowsTexture(seed = 11) {
  const { c, ctx } = canvas(256, 512);
  const r = rng(seed);
  ctx.fillStyle = "#0a0b10";
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 18; y < 512; y += 42) {
    for (let x = 14; x < 256; x += 40) {
      const on = r() < 0.14;
      ctx.fillStyle = on ? `hsl(${28 + r() * 18}, ${55 + r() * 25}%, ${30 + r() * 22}%)` : r() < 0.3 ? "#161a26" : "#0f1118";
      ctx.fillRect(x, y, 24, 28);
    }
  }
  return texture(c, { repeat: true });
}

/* ── The menu: the NeuraProof app, on the guest's tablet ─────────────── */

/** The app open on the demo drink, as in components/product/AppUI. Drawn at once; its photo comes in when it has loaded. */
export function tabletTexture() {
  const W = 480;
  const H = 640;
  const K = 2;
  const { c, ctx } = canvas(W * K, H * K);
  const t = texture(c);
  t.anisotropy = 8;
  const font = (weight: number, px: number) => (ctx.font = `${weight} ${px}px ${SANS}`);
  const line = (d: string, x: number, y: number, size: number, color: string, width = 1.8) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.stroke(new Path2D(d));
    ctx.restore();
  };
  const pill = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  function draw(photo?: HTMLImageElement) {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = "#14100c";
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    // The bar: mark, name, menu.
    line("M12 2.5 20.5 7v10L12 21.5 3.5 17V7Z M8 10l4 5.5L16 10", 24, 18, 26, "#F2C060", 2);
    line("M4 6h16 M4 12h16 M4 18h16", W - 50, 19, 26, "#f3ece1");
    ctx.fillStyle = "#f3ece1";
    ctx.textAlign = "center";
    font(500, 19);
    ctx.fillText(DEMO.appName, W / 2, 32);

    // Category and tab.
    ctx.textAlign = "left";
    ctx.strokeStyle = "#e6b565";
    ctx.lineWidth = 1.8;
    pill(22, 60, 134, 42, 21);
    ctx.stroke();
    ctx.fillStyle = "#d9b06a";
    font(600, 18);
    ctx.fillText(DEMO.category, 40, 82);
    line("m6 9 6 6 6-6", 128, 74, 15, "#d9b06a", 2.6);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fillRect(172, 66, 1.5, 30);
    ctx.fillStyle = "#d9b06a";
    font(500, 17);
    ctx.fillText(DEMO.tab, 190, 79);
    ctx.fillStyle = "#e6b565";
    ctx.fillRect(190, 94, ctx.measureText(DEMO.tab).width, 2.4);

    // Moods.
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(0, 114, W, 1);
    font(500, 14.5);
    let x = 22;
    for (const chip of DEMO.chips) {
      const w = ctx.measureText(chip).width + 24;
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      pill(x, 125, w, 31, 15.5);
      ctx.stroke();
      ctx.fillStyle = "#f3ece1";
      ctx.fillText(chip, x + 12, 141.5);
      x += w + 8;
    }

    // Tune, Ask.
    font(600, 18);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Tune", 176, 181);
    ctx.fillText("Ask", 287, 181);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fillRect(238, 171, 1.5, 20);
    line("M3 5h9 M17 5h4 M3 12h4 M12 12h9 M3 19h9 M17 19h4 M14.5 3v4 M9.5 10v4 M14.5 17v4", 148, 170, 20, "#e6b565", 2.2);
    line("M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z M19 2v5 M16.5 4.5h5", 258, 170, 21, "#e6b565", 2);

    // The drink.
    const cx = 14;
    const cy = 204;
    const cw = W - 28;
    const ch = H - cy - 14;
    ctx.save();
    pill(cx, cy, cw, ch, 24);
    ctx.clip();
    ctx.fillStyle = "#1c100c";
    ctx.fillRect(cx, cy, cw, ch);
    if (photo) {
      const k = Math.max(cw / photo.naturalWidth, ch / photo.naturalHeight);
      const w = photo.naturalWidth * k;
      const h = photo.naturalHeight * k;
      ctx.drawImage(photo, cx + (cw - w) / 2, cy + (ch - h) / 2, w, h);
    }
    const shade = ctx.createLinearGradient(0, cy, 0, cy + ch);
    shade.addColorStop(0, "rgba(0,0,0,0.55)");
    shade.addColorStop(0.28, "rgba(0,0,0,0)");
    shade.addColorStop(0.7, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx, cy, cw, ch);

    // The ribbon, across the corner.
    ctx.save();
    ctx.translate(cx + cw - 56, cy + 56);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#E9B24D";
    ctx.fillRect(-120, -14, 240, 28);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    font(800, 11.5);
    ctx.fillText(DEMO.ribbon.toUpperCase(), 0, 0.5);
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    font(650, 27);
    ctx.fillText(DEMO.name, cx + 24, cy + 38);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    font(500, 18.5);
    ctx.fillText(DEMO.description, cx + 24, cy + 68);
    line("M12 20.5 4 12.6A5 5 0 0 1 12 6.6a5 5 0 0 1 8 6Z", cx + cw - 58, cy + ch * 0.56, 34, "#ffffff", 1.6);

    const foot = cy + ch - 30;
    ctx.fillStyle = "#F2C060";
    ctx.fillRect(cx + 24, foot - 82, 2.5, 54);
    ctx.fillStyle = "#ffffff";
    font(500, 18.5);
    DEMO.tasteCues.forEach((cue, i) => ctx.fillText(cue, cx + 38, foot - 68 + 27 * i));
    font(750, 19);
    ctx.fillText(DEMO.spirit.toUpperCase(), cx + 24, foot);
    ctx.textAlign = "right";
    font(650, 23);
    ctx.fillText(DEMO.price, cx + cw - 24, foot);
    ctx.restore();
    t.needsUpdate = true;
  }

  draw();
  const photo = new Image();
  photo.onload = () => draw(photo);
  photo.src = DEMO.photo;
  return t;
}

/* ── The back wall: the city's sky ───────────────────────────────────── */

export function skyTexture() {
  const { c, ctx } = canvas(32, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#07060d");
  g.addColorStop(0.45, "#1b1030");
  g.addColorStop(0.72, "#5a2340");
  g.addColorStop(0.86, "#c8613a");
  g.addColorStop(0.95, "#f2b25e");
  g.addColorStop(1, "#f6d39a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  return texture(c);
}
