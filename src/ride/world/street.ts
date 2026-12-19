/**
 * The street outside The Night Shelf: wet asphalt, rain, a canyon of dark
 * buildings with a few lit windows, one street lamp, and the bar's front wall
 * with its neon sign, its warm window, a door, and a second, dead sign that
 * only lights up at last call.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Sprite,
  SpriteMaterial,
  type Texture,
} from "three";
import { BAR_SIGN, DOOR, FACADE_Z, LAST_CALL_SIGN, ROOM, WINDOW } from "../layout";
import { rainMaterial } from "./materials";
import { brickTexture, neonSign, rng, windowsTexture, woodTexture } from "./textures";
import { FINAL_CTA } from "../../content/site";

export function buildStreet({ lite, glow }: { lite: boolean; glow: Texture }) {
  const group = new Group();
  const r = rng(9);

  /* Ground */
  const asphalt = new MeshStandardMaterial({ color: "#0b0c11", roughness: 0.22, metalness: 0.35 });
  const ground = new Mesh(new PlaneGeometry(60, 60), asphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, FACADE_Z + 30);
  group.add(ground);
  const curb = new Mesh(new BoxGeometry(24, 0.12, 3), new MeshStandardMaterial({ color: "#16161b", roughness: 0.5, metalness: 0.1 }));
  curb.position.set(0, 0.06, FACADE_Z + 1.5);
  group.add(curb);

  /* The bar's front wall: brick around a door opening and a window opening */
  const brick = brickTexture();
  brick.repeat.set(6, 3);
  const brickMat = new MeshStandardMaterial({ map: brick, roughness: 0.85, color: "#c9b2a4" });
  const wall = (x0: number, x1: number, y0: number, y1: number) => {
    const g = new BoxGeometry(x1 - x0, y1 - y0, 0.3);
    const m = new Mesh(g, brickMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, FACADE_Z + 0.15);
    group.add(m);
  };
  const H = 9;
  const dl = DOOR.x - DOOR.w / 2;
  const dr = DOOR.x + DOOR.w / 2;
  wall(-14, dl, 0, H); // left of door (to the far left)
  wall(dr, WINDOW.x0, 0, H);
  wall(WINDOW.x1, 14, 0, H);
  wall(dl, dr, DOOR.h, H); // over the door
  wall(WINDOW.x0, WINDOW.x1, 0, WINDOW.y0); // under the window
  wall(WINDOW.x0, WINDOW.x1, WINDOW.y1, H); // over the window

  // Dark wood frames around the door and window, and a small canopy.
  const frameMat = new MeshStandardMaterial({ map: woodTexture(13, [20, 30, 9]), roughness: 0.5 });
  const frame = (x: number, y: number, w: number, h: number) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.12), frameMat);
    m.position.set(x, y, FACADE_Z + 0.33);
    group.add(m);
  };
  frame(dl - 0.06, DOOR.h / 2, 0.12, DOOR.h + 0.1);
  frame(dr + 0.06, DOOR.h / 2, 0.12, DOOR.h + 0.1);
  frame(DOOR.x, DOOR.h + 0.06, DOOR.w + 0.24, 0.12);
  frame(WINDOW.x0 - 0.05, (WINDOW.y0 + WINDOW.y1) / 2, 0.1, WINDOW.y1 - WINDOW.y0 + 0.1);
  frame(WINDOW.x1 + 0.05, (WINDOW.y0 + WINDOW.y1) / 2, 0.1, WINDOW.y1 - WINDOW.y0 + 0.1);
  frame((WINDOW.x0 + WINDOW.x1) / 2, WINDOW.y0 - 0.05, WINDOW.x1 - WINDOW.x0 + 0.2, 0.1);
  frame((WINDOW.x0 + WINDOW.x1) / 2, WINDOW.y1 + 0.05, WINDOW.x1 - WINDOW.x0 + 0.2, 0.1);
  frame((WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, 0.05, WINDOW.y1 - WINDOW.y0);
  const canopy = new Mesh(new BoxGeometry(2.2, 0.08, 1.1), new MeshStandardMaterial({ color: "#14100d", roughness: 0.4, metalness: 0.4 }));
  canopy.position.set(DOOR.x, DOOR.h + 0.45, FACADE_Z + 0.85);
  canopy.rotation.x = -0.12;
  group.add(canopy);
  const canopyLamp = new Mesh(new CylinderGeometry(0.05, 0.08, 0.06, 12), new MeshBasicMaterial({ color: new Color(3, 2, 1.1) }));
  canopyLamp.position.set(DOOR.x, DOOR.h + 0.38, FACADE_Z + 0.85);
  group.add(canopyLamp);
  group.add(glowSprite(glow, "#ffb46b", DOOR.x, DOOR.h + 0.3, FACADE_Z + 0.9, 1.6, 0.5));

  /* The door: hinged on its left, it swings into the room */
  const door = new Group();
  door.position.set(dl, 0, FACADE_Z + 0.02);
  const doorPanel = new Mesh(new BoxGeometry(DOOR.w, DOOR.h, 0.06), frameMat);
  doorPanel.position.set(DOOR.w / 2, DOOR.h / 2, 0);
  const doorGlass = new Mesh(new PlaneGeometry(DOOR.w * 0.6, DOOR.h * 0.35), new MeshBasicMaterial({ color: new Color(0.6, 0.36, 0.17) }));
  doorGlass.position.set(DOOR.w / 2, DOOR.h * 0.68, 0.035);
  const handle = new Mesh(new CylinderGeometry(0.012, 0.012, 0.3, 8), new MeshStandardMaterial({ color: "#c9973f", metalness: 1, roughness: 0.25 }));
  handle.position.set(DOOR.w - 0.1, 1.05, 0.06);
  door.add(doorPanel, doorGlass, handle);
  group.add(door);

  /* Neon: the bar's name, lit; and the last-call sign, dead until the end */
  const nameTex = neonSign(
    [
      { text: "the", size: 64, font: "script" },
      { text: "NIGHT SHELF", size: 132 },
    ],
    "#ffbe6a",
    true,
  );
  const sign = new Mesh(new PlaneGeometry(BAR_SIGN.w, BAR_SIGN.h * 1.5), new MeshBasicMaterial({ map: nameTex, transparent: true, depthWrite: false, color: new Color(0.95, 0.95, 0.95) }));
  sign.position.set(BAR_SIGN.x, BAR_SIGN.y, FACADE_Z + 0.34);
  group.add(sign);
  group.add(glowSprite(glow, "#ff9a4a", BAR_SIGN.x, BAR_SIGN.y, FACADE_Z + 0.5, 5, 0.22));

  const lines = [
    { text: FINAL_CTA.lines[0], size: 96 },
    { text: FINAL_CTA.lines[1], size: 96 },
    { text: FINAL_CTA.accent, size: 150, color: "#f2c060" },
  ];
  const deadTex = neonSign(lines, "#ffa35e", false, 1024, 640);
  const litTex = neonSign(lines, "#ffa35e", true, 1024, 640);
  const signPlane = new PlaneGeometry(LAST_CALL_SIGN.w, LAST_CALL_SIGN.w * (640 / 1024));
  const dead = new Mesh(signPlane, new MeshBasicMaterial({ map: deadTex, transparent: true, depthWrite: false }));
  dead.position.set(LAST_CALL_SIGN.x, LAST_CALL_SIGN.y, FACADE_Z + 0.33);
  const litMat = new MeshBasicMaterial({ map: litTex, transparent: true, depthWrite: false, blending: AdditiveBlending, color: new Color(0, 0, 0) });
  const lit = new Mesh(signPlane, litMat);
  lit.position.set(LAST_CALL_SIGN.x, LAST_CALL_SIGN.y, FACADE_Z + 0.34);
  const lastGlow = glowSprite(glow, "#f2c060", LAST_CALL_SIGN.x, LAST_CALL_SIGN.y, FACADE_Z + 0.6, 7.5, 0);
  group.add(dead, lit, lastGlow);

  /* Reflections in the wet street: the signs and the window, stretched and broken */
  const reflect = (tex: Texture | null, color: string, x: number, w: number, len: number, opacity: number) => {
    const m = new Mesh(
      new PlaneGeometry(w, len),
      new MeshBasicMaterial({ map: tex ?? glow, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.13, FACADE_Z + 0.3 + len / 2);
    group.add(m);
    return m;
  };
  reflect(null, "#ff9a4a", BAR_SIGN.x, 3.2, 7, 0.35);
  reflect(null, "#ffb46b", (WINDOW.x0 + WINDOW.x1) / 2, 3.2, 5, 0.3);
  const lastReflect = reflect(null, "#f2c060", LAST_CALL_SIGN.x, 3.6, 8, 0);

  /* The canyon of buildings either side of the street */
  const win = windowsTexture();
  for (const side of [-1, 1]) {
    let z = FACADE_Z + 1;
    while (z < FACADE_Z + 48) {
      const len = 5 + r() * 6;
      const h = 9 + r() * 14;
      const t = win.clone();
      t.needsUpdate = true;
      t.repeat.set(len / 2.2, h / 4.5);
      const mat = new MeshStandardMaterial({ color: "#0d0e13", roughness: 0.8, emissive: new Color("#ffffff"), emissiveMap: t, emissiveIntensity: 0.35 });
      const b = new Mesh(new BoxGeometry(6, h, len), mat);
      b.position.set(side * (9 + r() * 1.5), h / 2, z + len / 2);
      group.add(b);
      z += len + 0.4 + r() * 1.2;
    }
  }

  /* One street lamp, with a cone of light that the rain falls through */
  const lampX = 6.2;
  const lampZ = FACADE_Z + 5;
  const poleMat = new MeshStandardMaterial({ color: "#101114", roughness: 0.4, metalness: 0.7 });
  const pole = new Mesh(new CylinderGeometry(0.06, 0.08, 5.2, 10), poleMat);
  pole.position.set(lampX, 2.6, lampZ);
  const arm = new Mesh(new BoxGeometry(1.1, 0.06, 0.06), poleMat);
  arm.position.set(lampX - 0.5, 5.15, lampZ);
  const bulb = new Mesh(new CylinderGeometry(0.16, 0.22, 0.12, 14), new MeshBasicMaterial({ color: new Color(3, 2.2, 1.3) }));
  bulb.position.set(lampX - 1, 5.08, lampZ);
  const cone = new Mesh(
    new ConeGeometry(2.4, 5, 24, 1, true),
    new MeshBasicMaterial({ color: new Color("#ffb46b").multiplyScalar(0.06), transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }),
  );
  cone.position.set(lampX - 1, 2.55, lampZ);
  group.add(pole, arm, bulb, cone, glowSprite(glow, "#ffc480", lampX - 1, 5.0, lampZ, 2.2, 0.8));
  const lampLight = new PointLight("#ffb46b", 40, 16, 1.6);
  lampLight.position.set(lampX - 1, 4.6, lampZ);
  group.add(lampLight);
  const signLight = new PointLight("#ff9a4a", 18, 9, 1.8);
  signLight.position.set(0, 3.2, FACADE_Z + 1.5);
  group.add(signLight);
  const lastLight = new PointLight("#f2c060", 0, 10, 1.8);
  lastLight.position.set(LAST_CALL_SIGN.x, LAST_CALL_SIGN.y, FACADE_Z + 2);
  group.add(lastLight);

  /* Rain */
  const n = lite ? 900 : 2600;
  const RAIN_H = 12;
  const pos = new Float32Array(n * 6);
  const seed = new Float32Array(n * 2);
  const end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 16;
    const y = r() * RAIN_H;
    const z = FACADE_Z + 0.6 + r() * 38;
    pos.set([x, y, z, x, y, z], i * 6);
    const s = r();
    seed.set([s, s], i * 2);
    end.set([0, 1], i * 2);
  }
  const rainGeo = new BufferGeometry();
  rainGeo.setAttribute("position", new BufferAttribute(pos, 3));
  rainGeo.setAttribute("aSeed", new BufferAttribute(seed, 1));
  rainGeo.setAttribute("aEnd", new BufferAttribute(end, 1));
  const rainMat = rainMaterial(RAIN_H);
  const rain = new LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  group.add(rain);

  /** `doorOpen` 0–1, `lastCall` 0–1 (the sign flickers alive), `time` in seconds. */
  function update({ time, doorOpen, lastCall, visible }: { time: number; doorOpen: number; lastCall: number; visible: boolean }) {
    group.visible = visible;
    if (!visible) return;
    door.rotation.y = doorOpen * 1.75;
    rainMat.uniforms.uTime.value = time;
    // Ignition: a few stutters, then steady, with the faint hum of a real tube.
    let on = 0;
    if (lastCall > 0) {
      const stutter = lastCall < 0.7 ? (Math.sin(lastCall * 90) > 0.2 ? 1 : 0.15) * lastCall : 1;
      on = Math.min(1, stutter) * (0.96 + 0.04 * Math.sin(time * 50));
    }
    litMat.color.setScalar(on * 1.05);
    (lastGlow.material as SpriteMaterial).opacity = on * 0.2;
    (lastReflect.material as MeshBasicMaterial).opacity = on * 0.4;
    lastLight.intensity = on * 16;
  }

  return { group, update, ceilingHeight: ROOM.h };
}

export function glowSprite(tex: Texture, color: string, x: number, y: number, z: number, size: number, opacity: number) {
  const s = new Sprite(new SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  return s;
}
