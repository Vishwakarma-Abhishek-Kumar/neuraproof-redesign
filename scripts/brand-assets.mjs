// Builds derived brand files from the original NeuraProof logo assets:
//   public/brand/logo-ink.svg         — the logo in solid ink, for white, gold and amber blocks
//   public/brand/apple-touch-icon.png — 180×180 (was referenced but missing on the live site)
//   public/brand/og-image.jpg         — 1200×630 social card (the live site used an SVG, which most platforms ignore)
//
// Usage: node scripts/brand-assets.mjs
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = (f) => path.join(root, "public", "brand", f);

// "The Pour" palette
const NIGHT = "#0B0907";
const GOLD = "#F2C060";
const AMBER = "#C8813A";
const WHITE = "#FFFFFF";

// 1. Ink logo: same artwork, wordmark and mark in solid ink.
const logo = await readFile(brand("logo.svg"), "utf8");
const ink = logo
  .replace(/stop-color="#C8813A"/g, `stop-color="${NIGHT}"`)
  .replace(/stop-color="#F2C060"/g, `stop-color="${NIGHT}"`)
  .replace(/fill="#F2C060"/g, `fill="${NIGHT}"`);
await writeFile(brand("logo-ink.svg"), ink);

// The mark alone (paths only, renders reliably in sharp/librsvg).
const icon = await readFile(brand("icon.svg"));

// 2. Apple touch icon: gold mark on night.
const mark140 = await sharp(icon, { density: 300 }).resize(124, 124).png().toBuffer();
await sharp({ create: { width: 180, height: 180, channels: 4, background: NIGHT } })
  .composite([{ input: mark140, gravity: "center" }])
  .png()
  .toFile(brand("apple-touch-icon.png"));

// 3. OG image: a gold block with the mark on a night drop, the hero photo poured
//    into a rounded panel, and a white liquid edge along the foot. No rasterised text.
const W = 1200;
const H = 630;
const wave = (top, amp, periods) => {
  const half = W / periods / 2;
  let d = `M0 ${top} Q${half / 2} ${top - 2 * amp} ${half} ${top}`;
  for (let x = half * 2; x <= W + 0.01; x += half) d += ` T${x} ${top}`;
  return `${d} L${W} ${H} L0 ${H}Z`;
};
const drop = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><circle cx="300" cy="290" r="190" fill="${NIGHT}"/></svg>`,
);
const liquid = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
     <path d="${wave(574, 12, 4)}" fill="${AMBER}"/>
     <path d="${wave(596, 9, 6)}" fill="${WHITE}"/>
   </svg>`,
);
const photo = await sharp(path.join(root, "assets-src", "photos", "hero-bartender.jpg"))
  .resize(470, 540, { fit: "cover", position: "attention" })
  .composite([
    {
      input: Buffer.from(`<svg width="470" height="540"><rect width="470" height="540" rx="44" ry="44" fill="#fff"/></svg>`),
      blend: "dest-in",
    },
  ])
  .png()
  .toBuffer();
const markOg = await sharp(icon, { density: 300 }).resize(230, 230).png().toBuffer();
await sharp({ create: { width: W, height: H, channels: 3, background: GOLD } })
  .composite([
    { input: drop, left: 0, top: 0 },
    { input: markOg, left: 185, top: 175 },
    { input: photo, left: 650, top: 30 },
    { input: liquid, left: 0, top: 0 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(brand("og-image.jpg"));

console.log("✓ logo-ink.svg, apple-touch-icon.png, og-image.jpg");
