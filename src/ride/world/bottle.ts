/**
 * The chosen bottle, made properly: a 75 cl bottle of reposado mezcal with a
 * thick glass base, round shoulders, a paper label and a steel pour spout. The
 * mezcal inside stays level however the bottle is held, and runs down into
 * the neck when it is tipped.
 */
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
  Vector3,
} from "three";
import { clippedLiquid, shellMaterial, type GlassKit } from "./glass";
import { chosenLabelTexture, rng } from "./textures";

/** Outside of the glass, from the middle of the base up to the lip (metres). */
const OUTER: [number, number][] = [
  [0, 0.006],
  [0.028, 0.002],
  [0.039, 0],
  [0.0418, 0.004],
  [0.0422, 0.02],
  [0.0422, 0.188],
  [0.0412, 0.204],
  [0.0378, 0.221],
  [0.0315, 0.235],
  [0.0236, 0.245],
  [0.0172, 0.253],
  [0.0148, 0.262],
  [0.0146, 0.283],
  [0.0162, 0.285],
  [0.0162, 0.292],
  [0.0128, 0.294],
];
/** The space inside (the glass is about 2.5 mm thick, 9 mm at the base). */
const INNER: [number, number][] = [
  [0, 0.009],
  [0.0388, 0.009],
  [0.0396, 0.013],
  [0.0396, 0.188],
  [0.0386, 0.203],
  [0.0352, 0.219],
  [0.029, 0.232],
  [0.0212, 0.242],
  [0.0148, 0.25],
  [0.0122, 0.259],
  [0.0121, 0.284],
  [0, 0.284],
];

/** The spout's tip, where the pour leaves the bottle (bottle space; the spout points straight up). */
export const MOUTH = new Vector3(0, 0.338, 0);
/**
 * Where the hand holds it: on the +z side, halfway up the body (the label is
 * on the other side), the fingers pointing +x round it. Measured against the
 * bartender's own hand: the palm's skin rests 1 mm off the glass, a little
 * back towards the wrist and turned 0.2 rad into the bottle, so the knuckles
 * come in close and the fingers can wrap it.
 */
export const GRIP = { palm: new Vector3(-0.01, 0.15, 0.0583), toward: new Vector3(Math.sin(0.2), 0, -Math.cos(0.2)), along: new Vector3(0, -1, 0) };

const v2 = (p: [number, number]) => new Vector2(p[0], p[1]);

function radiusAt(profile: [number, number][], y: number) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && y1 !== y0) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 0;
}

export function buildChosenBottle(kit: GlassKit, { lite }: { lite: boolean }) {
  const group = new Group();
  const seg = lite ? 28 : 48;

  const shellMat = shellMaterial(kit, { tint: new Color(0.82, 0.95, 0.9), thick: 1.25, base: 1.4 });
  shellMat.side = DoubleSide;
  const shell = new Mesh(new LatheGeometry(OUTER.map(v2), seg), shellMat);
  shell.renderOrder = 8;

  // Reposado: pale straw, glowing gold when the beam lights it.
  const liquidMat = clippedLiquid(kit, { color: new Color(1, 0.72, 0.32), absorb: new Vector3(0.9, 2.6, 8.5), radius: 0.04, refract: 1.0 });
  // Drawn in two passes, the far side (seen through the cut, it is the surface) and then the near side.
  const liquidGeo = new LatheGeometry(INNER.map(v2), seg);
  const liquidBack = new Mesh(liquidGeo, liquidMat.back);
  const liquid = new Mesh(liquidGeo, liquidMat.front);
  liquidBack.renderOrder = 5;
  liquid.renderOrder = 6;
  liquidBack.onBeforeRender = liquid.onBeforeRender = kit.capture;

  const labelTex = chosenLabelTexture();
  const labelMat = new MeshStandardMaterial({ map: labelTex, roughness: 0.78, metalness: 0, emissive: new Color(1, 1, 1), emissiveMap: labelTex, emissiveIntensity: 0.2 });
  // 170 degrees of label, its middle on the -z side, away from the hand: the side the guest sees during the pour.
  const span = Math.PI * (170 / 180);
  const label = new Mesh(new CylinderGeometry(0.0426, 0.0426, 0.118, seg, 1, true, Math.PI - span / 2, span), labelMat);
  label.position.y = 0.03 + 0.059;

  const rubber = new MeshStandardMaterial({ color: "#151314", roughness: 0.6 });
  const steel = new MeshStandardMaterial({ color: "#d9dde0", roughness: 0.18, metalness: 1 });
  const stopper = new Mesh(new CylinderGeometry(0.0118, 0.0108, 0.018, 20), rubber);
  stopper.position.y = 0.292;
  const collar = new Mesh(new CylinderGeometry(0.0128, 0.0128, 0.004, 20), steel);
  collar.position.y = 0.302;
  const spout = new Mesh(new CylinderGeometry(0.0034, 0.0042, 0.034, 12, 1, true), steel);
  spout.position.y = 0.304 + 0.017;
  group.add(liquidBack, liquid, label, stopper, collar, spout, shell);

  /* Points spread evenly through the liquid's space, to find where its surface lies */
  const N = lite ? 700 : 1400;
  const pts = new Float32Array(N * 3);
  const r = rng(5);
  const top = INNER[INNER.length - 1][1];
  const bottom = INNER[0][1];
  const rMax = 0.0396;
  for (let k = 0; k < N; ) {
    const y = bottom + r() * (top - bottom);
    const rad = radiusAt(INNER.slice(1, -1), y);
    if (r() > (rad / rMax) ** 2) continue;
    const a = r() * Math.PI * 2;
    const d = rad * Math.sqrt(r());
    pts[k * 3] = Math.cos(a) * d;
    pts[k * 3 + 1] = y;
    pts[k * 3 + 2] = Math.sin(a) * d;
    k++;
  }
  const heights = new Float32Array(N);

  /**
   * `fill` is the share of the bottle that is mezcal; `glow` how brightly the
   * beam lights it. Call after the bottle has been placed.
   */
  function update(o: { fill: number; glow: number; lit: number }) {
    group.updateMatrixWorld(true);
    const e = group.matrixWorld.elements;
    for (let k = 0; k < N; k++) heights[k] = e[1] * pts[k * 3] + e[5] * pts[k * 3 + 1] + e[9] * pts[k * 3 + 2] + e[13];
    heights.sort();
    liquidMat.uniforms.uLevel.value = heights[Math.min(N - 1, Math.max(0, Math.floor(o.fill * (N - 1))))];
    liquidMat.uniforms.uGlow.value = 0.04 + 0.9 * o.glow;
    shellMat.uniforms.uLit.value = o.lit;
    labelMat.emissiveIntensity = 0.06 + 0.4 * o.glow;
  }

  const worldMouth = (out: Vector3) => out.copy(MOUTH).applyMatrix4(group.matrixWorld);

  return { group, update, worldMouth };
}

export type ChosenBottle = ReturnType<typeof buildChosenBottle>;
