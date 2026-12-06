// Renders the stills of the ice cube that phones show in place of the live WebGL
// cube. It drives the running dev site in headless Chrome to each chapter's
// state, hides everything but the cube, and saves it with a transparent
// background as public/ice/{name}-{320,640}.webp.
//
// usage: npm run dev   (in another terminal)
//        npm run stills [-- http://localhost:5173]
// Set CHROME_PATH if Chrome is not in its usual place.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const URL_ = process.argv[2] ?? "http://localhost:5173/";
const OUT = "public/ice";
const WIDTHS = [320, 640];
const VIEW = { width: 1600, height: 1000, dpr: 1.75 };
/** Each still is a square this many cube-widths across, with the cube in the middle, so every still has the cube at the same scale. */
const FRAME = 2.1;

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("Chrome not found: set CHROME_PATH");

/**
 * The states to capture. `to` scrolls to an element (+ offset) or to a fraction
 * of a pinned track. Stills in one `group` share the first one's frame, so they
 * line up when the page swaps between them.
 */
const PROBLEM = (beat) => `(() => { const t = document.querySelector('#where-things-break'); const n = t.querySelectorAll('ol > li').length; return t.offsetTop + (t.offsetHeight - innerHeight) * ((${beat} < 0 ? n + ${beat} : ${beat}) + 0.5) / n })()`;
const WHERE = (p) => `(() => { const t = document.querySelector('[data-track=melt]'); const top = t.getBoundingClientRect().top + scrollY; return top + (t.offsetHeight - innerHeight) * ${p} })()`;
const ONLY = process.env.STILLS_ONLY?.split(",");
const SHOTS = [
  { name: "hero", y: "0", settle: 7000 },
  { name: "glass", y: "document.querySelector('#our-story').offsetTop + 150", settle: 3500 },
  { name: "intact", y: PROBLEM(0), settle: 2500, group: "problem", frame: 1.9 },
  { name: "cracked", y: PROBLEM(-2), settle: 2500, group: "problem" },
  { name: "split", y: PROBLEM(-1), settle: 2500, group: "problem" },
  {
    name: "etched",
    y: "(() => { const li = document.querySelector('#what-we-are-making li[data-i=\"0\"]'); return li.getBoundingClientRect().top + scrollY + li.offsetHeight / 2 - innerHeight / 2 })()",
    settle: 3500,
  },
  { name: "melt-1", y: WHERE(0.16), settle: 2500, group: "where" },
  { name: "melt-2", y: WHERE(0.5), settle: 2500, group: "where" },
  { name: "melt-3", y: WHERE(0.86), settle: 2500, group: "where" },
];

// Hides the page, and leaves only the cube's canvas.
const HIDE = `
  body * { visibility: hidden !important; }
  .ice-canvas { visibility: visible !important; }
  html, body { background: transparent !important; }
  body::before, body::after, html::before, html::after { display: none !important; }
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), "ice-stills-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--ignore-gpu-blocklist",
    "--enable-unsafe-swiftshader",
    `--window-size=${VIEW.width},${VIEW.height}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let targets;
for (let i = 0; i < 150 && !targets; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  } catch {
    await sleep(200);
  }
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const waiting = new Map();
const listeners = new Set();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    waiting.get(m.id)(m);
    waiting.delete(m.id);
  } else listeners.forEach((f) => f(m));
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++seq;
    waiting.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: VIEW.width, height: VIEW.height, deviceScaleFactor: VIEW.dpr, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "try{sessionStorage.setItem('np-intro-seen','1')}catch{}" });
  const loaded = new Promise((r) => {
    const on = (m) => m.method === "Page.loadEventFired" && (listeners.delete(on), r());
    listeners.add(on);
  });
  await send("Page.navigate", { url: URL_ });
  await loaded;
  if (!(await evaluate("new Promise(r => { let n = 0; const t = setInterval(() => { if (document.querySelector('.ice-canvas') || ++n > 60) { clearInterval(t); r(!!document.querySelector('.ice-canvas')) } }, 250) })")))
    throw new Error("The ice engine did not start (no WebGL?)");

  mkdirSync(OUT, { recursive: true });
  const frames = {};
  for (const s of SHOTS.filter((x) => !ONLY || ONLY.includes(x.name))) {
    // Scroll there the way a reader would, so every reveal on the way fires.
    const target = Math.round(await evaluate(s.y));
    let y = await evaluate("scrollY");
    while (Math.abs(target - y) > 1) {
      y = target > y ? Math.min(target, y + 120) : Math.max(target, y - 120);
      await evaluate(`scrollTo(0, ${y})`);
      await sleep(45);
    }
    await sleep(s.settle);

    const hit = await evaluate("(() => { const r = document.querySelector('.ice-hit').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width / 1.3, sy: scrollY } })()");
    let f = s.group && frames[s.group];
    if (!f) {
      const side = Math.round(hit.size * (s.frame ?? FRAME));
      f = { x: Math.round(hit.x - side / 2), y: Math.round(hit.y - side / 2), side };
      if (s.group) frames[s.group] = f;
    }
    if (f.x < 0 || f.y < 0 || f.x + f.side > VIEW.width || f.y + f.side > VIEW.height) console.warn(`${s.name}: the frame runs past the viewport`, f);

    await evaluate(`(() => { const st = document.createElement('style'); st.id = 'stills-hide'; st.textContent = ${JSON.stringify(HIDE)}; document.head.append(st); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))) })()`);
    await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    await sleep(120);
    // The clip is in page coordinates, not the viewport's.
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: f.x, y: f.y + hit.sy, width: f.side, height: f.side, scale: 1 } });
    await evaluate("document.getElementById('stills-hide').remove()");
    await send("Emulation.setDefaultBackgroundColorOverride", {});

    const png = Buffer.from(shot.data, "base64");
    if (process.env.STILLS_DEBUG) writeFileSync(join(process.env.STILLS_DEBUG, `${s.name}.png`), png);
    // How close the cube comes to the edge of its frame (it should not touch it).
    const { data, info } = await sharp(png).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
    for (let yy = 0; yy < info.height; yy++)
      for (let xx = 0; xx < info.width; xx++)
        if (data[yy * info.width + xx] > 8) {
          x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy);
        }
    const margin = x1 < 0 ? -1 : Math.min(x0, y0, info.width - 1 - x1, info.height - 1 - y1) / info.width;
    for (const w of WIDTHS)
      await sharp(png).resize(w, w).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(join(OUT, `${s.name}-${w}.webp`));
    console.log(`${s.name.padEnd(8)} cube ${Math.round(hit.size)}px  edge margin ${(margin * 100).toFixed(1)}%`);
  }
} finally {
  ws.close();
  chrome.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    /* Chrome may still hold the profile for a moment. */
  }
}
