/**
 * Who does what, second by second, around the counter.
 *
 * The bartender works the back bar, his back to the room. When the beam finds
 * the bottle, he reaches down the aisle beside it, lifts it clear of the
 * others, turns to the counter with it, tips it over the waiting glass, pours,
 * rights it and sets it down, then leans in to the guest: the one time he
 * turns to her. The guest reads the menu on a tablet held in both hands, and
 * later leans in to take her drink and sits back with it.
 *
 * The bottle's path is written in the world, so it is the same whether or not
 * the people have loaded; their hands are posed to meet it.
 */
import { Object3D, Quaternion, Vector3, type Group } from "three";
import { BARTENDER, CHOSEN_POS, CITY, COUNTER, GLASS, GUEST } from "../layout";
import { BEATS, beat } from "../script";
import { GRIP, MOUTH } from "./bottle";
import { look, type Cast, type Person } from "./cast";
import { FIST, blendShape, gripRotation, lean, reach, type Hand, type Pose, type Shape } from "./ik";
import { GRAVITY, POUR_SPEED, fallTime } from "./pour";
import { TABLET } from "./room";

const UP = new Vector3(0, 1, 0);
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/* ── The pour, worked out backwards from where it should land ─────────── */

/** Bottle tipped this far from upright while it pours (radians), and a little more as it empties. */
const TILT = 2.0;
const TILT_MORE = 0.12;
/** The spout this far above the drink's surface. */
const DROP = 0.17;
/** Where the drink's surface is, halfway through the pour. */
const LAND = new Vector3(GLASS.x - 0.004, GLASS.y + 0.153, GLASS.z + 0.004);

/** Where the bartender stands: at the back bar, then (as he turns) up at the counter. */
export function bartenderAt(s: number, out: Vector3) {
  return out.set(BARTENDER.x, 0, BARTENDER.z + (BARTENDER.counterZ - BARTENDER.z) * ease(beat(s, BEATS.turn)));
}
const body = new Vector3(BARTENDER.x, 0, BARTENDER.z);
/** Across the counter, from where he pours to the glass. */
const toGlass = new Vector3(GLASS.x - BARTENDER.x, 0, GLASS.z - BARTENDER.counterZ).normalize();
/** The bottle tips about this axis (so its spout goes towards the glass). */
const tipAxis = new Vector3().crossVectors(UP, toGlass).normalize();
/** Turned so the hand (the bottle's +z side) is on the bartender's right of it, the label towards the guest. */
const qAim = new Quaternion().setFromAxisAngle(UP, Math.atan2(-tipAxis.x, -tipAxis.z));
/** On the shelf: the hand comes down the aisle on its +x side; the label faces the room. */
const qShelf = new Quaternion().setFromAxisAngle(UP, Math.PI / 2);
const qTip = (angle: number, out: Quaternion) => out.setFromAxisAngle(tipAxis, angle).multiply(qAim);

const qPour = qTip(TILT, new Quaternion());
const spoutDir = UP.clone().applyQuaternion(qPour);
const v0 = spoutDir.clone().multiplyScalar(POUR_SPEED);
const tFall = fallTime(LAND.y + DROP, v0.y, LAND.y);
/** Where the spout must be for the stream to land in the middle of the glass. */
const mouthAt = new Vector3(LAND.x - v0.x * tFall, LAND.y + DROP, LAND.z - v0.z * tFall);
/** Where the palm is while he pours (the bottle turns about it). */
const palmPour = mouthAt.clone().sub(MOUTH.clone().sub(GRIP.palm).applyQuaternion(qPour));
const shelfBase = new Vector3(CHOSEN_POS.x, CITY.top, CHOSEN_POS.z);
const palmShelf = shelfBase.clone().add(GRIP.palm.clone().applyQuaternion(qShelf));
/** Lifted clear of the bottles round it. */
const palmLifted = palmShelf.clone().add(new Vector3(0, 0.42, 0.03));
/** Held in front of him as he turns (his own frame: he faces +z, his right is -x). */
const palmCarry = new Vector3(-0.2, 1.3, 0.36);
/** Set down on the counter beside the glass when he is done. */
const restBase = new Vector3(GLASS.x + 0.36, COUNTER.top, GLASS.z - 0.17);
const palmRest = restBase.clone().add(GRIP.palm.clone().applyQuaternion(qAim));

/** Which way the bartender faces: the back bar, until he turns to the counter with the bottle. */
export const bartenderYaw = (s: number) => Math.PI + Math.PI * ease(beat(s, BEATS.turn));

const at = new Vector3();
const toWorld = (local: Vector3, s: number, yaw: number, out: Vector3) => out.copy(local).applyAxisAngle(UP, yaw).add(bartenderAt(s, at));

const palm = new Vector3();
const qB = new Quaternion();
const qT = new Quaternion();
const tmp = new Vector3();
const tmp2 = new Vector3();

/** Places the chosen bottle for second `s`. Returns its palm point and turn (for the hand). */
export function placeBottle(s: number, bottle: Object3D) {
  const lift = ease(beat(s, BEATS.lift));
  const turn = beat(s, BEATS.turn);
  const tilt = ease(beat(s, BEATS.tilt));
  const settle = ease(beat(s, BEATS.settle));
  if (s < BEATS.turn[0]) {
    // Up out of the city first, then a little towards him.
    palm.copy(palmShelf).lerp(palmLifted, lift);
    palm.z = palmShelf.z + (palmLifted.z - palmShelf.z) * ease(clamp01(beat(s, BEATS.lift) * 2 - 1));
    qB.copy(qShelf);
  } else if (s < BEATS.tilt[0]) {
    const yaw = bartenderYaw(s);
    toWorld(palmCarry, s, yaw, tmp);
    palm.copy(palmLifted).lerp(tmp, ease(clamp01(turn / 0.4)));
    palm.lerp(palmPour, ease(clamp01((turn - 0.55) / 0.45)));
    // It turns with him, and towards the glass as he gets there.
    qB.setFromAxisAngle(UP, yaw - Math.PI).multiply(qShelf);
    qB.slerp(qAim, ease(clamp01((turn - 0.5) / 0.5)));
  } else {
    const pour = beat(s, BEATS.pour);
    qTip(TILT * tilt + TILT_MORE * pour * (1 - settle), qT);
    palm.copy(palmPour);
    qB.copy(qT);
    if (settle > 0) {
      // Righted, lifted a touch, and set down beside the glass.
      palm.lerp(palmRest, settle);
      palm.y += 0.05 * Math.sin(Math.PI * settle);
      qB.slerp(qAim, settle);
    }
  }
  bottle.quaternion.copy(qB);
  bottle.position.copy(GRIP.palm).applyQuaternion(qB).negate().add(palm);
  return { palm, rotation: qB };
}

/** Where the drink's glass stands: on the counter, then lifted and drawn back to her, held in front of her chest. */
const raised = new Vector3(0.72, 1.14, -1.98);
export function placeGlass(s: number, out: Vector3) {
  const t = ease(beat(s, BEATS.raise));
  // Up off the counter first, then towards her.
  out.set(GLASS.x, GLASS.y, GLASS.z).lerp(raised, t);
  out.y += 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (1 - t);
  return out;
}

/* ── Hands ─────────────────────────────────────────────────────────── */

const pose = (h: Hand, palmAt: Vector3, toward: Vector3, along: Vector3, pole: Vector3, grip: number, weight: number, shape: Shape = FIST): Pose => ({
  palm: palmAt.clone(),
  rotation: gripRotation(h, toward, along),
  pole: pole.clone(),
  grip,
  shape,
  weight,
});

/*
 * How the hands fit what they hold, measured against the people's own skin so
 * each rests on its surface rather than sinking into it or hovering off it.
 * Finger shapes are radians per joint, from the knuckle out; lengths in metres.
 */
const MENU_FINGERS = [0.05, -0.4, 0];
export const FIT = {
  /** Round the bottle's body, 8.4 cm across: the fingers wrap it (their middles on the glass, tips within 1 cm), the thumb lies along its other side. */
  bottle: { fingers: [1.6, 1.7, 0.3], thumb: [0.3, 0.3, 0.21], swing: 1.2 } as Shape,
  /** Round the glass's bowl, 9.2 cm across (its stem is too short for a whole hand). */
  bowl: { fingers: [1.8, 1.2, 0.6], thumb: [-0.6, 0, 0], swing: -1.2 } as Shape,
  /**
   * Behind the tablet, right hand and left: the fingers straight up its back (bent back a little
   * at the middle joint, so their tips do not curl through it), the thumb over its edge onto the glass.
   */
  tabletR: { fingers: MENU_FINGERS, thumb: [-0.7, 0.6, 0.2], swing: -0.6 } as Shape,
  tabletL: { fingers: MENU_FINGERS, thumb: [0.1, 0.9, 0.2], swing: -0.7 } as Shape,
  /** Her palms on the tablet, in its own space: this far out past its edges (so each sits in the crook of a thumb), and down from its middle. */
  edge: 0.005,
  pageY: -0.075,
  /** The palm's skin this far behind it. */
  pageGap: 0.0065,
  /** How far the fingers lean in from straight up it (as a slope): enough to keep her wrist outside its edge. */
  pageInward: 0.35,
  /** Her hand rolled this far (radians) about its fingers, the heel of the hand off its back. */
  pageRoll: 0.25,
  /** Her palm on the glass: this high up it (glass space), this far out from its middle, and back along her fingers. */
  bowlY: 0.17,
  bowlSide: 0.0721,
  bowlBack: 0.015,
  /** Her hand turned this far (radians) about the upright, its fingers in towards the glass, so the knuckles come in close. */
  bowlTurn: -0.2,
  /** How far (radians) she leans in over the counter to take her glass: her arm only just reaches it. */
  takeLean: 0.6,
};
/** Her hand goes out to the glass over these seconds, just before she lifts it. */
const TAKE: readonly [number, number] = [BEATS.raise[0] - 0.8, BEATS.raise[0]];

/** A hand flat on a surface: palm down, fingers pointing `forward`. */
function flat(h: Hand, at: Vector3, forward: Vector3, pole: Vector3, weight: number): Pose {
  const N = new Vector3(0, -1, 0);
  const A = new Vector3().crossVectors(N, forward).multiplyScalar(h.s);
  return { palm: at.clone(), rotation: gripRotation(h, N, A), pole: pole.clone(), grip: 0.15, weight };
}

function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    palm: a.palm.clone().lerp(b.palm, t),
    rotation: a.rotation.clone().slerp(b.rotation, t),
    pole: a.pole.clone().lerp(b.pole, t),
    grip: a.grip + (b.grip - a.grip) * t,
    shape: blendShape(a.shape ?? FIST, b.shape ?? FIST, t),
    weight: a.weight + (b.weight - a.weight) * t,
  };
}

/**
 * A hand holding the tablet from behind: the palm at (x, y, z) in the tablet's
 * own space, the fingers up its back and a little in from its edge (`inward`,
 * its +x or -x), the thumb round onto the screen (+z).
 */
const pageQ = new Quaternion();
function onPage(h: Hand, page: Object3D, x: number, y: number, z: number, inward: 1 | -1, pole: Vector3, shape: Shape): Pose {
  page.getWorldQuaternion(pageQ);
  const N = new Vector3(0, 0, 1).applyQuaternion(pageQ);
  const F = new Vector3(FIT.pageInward * inward, 1, 0).normalize().applyQuaternion(pageQ);
  N.applyAxisAngle(F, FIT.pageRoll * inward);
  const A = new Vector3().crossVectors(N, F).multiplyScalar(h.s);
  return { palm: new Vector3(x, y, z).applyMatrix4(page.matrixWorld), rotation: gripRotation(h, N, A), pole: pole.clone(), grip: 1, shape, weight: 1 };
}

const shoulderOf = (p: Person, side: "L" | "R") => p.hands![side].upper.getWorldPosition(new Vector3());

/** The bartender, second by second. Call after everyone's movement has been applied. */
function stageBartender(p: Person, s: number, time: number, bottle: { palm: Vector3; rotation: Quaternion }, guestHead: Vector3, glassAt: Vector3) {
  const h = p.hands!;
  const yaw = bartenderYaw(s);
  bartenderAt(s, p.root.position);
  p.root.rotation.y = yaw;
  p.root.updateMatrixWorld(true);
  p.shadow.position.set(p.root.position.x, p.shadow.position.y, p.root.position.z + 0.02);
  const fwd = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new Vector3().crossVectors(fwd, UP);

  const reachT = ease(beat(s, BEATS.reach));
  const lift = beat(s, BEATS.lift);
  const turn = beat(s, BEATS.turn);
  const release = ease(beat(s, BEATS.release));
  const leanIn = ease(beat(s, BEATS.lean));
  const holding = s >= BEATS.reach[0] && release < 1;

  // The body follows the reach: forward over the shelf, upright to turn, forward again over the counter.
  const bend = 0.32 * reachT * (1 - ease(clamp01(turn * 2))) + 0.34 * ease(beat(s, BEATS.tilt)) * (1 - leanIn) + 0.2 * leanIn - 0.06 * ease(lift) * (1 - turn);
  lean(p.spine, fwd, bend);

  // Right hand: wiping the shelf's edge, then the bottle, then flat on the counter.
  const shoulderR = shoulderOf(p, "R");
  const poleR = shoulderR.clone().addScaledVector(right, 0.5).add(new Vector3(0, -1, 0)).addScaledVector(fwd, -0.2);
  const wipe = new Vector3(body.x + 0.2 + 0.09 * Math.sin(time * 1.1), CITY.top + 0.012, CITY.z0 - 0.03 + 0.02 * Math.cos(time * 1.1));
  const work = flat(h.R, wipe, new Vector3(0, 0, -1), poleR, 0.85);
  const hold = pose(h.R, bottle.palm, tmp.copy(GRIP.toward).applyQuaternion(bottle.rotation), tmp2.copy(GRIP.along).applyQuaternion(bottle.rotation), poleR, 1, 1, FIT.bottle);
  const counterR = flat(h.R, new Vector3(GLASS.x + 0.2, COUNTER.top + 0.012, COUNTER.back + 0.14), fwd, poleR, 1);
  let r = s < BEATS.reach[0] ? work : mix(work, hold, reachT);
  if (release > 0) r = mix(hold, counterR, release);
  // Fingers open as the hand arrives, close round the bottle, open again to let go.
  r.grip = holding ? clamp01((reachT - 0.6) / 0.4) * (1 - release) : r.grip;
  reach(h.R, r);

  // Left hand: resting on the shelf's edge; on the counter once he has turned.
  const shoulderL = shoulderOf(p, "L");
  const poleL = shoulderL.clone().addScaledVector(right, -0.5).add(new Vector3(0, -1, 0)).addScaledVector(fwd, -0.2);
  const shelfL = flat(h.L, new Vector3(body.x - 0.24, CITY.top + 0.012, CITY.z0 - 0.04), new Vector3(0, 0, -1), poleL, 0.9);
  const counterL = flat(h.L, new Vector3(GLASS.x + 0.68, COUNTER.top + 0.012, COUNTER.back + 0.12), fwd, poleL, 0.95);
  const away = clamp01(turn * 3) * (1 - clamp01((turn - 0.7) / 0.3));
  let l = mix(shelfL, counterL, ease(clamp01((turn - 0.5) / 0.5)));
  l = { ...l, weight: l.weight * (1 - away) };
  reach(h.L, l);

  // Eyes: the shelf, the bottle, the glass, then her.
  const atShelf = new Vector3(body.x + 0.15, CITY.top + 0.1, CITY.z0 - 0.4);
  const atBottle = bottle.palm;
  const target = new Vector3().copy(atShelf);
  target.lerp(atBottle, ease(clamp01((s - BEATS.reach[0] + 0.4) / 0.5)) * (1 - ease(beat(s, BEATS.tilt))));
  target.lerp(tmp.copy(glassAt).setY(glassAt.y + 0.12), ease(beat(s, BEATS.tilt)) * (1 - leanIn));
  target.lerp(guestHead, leanIn);
  look(p, target, 0.85);
}

/** The guest, second by second. */
function stageGuest(p: Person, s: number, menu: { group: Object3D; away: boolean }, glassAt: Vector3, bartenderHead: Vector3 | null) {
  const h = p.hands!;
  p.root.updateMatrixWorld(true);
  const fwd = new Vector3(0, 0, -1);
  const raise = ease(beat(s, BEATS.raise));
  const take = ease(beat(s, TAKE));
  const leanIn = ease(beat(s, BEATS.lean));

  // A little forward over the menu; well in over the counter to reach her glass, and back up with it.
  lean(p.spine, fwd, FIT.takeLean * take * (1 - raise) + 0.04 * (menu.away ? 0 : 1));
  const shoulderR = shoulderOf(p, "R");
  const shoulderL = shoulderOf(p, "L");
  const poleR = shoulderR.clone().add(new Vector3(0.45, -1, 0.35));
  const poleL = shoulderL.clone().add(new Vector3(-0.45, -1, 0.35));

  if (!menu.away) {
    // Both hands behind the tablet, a thumb over each edge.
    menu.group.updateMatrixWorld(true);
    const back = -TABLET.d / 2 - FIT.pageGap;
    reach(h.R, onPage(h.R, menu.group, TABLET.w + FIT.edge, FIT.pageY, back, -1, poleR, FIT.tabletR));
    reach(h.L, onPage(h.L, menu.group, -FIT.edge, FIT.pageY, back, 1, poleL, FIT.tabletL));
  } else if (take > 0) {
    // Her right hand round the bowl the way you would shake a hand: the fingers in line with her forearm, so the wrist stays straight.
    const bowl = new Vector3(0, FIT.bowlY, 0).add(glassAt);
    const down = new Vector3(0, -1, 0);
    const F = new Vector3(bowl.x - shoulderR.x, 0, bowl.z - shoulderR.z).normalize();
    const N = new Vector3().crossVectors(F, down).multiplyScalar(h.R.s);
    const palmAt = bowl.clone().addScaledVector(N, -FIT.bowlSide).addScaledVector(F, -FIT.bowlBack);
    N.applyAxisAngle(UP, FIT.bowlTurn);
    reach(h.R, pose(h.R, palmAt, N, down, poleR, 1, take, FIT.bowl));
  }

  // She reads the menu, watches the pour, then looks up to the bartender.
  const target = new Vector3();
  if (!menu.away) target.setFromMatrixPosition(menu.group.matrixWorld);
  else target.copy(glassAt).setY(glassAt.y + 0.15);
  if (bartenderHead) target.lerp(bartenderHead, leanIn * (1 - raise * 0.6));
  look(p, target, 0.7, 0.7);
}

/** Poses the guest and the bartender for second `s` (after their recorded movement). */
export function stagePeople(cast: Cast, s: number, time: number, o: { bottle: { palm: Vector3; rotation: Quaternion }; glassAt: Vector3; menu: { group: Group; away: boolean } }) {
  const guestHead = cast.guest.head.getWorldPosition(new Vector3());
  stageBartender(cast.bartender, s, time, o.bottle, guestHead, o.glassAt);
  const bh = cast.bartender.head.getWorldPosition(new Vector3());
  stageGuest(cast.guest, s, o.menu, o.glassAt, bh);
}

/** For the stream: the spout's direction once tipped. */
export const POUR_GEOMETRY = { mouthAt, spoutDir, tFall, gravity: GRAVITY, guest: GUEST };

