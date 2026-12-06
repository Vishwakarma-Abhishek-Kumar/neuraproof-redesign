/**
 * The one ice cube that carries the page (desktop, fine pointer; loaded after
 * first paint). There is a single WebGL canvas. Each section registers a
 * "chapter": a stage element, a painter for what sits behind the cube, and a
 * per-frame script. The canvas moves into whichever stage fills the most of the
 * viewport, and that chapter drives the cube: where it is, how big, cracked,
 * split, etched, melted or see-through. Frames render only while a stage is on
 * screen (and, with reduced motion, only until things settle).
 */
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  TetrahedronGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SPLIT, fragment, vertex } from "./shader";
import type { ChapterDef, CubeState, Engine, Frame } from "./types";
import { clink } from "../sound";

const fresh = (): CubeState => ({
  x: 0,
  y: 0,
  size: 300,
  shape: [1, 1, 1],
  crack: 0,
  split: 0,
  melt: 0,
  etch: 0,
  clear: 0,
  face: -1,
  faceTilt: [0.2, 0.4],
  spin: 1,
  tilt: 1,
  visible: true,
  ease: 5,
});

type Shard = { mesh: Mesh; vel: Vector3; spin: Vector3; life: number; size: number };

/** The polygon where the split plane cuts the unit box, facing `facing * n`. */
function capGeometry(n: Vector3, d: number, facing: number) {
  const pts: Vector3[] = [];
  const c = (i: number) => new Vector3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5);
  for (let i = 0; i < 8; i++)
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      const a = c(i);
      const b = c(i | bit);
      const fa = a.dot(n) - d;
      const fb = b.dot(n) - d;
      if (fa * fb < 0) pts.push(a.clone().lerp(b, fa / (fa - fb)));
    }
  const center = pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length);
  const u = new Vector3(0, 1, 0).cross(n).normalize();
  const v = n.clone().cross(u);
  pts.sort((p, q) => Math.atan2(p.clone().sub(center).dot(v), p.clone().sub(center).dot(u)) - Math.atan2(q.clone().sub(center).dot(v), q.clone().sub(center).dot(u)));
  if (facing < 0) pts.reverse();
  const ring = pts.map((p) => p.clone().sub(center).multiplyScalar(0.955).add(center));
  const pos: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    pos.push(center.x, center.y, center.z, a.x, a.y, a.z, b.x, b.y, b.z);
    for (let k = 0; k < 3; k++) nor.push(n.x * facing, n.y * facing, n.z * facing);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  return g;
}

export function createEngine(): Engine | null {
  const reduceMq = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "ice-canvas";
  canvas.setAttribute("aria-hidden", "true");
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = LinearSRGBColorSpace;
  // Reading a shader's error log waits for its compile to finish: development only.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  /** The ice's shaders are compiled: nothing is drawn before (see compileAsync below). */
  let shadersReady = false;

  const hit = document.createElement("div");
  hit.className = "ice-hit";
  hit.setAttribute("aria-hidden", "true");
  hit.dataset.cursor = "Spin";

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 1, 10000);

  // What is behind the cube, painted in 2D.
  const backdrop = document.createElement("canvas");
  const bctx = backdrop.getContext("2d")!;
  const bdpr = Math.min(window.devicePixelRatio || 1, 1.5);
  // Development only: lets visual QA read what the ice is refracting.
  if (import.meta.env.DEV) Object.assign(window, { __iceBackdrop: backdrop });
  const texture = new CanvasTexture(backdrop);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;

  // The four etched words.
  const etchCanvas = document.createElement("canvas");
  etchCanvas.width = 2048;
  etchCanvas.height = 512;
  const etchTex = new CanvasTexture(etchCanvas);
  etchTex.colorSpace = NoColorSpace;
  etchTex.minFilter = etchTex.magFilter = LinearFilter;
  etchTex.generateMipmaps = false;
  let etchKey = "";
  const drawEtch = (words: readonly string[]) => {
    const key = words.join("|");
    if (key === etchKey) return;
    etchKey = key;
    const c = etchCanvas.getContext("2d")!;
    c.fillStyle = "#000";
    c.fillRect(0, 0, 2048, 512);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    words.slice(0, 4).forEach((word, i) => {
      const text = word.toUpperCase();
      let px = 230;
      c.font = `800 ${px}px "Big Shoulders Display Variable", "Arial Narrow", sans-serif`;
      const wide = c.measureText(text).width;
      if (wide > 380) px *= 380 / wide;
      c.font = `800 ${px}px "Big Shoulders Display Variable", "Arial Narrow", sans-serif`;
      c.fillText(text, i * 512 + 256, 262);
    });
    etchTex.needsUpdate = true;
  };

  const splitN = new Vector3(...SPLIT.n);
  const materials: ShaderMaterial[] = [];
  const makeMat = (side: number, cap: number, half = 0.5, shared = true) => {
    const m = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      premultipliedAlpha: true,
      uniforms: {
        uBackdrop: { value: texture },
        uEtchMap: { value: etchTex },
        uModel: { value: new Matrix4() },
        uViewProj: { value: new Matrix4() },
        uCamObj: { value: new Vector3() },
        uHalf: { value: half },
        uBack: { value: 600 },
        uTime: { value: 0 },
        uCrack: { value: 0 },
        uMelt: { value: 0 },
        uEtch: { value: 0 },
        uClear: { value: 0 },
        uSide: { value: side },
        uCap: { value: cap },
        uPlane: { value: new Vector4(splitN.x, splitN.y, splitN.z, SPLIT.d) },
      },
    });
    if (shared) materials.push(m);
    return m;
  };

  const inv = new Matrix4();
  const sync = (mesh: Mesh) => {
    const u = (mesh.material as ShaderMaterial).uniforms;
    u.uModel.value.copy(mesh.matrixWorld);
    u.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    u.uCamObj.value.copy(camera.position).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
  };

  // A hand-cut cube: rounded, very slightly irregular.
  const geometry = new RoundedBoxGeometry(1, 1, 1, 7, 0.11);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 0.016 * Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 5.7 - x * 2.1) + 0.01 * Math.sin(y * 11.3 + z * 4.7);
    pos.setXYZ(i, x * (1 + k), y * (1 - k * 0.6), z * (1 + k * 0.4));
  }
  const full = new Mesh(geometry, makeMat(0, 0));
  const halfA = new Mesh(geometry, makeMat(1, 0));
  const halfB = new Mesh(geometry, makeMat(-1, 0));
  const capA = new Mesh(capGeometry(splitN, SPLIT.d, -1), makeMat(0, 1));
  const capB = new Mesh(capGeometry(splitN, SPLIT.d, 1), makeMat(0, 1));
  const pA = new Group();
  const pB = new Group();
  pA.add(halfA, capA);
  pB.add(halfB, capB);
  const group = new Group();
  group.add(full, pA, pB);
  scene.add(group);
  for (const m of [full, halfA, halfB, capA, capB]) m.onBeforeRender = () => sync(m);
  const splitAxis = new Vector3(0, 0, 1).cross(splitN).normalize();

  // State
  const cube = fresh();
  const cur = { crack: 0, split: 0, melt: 0, etch: 0, clear: 0, s0: 1, s1: 1, s2: 1 };
  const q = new Quaternion().setFromAxisAngle(new Vector3(1, 1, 0).normalize(), 0.55);
  const angVel = new Vector3();
  const tilt = new Vector2();
  const tiltGoal = new Vector2();
  const tiltQ = new Quaternion();
  const target = new Quaternion();
  const tmpQ = new Quaternion();
  const axisX = new Vector3(1, 0, 0);
  const axisY = new Vector3(0, 1, 0);
  /** The canvas reaches past its stage by this much above and below, so a cube crossing the stage edge isn't cut. */
  let bleed = 0;
  const view = { w: 1, h: 1, stageH: 1 };
  /** Where the cube is drawn: it follows the chapter's target, and glides across a hand-off between chapters. */
  const drawn = { x: 0, y: 0, size: 300 };
  let lastDrawn = 0;
  const shards: Shard[] = [];
  const shardGeo = new TetrahedronGeometry(1, 0);
  const raycaster = new Raycaster();
  let dragging = false;
  let moved = 0;
  let lastPt = { x: 0, y: 0, t: 0 };

  const chapters = new Map<string, ChapterDef>();
  let active: ChapterDef | null = null;
  let activeSince = 0;
  let repaintUntil = 0;
  const stageObs = new ResizeObserver(() => active && layout());

  const progress = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    return {
      pass: Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh))),
      pin: r.height > vh ? Math.min(1, Math.max(0, -r.top / (r.height - vh))) : r.top <= 0 ? 1 : 0,
    };
  };

  const frame: Frame = {
    w: 1,
    h: 1,
    pass: 0,
    pin: 0,
    dt: 0,
    since: 0,
    reduce: reduceMq.matches,
    kick: (x, y) => void angVel.add(new Vector3(x, y, 0)),
    clink: (s) => clink(s),
    repaint: () => repaint(),
  };

  const repaint = () => {
    if (!active) return;
    const w = Math.round(view.w * bdpr);
    const h = Math.round(view.h * bdpr);
    if (backdrop.width !== w || backdrop.height !== h) {
      backdrop.width = w;
      backdrop.height = h;
      // A GPU texture can't grow after its first upload: free it so it is made again at the new size.
      texture.dispose();
    }
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, backdrop.width, backdrop.height);
    bctx.setTransform(bdpr, 0, 0, bdpr, 0, bdpr * bleed);
    active.paint(bctx, view.w, view.stageH);
    texture.needsUpdate = true;
    wake();
  };

  const layout = () => {
    if (!active) return;
    view.w = active.stage.clientWidth || 1;
    view.stageH = active.stage.clientHeight || 1;
    bleed = Math.round(Math.min(360, window.innerHeight * 0.4));
    view.h = view.stageH + bleed * 2;
    canvas.style.top = `${-bleed}px`;
    canvas.style.bottom = "auto";
    canvas.style.height = `${view.h}px`;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.position.set(0, 0, view.h / 2 / Math.tan((camera.fov * Math.PI) / 360));
    camera.far = camera.position.z * 4;
    camera.updateProjectionMatrix();
    frame.w = view.w;
    frame.h = view.stageH;
    repaint();
  };

  const clearShards = () => {
    for (const s of shards) {
      scene.remove(s.mesh);
      (s.mesh.material as ShaderMaterial).dispose();
    }
    shards.length = 0;
  };

  // The section holding the canvas is lifted above its neighbours. Every section is
  // its own stacking context with a solid background, painted in page order, so
  // otherwise the next section would cover the cube where it hangs past the edge.
  let lifted: HTMLElement | null = null;
  /** The page section (a child of <main>) a stage sits in. */
  const sectionOf = (el: HTMLElement) => {
    let n = el;
    while (n.parentElement && n.parentElement.tagName !== "MAIN") n = n.parentElement;
    return n.parentElement ? n : el;
  };
  const lift = (el: HTMLElement | null) => {
    if (lifted === el) return;
    lifted?.style.removeProperty("z-index");
    lifted = el;
    if (el) el.style.zIndex = "2";
  };

  const attach = (ch: ChapterDef, now: number) => {
    const from = active && now - lastDrawn < 400 ? active.stage.getBoundingClientRect() : null;
    active = ch;
    activeSince = now;
    ch.stage.appendChild(canvas);
    lift(sectionOf(ch.stage));
    canvas.style.zIndex = String(ch.layer ?? 10);
    if (ch.interactive) {
      ch.stage.appendChild(hit);
      hit.style.zIndex = String((ch.layer ?? 10) + 1);
    } else hit.remove();
    if (ch.etch) drawEtch(ch.etch);
    stageObs.disconnect();
    stageObs.observe(ch.stage);
    clearShards();
    dragging = false;
    tiltGoal.set(0, 0);
    Object.assign(cube, fresh());
    layout();
    Object.assign(frame, progress(ch.track ?? ch.stage), { since: 0, dt: 0, reduce: reduceMq.matches });
    ch.enter?.(cube, frame);
    ch.frame(cube, frame);
    // Coming straight from another chapter: start where the cube was on screen and glide to the new spot.
    const to = ch.stage.getBoundingClientRect();
    const carried = from && { x: drawn.x + from.left - to.left, y: drawn.y + from.top - to.top };
    if (carried && Math.hypot(carried.x - cube.x, carried.y - cube.y) < window.innerHeight * 1.1 && !reduceMq.matches) {
      drawn.x = carried.x;
      drawn.y = carried.y;
    } else Object.assign(drawn, { x: cube.x, y: cube.y, size: cube.size });
    Object.assign(cur, { crack: cube.crack, split: cube.split, melt: cube.melt, etch: cube.etch, clear: cube.clear, s0: cube.shape[0], s1: cube.shape[1], s2: cube.shape[2] });
  };

  /** The registered stage that fills the most of the viewport. */
  const pick = () => {
    let best: ChapterDef | null = null;
    let bestPx = 0;
    const vh = window.innerHeight;
    for (const ch of chapters.values()) {
      const r = ch.stage.getBoundingClientRect();
      const px = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      const score = px + (ch === active ? 24 : 0); // a little loyalty, so it doesn't flicker between two stages
      if (px > 0 && score > bestPx) {
        best = ch;
        bestPx = score;
      }
    }
    return best;
  };

  // Pointer: tilt toward it; drag to spin; click to chip.
  const local = (e: PointerEvent) => {
    const r = active!.stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
  };
  const onMove = (e: PointerEvent) => {
    if (!active) return;
    const p = local(e);
    if (p.inside) tiltGoal.set((p.x - drawn.x) / (drawn.size * 1.6), (p.y - drawn.y) / (drawn.size * 1.6)).clampScalar(-1, 1);
    else tiltGoal.set(0, 0);
    if (dragging) {
      const now = performance.now();
      const dx = p.x - lastPt.x;
      const dy = p.y - lastPt.y;
      const dt = Math.max(8, now - lastPt.t) / 1000;
      moved += Math.abs(dx) + Math.abs(dy);
      const k = 2.4 / drawn.size;
      q.premultiply(tmpQ.setFromAxisAngle(axisY, dx * k)).premultiply(tmpQ.setFromAxisAngle(axisX, dy * k));
      angVel.set((dy * k) / dt, (dx * k) / dt, 0).clampLength(0, 9);
      lastPt = { x: p.x, y: p.y, t: now };
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!active) return;
    dragging = true;
    moved = 0;
    const p = local(e);
    lastPt = { x: p.x, y: p.y, t: performance.now() };
    hit.setPointerCapture(e.pointerId);
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (hit.hasPointerCapture(e.pointerId)) hit.releasePointerCapture(e.pointerId);
    if (moved < 5 && active) chip(local(e));
  };
  const chip = (p: { x: number; y: number }) => {
    raycaster.setFromCamera(new Vector2((p.x / view.w) * 2 - 1, -((p.y + bleed) / view.h) * 2 + 1), camera);
    const hitPoint = raycaster.intersectObjects(full.visible ? [full] : [halfA, halfB])[0];
    if (!hitPoint) return;
    clink(0.9);
    const normal = hitPoint.face ? hitPoint.face.normal.clone().transformDirection(hitPoint.object.matrixWorld) : new Vector3(0, 0, 1);
    const n = frame.reduce ? 0 : 7;
    const unit = drawn.size;
    for (let i = 0; i < n; i++) {
      const size = unit * (0.035 + Math.random() * 0.05);
      const mesh = new Mesh(shardGeo, makeMat(0, 1, 0.62, false));
      mesh.position.copy(hitPoint.point);
      mesh.scale.setScalar(size);
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      mesh.onBeforeRender = () => sync(mesh);
      scene.add(mesh);
      const vel = normal
        .clone()
        .multiplyScalar(unit * (1.6 + Math.random() * 1.8))
        .add(new Vector3((Math.random() - 0.5) * unit * 2.2, Math.random() * unit * 1.6, (Math.random() - 0.2) * unit));
      shards.push({ mesh, vel, spin: new Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6), life: 0, size });
    }
    if (!frame.reduce) angVel.add(new Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 0));
    wake();
  };

  // Loop
  let raf = 0;
  let running = false;
  let prev = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const next = pick();
    if (!next || document.hidden) {
      running = false;
      return;
    }
    if (next !== active) attach(next, now);
    const ch = active!;
    const reduce = reduceMq.matches;
    Object.assign(frame, progress(ch.track ?? ch.stage), { dt, since: (now - activeSince) / 1000, reduce });
    ch.frame(cube, frame);
    if (now < repaintUntil) repaint();

    // Follow the chapter's targets.
    const k = reduce ? 1 : 1 - Math.exp(-cube.ease * dt);
    cur.crack += (cube.crack - cur.crack) * k;
    cur.split += (cube.split - cur.split) * k;
    cur.melt += (cube.melt - cur.melt) * k;
    cur.etch += (cube.etch - cur.etch) * k;
    cur.clear += (cube.clear - cur.clear) * k;
    cur.s0 += (cube.shape[0] - cur.s0) * k;
    cur.s1 += (cube.shape[1] - cur.s1) * k;
    cur.s2 += (cube.shape[2] - cur.s2) * k;
    const kp = reduce ? 1 : 1 - Math.exp(-14 * dt);
    drawn.x += (cube.x - drawn.x) * kp;
    drawn.y += (cube.y - drawn.y) * kp;
    drawn.size += (cube.size - drawn.size) * kp;

    // Turn: freely (with momentum), or toward the face the chapter wants shown.
    if (!dragging) {
      if (cube.face < 0) {
        const idle = reduce ? 0 : cube.spin;
        angVel.lerp(new Vector3(0.04 * idle, 0.2 * idle, 0), 1 - Math.pow(0.12, dt));
        q.premultiply(tmpQ.setFromAxisAngle(axisY, angVel.y * dt)).premultiply(tmpQ.setFromAxisAngle(axisX, angVel.x * dt));
      } else {
        target
          .setFromAxisAngle(axisY, (-cube.face * Math.PI) / 2)
          .premultiply(tmpQ.setFromAxisAngle(axisY, cube.faceTilt[1]))
          .premultiply(tmpQ.setFromAxisAngle(axisX, cube.faceTilt[0]));
        angVel.multiplyScalar(Math.pow(0.05, dt));
        q.premultiply(tmpQ.setFromAxisAngle(axisY, angVel.y * dt)).premultiply(tmpQ.setFromAxisAngle(axisX, angVel.x * dt));
        q.slerp(target, reduce ? 1 : 1 - Math.pow(0.03, dt));
      }
    }
    tilt.lerp(tiltGoal, reduce ? 1 : 1 - Math.pow(0.02, dt));
    tiltQ.setFromAxisAngle(axisX, tilt.y * 0.25 * cube.tilt).premultiply(tmpQ.setFromAxisAngle(axisY, tilt.x * 0.35 * cube.tilt));

    group.visible = cube.visible;
    group.position.set(drawn.x - view.w / 2, view.h / 2 - (drawn.y + bleed), 0);
    group.scale.set(drawn.size * cur.s0, drawn.size * cur.s1, drawn.size * cur.s2);
    group.quaternion.copy(tiltQ).multiply(q);
    full.visible = cur.split < 0.002;
    pA.visible = pB.visible = !full.visible;
    pA.position.copy(splitN).multiplyScalar(0.2 * cur.split);
    pB.position.copy(splitN).multiplyScalar(-0.2 * cur.split);
    pA.quaternion.setFromAxisAngle(splitAxis, 0.3 * cur.split);
    pB.quaternion.setFromAxisAngle(splitAxis, -0.3 * cur.split);
    for (const m of materials) {
      const u = m.uniforms;
      u.uTime.value = now / 1000;
      u.uCrack.value = cur.crack;
      u.uMelt.value = m.uniforms.uCap.value ? 0 : cur.melt;
      u.uEtch.value = cur.etch;
      u.uClear.value = cur.clear;
      u.uBack.value = drawn.size * 1.8;
    }

    // The hit area follows the cube.
    if (ch.interactive) {
      const s = drawn.size * Math.max(cur.s0, cur.s1) * 1.3;
      hit.style.transform = `translate(${drawn.x - s / 2}px, ${drawn.y - s / 2}px)`;
      hit.style.width = hit.style.height = `${s}px`;
      hit.style.display = cube.visible ? "" : "none";
    }

    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.life += dt;
      s.vel.y -= view.h * 2.6 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.spin.x * dt;
      s.mesh.rotation.y += s.spin.y * dt;
      s.mesh.scale.setScalar(s.size * Math.max(0, 1 - Math.max(0, s.life - 0.6) / 0.5));
      if (s.life > 1.1) {
        scene.remove(s.mesh);
        (s.mesh.material as ShaderMaterial).dispose();
        shards.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
    lastDrawn = now;

    const settled =
      reduce &&
      !dragging &&
      shards.length === 0 &&
      now >= repaintUntil &&
      tilt.distanceTo(tiltGoal) < 0.001 &&
      Math.abs(cube.split - cur.split) + Math.abs(cube.crack - cur.crack) + Math.abs(cube.melt - cur.melt) < 0.001;
    if (settled) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (running || chapters.size === 0 || !shadersReady) return;
    running = true;
    prev = performance.now();
    raf = requestAnimationFrame(tick);
  };

  // Compile the ice's shaders in the background (KHR_parallel_shader_compile) and
  // draw nothing until they are done. Windows compiles them slowly (about three
  // seconds on an integrated GPU, the first time; the browser caches them after),
  // and the first frame drawn before that would freeze the page until it finished.
  // A chapter's clock starts on its first frame, so the hero's cube still falls
  // in from the top, just a little later on a first visit.
  const ready = () => {
    shadersReady = true;
    wake();
  };
  void renderer.compileAsync(scene, camera).then(ready, ready);
  // Nothing has been drawn yet, so send the compile to the GPU now rather than with the first frame.
  renderer.getContext().flush();

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", () => {
    layout();
    wake();
  });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  hit.addEventListener("pointerdown", onDown);
  document.addEventListener("visibilitychange", wake);
  reduceMq.addEventListener("change", wake);

  return {
    register(def) {
      chapters.set(def.id, def);
      wake();
      return () => {
        chapters.delete(def.id);
        if (active === def) {
          cancelAnimationFrame(raf);
          running = false;
          canvas.remove();
          hit.remove();
          lift(null);
          active = null;
          wake();
        }
      };
    },
    repaintFor(id, ms) {
      if (active?.id !== id) return;
      repaintUntil = Math.max(repaintUntil, performance.now() + ms);
      wake();
    },
  };
}
