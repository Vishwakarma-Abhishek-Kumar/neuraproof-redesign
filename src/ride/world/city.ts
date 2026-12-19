/**
 * The bottle city: The Night Shelf's back-bar. A few hundred bottles in blocks
 * with aisles between them, instanced so the whole city is a handful of draw
 * calls. Each bottle can be lit on its own, which is how the city goes dark
 * around the guest's question and leaves the right drink shining.
 */
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import { BLOCK, CHOSEN, CITY, FORMER_CHOSEN, PERIOD, avenueZ, cellX, cellZ, crossX } from "../layout";
import { buildChosenBottle } from "./bottle";
import { liquidMaterial, shellMaterial, type GlassKit } from "./glass";
import { labelMaterial } from "./materials";
import { LABEL_COUNT, LABEL_NAMES, rng } from "./textures";

type Shape = { name: string; profile: [number, number][]; segments: number; flat: number; r: [number, number]; h: [number, number]; weight: number };

const SHAPES: Shape[] = [
  { name: "round", profile: [[0, 0], [0.92, 0], [1, 0.03], [1, 0.6], [0.95, 0.68], [0.7, 0.76], [0.36, 0.82], [0.3, 0.86], [0.3, 0.97], [0.34, 0.98], [0.34, 1], [0, 1]], segments: 18, flat: 0, r: [0.038, 0.044], h: [0.26, 0.32], weight: 3 },
  { name: "slim", profile: [[0, 0], [0.95, 0], [1, 0.02], [1, 0.72], [0.8, 0.78], [0.4, 0.82], [0.32, 0.86], [0.32, 0.98], [0.36, 1], [0, 1]], segments: 18, flat: 0, r: [0.032, 0.037], h: [0.3, 0.37], weight: 2 },
  { name: "wine", profile: [[0, 0], [0.95, 0], [1, 0.03], [1, 0.52], [0.85, 0.62], [0.42, 0.7], [0.3, 0.76], [0.28, 0.97], [0.32, 1], [0, 1]], segments: 16, flat: 0, r: [0.035, 0.04], h: [0.3, 0.35], weight: 1.4 },
  { name: "flask", profile: [[0, 0], [0.95, 0], [1, 0.04], [1, 0.5], [0.9, 0.6], [0.5, 0.68], [0.4, 0.72], [0.4, 0.95], [0.45, 1], [0, 1]], segments: 16, flat: 0, r: [0.043, 0.048], h: [0.2, 0.24], weight: 1.2 },
  { name: "tower", profile: [[0, 0], [1, 0], [1, 0.82], [0.7, 0.88], [0.35, 0.92], [0.35, 1], [0, 1]], segments: 6, flat: 30, r: [0.044, 0.048], h: [0.44, 0.6], weight: 0 },
  { name: "square", profile: [[0, 0], [1, 0], [1, 0.7], [0.75, 0.78], [0.38, 0.84], [0.34, 0.86], [0.34, 1], [0, 1]], segments: 4, flat: 45, r: [0.042, 0.047], h: [0.25, 0.3], weight: 1.6 },
];

const SMOKY = ["Bourbon", "Rye whiskey", "Mezcal", "Single malt", "Islay", "Peated"];
const HUES: [RegExp, string][] = [
  [/Bourbon|Rye|malt|Blended|Islay|Peated|Cognac|Añejo|Calvados|Cask|Pot still/i, "#d0802c"],
  [/Mezcal|London|Blanco|Genever|Arak/i, "#c9c2ad"],
  [/Amaro|Bitter|Vermouth|Aperitivo/i, "#b3243a"],
  [/Absinthe/i, "#5a9a3e"],
  [/rum/i, "#7a3a14"],
  [/Liqueur/i, "#e5a93a"],
];
const GLASS_TINTS = ["#9fb0b8", "#4f8a63", "#a8692e", "#5d7fae", "#7c6aa0", "#c9a873", "#3c3a44"];
/** Cap foils: gold, silver, copper, wine red, dark. */
const FOILS = ["#a07a42", "#8e8e8a", "#9a5a32", "#7c2c26", "#4c3c2e"].map((c) => new Color(c));

export type Bottle = {
  x: number;
  z: number;
  base: number;
  h: number;
  smoky: boolean;
  lit: number;
  phase: number;
  delay: number;
  hue: Color;
  /** index into its shape's glass/liquid/cap meshes, and into the label mesh */
  shape: number;
  slot: number;
  labelMesh: 0 | 1;
  labelSlot: number;
};

export type City = ReturnType<typeof buildCity>;

function lathe(profile: [number, number][], segments: number) {
  const g = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    segments,
  );
  return g;
}

export function buildCity({ lite, atlas, kit }: { lite: boolean; atlas: Texture; kit: GlassKit }) {
  const group = new Group();
  const r = rng(42);
  // The cell the chosen bottle once stood in draws from a stream of its own (see below).
  const side = rng(99);
  let draw = r;
  const density = lite ? 0.5 : 0.74;

  /* Lay out the bottles */
  const picks: Omit<Bottle, "slot" | "labelSlot" | "labelMesh">[] = [];
  const perShape: number[] = SHAPES.map(() => 0);
  const totalWeight = SHAPES.reduce((s, x) => s + x.weight, 0);
  const pickShape = () => {
    let t = draw() * totalWeight;
    for (let i = 0; i < SHAPES.length; i++) {
      t -= SHAPES[i].weight;
      if (t <= 0) return i;
    }
    return 0;
  };
  const params: { yaw: number; rad: number; cell: number; fill: number; tint: Color }[] = [];
  for (let row = 0; row < CITY.rows; row++)
    for (let col = 0; col < CITY.cols; col++)
      for (let j = 0; j < CITY.blockCells; j++)
        for (let i = 0; i < CITY.blockCells; i++) {
          // The city stays exactly as it was when the chosen bottle stood further back: its new
          // cell still takes its turn of the random numbers (and is then left for it), and its
          // old cell gets a bottle of its own from a separate stream.
          const chosen = col === CHOSEN.c && row === CHOSEN.r && i === CHOSEN.i && j === CHOSEN.j;
          const former = col === FORMER_CHOSEN.c && row === FORMER_CHOSEN.r && i === FORMER_CHOSEN.i && j === FORMER_CHOSEN.j;
          draw = former ? side : r;
          const tower = (i === 1 || i === 2) && (j === 1 || j === 2) && draw() < (lite ? 0.12 : 0.2);
          if (!former && !tower && draw() > density) continue;
          const s = tower ? 4 : pickShape();
          const shape = SHAPES[s];
          const h = shape.h[0] + draw() * (shape.h[1] - shape.h[0]) + (row >= 3 ? 0.03 : 0);
          const rad = shape.r[0] + draw() * (shape.r[1] - shape.r[0]);
          const cell = Math.floor(draw() * LABEL_COUNT);
          const kind = LABEL_NAMES[cell % LABEL_NAMES.length][1];
          const hue = new Color(HUES.find(([re]) => re.test(kind))?.[1] ?? "#d0802c");
          const pick = {
            x: cellX(col, i) + (draw() - 0.5) * 0.012,
            z: cellZ(row, j) + (draw() - 0.5) * 0.012,
            base: CITY.top + CITY.plinth[row],
            h,
            smoky: SMOKY.includes(kind),
            lit: 0.55 + draw() * 0.45,
            phase: draw() * Math.PI * 2,
            delay: draw(),
            hue,
            shape: s,
          };
          const param = { yaw: draw() * Math.PI * 2, rad, cell, fill: 0.25 + draw() * 0.4, tint: new Color(GLASS_TINTS[Math.floor(draw() * GLASS_TINTS.length)]) };
          draw = r;
          if (chosen) continue;
          picks.push(pick);
          params.push(param);
          perShape[s] += 1;
        }

  /* Meshes: per shape glass, liquid, cap; two label meshes (round bands, flat plates) */
  const glassMat = shellMaterial(kit);
  const labelMat = labelMaterial(atlas);
  const liquidMat = liquidMaterial(kit);
  // Caps are foil that glows faintly with its bottle (instance colour: the foil, times how lit the bottle is).
  // As unlit dark metal they read as black holes, above all through the clear glass of the row in front.
  const capMat = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.6 });
  capMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.45;",
    );
  };
  const seg = (n: number) => (lite && n > 8 ? Math.round(n * 0.6) : n);

  const glass = SHAPES.map((s, i) => {
    const m = new InstancedMesh(lathe(s.profile, seg(s.segments)), glassMat, Math.max(1, perShape[i]));
    m.count = perShape[i];
    m.renderOrder = 3;
    return m;
  });
  const liquid = SHAPES.map((s, i) => {
    const g = new CylinderGeometry(0.9, 0.9, 1, seg(s.segments), 1);
    g.translate(0, 0.5, 0);
    const m = new InstancedMesh(g, liquidMat, Math.max(1, perShape[i]));
    m.count = perShape[i];
    m.renderOrder = 2;
    // The first liquid drawn copies the frame so far, for every liquid to look through.
    m.onBeforeRender = kit.capture;
    return m;
  });
  const caps = new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), capMat, picks.length);
  const roundCount = picks.filter((b) => !SHAPES[b.shape].flat).length;
  const bandGeo = new CylinderGeometry(1.02, 1.02, 1, lite ? 10 : 16, 1, true, -1.2, 2.4);
  const plateGeo = new PlaneGeometry(1, 1);
  const labels = [
    new InstancedMesh(bandGeo, labelMat, Math.max(1, roundCount)),
    new InstancedMesh(plateGeo, labelMat, Math.max(1, picks.length - roundCount)),
  ] as const;
  labels[0].count = roundCount;
  labels[1].count = picks.length - roundCount;

  const litAttr = (n: number) => {
    const a = new InstancedBufferAttribute(new Float32Array(Math.max(1, n)).fill(1), 1);
    a.setUsage(DynamicDrawUsage);
    return a;
  };
  glass.forEach((m) => m.geometry.setAttribute("aLit", litAttr(m.count)));
  labels.forEach((m) => {
    m.geometry.setAttribute("aLit", litAttr(m.count));
    m.geometry.setAttribute("aCell", new InstancedBufferAttribute(new Float32Array(Math.max(1, m.count)), 1));
  });

  const mat = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const pos = new Vector3();
  const scl = new Vector3();
  const tmpFoil = new Color();
  const slots = SHAPES.map(() => 0);
  const labelSlots = [0, 0];
  const bottles: Bottle[] = picks.map((b, k) => {
    const { yaw, rad, cell, fill, tint } = params[k];
    const shape = SHAPES[b.shape];
    const slot = slots[b.shape]++;
    q.setFromAxisAngle(up, yaw);
    glass[b.shape].setMatrixAt(slot, mat.compose(pos.set(b.x, b.base, b.z), q, scl.set(rad, b.h, rad)));
    glass[b.shape].setColorAt(slot, tint);
    liquid[b.shape].setMatrixAt(slot, mat.compose(pos.set(b.x, b.base + 0.004, b.z), q, scl.set(rad, b.h * fill, rad)));
    liquid[b.shape].setColorAt(slot, b.hue);
    caps.setMatrixAt(k, mat.compose(pos.set(b.x, b.base + b.h * 0.985, b.z), q, scl.set(rad * 0.38, b.h * 0.06, rad * 0.38)));
    caps.setColorAt(k, tmpFoil.copy(FOILS[k % FOILS.length]).multiplyScalar(b.lit));
    const labelMesh: 0 | 1 = shape.flat ? 1 : 0;
    const labelSlot = labelSlots[labelMesh]++;
    if (labelMesh === 0) {
      labels[0].setMatrixAt(labelSlot, mat.compose(pos.set(b.x, b.base + b.h * 0.36, b.z), q, scl.set(rad, b.h * 0.28, rad)));
    } else {
      const a = yaw + (shape.flat * Math.PI) / 180;
      const d = rad * Math.cos((shape.flat * Math.PI) / 180) * 1.02;
      const w = shape.flat === 45 ? rad * 1.2 : rad * 0.9;
      q.setFromAxisAngle(up, a);
      labels[1].setMatrixAt(labelSlot, mat.compose(pos.set(b.x + Math.sin(a) * d, b.base + b.h * 0.36, b.z + Math.cos(a) * d), q, scl.set(w, b.h * 0.28, 1)));
    }
    (labels[labelMesh].geometry.getAttribute("aCell") as InstancedBufferAttribute).setX(labelSlot, cell);
    return { ...b, slot, labelMesh, labelSlot };
  });
  [...glass, ...liquid].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
  });
  caps.frustumCulled = false;
  caps.instanceColor?.setUsage(DynamicDrawUsage);
  labels.forEach((m) => (m.frustumCulled = false));
  group.add(...liquid, ...labels, caps, ...glass);

  /* The shelf itself: a lacquered stepped platform, with dotted light along every aisle */
  const shelfMat = new MeshStandardMaterial({ color: "#120b09", roughness: 0.32, metalness: 0.15 });
  const w = CITY.cols * PERIOD + 0.12;
  const d = CITY.rows * PERIOD + 0.1;
  const x0 = CITY.x0 - 0.08;
  const base = new BoxGeometry(w, CITY.top, d);
  base.translate(x0 + w / 2, CITY.top / 2, CITY.z0 + 0.04 - d / 2);
  group.add(new Mesh(base, shelfMat));
  for (let row = 3; row < CITY.rows; row++) {
    const p = CITY.plinth[row];
    const g = new BoxGeometry(w, p, BLOCK + 0.02);
    g.translate(x0 + w / 2, CITY.top + p / 2, CITY.z0 - row * PERIOD - BLOCK / 2);
    group.add(new Mesh(g, shelfMat));
  }

  // Aisle lights: dots of warm light every few centimetres, like street lamps seen from the air.
  const dots: Vector3[] = [];
  const step = lite ? 0.09 : 0.06;
  for (let row = 0; row < 3; row++) {
    const z = avenueZ(row);
    const y = CITY.top + 0.002;
    for (let x = CITY.x0; x < CITY.x0 + CITY.cols * PERIOD - CITY.street; x += step) {
      dots.push(new Vector3(x, y, z - 0.05), new Vector3(x + step / 2, y, z + 0.05));
    }
  }
  for (let col = 0; col < CITY.cols - 1; col++) {
    const x = crossX(col);
    for (let z = CITY.z0; z > CITY.z0 - 3 * PERIOD; z -= step) dots.push(new Vector3(x - 0.05, CITY.top + 0.002, z), new Vector3(x + 0.05, CITY.top + 0.002, z - step / 2));
  }
  // The front edge: a brass rail with a light strip under its lip.
  for (let x = CITY.x0 - 0.05; x < CITY.x0 + CITY.cols * PERIOD; x += step / 2) dots.push(new Vector3(x, CITY.top + 0.004, CITY.z0 + 0.03));
  const dotMat = new MeshBasicMaterial({ color: new Color(2.2, 1.35, 0.6) });
  const dotMesh = new InstancedMesh(new BoxGeometry(0.0045, 0.0015, 0.0045), dotMat, dots.length);
  dots.forEach((p, i) => dotMesh.setMatrixAt(i, mat.compose(p, q.identity(), scl.set(1, 1, 1))));
  dotMesh.instanceMatrix.needsUpdate = true;
  dotMesh.frustumCulled = false;
  group.add(dotMesh);

  /* The chosen bottle: on its own, so the bartender can take it off the shelf */
  const chosenBottle = buildChosenBottle(kit, { lite });
  const chosen = chosenBottle.group;
  chosen.position.set(cellX(CHOSEN.c, CHOSEN.i), CITY.top, cellZ(CHOSEN.r, CHOSEN.j));
  group.add(chosen);

  /* Per-frame lighting of the bottles */
  const glassLit = glass.map((m) => m.geometry.getAttribute("aLit") as InstancedBufferAttribute);
  const labelLit = labels.map((m) => m.geometry.getAttribute("aLit") as InstancedBufferAttribute);
  const tmp = new Color();
  let chosenGlow = 0;

  /**
   * `explore` sweeps a wave of light across the city, `tune` dims all but the
   * smoky bottles, `ask` dims those too as the beam finds its way, `flicker`
   * makes the labels swim (the lost minute), `calm` brings everything back.
   */
  function light(o: { time: number; flicker: number; wave: number; tune: number; ask: number; chosen: number; blur: number }) {
    for (let k = 0; k < bottles.length; k++) {
      const b = bottles[k];
      let l = b.lit;
      if (o.flicker > 0) l *= 1 - o.flicker * (0.45 + 0.45 * Math.sin(o.time * (2 + b.delay * 5) + b.phase));
      if (o.wave > -9) l *= 1 + 1.4 * Math.exp(-(((b.x - o.wave) / 0.5) ** 2));
      const tuneAt = Math.min(1, Math.max(0, (o.tune - b.delay * 0.5) / 0.5));
      if (!b.smoky) l *= 1 - 0.94 * tuneAt;
      else l *= 1 + 0.35 * tuneAt;
      if (b.smoky) l *= 1 - 0.8 * Math.min(1, Math.max(0, (o.ask - b.delay * 0.4) / 0.6));
      glassLit[b.shape].setX(b.slot, l);
      labelLit[b.labelMesh].setX(b.labelSlot, l);
      liquid[b.shape].setColorAt(b.slot, tmp.copy(b.hue).multiplyScalar(0.04 + 0.95 * l));
      caps.setColorAt(k, tmp.copy(FOILS[k % FOILS.length]).multiplyScalar(0.15 + 0.85 * Math.min(l, 1.4)));
    }
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    glassLit.forEach((a) => (a.needsUpdate = true));
    labelLit.forEach((a) => (a.needsUpdate = true));
    liquid.forEach((m) => m.instanceColor && (m.instanceColor.needsUpdate = true));
    labelMat.uniforms.uBlur.value = o.blur;
    chosenGlow = o.chosen;
    dotMat.color.setRGB(2.4, 1.4, 0.6).multiplyScalar(1 - 0.3 * o.tune);
  }

  return { group, chosen, chosenBottle, light, bottles, glow: () => chosenGlow };
}
