/**
 * Turns the Microsoft Rocketbox source files (MIT, github.com/microsoft/Microsoft-Rocketbox)
 * into the small, web-ready people the film uses:
 *
 *   public/people/<id>.glb        desktop: full mesh, 1024px colour + normal maps (WebP)
 *   public/people/<id>-lite.glb   phones: half the triangles, 512px colour only
 *   public/people/moves.glb       every movement, on one skeleton (shared by all six)
 *
 * The source files (~360 MB) live in assets-src/people/raw, which is git-ignored:
 *
 *   node scripts/people.mjs --fetch   downloads them (the list is in assets-src/people/files.txt)
 *   node scripts/people.mjs           builds public/people from them
 */
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, resample, simplify, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(root, "assets-src/people/raw");
const OUT = path.join(root, "public/people");

/** The cast. `full` people get normal maps and a sharper head; the crowd does not. */
const CAST = [
  { id: "guest", dir: "Avatars/Adults/Female_Adult_07", full: true },
  { id: "friend", dir: "Avatars/Adults/Male_Adult_04", full: true },
  { id: "bartender", dir: "Avatars/Adults/Male_Adult_11", full: true },
  { id: "crowd-a", dir: "Avatars/Adults/Female_Adult_09", full: false },
  { id: "crowd-b", dir: "Avatars/Adults/Male_Adult_06", full: false },
  { id: "crowd-c", dir: "Avatars/Adults/Female_Adult_14", full: false },
];

/** Movements: clip name → source file. */
const MOVES = {
  "f-sit": "f_sit_table_idle_neutral_01",
  "f-sit-breathe": "f_sit_table_breathe_01",
  "f-talk": "f_gestic_talk_relaxed_01",
  "f-drink": "f_drink_idle",
  "m-sit": "m_sit_table_idle_relaxed_01",
  "m-sit-think": "m_sit_table_gestic_thoughtful",
  "m-laugh": "m_gestic_laugh_low",
  "m-drink": "m_drink_idle",
  "m-stand": "m_idle_neutral_01",
  "m-talk": "m_gestic_talk_neutral_01",
};

/* ── Download ─────────────────────────────────────────────────────────── */

async function fetchAll() {
  const list = (await readFile(path.join(root, "assets-src/people/files.txt"), "utf8")).split(/\r?\n/).filter(Boolean);
  for (const p of list) {
    const out = path.join(RAW, p.replace(/^Assets\//, ""));
    if (existsSync(out) && (await stat(out)).size > 0) continue;
    await mkdir(path.dirname(out), { recursive: true });
    const res = await fetch(`https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/${p}`);
    if (!res.ok) throw new Error(`${res.status} ${p}`);
    await writeFile(out, Buffer.from(await res.arrayBuffer()));
    console.log("↓", p);
  }
}

/* ── TGA (uncompressed or RLE, 24/32-bit) → raw RGBA ─────────────────── */

function decodeTGA(buf) {
  const idLen = buf[0];
  const type = buf[2];
  const w = buf.readUInt16LE(12);
  const h = buf.readUInt16LE(14);
  const bpp = buf[16];
  const desc = buf[17];
  if (![2, 10].includes(type) || ![24, 32].includes(bpp)) throw new Error(`Unsupported TGA type ${type}/${bpp}`);
  const px = bpp / 8;
  const out = Buffer.alloc(w * h * 4);
  let src = 18 + idLen;
  let i = 0;
  const put = (o) => {
    out[i * 4] = buf[o + 2];
    out[i * 4 + 1] = buf[o + 1];
    out[i * 4 + 2] = buf[o];
    out[i * 4 + 3] = px === 4 ? buf[o + 3] : 255;
    i++;
  };
  if (type === 2) {
    for (let n = 0; n < w * h; n++, src += px) put(src);
  } else {
    while (i < w * h) {
      const head = buf[src++];
      const count = (head & 0x7f) + 1;
      if (head & 0x80) {
        for (let k = 0; k < count; k++) put(src);
        src += px;
      } else {
        for (let k = 0; k < count; k++, src += px) put(src);
      }
    }
  }
  // TGA rows run bottom-up unless bit 5 of the descriptor is set.
  const topDown = (desc & 0x20) !== 0;
  if (!topDown) {
    const row = w * 4;
    const tmp = Buffer.alloc(row);
    for (let y = 0; y < h / 2; y++) {
      const a = y * row;
      const b = (h - 1 - y) * row;
      out.copy(tmp, 0, a, a + row);
      out.copy(out, a, b, b + row);
      tmp.copy(out, b);
    }
  }
  return { data: out, width: w, height: h, alpha: px === 4 };
}

async function webp(file, size, { alpha = false, quality = 80, normal = false } = {}) {
  const t = decodeTGA(await readFile(file));
  // FBX texture coordinates count up from the bottom of the image; glTF's from the top.
  let img = sharp(t.data, { raw: { width: t.width, height: t.height, channels: 4 } }).flip().resize(size, size, { kernel: "lanczos3" });
  if (!alpha) img = img.removeAlpha();
  return img.webp({ quality: normal ? Math.max(quality, 88) : quality, alphaQuality: 90, effort: 6, smartSubsample: true }).toBuffer();
}

/* ── FBX → three → GLB ───────────────────────────────────────────────── */

class StubTexture extends THREE.Loader {
  load(url) {
    const t = new THREE.Texture();
    t.userData.file = String(url).split(/[\\/]/).pop();
    return t;
  }
}

function loadFBX(buf) {
  const manager = new THREE.LoadingManager();
  manager.addHandler(/\.(tga|png|jpe?g|dds|tif|bmp)$/i, new StubTexture());
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new FBXLoader(manager).parse(ab, "");
}

// GLTFExporter reads its own blobs back with FileReader, which Node does not have.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((r) => {
      this.result = r;
      this.onloadend?.();
    });
  }
};

function exportGLB(object, animations = []) {
  return new Promise((resolve, reject) =>
    new GLTFExporter().parse(object, (r) => resolve(Buffer.from(r)), reject, { binary: true, animations, onlyVisible: false }),
  );
}

/** Strips the source down to the skinned mesh and its skeleton, with plain materials named by role. */
function avatarScene(fbx) {
  const roles = {};
  const drop = [];
  fbx.traverse((o) => {
    if (o.isLight || (o.name === "Bip01_Footsteps" && !o.isBone)) drop.push(o);
    if (o.isSkinnedMesh) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      o.material = mats.map((m) => {
        const role = /opacity/i.test(m.name) ? "hair" : /head/i.test(m.name) ? "head" : "body";
        roles[role] = { map: m.map?.userData.file, normal: m.normalMap?.userData.file };
        return new THREE.MeshStandardMaterial({ name: role, color: 0xffffff, roughness: 0.7, metalness: 0 });
      });
      if (o.material.length === 1) o.material = o.material[0];
      o.name = "person";
    }
  });
  drop.forEach((o) => o.removeFromParent());
  fbx.animations = [];
  fbx.scale.setScalar(0.01); // centimetres → metres
  fbx.name = "root";
  return { scene: fbx, roles };
}

const io = () =>
  new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

async function buildPerson(p, lite) {
  const dir = path.join(RAW, p.dir);
  const name = path.basename(p.dir);
  const fbx = loadFBX(await readFile(path.join(dir, "Export", `${name}.fbx`)));
  const { scene, roles } = avatarScene(fbx);
  const doc = await io().readBinary(new Uint8Array(await exportGLB(scene)));
  const webpExt = doc.createExtension(EXTTextureWebP).setRequired(true);
  void webpExt;
  const tex = async (file, size, opts) => {
    const t = doc.createTexture(file).setMimeType("image/webp").setImage(await webp(path.join(dir, "Textures", file), size, opts));
    return t;
  };
  for (const mat of doc.getRoot().listMaterials()) {
    const role = mat.getName();
    const src = roles[role];
    if (!src?.map) continue;
    const colourSize = lite ? 512 : role === "head" && p.full ? 1024 : role === "hair" ? 512 : p.full ? 1024 : 512;
    mat.setBaseColorTexture(await tex(src.map, colourSize, { alpha: role === "hair", quality: lite ? 70 : 80 }));
    mat.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0);
    mat.setRoughnessFactor(role === "head" ? 0.55 : role === "hair" ? 0.6 : 0.78);
    if (role === "hair") mat.setAlphaMode("MASK").setAlphaCutoff(0.42).setDoubleSided(true);
    if (!lite && p.full && src.normal) mat.setNormalTexture(await tex(src.normal, role === "head" ? 1024 : 1024, { normal: true }));
  }
  await doc.transform(weld(), ...(lite ? [simplify({ simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.002 })] : []), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const file = path.join(OUT, `${p.id}${lite ? "-lite" : ""}.glb`);
  await writeFile(file, await io().writeBinary(doc));
  return file;
}

async function buildMoves() {
  const dir = path.join(RAW, "Animations/all_animations_max_motextr_static");
  let skeleton = null;
  const clips = [];
  for (const [clip, file] of Object.entries(MOVES)) {
    const fbx = loadFBX(await readFile(path.join(dir, `${file}.max.fbx`)));
    const src = fbx.animations[0];
    // Rotations carry the movement; only the hips move through space. Dropping the rest keeps
    // the file small and lets one movement fit people of different heights.
    const tracks = src.tracks.filter(
      (t) => t.name.startsWith("Bip01") && !t.name.startsWith("Bip01_Footsteps") && (t.name.endsWith(".quaternion") || /^Bip01(_Pelvis)?\.position$/.test(t.name)),
    );
    clips.push(new THREE.AnimationClip(clip, src.duration, tracks));
    if (!skeleton) {
      const drop = [];
      fbx.traverse((o) => (o.isMesh || o.isLight) && drop.push(o));
      drop.forEach((o) => o.removeFromParent());
      fbx.animations = [];
      fbx.scale.setScalar(0.01);
      fbx.name = "root";
      skeleton = fbx;
    }
  }
  const doc = await io().readBinary(new Uint8Array(await exportGLB(skeleton, clips)));
  await doc.transform(resample({ tolerance: 0.0008 }), prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const file = path.join(OUT, "moves.glb");
  await writeFile(file, await io().writeBinary(doc));
  return file;
}

/* ── Run ──────────────────────────────────────────────────────────────── */

const kb = async (f) => `${((await stat(f)).size / 1024).toFixed(0)} KB`;

if (process.argv.includes("--fetch")) {
  await fetchAll();
} else {
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  await mkdir(OUT, { recursive: true });
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!only.length || only.includes("moves")) console.log("moves", await kb(await buildMoves()));
  for (const p of CAST) {
    if (only.length && !only.includes(p.id)) continue;
    for (const lite of [false, true]) console.log(p.id, lite ? "lite" : "full", await kb(await buildPerson(p, lite)));
  }
}
