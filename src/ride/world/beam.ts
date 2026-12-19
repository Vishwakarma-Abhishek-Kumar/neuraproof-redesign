/**
 * The guest's question, made visible: a thread of light that runs through the
 * aisles of the bottle city, turns its corners, and climbs the one bottle it
 * was looking for. The camera rides just behind its head.
 */
import { CatmullRomCurve3, Group, Mesh, TubeGeometry, Vector3, type Sprite, type SpriteMaterial, type Texture } from "three";
import { BEAM_HELIX, BEAM_ROUTE, BEATS, at, type CamKey } from "../script";
import { beamMaterial } from "./materials";
import { glowSprite } from "./street";

export function buildBeam({ lite, glow }: { lite: boolean; glow: Texture }) {
  const pts = BEAM_ROUTE.map(([x, y, z]) => new Vector3(x, y, z));
  const h = BEAM_HELIX;
  const steps = 36;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const a = Math.PI * 0.25 + t * h.turns * Math.PI * 2;
    pts.push(new Vector3(h.x + Math.cos(a) * h.r, h.y0 + (h.y1 - h.y0) * t, h.z + Math.sin(a) * h.r));
  }
  const curve = new CatmullRomCurve3(pts, false, "centripetal", 0.5);
  const routeLength = new CatmullRomCurve3(BEAM_ROUTE.map(([x, y, z]) => new Vector3(x, y, z)), false, "centripetal").getLength();
  const total = curve.getLength();
  /** Fraction of the beam that runs along the ground, before the climb. */
  const groundShare = routeLength / total;

  const mat = beamMaterial();
  const tube = new Mesh(new TubeGeometry(curve, lite ? 400 : 900, 0.0042, 8, false), mat);
  tube.frustumCulled = false;
  const head = glowSprite(glow, "#ffd28a", 0, 0, 0, 0.09, 1) as Sprite;
  const group = new Group();
  group.add(tube, head);

  /** Where the beam's head is at time `s` (0–1 along the curve). */
  const headAt = (s: number) => {
    const t = Math.min(1, Math.max(0, (s - BEATS.beam[0]) / (BEATS.beam[1] - BEATS.beam[0])));
    return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  };

  /** Camera keys for the chase: just behind the head and a little above it, looking ahead. */
  function chaseKeys(): CamKey[] {
    const keys: CamKey[] = [];
    const [a, b] = BEATS.beam;
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n;
      const head = headAt(s);
      if (head > groundShare * 0.97) break;
      const behind = Math.max(0, head - 0.05);
      const p = curve.getPointAt(behind);
      const ahead = curve.getPointAt(Math.min(1, head + 0.035));
      keys.push({ s, pos: [p.x, p.y + 0.03 + 0.012 * Math.sin(i), p.z], at: [ahead.x, ahead.y + 0.012, ahead.z], fov: 66 });
    }
    return keys;
  }

  const v = new Vector3();
  function update(s: number, time: number) {
    const k = headAt(s);
    const on = s > BEATS.beam[0] - 0.2 && s < BEATS.lift[1];
    group.visible = on;
    if (!on) return;
    // After it arrives the beam fades into the bottle.
    const fade = 1 - Math.min(1, Math.max(0, (s - BEATS.ignite[1]) / 1.2));
    mat.uniforms.uHead.value = k;
    mat.uniforms.uTime.value = time;
    mat.uniforms.uColor.value.setRGB(1, 0.77, 0.42).multiplyScalar(fade);
    curve.getPointAt(Math.min(1, k), v);
    head.position.copy(v);
    (head.material as SpriteMaterial).opacity = fade * (k < 1 ? 1 : 0.5);
    head.scale.setScalar(0.07 + 0.03 * Math.sin(time * 12));
  }

  return { group, update, chaseKeys, headAt, groundShare, start: at(BEATS.beam[0]) };
}
