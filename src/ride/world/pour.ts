/**
 * The drink and the pour. A stemmed spritz glass waits on the counter with the
 * drink built in it (beet shrub, Aperol, ice); the bartender tops it with the
 * mezcal. The pour is worked out the way a pour falls: the mezcal leaves the
 * spout at the speed it would, falls under gravity in an arc, thins as it
 * speeds up, splashes where it lands, and stirs the drink, which swirls from
 * deep ruby and clear spirit to one rose colour, and settles.
 *
 * Everything is a function of the film's second, so the pour plays, scrubs
 * and runs backwards like the rest of the film.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  BackSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  type IUniform,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BEATS, beat } from "../script";
import { GLASS_END, GLASS_PARS, shellMaterial, type GlassKit } from "./glass";
import { rng } from "./textures";

/** How the mezcal leaves the spout: metres a second. */
export const POUR_SPEED = 0.5;
export const GRAVITY = 9.81;

/** The glass: outside, from the foot to the rim (metres). */
const GLASS_PROFILE: [number, number][] = [
  [0, 0],
  [0.034, 0],
  [0.036, 0.004],
  [0.006, 0.012],
  [0.004, 0.075],
  [0.02, 0.085],
  [0.038, 0.11],
  [0.046, 0.15],
  [0.046, 0.2],
  [0.045, 0.205],
];
/** The bowl's inside. */
const BOWL: [number, number][] = [
  [0, 0.088],
  [0.018, 0.088],
  [0.035, 0.112],
  [0.0425, 0.15],
  [0.0425, 0.199],
  [0, 0.199],
];
/** Height of the drink in the bowl, before and after the pour (glass space). */
const LEVEL = [0.131, 0.176];
/** Where the stem is held. */
export const STEM = new Vector3(0, 0.045, 0);

const ABS_MEZCAL = new Vector3(4, 11, 30);
const ABS_RUBY = new Vector3(6.4, 49, 31.6);

const v2 = (p: [number, number]) => new Vector2(p[0], p[1]);
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function bowlRadius(y: number) {
  for (let i = 1; i < BOWL.length - 1; i++) {
    const [r0, y0] = BOWL[i - 1];
    const [r1, y1] = BOWL[i];
    if (y >= y0 && y <= y1 && y1 > y0) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 0.0425;
}

/** Time for something leaving `from` at `vy` (up) to fall to height `y`. */
export function fallTime(fromY: number, vy: number, y: number) {
  const h = fromY - y;
  return (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * h))) / GRAVITY;
}

/** `ice`: how many cubes float in it (the film's drink has three; the page's ice scene brings its own). */
export function buildDrink(kit: GlassKit, { lite, ice: iceCount = 3 }: { lite: boolean; ice?: number }) {
  const group = new Group();

  /* The glass */
  const shell = new Mesh(new LatheGeometry(GLASS_PROFILE.map(v2), lite ? 32 : 56), shellMaterial(kit, { tint: new Color(0.95, 0.97, 1), thick: 0.75, base: 0.6 }));
  (shell.material as ShaderMaterial).side = DoubleSide;
  shell.renderOrder = 8;

  /* The drink */
  const drinkU: Record<string, IUniform> = {
    ...kit.shared,
    fogColor: { value: new Color() },
    fogDensity: { value: 0 },
    fogNear: { value: 1 },
    fogFar: { value: 2 },
    uLevel: { value: 0 },
    uLayer: { value: LEVEL[0] },
    uMix: { value: 0 },
    uFinal: { value: 0.58 },
    uTurb: { value: 0 },
    uSpin: { value: 0 },
    uImpact: { value: new Vector2(0, 0) },
    uRipple: { value: 0 },
    uFoam: { value: 0 },
    uBase: { value: new Vector3() },
    uAbsMezcal: { value: ABS_MEZCAL },
    uAbsRuby: { value: ABS_RUBY },
  };
  const drinkMat = (side: typeof FrontSide | typeof BackSide) =>
    new ShaderMaterial({
      uniforms: drinkU,
      fog: true,
      transparent: true,
      depthWrite: false,
      side,
      vertexShader: /* glsl */ `
        varying vec3 vWP;
        varying vec3 vWN;
        varying vec3 vVP;
        varying vec3 vLocal;
        varying float vFocal;
        #include <fog_pars_vertex>
        void main() {
          vLocal = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWP = wp.xyz;
          vWN = normalize(mat3(modelMatrix) * normal);
          vec4 mvPosition = viewMatrix * wp;
          vVP = mvPosition.xyz;
          vFocal = projectionMatrix[1][1];
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        ${GLASS_PARS}
        uniform float uLevel;
        uniform float uLayer;
        uniform float uMix;
        uniform float uFinal;
        uniform float uTurb;
        uniform float uSpin;
        uniform vec2 uImpact;
        uniform float uRipple;
        uniform float uFoam;
        uniform vec3 uBase;
        uniform vec3 uAbsMezcal;
        uniform vec3 uAbsRuby;
        varying vec3 vWP;
        varying vec3 vWN;
        varying vec3 vVP;
        varying vec3 vLocal;
        varying float vFocal;
        #include <fog_pars_fragment>

        /** Share of beet and Aperol (the rest is mezcal) at a point in the glass. */
        float ruby(vec3 p) {
          float layered = 1.0 - smoothstep(uLayer - 0.004, uLayer + 0.008, p.y);
          float ang = atan(p.z, p.x);
          float rad = length(p.xz) / 0.0425;
          float a = sin(ang * 3.0 + p.y * 70.0 - uSpin + rad * 5.0) * 0.5 + 0.5;
          float b = sin(ang * 5.0 - p.y * 120.0 + uSpin * 1.7 + rad * 3.0) * 0.5 + 0.5;
          float c = mix(layered, uFinal, uMix);
          return clamp(c + (a * b - 0.3) * 1.1 * uTurb, 0.0, 1.0);
        }

        void main() {
          if (vWP.y > uLevel) discard;
          vec3 v = normalize(cameraPosition - vWP);
          vec3 n = normalize(vWN);
          vec3 p = vLocal;
          float surf = 0.0;
          if (!gl_FrontFacing) {
            // Seen through the cut: this is the drink's surface. Find where the eye meets it.
            surf = 1.0;
            vec3 d = normalize(vWP - cameraPosition);
            float t = (uLevel - cameraPosition.y) / min(d.y, -1e-4);
            vec3 s = cameraPosition + d * t;
            p = s - uBase;
            vec2 q = p.xz - uImpact;
            float r = length(q) + 1e-4;
            // Rings from where the pour lands, and a slow swell as the drink turns.
            float k = 520.0;
            float w = cos(r * k - uTime * 38.0) * exp(-r * 55.0) * uRipple * 0.0012 * k;
            vec2 g = (q / r) * w + vec2(sin(p.x * 160.0 + uSpin), cos(p.z * 150.0 - uSpin)) * 0.04 * uTurb;
            n = normalize(vec3(-g.x, 1.0, -g.y));
          }
          float facing = abs(dot(n, v));
          float fres = 0.02 + 0.98 * pow(max(1.0 - facing, 0.0), 5.0);
          float c = ruby(p);
          vec3 absorb = mix(uAbsMezcal, uAbsRuby, c);
          float chord = mix(0.085 * max(facing, 0.3), 0.07, surf);
          vec3 trans = exp(-absorb * chord);
          vec3 bg = backdrop(bend(n, 0.05, -vVP.z, vFocal));
          // Light scattered inside: a little of the drink's own colour, so it never goes black.
          vec3 own = mix(vec3(0.9, 0.75, 0.45), vec3(0.75, 0.06, 0.14), c) * 0.035 * (0.4 + 0.6 * uRoom);
          own += envAt(reflect(-v, n), 0.15) * fres * (0.4 + 0.6 * uRoom);
          own += vec3(1.0, 0.88, 0.72) * specAt(vWP, n, v, 420.0) * 3.0;
          // Where the mezcal lands: a little white water, and the meniscus at the glass.
          float foam = surf * uFoam * smoothstep(0.016, 0.0, length(p.xz - uImpact)) * (0.6 + 0.4 * sin(p.x * 900.0 + uTime * 20.0) * sin(p.z * 800.0));
          float men = surf * smoothstep(0.037, 0.0425, length(p.xz));
          own += vec3(0.9, 0.85, 0.8) * foam * 0.25 + (envAt(vec3(0.0, 1.0, 0.0), 1.0) * 0.4 + 0.02) * men;
          gl_FragColor = vec4(own, 1.0);
          vec3 through = bg * trans * (1.0 - fres) * (1.0 - foam * 0.6);
          ${GLASS_END}
        }
      `,
    });
  const bowlGeo = new LatheGeometry(BOWL.map(v2), lite ? 28 : 48);
  const drinkBack = new Mesh(bowlGeo, drinkMat(BackSide));
  const drinkFront = new Mesh(bowlGeo, drinkMat(FrontSide));
  drinkBack.renderOrder = 5;
  drinkFront.renderOrder = 6;
  drinkBack.onBeforeRender = drinkFront.onBeforeRender = kit.capture;

  /* Ice: three cubes, floating */
  const iceMat = new ShaderMaterial({
    uniforms: { ...kit.shared, fogColor: { value: new Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 2 } },
    fog: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vLocal;
      varying vec3 vLN;
      varying vec3 vCamL;
      #include <fog_pars_vertex>
      void main() {
        vLocal = position;
        vLN = normal;
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position, 1.0);
        vWP = wp.xyz;
        vWN = normalize(mat3(m) * normal);
        // The camera in the cube's own frame (the cubes only turn and move), to look through it.
        vCamL = transpose(mat3(m)) * (cameraPosition - m[3].xyz);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLASS_PARS}
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vLocal;
      varying vec3 vLN;
      varying vec3 vCamL;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vWN);
        vec3 v = normalize(cameraPosition - vWP);
        float facing = abs(dot(n, v));
        float fres = 0.04 + 0.96 * pow(max(1.0 - facing, 0.0), 4.0);
        // Ice is clear at its faces and cloudy at its heart: how close the line of sight passes to the middle.
        vec3 dir = normalize(vLocal - vCamL);
        vec3 pc = vLocal + dir * max(-dot(vLocal, dir), 0.0);
        float heart = smoothstep(0.0088, 0.0012, length(pc)) * (0.75 + 0.25 * sin(dot(pc, vec3(820.0, 610.0, -730.0))));
        float crack = smoothstep(0.92, 1.0, sin(dot(vLocal, vec3(410.0, 230.0, -330.0))) * 0.5 + 0.5);
        // The rounded edges gather light from all round: thin bright lines that draw each cube.
        vec3 an = abs(normalize(vLN));
        float bevel = 1.0 - smoothstep(0.8, 0.985, max(an.x, max(an.y, an.z)));
        vec3 own = envAt(reflect(-v, n), 0.2) * fres * 1.1 + vec3(1.0, 0.9, 0.78) * specAt(vWP, n, v, 260.0) * 2.5;
        float rim = pow(max(1.0 - facing, 0.0), 2.0);
        own += vec3(0.95, 0.93, 0.9) * (0.04 + heart * 0.3 + crack * 0.1 + bevel * 0.2 + rim * 0.06) * (0.4 + 0.6 * uRoom);
        // What is behind (the drink, the bar) is dimmed where the ice is thick or milky.
        gl_FragColor = vec4(own, clamp(0.14 + fres * 0.45 + heart * 0.45 + bevel * 0.26 + crack * 0.1, 0.0, 0.85));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const ICE = iceCount;
  const ice = new InstancedMesh(new RoundedBoxGeometry(0.023, 0.021, 0.023, 2, 0.004), iceMat, ICE);
  ice.renderOrder = 7;
  ice.frustumCulled = false;
  ice.visible = ICE > 0;

  /* Bubbles: soda rising, more while the pour stirs it */
  const bubbleMat = new ShaderMaterial({
    uniforms: { ...kit.shared },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uRoom;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(max(f, 0.0), 2.0);
        float hi = smoothstep(0.55, 0.9, dot(normalize(vN), normalize(vec3(-0.3, 0.6, 0.7))));
        vec3 c = vec3(1.0, 0.93, 0.85) * (rim * 0.35 + hi * 0.7) * (0.4 + 0.6 * uRoom);
        gl_FragColor = vec4(c, rim * 0.45 + hi * 0.4);
      }
    `,
  });
  const BUBBLES = lite ? 22 : 44;
  const bubbles = new InstancedMesh(new IcosahedronGeometry(1, 1), bubbleMat, BUBBLES);
  bubbles.renderOrder = 7;
  bubbles.frustumCulled = false;
  const r = rng(31);
  const bub = Array.from({ length: BUBBLES }, () => ({ a: r() * Math.PI * 2, d: Math.sqrt(r()) * 0.85, speed: 0.025 + r() * 0.045, phase: r(), size: 0.0005 + r() * 0.0009, wob: r() * 6 }));

  group.add(drinkBack, drinkFront, ice, bubbles, shell);

  /* The stream: a tube laid along the fall, worked out on the graphics card */
  const L = lite ? 40 : 64;
  const R = lite ? 8 : 12;
  const sGeo = new BufferGeometry();
  const aU = new Float32Array((L + 1) * (R + 1));
  const aPhi = new Float32Array((L + 1) * (R + 1));
  const idx: number[] = [];
  for (let i = 0; i <= L; i++)
    for (let j = 0; j <= R; j++) {
      aU[i * (R + 1) + j] = i / L;
      aPhi[i * (R + 1) + j] = (j / R) * Math.PI * 2;
      if (i < L && j < R) {
        const a = i * (R + 1) + j;
        const b = a + R + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  sGeo.setAttribute("position", new BufferAttribute(new Float32Array((L + 1) * (R + 1) * 3), 3));
  sGeo.setAttribute("aU", new BufferAttribute(aU, 1));
  sGeo.setAttribute("aPhi", new BufferAttribute(aPhi, 1));
  sGeo.setIndex(idx);
  const streamU: Record<string, IUniform> = {
    ...kit.shared,
    fogColor: { value: new Color() },
    fogDensity: { value: 0 },
    fogNear: { value: 1 },
    fogFar: { value: 2 },
    uMouth: { value: new Vector3() },
    uV0: { value: new Vector3() },
    uT0: { value: 0 },
    uT1: { value: 0 },
    uR0: { value: 0.0042 },
    uSurface: { value: 0 },
    uAbs: { value: ABS_MEZCAL },
  };
  const streamMat = new ShaderMaterial({
    uniforms: streamU,
    fog: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aU;
      attribute float aPhi;
      uniform vec3 uMouth;
      uniform vec3 uV0;
      uniform float uT0;
      uniform float uT1;
      uniform float uR0;
      uniform float uTime;
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vT;
      #include <fog_pars_vertex>
      void main() {
        float t = mix(uT0, uT1, aU);
        vec3 g = vec3(0.0, -${GRAVITY.toFixed(2)}, 0.0);
        vec3 vel = uV0 + g * t;
        float speed = max(length(vel), 1e-3);
        vec3 T = vel / speed;
        vec3 side = normalize(cross(T, abs(T.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
        vec3 bin = cross(T, side);
        // What flows in has to flow on: as the stream speeds up, it thins.
        float r = uR0 * sqrt(length(uV0) / speed);
        // Ripples running down it, a slow twist, and the very end rounding off.
        r *= 1.0 + 0.06 * sin(aPhi * 2.0 + t * 140.0 - uTime * 34.0) + 0.04 * sin(t * 300.0 - uTime * 52.0);
        r *= smoothstep(0.0, 0.006, t - uT0 + 0.004 * step(uT0, 0.0005)) * smoothstep(0.0, 0.008, uT1 - t + 0.0001);
        float a = aPhi + t * 30.0;
        vec3 nrm = side * cos(a) + bin * sin(a);
        vec3 p = uMouth + uV0 * t + 0.5 * g * t * t + nrm * r;
        vWP = p;
        vWN = nrm;
        vT = t;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0);
        vVP = mvPosition.xyz;
        vFocal = projectionMatrix[1][1];
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLASS_PARS}
      uniform float uR0;
      uniform float uSurface;
      uniform vec3 uAbs;
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vT;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vWN);
        vec3 v = normalize(cameraPosition - vWP);
        float facing = abs(dot(n, v));
        float fres = 0.02 + 0.98 * pow(max(1.0 - facing, 0.0), 5.0);
        // A thin rope of liquid is a strong lens: it shows what is behind it, small and upside down.
        vec3 bg = backdrop(bend(n, uR0 * 1.8, -vVP.z, vFocal));
        vec3 trans = exp(-uAbs * uR0 * 2.0 * max(facing, 0.3) * 3.0);
        vec3 own = envAt(reflect(-v, n), 0.1) * fres * 1.2 + vec3(1.0, 0.9, 0.72) * specAt(vWP, n, v, 60.0) * 2.2;
        // What makes a pour read as liquid: a glossy line down one side of the rope (the bar's
        // lights, stretched along it), a fainter one on the other, and a warm glow through it.
        float across = normalize((viewMatrix * vec4(n, 0.0)).xyz).x;
        float gloss = exp(-pow((across + 0.42) / 0.16, 2.0)) + 0.3 * exp(-pow((across - 0.68) / 0.1, 2.0));
        float edge = pow(max(1.0 - facing, 0.0), 2.0);
        own += (vec3(1.0, 0.92, 0.78) * gloss * 0.55 + vec3(1.0, 0.76, 0.4) * (0.05 * facing + 0.1 * edge)) * (0.4 + 0.6 * uRoom);
        // Under the drink's surface it plunges in, carrying air, and fades.
        float k = 1.0 - smoothstep(0.0, 0.022, uSurface - vWP.y);
        gl_FragColor = vec4(own * k, k);
        // A rope of liquid is a lens: it gathers a little more light than the gap it fills.
        vec3 through = bg * trans * (1.0 - fres) * 1.2 * k;
        ${GLASS_END}
      }
    `,
  });
  const stream = new Mesh(sGeo, streamMat);
  stream.renderOrder = 7;
  stream.frustumCulled = false;
  stream.visible = false;
  stream.onBeforeRender = kit.capture;

  /* The splash: drops thrown up where the pour lands */
  const DROPS = lite ? 20 : 40;
  const dropMat = new ShaderMaterial({
    uniforms: { ...kit.shared },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vR;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vR = length(m[0].xyz);
        vec4 wp = m * vec4(position, 1.0);
        vWP = wp.xyz;
        vWN = normalize(mat3(m) * normal);
        vec4 mv = viewMatrix * wp;
        vVP = mv.xyz;
        vFocal = projectionMatrix[1][1];
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLASS_PARS}
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vR;
      void main() {
        vec3 n = normalize(vWN);
        vec3 v = normalize(cameraPosition - vWP);
        float facing = abs(dot(n, v));
        float fres = 0.02 + 0.98 * pow(max(1.0 - facing, 0.0), 4.0);
        vec3 bg = backdrop(bend(n, vR * 3.0, -vVP.z, vFocal));
        vec3 own = envAt(reflect(-v, n), 0.1) * fres + vec3(1.0, 0.9, 0.75) * specAt(vWP, n, v, 120.0) * 3.0;
        gl_FragColor = vec4(own, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += bg * (1.0 - fres) * vec3(0.98, 0.94, 0.86);
      }
    `,
  });
  const drops = new InstancedMesh(new IcosahedronGeometry(1, 1), dropMat, DROPS);
  drops.renderOrder = 7;
  drops.frustumCulled = false;
  drops.onBeforeRender = kit.capture;

  /* Per frame */
  const mat = new Matrix4();
  const q = new Quaternion();
  const pos = new Vector3();
  const scl = new Vector3();
  const v0 = new Vector3();
  const impact = new Vector3();
  const tmp = new Vector3();
  const axisY = new Vector3(0, 1, 0);
  const hash = (i: number, k: number) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  let levelLocal: number = LEVEL[0];

  /**
   * `base`: where the glass stands (its foot, world). `mouth` and `axis`: the
   * bottle's spout tip and the way it points. `pouring`: whether the bottle is
   * tipped to pour at all (it is not when the film is elsewhere).
   */
  function update(o: { s: number; time: number; base: Vector3; mouth: Vector3; axis: Vector3 }) {
    const { s, time, base } = o;
    const [p0, p1] = BEATS.pour;
    group.position.copy(base);
    group.updateMatrixWorld(true);

    // How the stream leaves the spout this frame (a pour comes in glugs).
    v0.copy(o.axis).normalize().multiplyScalar(POUR_SPEED * (1 + 0.06 * Math.sin(time * 15)));
    const startLevel = base.y + LEVEL[0];
    const tLand = fallTime(o.mouth.y, v0.y, startLevel + 0.02);
    // The share of the pour that has reached the drink.
    const arrived = clamp01((s - p0 - tLand) / (p1 - p0));
    levelLocal = LEVEL[0] + (LEVEL[1] - LEVEL[0]) * arrived;
    const surface = base.y + levelLocal;
    const tSurf = fallTime(o.mouth.y, v0.y, surface);
    const tEnd = fallTime(o.mouth.y, v0.y, surface - 0.024);
    impact.copy(o.mouth).addScaledVector(v0, tSurf);
    impact.y = surface;

    // The stream exists between its tail (once the bottle is righted) and its head (since it was tipped).
    const head = Math.min(s - p0, tEnd);
    const tail = Math.max(0, s - p1);
    const flowing = s > p0 && head > tail + 0.002;
    stream.visible = flowing;
    if (flowing) {
      streamU.uMouth.value.copy(o.mouth);
      streamU.uV0.value.copy(v0);
      streamU.uT0.value = tail;
      streamU.uT1.value = head;
      streamU.uSurface.value = surface;
    }
    const landing = flowing && head >= tSurf ? 1 : 0;

    // The drink: level, colour and movement.
    const stir = beat(s, [p0 + tLand, p1 + 0.4]);
    const after = Math.max(0, s - p1 - 0.2);
    drinkU.uLevel.value = surface;
    drinkU.uBase.value.copy(base);
    drinkU.uMix.value = ease(beat(s, [p0 + 0.6, p1 + 2.6]));
    drinkU.uTurb.value = s < p0 + tLand ? 0 : Math.min(1, stir * 3) * Math.exp(-after / 1.1);
    drinkU.uSpin.value = 7 * ease(stir) + (s > p1 ? 4.5 * (1 - Math.exp(-(s - p1) / 1.2)) : 0) + time * 0.15;
    drinkU.uImpact.value.set(impact.x - base.x, impact.z - base.z);
    drinkU.uRipple.value = landing + (s > p1 ? Math.exp(-(s - p1) / 0.5) * 0.6 : 0) * (s > p0 ? 1 : 0);
    drinkU.uFoam.value = landing * (0.6 + 0.4 * Math.sin(time * 9));

    // Ice floats on the drink, turns with it, and bobs where the pour drives it down.
    for (let i = 0; i < ICE; i++) {
      const a = (i / ICE) * Math.PI * 2 + 0.7 + drinkU.uSpin.value * 0.18 * (1 - 0.2 * i);
      const d = 0.017 + 0.004 * i;
      const bob = 0.0012 * Math.sin(time * (1.3 + i * 0.4) + i) - landing * 0.003 * (0.5 + 0.5 * Math.sin(time * 11 + i * 2));
      pos.set(Math.cos(a) * d, levelLocal - 0.009 + bob, Math.sin(a) * d);
      q.setFromAxisAngle(tmp.set(Math.sin(i * 2.1), 0.6, Math.cos(i * 1.7)).normalize(), i * 1.3 + drinkU.uSpin.value * 0.05 + 0.08 * Math.sin(time * 0.9 + i));
      ice.setMatrixAt(i, mat.compose(pos, q, scl.set(1, 1, 1)));
    }
    ice.instanceMatrix.needsUpdate = true;

    // Bubbles rise from the bowl's floor to the surface (faster, and more of them, while it is stirred).
    const fizz = 1 + 2.5 * drinkU.uTurb.value;
    for (let i = 0; i < BUBBLES; i++) {
      const b = bub[i];
      const k = (b.phase + time * b.speed * fizz * 4) % 1;
      const y = LEVEL[0] - 0.04 + (levelLocal - 0.002 - (LEVEL[0] - 0.04)) * k;
      const rad = bowlRadius(y) * b.d * 0.9;
      const a = b.a + Math.sin(time * 2 + b.wob) * 0.2;
      pos.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
      const sz = b.size * (0.6 + 0.6 * k) * (i < BUBBLES * 0.5 || drinkU.uTurb.value > 0.05 ? 1 : 0.0001);
      bubbles.setMatrixAt(i, mat.compose(pos, q.identity(), scl.setScalar(sz)));
    }
    bubbles.instanceMatrix.needsUpdate = true;

    // Drops: one thrown up every 1/70 s while the pour lands; each flies its arc and falls back.
    let n = 0;
    if (s > p0 + tSurf && s < p1 + tSurf + 0.5) {
      const rate = 70;
      const first = Math.max(0, Math.floor((s - 0.45 - (p0 + tSurf)) * rate));
      const last = Math.floor((Math.min(s, p1 + tSurf) - (p0 + tSurf)) * rate);
      for (let i = first; i <= last && n < DROPS; i++) {
        const age = s - (p0 + tSurf + i / rate);
        const vy = 0.22 + hash(i, 1) * 0.5;
        const life = (2 * vy) / GRAVITY;
        if (age < 0 || age > life) continue;
        const ang = hash(i, 2) * Math.PI * 2;
        const vr = Math.min(0.03 / life, 0.04 + hash(i, 3) * 0.22);
        pos.set(impact.x + Math.cos(ang) * vr * age, surface + vy * age - 0.5 * GRAVITY * age * age, impact.z + Math.sin(ang) * vr * age);
        const size = 0.0007 + hash(i, 4) * 0.0014;
        drops.setMatrixAt(n++, mat.compose(pos, q.setFromAxisAngle(axisY, 0), scl.set(size, size * 1.25, size)));
      }
    }
    drops.count = n;
    drops.visible = n > 0;
    drops.instanceMatrix.needsUpdate = true;
  }

  /** The drink's surface, world height. */
  const surfaceY = () => group.position.y + levelLocal;

  return { group, stream, drops, update, surfaceY, uniforms: drinkU };
}

export type Drink = ReturnType<typeof buildDrink>;
