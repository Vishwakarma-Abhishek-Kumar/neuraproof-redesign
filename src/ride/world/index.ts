/**
 * The whole night, assembled: street, room, bottle city, beam, the people and
 * the drink. `update(s)` places the camera and sets every moving thing for
 * second `s` of the script, so the film can be played, scrubbed, reversed or
 * frozen on any frame.
 */
import { CatmullRomCurve3, Color, FogExp2, PerspectiveCamera, Quaternion, Scene, Vector3 } from "three";
import { BEATS, CAMERA, LENGTH, LOOK, beat, type CamKey, type Look } from "../script";
import { MOUTH } from "./bottle";
import { buildBeam } from "./beam";
import { moveCast, type Cast } from "./cast";
import { buildCity } from "./city";
import { createGlassKit } from "./glass";
import { buildDrink } from "./pour";
import { buildRoom, easeInOut } from "./room";
import { placeBottle, placeGlass, stagePeople } from "./stage";
import { buildStreet } from "./street";
import { glowTexture, labelAtlas } from "./textures";

const FOG = [new Color("#070910"), new Color("#1d110b"), new Color("#170a1d")];

export type World = ReturnType<typeof buildWorld>;

export function buildWorld({ lite }: { lite: boolean }) {
  const scene = new Scene();
  const glow = glowTexture();
  const fog = new FogExp2(FOG[0].clone(), 0.012);
  scene.fog = fog;
  scene.background = fog.color;

  const kit = createGlassKit();
  const street = buildStreet({ lite, glow });
  const room = buildRoom({ lite, glow });
  const city = buildCity({ lite, atlas: labelAtlas(), kit });
  const beam = buildBeam({ lite, glow });
  const drink = buildDrink(kit, { lite });
  scene.add(street.group, room.group, city.group, beam.group, drink.group, drink.stream, drink.drops);
  let cast: Cast | null = null;

  /* Camera rig: one curve for where the camera is, one for where it looks */
  const camera = new PerspectiveCamera(40, 16 / 9, 0.05, 160);
  const keys: CamKey[] = [...CAMERA, ...beam.chaseKeys()].sort((a, b) => a.s - b.s);
  const v = (p: [number, number, number]) => new Vector3(...p);
  const posCurve = new CatmullRomCurve3(keys.map((k) => v(k.pos)), false, "centripetal");
  const atCurve = new CatmullRomCurve3(keys.map((k) => v(k.at)), false, "centripetal");
  const target = new Vector3();

  function segment<T extends { s: number }>(list: T[], s: number) {
    let i = 0;
    while (i < list.length - 2 && list[i + 1].s <= s) i++;
    const a = list[i];
    const b = list[i + 1];
    const w = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
    return { i, a, b, w };
  }

  function placeCamera(s: number, aspect: number) {
    const { i, a, b, w } = segment(keys, s);
    const u = (i + w) / (keys.length - 1);
    posCurve.getPoint(u, camera.position);
    atCurve.getPoint(u, target);
    camera.lookAt(target);
    let fov = a.fov + (b.fov - a.fov) * easeInOut(w);
    // Portrait screens: widen the lens so the frame keeps its subject.
    if (aspect < 1.25) fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.pow(1.25 / aspect, 0.62)) * 180) / Math.PI;
    camera.fov = fov;
    camera.aspect = aspect;
  }

  function look(s: number): Look {
    const { a, b, w } = segment(LOOK, s);
    const e = easeInOut(w);
    const m = (k: keyof Look) => (a[k] as number) + ((b[k] as number) - (a[k] as number)) * e;
    return { s, fog: m("fog"), tint: m("tint"), room: m("room"), near: m("near"), far: m("far") };
  }

  const mouth = new Vector3();
  const axis = new Vector3();
  const glassAt = new Vector3();
  const held = { palm: new Vector3(), rotation: new Quaternion() };
  let lastTime = -1;

  /**
   * Sets the world to second `s`. `time` is the wall clock (rain, flicker,
   * breathing, the people's movement keep going even when the film is paused).
   */
  function update(s: number, time: number, aspect: number) {
    s = Math.min(LENGTH, Math.max(0, s));
    const dt = lastTime < 0 ? 0 : Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    kit.newFrame(time);
    placeCamera(s, aspect);
    const l = look(s);
    camera.near = l.near;
    camera.far = l.far;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    fog.density = l.fog;
    if (l.tint <= 1) fog.color.copy(FOG[0]).lerp(FOG[1], l.tint);
    else fog.color.copy(FOG[1]).lerp(FOG[2], l.tint - 1);
    kit.shared.uRoom.value = l.room;

    const outside = s < 11 || s > 72;
    street.update({ time, doorOpen: easeInOut(beat(s, BEATS.doorOpen)), lastCall: beat(s, BEATS.lastCall), visible: outside });

    const menuOpen = easeInOut(beat(s, BEATS.menuOpen));
    const menuAway = s > 31;
    room.update({ room: l.room, menuOpen, menuAway, visible: true });

    // The bottle, the glass and the pour.
    const b = placeBottle(s, city.chosen);
    held.palm.copy(b.palm);
    held.rotation.copy(b.rotation);
    city.chosen.updateMatrixWorld(true);
    mouth.copy(MOUTH).applyMatrix4(city.chosen.matrixWorld);
    axis.set(0, 1, 0).applyQuaternion(b.rotation);
    placeGlass(s, glassAt);
    drink.update({ s, time, base: glassAt, mouth, axis });
    // A 75 cl bottle, about three-fifths full; the pour takes a measure out of it.
    const fill = 0.6 - 0.05 * beat(s, BEATS.pour);
    const glowing = city.glow();

    // The people: their own movement, then hands and eyes posed to the moment.
    if (cast) {
      moveCast(cast, dt, camera);
      stagePeople(cast, s, time, { bottle: held, glassAt, menu: { group: room.menu.group, left: room.menu.left, open: menuOpen, away: menuAway } });
    }

    const lost = beat(s, [31, 32.5]) * (1 - beat(s, [40.9, 42.5]));
    const explore = beat(s, BEATS.explore);
    const recover = beat(s, [61.1, 65]);
    city.light({
      time,
      flicker: lost * 0.8,
      blur: lost * 3.4,
      wave: explore > 0 && explore < 1 ? -3.9 + 7.8 * explore : -99,
      tune: beat(s, BEATS.tune) * (1 - recover),
      ask: beat(s, [BEATS.beam[0], BEATS.beam[1] - 1]) * (1 - recover),
      // The beam lights it; once it is in the bartender's hand it is just a bottle again.
      chosen: beat(s, BEATS.ignite) * (1 - 0.85 * beat(s, [60.9, 62.7])),
    });
    city.chosenBottle.update({ fill, glow: glowing, lit: 0.75 + 0.7 * glowing });
    beam.update(s, time);
  }

  /** The people arrive (they load while the film is out on the street). */
  function addCast(c: Cast) {
    cast = c;
    scene.add(c.group);
  }

  return { scene, camera, update, kit, addCast, street: street.group };
}
