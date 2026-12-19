/**
 * The ice scene: one canvas fixed under the page's content, the size of the
 * screen. The page's words are drawn over it, so they always read; the cube,
 * the glasses and the meltwater live in the dark between them.
 *
 * Drawn straight to the screen at twice the CSS resolution on a computer (the
 * browser's downscale smooths the edges) and up to 1.75x on a phone. The film's
 * glass and drink are reused as they are (ride/world/pour), with their own
 * refraction kit, lit by a small bar baked into a reflection map here.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  Color,
  Matrix3,
  Matrix4,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { createGlassKit } from "../ride/world/glass";
import { buildDrink, GRAVITY } from "../ride/world/pour";
import { BEATS } from "../ride/script";
import { CHIP_CORNER, CUBE, IMPACT, PLUNGE, ROUND, kAt, type Cam, type Frame } from "./beats";
import { CHIP_D, CLEAR, KEY, KEY2, RED, RIM, createCube } from "./cube";

/** The bar around the cube, as directions: what its faces reflect and what shows through it. */
const BAR = /* glsl */ `
  varying vec3 vDir;
  float disc(vec3 d, vec3 c, float r) { return smoothstep(cos(r), cos(r * 0.7), dot(d, normalize(c))); }
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = vec3(0.003, 0.0025, 0.002);
    // Pendants high over the counter, and the warm haze they leave up there.
    col += vec3(1.0, 0.72, 0.42) * 18.0 * (disc(d, vec3(-0.35, 0.86, -0.38), 0.06) + disc(d, vec3(0.42, 0.8, -0.3), 0.05) + disc(d, vec3(-0.05, 0.9, 0.44), 0.055) + disc(d, vec3(0.75, 0.62, 0.2), 0.05));
    col += vec3(1.0, 0.7, 0.4) * 0.035 * smoothstep(0.45, 0.95, d.y);
    // The window onto the lit street, high to the left.
    col += vec3(1.0, 0.9, 0.75) * 2.2 * smoothstep(0.955, 0.985, dot(d, normalize(vec3(-0.82, 0.45, -0.2))));
    // The back bar off to either side: a warm band, bottles glowing in it, the bar top's polished edge.
    float side = smoothstep(0.35, 0.7, abs(d.x));
    float band = smoothstep(-0.18, -0.04, d.y) * smoothstep(0.3, 0.1, d.y) * side;
    col += vec3(0.95, 0.55, 0.22) * 0.1 * band;
    float slot = atan(d.z, d.x) * 9.0;
    float h = fract(sin(floor(slot) * 91.7) * 4375.85);
    vec3 bottle = h < 0.33 ? vec3(0.9, 0.12, 0.2) : h < 0.66 ? vec3(1.0, 0.55, 0.12) : vec3(0.35, 0.65, 0.25);
    col += bottle * 0.35 * band * smoothstep(0.42, 0.2, abs(fract(slot) - 0.5)) * smoothstep(-0.02, 0.04, d.y) * smoothstep(0.24, 0.12, d.y);
    col += vec3(1.0, 0.78, 0.5) * 0.7 * exp(-pow((d.y + 0.12) / 0.01, 2.0)) * side;
    // A cool strip to the right (a fridge door), and a dim cool window behind us.
    vec2 around = normalize(d.xz + vec2(1e-5));
    col += vec3(0.7, 0.85, 1.0) * 2.2 * smoothstep(0.985, 0.995, dot(around, normalize(vec2(0.97, -0.25)))) * smoothstep(0.5, 0.1, abs(d.y - 0.05));
    col += vec3(0.55, 0.7, 1.0) * 0.35 * smoothstep(0.82, 0.9, dot(d, normalize(vec3(0.62, 0.22, 0.75))));
    // Straight behind the ice is the page: dark, with the faint warm light the page has, and two thin
    // strips far behind (the back bar's shelf lights) that the ice's edges bend into bright lines.
    float back = smoothstep(-0.55, -0.85, d.z);
    col *= 1.0 - 0.65 * back;
    col += vec3(1.0, 0.66, 0.36) * 0.012 * back;
    col += vec3(1.0, 0.86, 0.66) * 0.9 * smoothstep(0.03, 0.0, abs(abs(d.x) - 0.5)) * smoothstep(0.55, 0.2, abs(d.y)) * back;
    col *= mix(1.0, 0.5, smoothstep(-0.25, -0.6, d.y));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function bakeBar(renderer: WebGLRenderer, lite: boolean) {
  const scene = new Scene();
  const geo = new SphereGeometry(5, 64, 32);
  const mat = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: BAR,
  });
  scene.add(new Mesh(geo, mat));
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0, 0.1, 20, { size: lite ? 128 : 256 });
  pmrem.dispose();
  geo.dispose();
  mat.dispose();
  return target;
}

/** A soft pool of warm light behind a glass, so the drink has something to glow against. */
function glowMesh() {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * 0.09 * pow(max(0.0, 1.0 - r), 2.2), 1.0);
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), m);
  mesh.renderOrder = 1;
  return mesh;
}

/** Repeatable randoms: the chips and the splash fly the same way every time. */
const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Drip = { on: boolean; born: number; fall: number; size: number; red: boolean; x: number; y: number; z: number; floor: number; hold: number; jx: number; jz: number };

export type IceEngine = Awaited<ReturnType<typeof createIceEngine>>;

/**
 * Builds the layer. `pause` is awaited between the heavy steps (the WebGL
 * context, the bar's light, the glass, the cube), so the page gets the main
 * thread back between them: built in one go it was a sixth of a second, a
 * visible hitch if the film is playing at the time.
 */
export async function createIceEngine({ lite, pause = async () => {} }: { lite: boolean; pause?: () => Promise<void> }) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false });
  renderer.setPixelRatio(lite ? Math.min(window.devicePixelRatio, 1.75) : 2);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(new Color("#050403"), 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.01, 10);

  await pause();
  const bar: WebGLRenderTarget = bakeBar(renderer, lite);
  const env = bar.texture;
  await pause();

  /* The glass and drink: the film's own, with no ice of its own (the cube is the ice) */
  const kit = createGlassKit();
  kit.bind(renderer, () => [canvas.width, canvas.height], false);
  kit.setEnv(env, 1);
  kit.shared.uLights.value = [KEY, KEY2, RIM, [-0.05, 0.9, 0.44]].map((d) => new Vector3(d[0], d[1], d[2]).normalize().multiplyScalar(1.6));
  const drink = buildDrink(kit, { lite, ice: 0 });
  // On the dark page the glass needs less of the bar's glow on its walls, and none on its foot.
  drink.group.traverse((o) => {
    const m = (o as Mesh).material as ShaderMaterial | undefined;
    if ((o as Mesh).renderOrder === 8 && m?.uniforms?.uLit) {
      m.uniforms.uLit.value = 0.3;
      m.uniforms.uBase.value = 0;
    }
  });
  const glow = glowMesh();
  scene.add(glow, drink.group);
  await pause();

  /* The cube and its bits */
  const cube = createCube(env, lite);
  scene.add(cube.pool, cube.mesh, cube.shards, cube.drops, cube.splash, cube.puddle);

  const mat = new Matrix4();
  const q = new Quaternion();
  const qi = new Quaternion();
  const pos = new Vector3();
  const scl = new Vector3();
  const foot = new Vector3();
  const mouth = new Vector3();
  const down = new Vector3(0, -1, 0);
  const low = new Vector3();
  const tmp = new Vector3();
  const rot = new Matrix3();

  /** The cube's lowest point now, relative to its centre (world, metres). */
  function lowest(out: Vector3, scale: number, melt: number, chipped: boolean) {
    const r = Math.min(ROUND + (0.9 - ROUND) * 0.8 * melt, (1 - 0.48 * melt) * 0.95);
    const ex = 1 - 0.07 * melt - r;
    const ey = 1 - 0.48 * melt - r;
    const cy = -0.48 * melt;
    // Where the scar cuts the three edges at the broken corner (unit cube).
    const cut = 3 - (CHIP_D + 0.5 * melt) * Math.sqrt(3);
    let best = Infinity;
    const test = (x: number, y: number, z: number, round: number) => {
      tmp.set(x, y, z).applyQuaternion(q);
      if (tmp.y - round < best) {
        best = tmp.y - round;
        out.set(tmp.x, tmp.y - round, tmp.z);
      }
    };
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          if (chipped && sx === CHIP_SIGN[0] && sy === CHIP_SIGN[1] && sz === CHIP_SIGN[2] && cut > 0) {
            test(sx * (1 - cut), cy + sy, sz, 0);
            test(sx, cy + sy * (1 - cut), sz, 0);
            test(sx, cy + sy, sz * (1 - cut), 0);
          } else test(sx * ex, cy + sy * ey, sz * ex, r);
        }
    return out.multiplyScalar(scale);
  }

  /* Drips: they gather at the lowest point, swell, let go and fall */
  const drips: Drip[] = Array.from({ length: cube.drops.count }, () => ({ on: false, born: 0, fall: -1, size: 0, red: false, x: 0, y: 0, z: 0, floor: -9, hold: 0.6, jx: 0, jz: 0 }));
  let nextDrip = 0;
  let dripN = 0;

  /* Events that play in real time once their moment has passed */
  let lastT = Number.NaN;
  let lastTime = 0;
  /** The pool of light where it rests: where, and how much (eased, so it never snaps). */
  const poolAt = new Vector3();
  let poolOn = 0;
  let impactAt: number | null = null;
  let plungeAt: number | null = null;
  /** When an event's moment was passed: now if just passed going forward, long ago if the page opened past it (or nothing moves). */
  const clock = (at: number | null, trigger: number, T: number, time: number, still: boolean) => {
    if (T < trigger) return null;
    if (at !== null && !still) return at;
    return lastT < trigger && !still ? time : -1e6;
  };

  let view = { w: 0, h: 0 };
  function resize(w: number, h: number) {
    view = { w, h };
    renderer.setSize(w, h, false);
  }

  /** Draw at fewer pixels (the layer steps down when frames run slow). */
  function setPixelRatio(d: number) {
    if (renderer.getPixelRatio() === d) return;
    renderer.setPixelRatio(d);
    renderer.setSize(view.w, view.h, false);
  }

  /**
   * Builds every program the scene can need before it is first seen: in the
   * background where the browser can (KHR_parallel_shader_compile), and while
   * the page is still in the hero. Drawn cold, the cube's tracing shader is
   * seconds of frozen page on some machines, right as the story comes up.
   */
  async function warm() {
    const hidden: Object3D[] = [];
    scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    renderer.initTexture(cube.uniforms.uMark.value);
    try {
      await renderer.compileAsync(scene, camera);
      // Then one draw of everything, uncropped by the camera, into a single pixel: every buffer and texture
      // goes up to the graphics card now, not on the frame where its part first comes into view.
      const culled: Object3D[] = [];
      scene.traverse((o) => {
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      });
      kit.hold(true);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      kit.hold(false);
      culled.forEach((o) => (o.frustumCulled = true));
    } finally {
      hidden.forEach((o) => (o.visible = false));
    }
  }

  /**
   * Draws frame `f`. `covered`: how much of the screen, from the top, something
   * opaque is over (the hero, leaving): only the rest is drawn.
   */
  function render(f: Frame, cam: Cam, time: number, covered = 0) {
    if (covered > 0) {
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, view.w, Math.max(1, view.h - covered));
    } else renderer.setScissorTest(false);
    if (camera.aspect !== cam.w / cam.h || camera.position.z !== cam.d || camera.position.y !== cam.e) {
      camera.aspect = cam.w / cam.h;
      camera.position.set(0, cam.e, cam.d);
      camera.far = cam.d + 4;
      camera.updateProjectionMatrix();
      // The eye is above the screen's centre; shift the lens so the page's plane still maps one to one (see beats: Cam).
      camera.projectionMatrix.elements[9] -= cam.e / (cam.d * Math.tan((15 * Math.PI) / 180));
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    const T = f.t;
    impactAt = clock(impactAt, IMPACT, T, time, f.still);
    plungeAt = clock(plungeAt, PLUNGE, T, time, f.still);

    /* The cube */
    const s = (CUBE / 2) * (1 - 0.3 * f.melt);
    q.set(f.q[0], f.q[1], f.q[2], f.q[3]);
    cube.mesh.visible = f.show;
    cube.mesh.position.set(f.p[0], f.p[1], f.p[2]);
    lowest(low, s, f.melt, f.chip > 0);
    if (f.floor !== null) cube.mesh.position.y = Math.max(cube.mesh.position.y, f.floor - low.y) + f.hop;
    cube.mesh.quaternion.copy(q);
    cube.mesh.scale.setScalar(s);
    cube.mesh.updateMatrixWorld();

    /* Where it rests: the pool of light, its shadow, the bright patch (fades in as it comes down, out as it leaves) */
    const dt = Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    let want = 0;
    if (f.floor !== null && f.show) {
      poolAt.set(cube.mesh.position.x, f.floor, cube.mesh.position.z);
      want = Math.max(0, 1 - (cube.mesh.position.y + low.y - f.floor) / (10 * s));
    }
    poolOn = f.still ? want : poolOn + (want - poolOn) * (1 - Math.exp(-dt * 5));
    const cu = cube.uniforms;
    cu.uPos.value.copy(cube.mesh.position);
    cu.uS.value = s;
    cu.uPool.value.set(poolAt.x, poolAt.y, poolAt.z, poolOn > 0.002 ? poolOn : 0);
    cube.pool.visible = poolOn > 0.002;
    cube.pool.position.set(poolAt.x, poolAt.y + 0.00004, poolAt.z);
    cube.pool.scale.setScalar(s);
    const u = cube.uniforms;
    u.uMelt.value = f.melt;
    u.uChipOn.value = f.chip;
    u.uCrack.value = f.crack * (1 - smooth(0.3, 0.85, f.melt));
    u.uFilm.value = f.film;
    u.uWet.value = f.wet;
    u.uFrost.value = f.frost;
    u.uCool.value = f.cool;
    rot.setFromMatrix4(mat.makeRotationFromQuaternion(q));
    u.uRot.value.copy(rot);
    qi.copy(q).invert();
    u.uCamObj.value.copy(camera.position).sub(cube.mesh.position).applyQuaternion(qi).divideScalar(s);

    /* The glass */
    const U = drink.uniforms;
    drink.group.visible = glow.visible = f.glass !== null;
    if (f.glass) {
      foot.set(f.glass[0], f.glass[1], f.glass[2]);
      mouth.copy(foot).y += 1;
      // Well after the film's pour: the finished, settled drink (follows the film if it is retimed).
      drink.update({ s: BEATS.pour[1] + 10, time, base: foot, mouth, axis: down });
      const plunge = plungeAt === null ? 99 : time - plungeAt;
      const ripple = f.last ? 1.2 * Math.exp(-plunge / 0.9) : 0.7 * f.stir;
      U.uRipple.value = ripple;
      U.uTurb.value = Math.max(U.uTurb.value as number, f.last ? 0.35 * Math.exp(-plunge / 1.4) : 0.12 * f.stir);
      U.uFoam.value = f.last ? 0.8 * Math.exp(-plunge / 0.25) : 0;
      U.uImpact.value.set(cube.mesh.position.x - foot.x, cube.mesh.position.z - foot.z);
      glow.position.set(foot.x, foot.y + 0.11, foot.z - 0.1);
      glow.scale.setScalar(0.34);
    }

    /* Chips off the corner: they fly, bounce once and lie on the line, and melt away later */
    const sh = cube.shards;
    sh.visible = f.impact !== null && impactAt !== null && T < 5;
    if (sh.visible && f.impact) {
      const tau = time - (impactAt as number);
      const fade = 1 - smooth(3, 5, T);
      for (let i = 0; i < sh.count; i++) {
        const vx = (hash(i, 1) - 0.35) * 0.7;
        const vy = 0.25 + hash(i, 2) * 0.5;
        const vz = (hash(i, 3) - 0.3) * 0.45;
        const size = (0.0012 + hash(i, 4) * 0.0016) * fade;
        const t1 = (2 * vy) / GRAVITY;
        const t2 = (2 * vy * 0.32) / GRAVITY;
        let x: number;
        let y: number;
        let z: number;
        if (tau < t1) {
          x = vx * tau;
          y = vy * tau - 0.5 * GRAVITY * tau * tau;
          z = vz * tau;
        } else if (tau < t1 + t2) {
          const k = tau - t1;
          x = vx * t1 + vx * 0.45 * k;
          y = vy * 0.32 * k - 0.5 * GRAVITY * k * k;
          z = vz * t1 + vz * 0.45 * k;
        } else {
          x = vx * (t1 + 0.45 * t2);
          y = 0;
          z = vz * (t1 + 0.45 * t2);
        }
        const spin = Math.min(tau, t1 + t2) * (8 + hash(i, 5) * 17);
        pos.set(f.impact[0] + x, f.impact[1] + y + size * 0.45, f.impact[2] + z);
        tmp.set(hash(i, 6) - 0.5, hash(i, 7) - 0.5, hash(i, 8) - 0.5).normalize();
        sh.setMatrixAt(i, mat.compose(pos, qi.setFromAxisAngle(tmp, spin + i), scl.setScalar(size)));
      }
      sh.instanceMatrix.needsUpdate = true;
    }

    /* Drips */
    const airborne = f.floor === null && f.show;
    if (airborne && f.drip > 0 && time >= nextDrip) {
      const d = drips.find((x) => !x.on);
      if (d) {
        dripN++;
        d.on = true;
        d.born = time;
        d.fall = -1;
        d.size = 0.0011 + hash(dripN, 1) * 0.0007;
        d.red = f.red;
        d.hold = 0.5 + hash(dripN, 2) * 0.3;
        d.jx = (hash(dripN, 4) - 0.5) * 0.002;
        d.jz = (hash(dripN, 5) - 0.5) * 0.002;
      }
      nextDrip = time + (0.45 + hash(dripN, 3) * 0.6) / f.drip;
    }
    const bottom = cube.mesh.position.clone().add(low);
    const screenBottom = -(cam.h / 2) * kAt(cam, 0) - 0.05;
    let n = 0;
    for (const d of drips) {
      if (!d.on) continue;
      let size = d.size;
      if (d.fall < 0) {
        // Hanging, swelling, at the lowest point of the cube.
        if (!airborne) {
          d.on = false;
          continue;
        }
        size = d.size * smooth(0, 1, (time - d.born) / d.hold);
        d.x = bottom.x + d.jx;
        d.y = bottom.y - size * 0.85;
        d.z = bottom.z + d.jz;
        if (time - d.born > d.hold) {
          d.fall = time;
          // Over the glass, it falls into the drink and stops at its surface.
          const g = f.glass;
          d.floor = g && Math.hypot(d.x - g[0], d.z - g[2]) < 0.04 ? g[1] + 0.176 : screenBottom;
        }
        pos.set(d.x, d.y, d.z);
        scl.set(size, size * 1.15, size);
      } else {
        const k = time - d.fall;
        const y = d.y - 0.5 * GRAVITY * k * k;
        if (y < d.floor || k > 1.5) {
          d.on = false;
          continue;
        }
        pos.set(d.x, y, d.z);
        scl.set(size * 0.9, size * 1.3, size * 0.9);
      }
      cube.drops.setMatrixAt(n, mat.compose(pos, qi.identity(), scl));
      cube.drops.setColorAt(n, d.red ? RED : CLEAR);
      n++;
    }
    cube.drops.count = n;
    cube.drops.visible = n > 0;
    cube.drops.instanceMatrix.needsUpdate = true;
    if (cube.drops.instanceColor) cube.drops.instanceColor.needsUpdate = true;

    /* The splash as it goes into the last drink */
    const sp = cube.splash;
    let m = 0;
    if (f.plunge && plungeAt !== null) {
      const tau = time - plungeAt;
      for (let i = 0; i < sp.instanceMatrix.count; i++) {
        const vy = 0.3 + hash(i, 11) * 0.45;
        if (tau > (2 * vy) / GRAVITY) continue;
        const a = hash(i, 12) * Math.PI * 2;
        const vr = 0.05 + hash(i, 13) * 0.11;
        pos.set(f.plunge[0] + Math.cos(a) * vr * tau, f.plunge[1] + vy * tau - 0.5 * GRAVITY * tau * tau, f.plunge[2] + Math.sin(a) * vr * tau);
        const size = 0.0008 + hash(i, 14) * 0.0008;
        sp.setMatrixAt(m, mat.compose(pos, qi.identity(), scl.set(size, size * 1.2, size)));
        sp.setColorAt(m, SPLASH);
        m++;
      }
    }
    sp.count = m;
    sp.visible = m > 0;
    sp.instanceMatrix.needsUpdate = true;
    if (sp.instanceColor) sp.instanceColor.needsUpdate = true;

    /* Meltwater on the hairline, spreading as it melts */
    const pd = cube.puddle;
    pd.visible = f.puddle !== null && f.puddle.size > 0.01;
    if (f.puddle && pd.visible) {
      const R = (CUBE / 2) * (1.05 + 2.2 * f.puddle.size);
      pd.position.set(f.puddle.at[0], f.puddle.at[1], f.puddle.at[2]);
      pd.scale.set(R, 0.0008 + 0.0008 * f.puddle.size, R * 0.8);
    }

    lastT = T;
    kit.newFrame(time);
    renderer.render(scene, camera);
  }

  function dispose() {
    cube.dispose();
    kit.dispose();
    bar.dispose();
    drink.group.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      const mm = mesh.material as ShaderMaterial | undefined;
      mm?.dispose?.();
    });
    glow.geometry.dispose();
    (glow.material as ShaderMaterial).dispose();
    renderer.dispose();
  }

  return { canvas, resize, setPixelRatio, warm, render, dispose, view: () => view, parts: { scene, drink, cube, glow, camera, renderer } };
}

const CHIP_SIGN = CHIP_CORNER.map(Math.sign);
const SPLASH = new Color(0.98, 0.52, 0.56);

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
