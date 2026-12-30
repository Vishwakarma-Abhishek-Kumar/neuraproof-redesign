/**
 * Inside The Night Shelf: oxblood walls, a dark wood floor, a long walnut
 * counter with a brass rail, pendant globes, candlelit high tables and the
 * guest's tablet. (The people are in cast.ts, the drink in pour.ts.) The back
 * wall glows like a sky behind the bottle city.
 */
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  type Texture,
} from "three";
import { COUNTER, GUEST, ROOM, STOOLS_Z, WINDOW, FACADE_Z, DOOR } from "../layout";
import { glowSprite } from "./street";
import { skyTexture, tabletTexture, woodTexture } from "./textures";

/** The tablet's width, height and depth (metres). */
export const TABLET = { w: 0.25, h: 0.333, d: 0.006 };

export function buildRoom({ lite, glow }: { lite: boolean; glow: Texture }) {
  const group = new Group();
  const W = ROOM.x1 - ROOM.x0;
  const D = ROOM.z1 - ROOM.z0;
  const cz = (ROOM.z0 + ROOM.z1) / 2;

  /* Shell */
  const floorTex = woodTexture(5, [22, 38, 11]);
  floorTex.repeat.set(4, 5);
  const floor = new Mesh(new PlaneGeometry(W, D), new MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.001, cz);
  const wallMat = new MeshStandardMaterial({ color: "#3b1418", roughness: 0.92 });
  const panelMat = new MeshStandardMaterial({ map: woodTexture(8, [18, 34, 8]), roughness: 0.55 });
  const ceiling = new Mesh(new PlaneGeometry(W, D), new MeshStandardMaterial({ color: "#0d0807", roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, ROOM.h, cz);
  group.add(floor, ceiling);
  for (const side of [-1, 1]) {
    const wall = new Mesh(new PlaneGeometry(D, ROOM.h), wallMat);
    wall.rotation.y = -side * (Math.PI / 2);
    wall.position.set(side * ROOM.x1, ROOM.h / 2, cz);
    const panel = new Mesh(new BoxGeometry(0.04, 1.1, D), panelMat);
    panel.position.set(side * (ROOM.x1 - 0.02), 0.55, cz);
    group.add(wall, panel);
  }
  // The back wall is a sky: deep violet above, a low amber horizon behind the bottles.
  const sky = new Mesh(new PlaneGeometry(W, ROOM.h), new MeshBasicMaterial({ map: skyTexture(), fog: false }));
  sky.position.set(0, ROOM.h / 2, ROOM.z0 + 0.02);
  group.add(sky);
  // The inside face of the front wall, around the door and window (the street builds the outside).
  const front = new MeshStandardMaterial({ color: "#2a0f12", roughness: 0.9 });
  const fw = (x0: number, x1: number, y0: number, y1: number) => {
    const m = new Mesh(new PlaneGeometry(x1 - x0, y1 - y0), front);
    m.rotation.y = Math.PI;
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, FACADE_Z - 0.01);
    group.add(m);
  };
  fw(ROOM.x0, DOOR.x - DOOR.w / 2, 0, ROOM.h);
  fw(DOOR.x + DOOR.w / 2, WINDOW.x0, 0, ROOM.h);
  fw(WINDOW.x1, ROOM.x1, 0, ROOM.h);
  fw(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, DOOR.h, ROOM.h);
  fw(WINDOW.x0, WINDOW.x1, 0, WINDOW.y0);
  fw(WINDOW.x0, WINDOW.x1, WINDOW.y1, ROOM.h);

  /* The counter: walnut, a brass edge and foot rail */
  const walnut = new MeshStandardMaterial({ map: woodTexture(31, [24, 46, 12]), roughness: 0.5, metalness: 0.02 });
  const brass = new MeshStandardMaterial({ color: "#c9973f", roughness: 0.28, metalness: 1 });
  const cw = COUNTER.x1 - COUNTER.x0;
  const cd = COUNTER.front - COUNTER.back;
  const body = new Mesh(new BoxGeometry(cw, COUNTER.top - 0.06, cd), panelMat);
  body.position.set(0, (COUNTER.top - 0.06) / 2, (COUNTER.front + COUNTER.back) / 2);
  const top = new Mesh(new BoxGeometry(cw + 0.1, 0.06, cd + 0.12), walnut);
  top.position.set(0, COUNTER.top - 0.03, (COUNTER.front + COUNTER.back) / 2 + 0.04);
  const edge = new Mesh(new BoxGeometry(cw + 0.1, 0.02, 0.02), brass);
  edge.position.set(0, COUNTER.top - 0.05, COUNTER.front + 0.11);
  const rail = new Mesh(new CylinderGeometry(0.025, 0.025, cw, 12), brass);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.22, COUNTER.front + 0.2);
  // A warm strip of light under the counter's lip.
  const strip = new Mesh(new BoxGeometry(cw, 0.01, 0.01), new MeshBasicMaterial({ color: new Color(1.2, 0.7, 0.3) }));
  strip.position.set(0, COUNTER.top - 0.075, COUNTER.front + 0.07);
  group.add(body, top, edge, rail, strip);

  /* Stools */
  const stoolX = [-3.2, -2, -0.8, GUEST.x, 1.8, 3.1];
  const stoolMat = new MeshStandardMaterial({ color: "#2a1a12", roughness: 0.5, metalness: 0.2 });
  for (const x of stoolX) {
    const seat = new Mesh(new CylinderGeometry(0.19, 0.17, 0.06, 18), stoolMat);
    seat.position.set(x, 0.72, STOOLS_Z);
    const leg = new Mesh(new CylinderGeometry(0.025, 0.04, 0.7, 8), brass);
    leg.position.set(x, 0.35, STOOLS_Z);
    group.add(seat, leg);
  }

  /* Pendant globes over the counter, and the lights they give */
  const bulbMat = new MeshBasicMaterial({ color: new Color(1.5, 1.0, 0.55) });
  const pendantX = [-3, -1, 1, 3];
  const lights: PointLight[] = [];
  for (const [i, x] of pendantX.entries()) {
    const cord = new Mesh(new CylinderGeometry(0.004, 0.004, 1.2, 4), stoolMat);
    cord.position.set(x, ROOM.h - 0.6, -2.5);
    const globe = new Mesh(new SphereGeometry(0.14, 20, 14), bulbMat);
    globe.position.set(x, ROOM.h - 1.3, -2.5);
    group.add(cord, globe, glowSprite(glow, "#ffb46b", x, ROOM.h - 1.3, -2.5, 1.0, 0.28));
    if (!lite || i % 2 === 1) {
      const l = new PointLight("#ffb46b", lite ? 9 : 5, 7, 1.7);
      l.position.set(x, ROOM.h - 1.45, -2.45);
      lights.push(l);
      group.add(l);
    }
  }
  // Light from the bottle wall, and a low fill so the room is never black.
  const back = new PointLight("#ff9a4a", 10, 6, 1.5);
  back.position.set(0, 1.9, -5.2);
  const fill = new PointLight("#ff8a5a", 7, 12, 1.4);
  fill.position.set(0, 3.2, 4);
  const hemi = new HemisphereLight("#3b3350", "#1a0c06", 0.55);
  lights.push(back, fill);
  group.add(back, fill, hemi);

  /* High tables with candles */
  const tables: [number, number][] = [
    [-3.2, 6.1],
    [2.8, 6.6],
    [-3, 2.9],
    [3.1, 3.2],
    [-2.3, 0.6],
    [2.6, 0.7],
  ];
  const candleMat = new MeshBasicMaterial({ color: new Color(1.8, 1.1, 0.5) });
  for (const [x, z] of tables) {
    const topT = new Mesh(new CylinderGeometry(0.34, 0.34, 0.04, 24), walnut);
    topT.position.set(x, 1.05, z);
    const stem = new Mesh(new CylinderGeometry(0.03, 0.03, 1.05, 8), brass);
    stem.position.set(x, 0.52, z);
    const candle = new Mesh(new CylinderGeometry(0.025, 0.025, 0.06, 10), candleMat);
    candle.position.set(x, 1.1, z);
    group.add(topT, stem, candle, glowSprite(glow, "#ffb05a", x, 1.14, z, 0.7, 0.75));
  }

  /*
   * The menu in the guest's hands: a tablet with the NeuraProof app on it. Its
   * space runs from its left edge (x = 0) to its right, the screen facing +z.
   */
  const menu = new Group();
  const slab = (w: number, h: number, r: number) => {
    const x = (TABLET.w - w) / 2;
    const y = -h / 2;
    const o = new Shape();
    o.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    o.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    o.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    o.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return o;
  };
  const tablet = new Mesh(new ExtrudeGeometry(slab(TABLET.w, TABLET.h, 0.014), { depth: TABLET.d, bevelEnabled: false, curveSegments: 6 }), [
    new MeshStandardMaterial({ color: "#08090b", roughness: 0.3, metalness: 0.1 }),
    new MeshStandardMaterial({ color: "#8d8a86", roughness: 0.35, metalness: 0.7 }),
  ]);
  tablet.position.z = -TABLET.d / 2;
  const sw = TABLET.w - 0.014;
  const sh = TABLET.h - 0.014;
  const screenGeo = new ShapeGeometry(slab(sw, sh, 0.008), 6);
  // The app fills the screen edge to edge.
  const at = screenGeo.attributes.position;
  for (let i = 0; i < at.count; i++) screenGeo.attributes.uv.setXY(i, (at.getX(i) - (TABLET.w - sw) / 2) / sw, at.getY(i) / sh + 0.5);
  const screenMat = new MeshBasicMaterial({ map: tabletTexture() });
  const screen = new Mesh(screenGeo, screenMat);
  screen.position.z = TABLET.d / 2 + 0.0004;
  menu.add(tablet, screen);
  group.add(menu);

  function update(o: { room: number; screenOn: number; menuAway: boolean; visible: boolean }) {
    group.visible = o.visible;
    if (!o.visible) return;
    for (const l of lights) l.intensity = l.userData.base * o.room;
    bulbMat.color.setRGB(1.5, 1.0, 0.55).multiplyScalar(0.25 + 0.75 * o.room);

    // It lights up as she looks at it; later it is set down on the counter, still on.
    if (o.menuAway) {
      menu.position.set(GUEST.x - 0.36, COUNTER.top + TABLET.d / 2 + 0.001, COUNTER.front - 0.2);
      menu.rotation.set(-Math.PI / 2, 0, 0.3);
      screenMat.color.setScalar(0.4);
    } else {
      menu.position.set(GUEST.x - TABLET.w / 2, 1.22, GUEST.z - 0.36);
      menu.rotation.set(-1.05, 0, 0);
      screenMat.color.setScalar(0.3 + 0.7 * o.screenOn);
    }
  }
  lights.forEach((l) => (l.userData.base = l.intensity));

  return { group, update, menu };
}

export const easeInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
