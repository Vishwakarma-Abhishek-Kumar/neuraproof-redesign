/**
 * The ice material. For every pixel it traces the light through the cube (in at
 * this face, across, out of the far face, one extra bounce on total internal
 * reflection), bends it, and samples a painting of what the page shows behind
 * the cube, with a touch of dispersion. On top: Fresnel reflections of a dark
 * bar, frosted bevels, bubbles, and the chapter effects (cracks, etched faces,
 * melting, the see-through slab).
 */

type V3 = [number, number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Every crack starts from one impact point on the front face. */
export const CRACK_ORIGIN: V3 = [0.16, 0.28, 0.5];
const CRACK_NORMALS: V3[] = [
  [1, 0.35, 0.1],
  [0.2, 1, -0.15],
  [-0.7, 0.62, 0.25],
  [0.55, -0.8, 0.2],
  [0.85, 0.9, -0.3],
  [0.1, -1, 0.45],
  [0.95, 0.28, -0.18],
].map((n) => norm(n as V3));
export const CRACKS = CRACK_NORMALS.map((n) => ({ n, d: dot(n, CRACK_ORIGIN) }));
/** The cube splits along the last crack. */
export const SPLIT = CRACKS[CRACKS.length - 1];

const f = (x: number) => x.toFixed(5);
const v3 = (v: V3) => `vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;

const crackCode = CRACKS.map(
  ({ n, d }, i) => /* glsl */ `
    {
      float r = clamp(uCrack * ${CRACKS.length}.0 - ${i}.0, 0.0, 1.0);
      if (r > 0.0) {
        vec3 n = ${v3(n)};
        float d = ${f(d)};
        float reach = r * 1.3;
        float jag = (noise(vObj * 26.0 + ${i}.0) - 0.5) * 0.018;
        float spread = smoothstep(reach, reach - 0.16, length(vObj - ORIGIN) + (noise(vObj * 6.0 + ${i}.0) - 0.5) * 0.22);
        crackLine += smoothstep(0.0065, 0.0, abs(dot(vObj, n) - d + jag)) * spread;
        float a0 = dot(vObj, n) - d;
        float a1 = dot(p1, n) - d;
        if (a0 * a1 < 0.0) {
          vec3 pc = mix(vObj, p1, a0 / (a0 - a1));
          float sp = smoothstep(reach, reach - 0.2, length(pc - ORIGIN) + (noise(pc * 5.0 + ${i}.0) - 0.5) * 0.26);
          float glance = 1.0 - abs(dot(normalize(p1 - vObj), n));
          crackSheet += sp * (0.35 + 0.65 * glance) * (0.5 + 0.9 * noise(pc * 12.0 + ${i}.0));
        }
      }
    }`,
).join("");

export const vertex = /* glsl */ `
  uniform float uMelt;
  varying vec3 vObj;
  varying vec3 vObjN;
  varying vec3 vWorld;
  void main() {
    vec3 p = position;
    vec3 n = normal;
    if (uMelt > 0.0) {
      // Melting: the corners round off, the base slumps and spreads.
      vec3 blob = normalize(p) * 0.56;
      p = mix(p, blob, uMelt * 0.8);
      float low = 1.0 - smoothstep(-0.5, 0.35, p.y);
      p.xz *= 1.0 + uMelt * 0.3 * low;
      p.y -= uMelt * 0.1 * low;
      n = normalize(mix(n, normalize(p), uMelt * 0.8));
    }
    vObj = p;
    vObjN = n;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uBackdrop;
  uniform sampler2D uEtchMap;
  uniform mat4 uModel;
  uniform mat4 uViewProj;
  uniform vec3 uCamObj;
  uniform float uHalf;
  uniform float uBack;
  uniform float uTime;
  uniform float uCrack;
  uniform float uMelt;
  uniform float uEtch;
  uniform float uClear;
  uniform float uSide;
  uniform float uCap;
  uniform vec4 uPlane;
  varying vec3 vObj;
  varying vec3 vObjN;
  varying vec3 vWorld;

  const vec3 ORIGIN = ${v3(CRACK_ORIGIN)};
  const vec3 KEY = ${v3(norm([-0.3, 0.88, 0.36]))};
  const vec3 STRIP = ${v3(norm([0.92, 0.2, 0.33]))};

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 4.1); a *= 0.5; }
    return s / 0.875;
  }

  // The bar the ice reflects (world space, y up, z toward the viewer).
  vec3 env(vec3 r) {
    vec3 c = vec3(0.014, 0.012, 0.011);
    c += vec3(1.0, 0.74, 0.42) * pow(max(dot(r, KEY), 0.0), 24.0) * 2.6;
    c += vec3(1.0, 0.76, 0.46) * smoothstep(0.35, 1.0, r.y) * 0.16;
    c += vec3(0.78, 0.9, 1.0) * smoothstep(0.93, 0.99, dot(r, STRIP)) * 1.25;
    c += vec3(1.0, 0.64, 0.3) * pow(max(dot(r, normalize(vec3(-0.75, 0.3, 0.6))), 0.0), 7.0) * 0.45;
    c += vec3(0.85, 0.52, 0.22) * smoothstep(-0.2, 0.7, r.z) * smoothstep(0.35, -0.25, r.y) * 0.1;
    c += vec3(0.95, 0.62, 0.3) * exp(-r.y * r.y * 14.0) * smoothstep(-0.6, 0.6, r.z) * 0.09;
    return c;
  }

  vec2 toScreen(vec3 w) {
    vec4 c = uViewProj * vec4(w, 1.0);
    return c.xy / c.w * 0.5 + 0.5;
  }

  vec3 exitBox(vec3 o, vec3 d, out vec3 n) {
    vec3 dd = d + vec3(1e-5);
    vec3 t = (sign(dd) * uHalf - o) / dd;
    float m = min(t.x, min(t.y, t.z));
    n = m == t.x ? vec3(sign(dd.x), 0.0, 0.0) : (m == t.y ? vec3(0.0, sign(dd.y), 0.0) : vec3(0.0, 0.0, sign(dd.z)));
    return o + d * max(m, 0.0);
  }

  vec3 exitSphere(vec3 o, vec3 d, float r) {
    float b = dot(o, d);
    float c = dot(o, o) - r * r;
    return o + d * (-b + sqrt(max(b * b - c, 0.0)));
  }

  void main() {
    if (uSide != 0.0 && uSide * (dot(vObj, uPlane.xyz) - uPlane.w) < 0.0) discard;

    vec3 Ng = normalize(vObjN);
    vec3 q = vObj / uHalf * 3.2;
    vec3 N = normalize(Ng + 0.07 * (vec3(noise(q), noise(q + 3.1), noise(q + 7.7)) - 0.5));
    vec3 V = normalize(uCamObj - vObj);
    const float ETA = 1.31;

    // In through this face, across, out the far side (one more bounce if it reflects inside).
    vec3 d1 = refract(-V, N, 1.0 / ETA);
    vec3 n1;
    vec3 p1 = exitBox(vObj, d1, n1);
    if (uMelt > 0.0) {
      vec3 ps = exitSphere(vObj, d1, uHalf * 1.08);
      p1 = mix(p1, ps, uMelt);
      n1 = normalize(mix(n1, normalize(ps), uMelt));
    }
    vec3 dOut = refract(d1, -n1, ETA);
    vec3 pOut = p1;
    float bounced = 0.0;
    if (dot(dOut, dOut) < 1e-4) {
      bounced = 1.0;
      vec3 d2 = reflect(d1, -n1);
      vec3 n2;
      pOut = exitBox(p1, d2, n2);
      dOut = refract(d2, -n2, ETA);
      if (dot(dOut, dOut) < 1e-4) dOut = reflect(d2, -n2);
    }
    vec3 pW = (uModel * vec4(pOut, 1.0)).xyz;
    vec3 dW = normalize(mat3(uModel) * dOut);

    // What is behind: the painted page where the ray heads away from us, the bar where it doesn't.
    vec2 here = toScreen(vWorld);
    float dz = min(dW.z, -0.02);
    vec2 uv = toScreen(pW + dW * ((-uBack - pW.z) / dz));
    vec2 disp = (uv - here) * 0.04;
    disp /= max(1.0, length(disp) / 0.0035);
    vec3 behind = vec3(
      texture2D(uBackdrop, clamp(uv - disp, 0.001, 0.999)).r,
      texture2D(uBackdrop, clamp(uv, 0.001, 0.999)).g,
      texture2D(uBackdrop, clamp(uv + disp * 1.3, 0.001, 0.999)).b);
    vec3 col = mix(env(dW) * 0.9, behind, smoothstep(0.0, -0.18, dW.z));

    // Clear ice still scatters a little: a cool, mottled veil that thickens with the path.
    float path = length(pOut - vObj) / uHalf;
    float frost = fbm(vObj / uHalf * 4.5 + 2.0);
    col *= mix(vec3(0.96, 0.98, 1.0), vec3(0.86, 0.92, 0.97), clamp(path * 0.4, 0.0, 1.0));
    col += vec3(0.011, 0.014, 0.017) * (0.5 + path * 0.4) * (0.35 + frost * 1.5);

    // Far edges seen through the ice catch the light.
    vec3 a = abs(p1) / uHalf;
    float mid = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z));
    col += smoothstep(0.86, 0.985, mid) * vec3(0.2, 0.21, 0.23) * (1.0 - uMelt);
    col += bounced * vec3(0.035, 0.04, 0.045);

    // A few tiny bubbles, frozen in.
    float bubbles = 0.0;
    for (int i = 1; i <= 3; i++) {
      vec3 g = mix(vObj, p1, float(i) / 4.0) / uHalf * 6.0;
      bubbles += step(0.9, hash(floor(g))) * smoothstep(0.12, 0.03, length(fract(g) - 0.5));
    }
    col += bubbles * 0.16;

    // Cracks: bright lines where they reach the surface, silvery sheets inside.
    float crackLine = 0.0;
    float crackSheet = 0.0;
    if (uCrack > 0.0 && uCap < 0.5) {
      ${crackCode}
    }
    col = mix(col, vec3(0.74, 0.84, 0.92), clamp(crackSheet, 0.0, 1.0) * 0.32);
    col += clamp(crackLine, 0.0, 1.0) * vec3(0.8, 0.92, 1.0);

    // A freshly broken face is rough and frosted.
    if (uCap > 0.5) {
      float rough = fbm(vObj * 22.0);
      col = mix(col, vec3(0.78, 0.84, 0.9) * (0.45 + 0.7 * rough), 0.42);
    }

    // Etched faces: one word per side face.
    vec3 an = abs(Ng);
    if (uEtch > 0.0 && an.y < 0.7) {
      float tile;
      vec2 e;
      if (an.z > an.x) { tile = Ng.z > 0.0 ? 0.0 : 2.0; e = vec2(Ng.z > 0.0 ? vObj.x : -vObj.x, vObj.y); }
      else { tile = Ng.x > 0.0 ? 1.0 : 3.0; e = vec2(Ng.x > 0.0 ? -vObj.z : vObj.z, vObj.y); }
      e = clamp(e / (2.0 * uHalf) + 0.5, 0.0, 1.0);
      float etched = texture2D(uEtchMap, vec2((tile + e.x) / 4.0, e.y)).r;
      col = mix(col, vec3(0.88, 0.92, 0.96) * (0.75 + 0.35 * frost), etched * 0.72 * uEtch);
    }

    // Surface: Fresnel reflection, a frosted bevel, sharp glints from the lights.
    vec3 Nw = normalize(mat3(uModel) * N);
    vec3 Vw = normalize(cameraPosition - vWorld);
    float cosT = clamp(dot(Nw, Vw), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
    vec3 R = reflect(-Vw, Nw);
    vec3 refl = env(R);
    float wet = smoothstep(0.25, 0.75, fbm(vObj / uHalf * 2.2 + 11.0));
    wet = mix(wet, 1.0, uMelt * 0.7);
    float bevel = smoothstep(0.04, 0.24, 1.0 - max(an.x, max(an.y, an.z))) * (1.0 - uMelt * 0.6);
    vec3 glints = vec3(1.0, 0.86, 0.66) * pow(max(dot(R, KEY), 0.0), 380.0) * 2.2
                + vec3(0.85, 0.93, 1.0) * pow(max(dot(R, STRIP), 0.0), 520.0) * 1.6;
    vec3 surface = refl * (0.06 + 0.14 * wet) + bevel * (vec3(0.13, 0.14, 0.15) * (0.55 + frost) + refl * 0.7) + glints;
    col = mix(col, refl * 1.6, F) + surface;

    // The slab: straight through its front and back faces, let the page show through.
    float through = uClear * smoothstep(0.9, 0.985, an.z) * step(0.5, -n1.z * sign(Ng.z));
    // A cool tint and a little frost keep the clear block visible as ice.
    vec3 clearCol = refl * F * 1.6 + surface + vec3(0.03, 0.045, 0.055) * (0.6 + frost);
    float clearA = clamp(0.12 + frost * 0.05 + F + bevel * 0.6, 0.0, 1.0);
    gl_FragColor = vec4(mix(col, clearCol, through), mix(1.0, clearA, through));
  }
`;
