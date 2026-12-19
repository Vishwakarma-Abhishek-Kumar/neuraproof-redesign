/**
 * The ice cube, and what comes off it: chips, drips, meltwater.
 *
 * The cube is traced, not just shaded: for every pixel the light goes in at
 * this face (bent by it, and by any water drop sitting on it), crosses the ice
 * past the trapped bubbles, the cloudy heart and the crack, and leaves by the
 * far face; where it cannot leave (total internal reflection) it bounces once
 * more. What it then sees is the bar around it (a baked reflection map). On top
 * go the surface's own reflection and glints, the water drops, frost, the
 * broken face's shell-like ripples, the red drink it came out of, and the
 * meltwater running down it.
 *
 * Its shape is a rounded box worked out on the graphics card, so it can round
 * off and slump as it melts, and lose a corner where it lands.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix3,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  type IUniform,
  type Texture,
} from "three";
import { CHIP_CORNER, ROUND } from "./beats";

const f = (x: number) => x.toFixed(5);
const v3 = (v: number[]) => `vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;
const unit = (v: number[]) => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
};

/** Where the lights are (world directions): the pendants, a cool strip to the right, the phone's light from the left. */
export const KEY = unit([-0.35, 0.86, -0.38]);
export const KEY2 = unit([0.42, 0.8, -0.3]);
export const RIM = unit([0.97, 0.08, -0.25]);
const COOL = unit([-0.95, 0.2, 0.3]);

/** The broken corner: the scar's plane (object space) once fully broken off. */
export const CHIP_D = 1.32;
/** Where the cracks start (just inside the broken corner) and the planes they run in. */
const CRACK_O = [0.6, -0.6, 0.6];
const CRACK_N1 = unit([-0.42, 0.78, 0.47]);
const CRACK_N2 = unit([0.72, 0.38, -0.58]);

/** Air trapped as it froze: a few bubbles, and a short trail of them up the middle (object space, radius). */
const BUBBLES = [
  [-0.14, -0.36, 0.2, 0.075],
  [0.24, 0.14, -0.26, 0.05],
  [0.06, -0.06, 0.03, 0.036],
  [0.08, 0.07, 0.01, 0.03],
  [-0.32, 0.4, -0.08, 0.042],
  [0.1, 0.19, -0.01, 0.025],
  [0.38, -0.44, 0.3, 0.055],
];

export const NOISE = /* glsl */ `
  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  vec3 hash32(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
    q += dot(q, q.yxz + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }
  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.103, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + vec3(1.7, 9.2, 4.1); a *= 0.5; }
    return s / 0.9375;
  }
`;

const ENV = /* glsl */ `
  uniform samplerCube uEnv;
  uniform float uEnvGain;
  vec3 env(vec3 d, float lod) { return textureLod(uEnv, d, lod).rgb * uEnvGain; }
  const vec3 KEY = ${v3(KEY)};
  const vec3 KEY2 = ${v3(KEY2)};
  const vec3 RIM = ${v3(RIM)};
`;

/**
 * Where the cube rests: the bar's light making a soft warm pool on the surface,
 * the cube's shadow in it (darkest where it touches), and the bright patch the
 * ice focuses into that shadow. On a near-black page a shadow only shows inside
 * light, so this is what sets the cube down. uPool: the pool's centre x, the
 * surface's height, centre z, and how much of it there is.
 */
const POOL = /* glsl */ `
  uniform vec3 uPos;
  uniform vec4 uPool;
  uniform float uS;
  vec3 poolLight(vec2 xz) {
    if (uPool.w <= 0.0) return vec3(0.0);
    vec2 a = (xz - uPool.xz) / uS;
    float r = length(a * vec2(0.5, 0.7));
    vec3 light = vec3(1.0, 0.72, 0.45) * 0.04 * exp(-r * r * 0.55);
    vec2 d = (xz - uPos.xz) / uS;
    float lift = max(0.0, (uPos.y - uPool.y) / uS - 1.0);
    float near = exp(-lift * 0.9);
    vec2 dir = -normalize(KEY.xz);
    float sh = 1.0 - smoothstep(0.55, 1.7 + lift * 0.5, length(d - dir * (0.75 + lift * 0.6)));
    float ao = 1.0 - smoothstep(0.8, 1.45, length(d));
    float dark = max(sh * 0.7, ao * 0.92) * near;
    vec2 c = d - dir * 1.05;
    float caustic = exp(-dot(c, c) * 4.5) * (0.45 + 0.55 * noise(vec3(c * 3.2, 1.7))) * near;
    return (light * (1.0 - dark) + vec3(1.0, 0.86, 0.66) * 0.045 * caustic) * uPool.w;
  }
`;

/**
 * A unit box (-1..1) of n×n quads a face, rows bunched toward the edges, where
 * the shader bends them round.
 */
function boxGeometry(n: number) {
  const faces: [number[], number[], number[]][] = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  const t = (i: number) => {
    const u = (i / n) * 2 - 1;
    return Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.7);
  };
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [N, U, V] of faces) {
    const base = pos.length / 3;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const s = t(i);
        const r = t(j);
        for (let k = 0; k < 3; k++) pos.push(N[k] + U[k] * s + V[k] * r);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = base + j * (n + 1) + i;
        idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** The shape, shared by the vertex shader (which builds it) and the fragment shader (which traces through it). */
const SHAPE = /* glsl */ `
  uniform float uRound;
  uniform float uMelt;
  uniform vec4 uChip;
  uniform float uChipOn;
  /** The scar's plane offset now (it eases in as the corner breaks, and backs off as the ice rounds). */
  float chipD() { return mix(1.95, uChip.w, uChipOn) + 0.5 * uMelt; }
`;

const cubeVertex = /* glsl */ `
  ${SHAPE}
  ${NOISE}
  varying vec3 vObj;
  varying vec3 vBox;
  varying vec3 vN;
  varying vec3 vW;
  varying float vCut;
  void main() {
    vec3 b = position;
    float top = b.y * 0.5 + 0.5;
    float m = uMelt;
    // Rounded box: every point of the unit box, pulled onto a box whose edges are arcs of radius r.
    float r = mix(uRound, 0.9, m * (0.6 + 0.4 * top));
    vec3 core = clamp(b, vec3(r - 1.0), vec3(1.0 - r));
    vec3 n = normalize(b - core);
    vec3 p = core + n * r;
    // Faces of real ice are never quite flat.
    p += n * (noise(b * 1.7 + 3.1) - 0.5) * 0.035 * (1.0 - 0.5 * m);
    // The broken corner: cut back to the scar, a shallow shell-shaped hollow.
    float cd = chipD();
    float over = dot(p, uChip.xyz) - cd;
    vCut = 0.0;
    if (over > 0.0) {
      p -= uChip.xyz * over;
      float rr = length(p - uChip.xyz * cd);
      p -= uChip.xyz * 0.07 * max(0.0, 1.0 - rr * rr * 2.78);
      n = uChip.xyz;
      vCut = 1.0;
    }
    vBox = p;
    // Melting: it loses height from the top, rounds over, and its base spreads a little.
    float sy = 1.0 - 0.48 * m;
    float sx = 1.0 - 0.2 * m * top + 0.06 * m * (1.0 - top);
    p = vec3(p.x * sx, -1.0 + (p.y + 1.0) * sy, p.z * sx);
    vObj = p;
    vN = normalize(n / vec3(sx, sy, sx));
    vec4 w = modelMatrix * vec4(p, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const bubbleList = BUBBLES.map((b) => `vec4(${b.map(f).join(", ")})`).join(", ");

/**
 * The house mark (the heart in the cube, public/brand/icon.svg) on every face,
 * upright and the right way round seen from outside. Its artwork fills the
 * middle 0.82 of the texture's height; MARK_K sets it about ±0.56 of the face,
 * clear of the rounded edges.
 */
const MARK_K = 0.73;
const MARK = /* glsl */ `
  uniform sampler2D uMark;
  uniform float uMarkOn;
  /** NeuraProof gold (#F2C060), linear. */
  const vec3 GOLD = vec3(0.887, 0.527, 0.117);
  /** The mark at box point b on the face whose normal is n. x: the line; y: a soft halo round it. */
  vec2 markOn(vec3 b, vec3 n) {
    vec3 a = abs(n);
    vec2 uv;
    if (a.y >= a.x && a.y >= a.z) uv = vec2(b.x, -b.z * sign(n.y));
    else if (a.x >= a.z) uv = vec2(-b.z * sign(n.x), b.y);
    else uv = vec2(b.x * sign(n.z), b.y);
    vec2 t = 0.5 + uv * ${f(MARK_K)};
    if (max(abs(t.x - 0.5), abs(t.y - 0.5)) > 0.5) return vec2(0.0);
    float onFace = smoothstep(0.9, 0.98, max(a.x, max(a.y, a.z)));
    return vec2(texture(uMark, t).a, textureLod(uMark, t, 4.5).a) * onFace * uMarkOn;
  }
`;

const cubeFragment = /* glsl */ `
  ${SHAPE}
  ${NOISE}
  ${ENV}
  ${POOL}
  ${MARK}
  uniform mat3 uRot;
  uniform vec3 uCamObj;
  uniform float uCrack;
  uniform float uFilm;
  uniform float uWet;
  uniform float uFrost;
  uniform float uCool;
  varying vec3 vObj;
  varying vec3 vBox;
  varying vec3 vN;
  varying vec3 vW;
  varying float vCut;

  const float ETA = 1.309;
  const vec3 COOL = ${v3(COOL)};
  const vec3 CRACK_O = ${v3(CRACK_O)};
  const vec3 CRACK_N1 = ${v3(CRACK_N1)};
  const vec3 CRACK_N2 = ${v3(CRACK_N2)};
  #ifdef LITE
    const int NB = 5;
  #else
    const int NB = 7;
  #endif
  const vec4 BUB[7] = vec4[7](${bubbleList});

  /** Distance to the ice's surface (negative inside), for the shape as it is now. */
  float sdShape(vec3 p) {
    float m = uMelt;
    vec3 ext = vec3(1.0 - 0.07 * m, 1.0 - 0.48 * m, 1.0 - 0.07 * m);
    float r = min(mix(uRound, 0.9, 0.8 * m), min(ext.x, ext.y) * 0.95);
    vec3 q = abs(p - vec3(0.0, -0.48 * m, 0.0)) - (ext - r);
    float d = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
    return max(d, dot(p, uChip.xyz) - chipD());
  }
  vec3 sdNormal(vec3 p) {
    const vec2 k = vec2(1.0, -1.0);
    const float e = 0.004;
    return normalize(k.xyy * sdShape(p + k.xyy * e) + k.yyx * sdShape(p + k.yyx * e) + k.yxy * sdShape(p + k.yxy * e) + k.xxx * sdShape(p + k.xxx * e));
  }
  /** From inside the ice at o, along d: how far until it leaves. */
  float exitT(vec3 o, vec3 d) {
    float m = uMelt;
    vec3 c = vec3(0.0, -0.48 * m, 0.0);
    vec3 ext = vec3(1.0 - 0.07 * m, 1.0 - 0.48 * m, 1.0 - 0.07 * m);
    vec3 s = step(0.0, d) * 2.0 - 1.0;
    vec3 t3 = (c + s * ext - o) * s / max(abs(d), vec3(1e-5));
    float t = min(t3.x, min(t3.y, t3.z));
    float dn = dot(d, uChip.xyz);
    if (dn > 1e-4) t = min(t, (chipD() - dot(o, uChip.xyz)) / dn);
    t = max(t, 0.0);
    // The box is the rounded shape's outer bound: step back onto the rounded surface.
    for (int i = 0; i < 4; i++) t -= max(sdShape(o + d * t), 0.0);
    return t;
  }

  /** A crack: a thin sheet of air inside. Past the critical angle it is a mirror; head on, nearly nothing. */
  void crackSheet(inout vec3 col, vec3 a, vec3 b, vec3 d, vec3 n, float reach, float seed) {
    float dk = dot(CRACK_O, n);
    float a0 = dot(a, n) - dk;
    float a1 = dot(b, n) - dk;
    if (a0 * a1 >= 0.0) return;
    vec3 pc = mix(a, b, a0 / (a0 - a1));
    float dist = length(pc - CRACK_O);
    float edge = uCrack * reach - dist - (noise(pc * 3.0 + seed) - 0.5) * 0.6;
    float cov = smoothstep(0.0, 0.12, edge);
    if (cov <= 0.0) return;
    float g = 1.0 - abs(dot(d, n));
    float mirror = smoothstep(0.3, 0.72, g);
    vec3 rn = normalize(uRot * reflect(d, n));
    vec3 irid = 0.9 + 0.1 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + dist * 1.7 + g * 1.3));
    float rib = 0.78 + 0.22 * noise(pc * 7.0 + seed) + 0.1 * noise(pc * 23.0 + seed);
    col = mix(col, (env(rn, 0.35) * 1.3 + vec3(0.045, 0.048, 0.052)) * irid * rib, cov * (0.2 + 0.75 * mirror));
    col += vec3(0.05, 0.054, 0.058) * cov * rib;
  }
  float crackLine(vec3 p, vec3 n, float reach, float seed) {
    float dk = dot(CRACK_O, n);
    float s = dot(p, n) - dk;
    float w = fwidth(s) * 0.9 + 0.002;
    float on = 1.0 - smoothstep(w * 0.35, w, abs(s));
    float edge = uCrack * reach - length(p - CRACK_O) - (noise(p * 3.0 + seed) - 0.5) * 0.6;
    return on * smoothstep(0.0, 0.1, edge);
  }

  void main() {
    vec3 V = normalize(uCamObj - vObj);
    vec3 Ng = normalize(vN);
    vec3 an = abs(Ng);
    float top = vBox.y * 0.5 + 0.5;
    bool cut = vCut > 0.5;
    float flatness = max(an.x, max(an.y, an.z));

    // Faces of real ice are never quite flat: the reflections wander.
    vec3 q = vBox * 2.3;
    vec3 N = normalize(Ng + 0.05 * (vec3(noise(q), noise(q + 7.1), noise(q + 13.7)) - 0.5));

    // The broken face: conchoidal ripples rolling out from where it struck, and a grain of fine fractures.
    if (cut) {
      vec3 c = uChip.xyz * chipD();
      vec3 d = vBox - c;
      float rr = length(d);
      float w = sin(rr * 46.0 + noise(vBox * 9.0) * 5.0);
      vec3 tang = normalize(d - uChip.xyz * dot(d, uChip.xyz) + vec3(1e-5));
      vec3 grain = vec3(noise(vBox * 30.0), noise(vBox * 30.0 + 5.0), noise(vBox * 30.0 + 9.0)) - 0.5;
      N = normalize(uChip.xyz + tang * w * 0.22 + grain * 0.35);
    }

    // Water drops sitting on the faces: each a tiny lens. On the sides they sag and run taller.
    float drop = 0.0;
    float dropRim = 0.0;
    float dropGlow = 0.0;
    float riv = 0.0;
    vec3 face = vec3(0.0);
    if (!cut && uWet > 0.01) {
      vec3 T;
      vec3 B;
      vec2 uv;
      float side = 1.0;
      if (an.y >= an.x && an.y >= an.z) { uv = vBox.xz; T = vec3(1.0, 0.0, 0.0); B = vec3(0.0, 0.0, 1.0); side = 0.0; face = vec3(0.0, sign(Ng.y), 0.0); }
      else if (an.x >= an.z) { uv = vBox.zy; T = vec3(0.0, 0.0, 1.0); B = vec3(0.0, 1.0, 0.0); face = vec3(sign(Ng.x), 0.0, 0.0); }
      else { uv = vBox.xy; T = vec3(1.0, 0.0, 0.0); B = vec3(0.0, 1.0, 0.0); face = vec3(0.0, 0.0, sign(Ng.z)); }
      vec2 seed = vec2(dot(face, vec3(3.1, 7.7, 11.3)), dot(face, vec3(5.3, 2.9, 13.1)));
      vec2 g = uv * 4.2 + seed;
      vec2 id = floor(g);
      vec2 fr = fract(g);
      float best = 9.0;
      vec2 bq = vec2(0.0);
      for (int j = -1; j <= 1; j++)
        for (int i = -1; i <= 1; i++) {
          vec2 o = vec2(float(i), float(j));
          vec3 h = hash32(id + o + seed * 1.37);
          if (h.z > uWet * 0.8) continue;
          float rad = (0.14 + 0.3 * h.x * h.y) * (0.55 + 0.45 * uWet);
          vec2 dd = fr - (o + 0.15 + 0.7 * h.xy);
          dd.y = (dd.y + side * rad * 0.18) * mix(1.0, 0.78, side);
          float l = length(dd) / rad;
          if (l < best) { best = l; bq = dd / rad; }
        }
      float aa = fwidth(best) * 1.2 + 0.02;
      drop = (1.0 - smoothstep(1.0 - aa, 1.0 + aa, best)) * smoothstep(0.8, 0.95, flatness);
      float hgt = sqrt(max(0.0, 1.0 - best * best));
      vec3 Nd = normalize(T * bq.x * 1.1 + B * bq.y * 1.1 + face * (hgt + 0.15));
      N = normalize(mix(N, Nd, drop));
      dropRim = drop * smoothstep(0.55, 0.95, best);
      dropGlow = drop * smoothstep(0.55, 0.0, length(bq - vec2(0.0, -0.42)));
      // Meltwater running down the sides in thin rivulets.
      if (side > 0.5 && uMelt > 0.06) {
        float x = uv.x * 7.0 + noise(vec3(uv.x * 3.0, uv.y * 1.5, 2.0)) * 1.6;
        float lane = abs(fract(x) - 0.5);
        float starts = hash13(vec3(floor(x), 3.0, dot(face, vec3(1.0, 2.0, 3.0)))) * 1.6 - 0.6;
        riv = step(0.45, hash13(vec3(floor(x), 7.0, dot(face, vec3(3.0, 1.0, 2.0)))))
            * smoothstep(0.1, 0.03, lane) * step(uv.y, starts) * smoothstep(0.06, 0.3, uMelt) * uWet * (1.0 - drop);
        N = normalize(mix(N, normalize(face + T * (fract(x) - 0.5) * 1.2), riv));
      }
    }

    // Into the ice, across it, and out (once more round if it cannot get out).
    float cosi = clamp(dot(N, V), 0.0, 1.0);
    float F = 0.018 + 0.982 * pow(1.0 - cosi, 5.0);
    vec3 d1 = refract(-V, N, 1.0 / ETA);
    float t1 = exitT(vObj, d1);
    vec3 p1 = vObj + d1 * t1;
    vec3 n1 = sdNormal(p1);
    vec3 dOut = refract(d1, -n1, ETA);
    float bounce = 0.0;
    vec3 pe = p1;
    if (dot(dOut, dOut) < 1e-4) {
      bounce = 1.0;
      vec3 d2 = reflect(d1, n1);
      float t2 = exitT(p1, d2);
      vec3 p2 = p1 + d2 * t2;
      pe = p2;
      vec3 n2 = sdNormal(p2);
      dOut = refract(d2, -n2, ETA);
      if (dot(dOut, dOut) < 1e-4) dOut = reflect(d2, n2);
    }
    vec3 dW = normalize(uRot * dOut);
    vec3 refr = env(dW, 0.55) * vec3(0.965, 0.985, 1.0);
    // Light turned back inside (total internal reflection) comes out silvery: the bright inner faces of real ice.
    refr = mix(refr, refr * 1.25 + vec3(0.022, 0.024, 0.027), bounce);
    // The lit surface it stands on, seen through it: its shadow, and the bright patch the ice makes.
    if (uPool.w > 0.0 && dW.y < -0.02) {
      vec3 ew = uPos + uRot * (pe * uS);
      vec3 hit = ew + dW * ((uPool.y - ew.y) / dW.y);
      refr += poolLight(hit.xz) * 1.5;
    }

    // The mark washes off as the ice melts (a trace of it stays).
    float keep = 1.0 - 0.65 * smoothstep(0.3, 0.85, uMelt);
    // The marks on the far faces, seen through the ice: mirrored, dimmer, bent by it.
    if (uMarkOn > 0.0) {
      vec3 pb = vec3(p1.x / (1.0 - 0.07 * uMelt), (p1.y + 1.0) / (1.0 - 0.48 * uMelt) - 1.0, p1.z / (1.0 - 0.07 * uMelt));
      if (dot(pb, uChip.xyz) < chipD() - 0.02) {
        float mb = markOn(pb, n1).x * keep;
        refr = mix(refr, GOLD * (0.04 + 0.4 * env(dW, 2.0)) + refr * 0.4, mb * 0.42);
      }
    }

    // The cloudy heart: the last water to freeze holds its air, a milky core with feathers reaching for the corners.
    float cloud = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 s = mix(vObj, p1, (float(i) + 0.5) / 4.0);
      float heart = smoothstep(0.66, 0.0, length(s.xz * vec2(1.0, 1.2))) * smoothstep(0.88, 0.1, abs(s.y + 0.1));
      float feather = noise(normalize(s + 1e-4) * 7.0 + length(s) * 1.5 + 4.0) * noise(s * 5.0 + 2.0);
      cloud += heart * (0.3 + 0.7 * smoothstep(0.1, 0.4, feather));
    }
    cloud = clamp(cloud * t1 * 0.42 * (1.0 - 0.6 * uMelt), 0.0, 0.85);
    refr = mix(refr, vec3(0.24, 0.245, 0.255) + env(dW, 4.0) * 0.5, cloud);
    // Even clear ice scatters: a cool body that grows with the path through it, so it never reads as a hole.
    refr += vec3(0.5, 0.62, 0.75) * 0.013 * t1;

    // The bubbles: a silvery ring where they turn the light back, clear in the middle, a glint.
    float sy = 1.0 - 0.48 * uMelt;
    float sx = 1.0 - 0.07 * uMelt;
    for (int i = 0; i < NB; i++) {
      vec4 bb = BUB[i];
      vec3 c = vec3(bb.x * sx, -1.0 + (bb.y + 1.0) * sy, bb.z * sx);
      vec3 oc = vObj - c;
      float b = dot(oc, d1);
      float disc = b * b - dot(oc, oc) + bb.w * bb.w;
      if (disc > 0.0) {
        float th = -b - sqrt(disc);
        if (th > 0.0 && th < t1) {
          float rho = sqrt(max(dot(oc, oc) - b * b, 0.0)) / bb.w;
          float aa = fwidth(rho) + 0.02;
          float cov = 1.0 - smoothstep(1.0 - aa, 1.0, rho);
          vec3 hn = normalize(oc + d1 * th);
          vec3 rw = normalize(uRot * reflect(d1, hn));
          float ring = smoothstep(0.62, 0.86, rho);
          vec3 bc = mix(refr * 0.86, env(rw, 0.4) * 1.35 + 0.02, ring);
          bc += vec3(1.0, 0.95, 0.85) * pow(max(dot(rw, KEY), 0.0), 90.0) * 2.0;
          refr = mix(refr, bc, cov);
        }
      }
    }

    // The crack from the fall.
    float crackFade = uCrack;
    if (crackFade > 0.0) {
      crackSheet(refr, vObj, p1, d1, CRACK_N1, 2.3, 0.0);
      crackSheet(refr, vObj, p1, d1, CRACK_N2, 1.3, 3.0);
    }

    // The red drink still on it, draining from the top: light crosses it on the way in and out.
    float film = uFilm * clamp(1.3 - top * 1.15 + (noise(vBox * 3.0) - 0.5) * 0.35, 0.0, 1.0);
    refr *= mix(vec3(1.0), vec3(0.9, 0.2, 0.3), film * 0.8);
    // The phone's cool light, seen through the ice.
    refr += vec3(0.55, 0.75, 1.0) * uCool * 0.35 * pow(max(dot(dW, COOL), 0.0), 3.0);

    // The surface: reflection (sharper once it is wet) and the lights' glints.
    vec3 Nw = normalize(uRot * N);
    vec3 Vw = normalize(cameraPosition - vW);
    vec3 Rw = reflect(-Vw, Nw);
    vec3 refl = env(Rw, mix(0.4, 0.1, uWet));
    float glint = pow(max(dot(Rw, KEY), 0.0), mix(500.0, 1200.0, uWet)) * mix(2.5, 5.0, uWet)
                + pow(max(dot(Rw, KEY2), 0.0), 700.0) * 2.0
                + pow(max(dot(Rw, RIM), 0.0), 300.0) * 1.2;
    vec3 col = refr * (1.0 - F) + refl * (F + 0.03 * uWet) + vec3(1.0, 0.93, 0.82) * glint;

    // A drop's edge shows the dark around it; light gathers in its lower half.
    col *= 1.0 - dropRim * 0.3;
    col += vec3(1.0, 0.9, 0.75) * dropGlow * 0.22;
    col += refl * riv * 0.6;

    // The house mark, stamped in gold leaf on each face: lit by the bar, catching the pendants. Drops sit over it.
    if (!cut && uMarkOn > 0.0) {
      vec2 mk = markOn(vBox, Ng) * keep;
      float leaf = mk.x * (1.0 - 0.45 * drop) * (1.0 - riv);
      vec3 foil = GOLD * (0.22 + 0.55 * max(dot(Nw, KEY), 0.0) + 0.3 * max(dot(Nw, KEY2), 0.0))
                + GOLD * env(Rw, 0.3) * 1.8
                + vec3(1.0, 0.86, 0.6) * glint * 0.5;
      col = mix(col, foil, leaf * 0.95);
      col += GOLD * 0.06 * mk.y;
    }

    // The rounded edges gather light from all round and carry it along: thin bright lines that draw the cube.
    float bevel = (1.0 - smoothstep(0.8, 0.985, flatness)) * (1.0 - drop) * (1.0 - smoothstep(0.15, 0.6, uMelt));
    vec3 edgeLit = vec3(0.85, 0.9, 0.95) * 0.08 + env(Rw, 0.3) * 0.9 + vec3(1.0, 0.94, 0.85) * 0.45 * pow(max(dot(Nw, KEY), 0.0), 3.0);
    col += edgeLit * bevel;
    // And a cool rim where the faces turn away, so the outline holds on any dark.
    col += vec3(0.7, 0.78, 0.88) * 0.11 * pow(1.0 - cosi, 4.0);

    // Frost: a white bloom that gathers at the edges, gone where it is wet; its crystals catch the light one by one.
    float edgeBias = 1.0 - smoothstep(0.7, 0.98, flatness);
    float fm = uFrost * smoothstep(0.55, 0.9, fbm(vBox * 4.5) * 0.8 + edgeBias * 0.6) * (1.0 - drop) * (1.0 - riv);
    col = mix(col, env(Nw, 5.0) * 1.3 + vec3(0.02, 0.022, 0.025), fm * 0.55);
    vec3 cell = floor(vBox * 34.0);
    vec3 facet = normalize(Nw + (hash33(cell) - 0.5) * 0.9);
    float spark = step(0.95, hash13(cell + 0.5)) * pow(max(dot(reflect(-Vw, facet), KEY), 0.0), 40.0);
    col += vec3(1.0, 0.95, 0.88) * spark * fm * 3.0;

    // The broken face is frosted white with fine fractures; its rim is a hard, bright edge. Melting smooths both.
    float fresh = 1.0 - smoothstep(0.2, 0.8, uMelt);
    if (cut) {
      col = mix(col, env(Nw, 3.0) * 1.5 + vec3(0.018), 0.45 * fresh);
      col += vec3(1.0, 0.95, 0.88) * pow(max(dot(Rw, KEY), 0.0), 60.0) * 0.8 * fresh;
    }
    float scar = chipD() - dot(vBox, uChip.xyz);
    col += vec3(0.9, 0.95, 1.0) * 0.5 * uChipOn * fresh * (1.0 - smoothstep(0.0, 0.025 + fwidth(scar), abs(scar)));

    // Where the crack meets the surface: a fine bright line.
    if (crackFade > 0.0) {
      float line = max(crackLine(vObj, CRACK_N1, 2.3, 0.0), crackLine(vObj, CRACK_N2, 1.3, 3.0));
      col += (vec3(0.85, 0.92, 1.0) * 0.18 + refl * 0.6) * line;
    }

    // The drink gathers in a bead along the bottom edges.
    float bead = film * smoothstep(-0.72, -0.96, vBox.y);
    col = mix(col, vec3(0.32, 0.03, 0.07) + refl * 0.5 + glint * 0.6, bead * 0.6);

    // The phone's light along the faces turned toward it.
    col += vec3(0.5, 0.72, 1.0) * uCool * (0.6 * pow(max(dot(Rw, COOL), 0.0), 10.0) + 0.06 * pow(1.0 - cosi, 2.0) * max(dot(Nw, COOL), 0.0));

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Small bits of ice and water: chips (faceted, frosted) and drops (round, clear or red). */
function bitMaterial(env: Texture, facets: boolean) {
  return new ShaderMaterial({
    uniforms: { uEnv: { value: env }, uEnvGain: { value: 1 } },
    defines: facets ? { FACETS: "" } : {},
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec3 vN;
      varying vec3 vTint;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 w = m * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(m) * normal);
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #else
          vTint = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      ${ENV}
      varying vec3 vW;
      varying vec3 vN;
      varying vec3 vTint;
      void main() {
        #ifdef FACETS
          vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        #else
          vec3 N = normalize(vN);
        #endif
        vec3 V = normalize(cameraPosition - vW);
        if (dot(N, V) < 0.0) N = -N;
        float c = clamp(dot(N, V), 0.0, 1.0);
        float F = 0.02 + 0.98 * pow(1.0 - c, 5.0);
        vec3 R = reflect(-V, N);
        vec3 col = env(refract(-V, N, 0.76), 0.5) * vTint * (1.0 - F) + env(R, 0.2) * F;
        col += vec3(1.0, 0.93, 0.82) * (pow(max(dot(R, KEY), 0.0), 300.0) * 3.0 + pow(max(dot(R, RIM), 0.0), 200.0));
        #ifdef FACETS
          // Splinters of ice: broken faces scatter a little white, and catch the lights broadly.
          col += env(N, 3.0) * 0.5 + vec3(0.012, 0.014, 0.016);
          col += vec3(1.0, 0.93, 0.82) * pow(max(dot(R, KEY), 0.0), 24.0) * 0.6 + vec3(0.75, 0.85, 0.95) * 0.12 * pow(1.0 - c, 2.0);
        #endif
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Meltwater on the hairline: a thin dome of water, seen almost edge on, so mostly what it reflects. */
function puddleMesh(env: Texture) {
  const g = new SphereGeometry(1, 48, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  // A wandering outline: water never spreads in a circle.
  const p = g.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2.3) + 0.05 * Math.sin(a * 8);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = new ShaderMaterial({
    uniforms: { uEnv: { value: env }, uEnvGain: { value: 1 } },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec3 vN;
      varying float vH;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vH = position.y;
        vN = normalize(mat3(modelMatrix) * (normal / vec3(1.0, 0.02, 1.0)));
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      ${ENV}
      varying vec3 vW;
      varying vec3 vN;
      varying float vH;
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float c = abs(dot(N, V));
        float F = 0.02 + 0.98 * pow(1.0 - c, 5.0);
        vec3 R = reflect(-V, N);
        vec3 col = env(R, 0.15) * F + vec3(1.0, 0.93, 0.82) * (pow(max(dot(R, KEY), 0.0), 400.0) * 3.0 + pow(max(dot(R, RIM), 0.0), 250.0));
        // The meniscus: where the water's edge curls up it catches the room in a thin bright line.
        float edge = 1.0 - smoothstep(0.0, 0.22, vH);
        col += (env(R, 0.6) * 0.8 + vec3(0.05, 0.048, 0.045)) * edge;
        gl_FragColor = vec4(col, clamp(F * 0.9 + 0.08 + 0.3 * edge, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new Mesh(g, m);
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

/** The pool of light where the cube rests (it shares the cube's uniforms, so the two always agree). */
function poolMesh(u: Record<string, IUniform>) {
  const m = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${ENV}
      ${POOL}
      varying vec3 vW;
      void main() {
        gl_FragColor = vec4(poolLight(vW.xz), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), m);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return mesh;
}

export const RED = new Color(0.95, 0.24, 0.34);
const CLEAR = new Color(1, 1, 1);

/**
 * The house mark as a texture (its coverage in alpha). Blank until the artwork
 * arrives; `ready` is called once it is drawn in.
 */
function markTexture(ready: () => void) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const tex = new CanvasTexture(canvas);
  void (async () => {
    try {
      const svg = await (await fetch("/brand/icon.svg")).text();
      // A size of its own (the file says 100%), so every browser will draw it.
      const sized = svg.replace('width="100%"', `width="${size}"`).replace('height="100%"', `height="${size}"`);
      const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
      const img = new Image();
      img.src = url;
      await img.decode();
      canvas.getContext("2d")?.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      tex.needsUpdate = true;
      ready();
    } catch (err) {
      console.warn("The ice's mark could not load:", err);
    }
  })();
  return tex;
}

export function createCube(env: Texture, lite: boolean) {
  const mark = markTexture(() => (uniforms.uMarkOn.value = 1));
  mark.anisotropy = 4;
  const uniforms = {
    uEnv: { value: env },
    uEnvGain: { value: 1 },
    uRound: { value: ROUND },
    uMelt: { value: 0 },
    uChip: { value: new Vector4(CHIP_CORNER[0], CHIP_CORNER[1], CHIP_CORNER[2], CHIP_D) },
    uChipOn: { value: 0 },
    uCrack: { value: 0 },
    uFilm: { value: 0 },
    uWet: { value: 0 },
    uFrost: { value: 0 },
    uCool: { value: 0 },
    uRot: { value: new Matrix3() },
    uCamObj: { value: new Vector3() },
    uPos: { value: new Vector3() },
    uPool: { value: new Vector4() },
    uS: { value: 1 },
    uMark: { value: mark },
    uMarkOn: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    defines: lite ? { LITE: "" } : {},
    vertexShader: cubeVertex,
    fragmentShader: cubeFragment,
  });
  const mesh = new Mesh(boxGeometry(lite ? 16 : 28), material);
  mesh.renderOrder = 4;

  /* Chips off the broken corner */
  const SHARDS = lite ? 4 : 7;
  const shardGeo = new IcosahedronGeometry(1, 0);
  const sp = shardGeo.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    // Irregular, flat-ish splinters (each corner moved by where it is, so the faces still meet).
    const x = sp.getX(i);
    const y = sp.getY(i);
    const z = sp.getZ(i);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    const k = 0.65 + 0.7 * (h - Math.floor(h));
    sp.setXYZ(i, x * k * 1.3, y * k * 0.6, z * k);
  }
  const shards = new InstancedMesh(shardGeo, bitMaterial(env, true), SHARDS);
  shards.renderOrder = 4.5;
  shards.frustumCulled = false;
  shards.instanceMatrix.setUsage(DynamicDrawUsage);

  /* Drops: drips off the cube, and the splash when it goes in */
  const DROPS = lite ? 8 : 12;
  const dropGeo = new SphereGeometry(1, lite ? 10 : 14, lite ? 8 : 10);
  const drops = new InstancedMesh(dropGeo, bitMaterial(env, false), DROPS);
  const splash = new InstancedMesh(dropGeo, bitMaterial(env, false), lite ? 6 : 10);
  for (const m of [drops, splash]) {
    m.renderOrder = 4.5;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < m.count; i++) m.setColorAt(i, CLEAR);
  }

  const puddle = puddleMesh(env);
  const pool = poolMesh({ uEnv: uniforms.uEnv, uEnvGain: uniforms.uEnvGain, uPos: uniforms.uPos, uPool: uniforms.uPool, uS: uniforms.uS });

  function dispose() {
    for (const m of [mesh, shards, drops, splash, puddle, pool]) {
      m.geometry.dispose();
      (m.material as ShaderMaterial).dispose();
    }
    mark.dispose();
  }

  return { mesh, uniforms, shards, drops, splash, puddle, pool, dispose, SHARDS };
}

export type Cube = ReturnType<typeof createCube>;
export { CLEAR };
