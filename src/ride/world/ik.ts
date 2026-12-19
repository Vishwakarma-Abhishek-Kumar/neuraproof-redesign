/**
 * Hands that hold things. The people's recorded movements know nothing about
 * the menu, the bottle or the glass, so their arms are posed in code on top of
 * the recording: a two-bone reach (shoulder → elbow → wrist), a hand turned to
 * meet what it holds, and fingers that close around it.
 *
 * Bones are Rocketbox's 3ds Max "Bip01" rig. Nothing here assumes how its
 * bones' local axes point: the hand's own frame (finger direction, knuckle
 * line, palm) is measured from the skeleton once, in its first pose.
 */
import { Matrix4, Quaternion, Vector3, type Bone, type Object3D } from "three";

type Finger = { bones: Bone[]; rest: Quaternion[]; axis: Vector3[] };

export type Hand = {
  upper: Bone;
  fore: Bone;
  hand: Bone;
  lenA: number;
  lenB: number;
  /** In the hand bone's space: towards the fingers, along the knuckles (index → little), out of the palm. */
  f: Vector3;
  a: Vector3;
  n: Vector3;
  /** Handedness of (f, a, n): n = s · (f × a). */
  s: number;
  /** The middle of the palm's skin, in the hand bone's space. */
  palm: Vector3;
  fingers: Finger[];
  thumb: Finger;
  /** The palm's normal, in the thumb's root bone's space: the thumb swings about it. */
  thumbSwing: Vector3;
};

const v1 = new Vector3();
const v2 = new Vector3();
const v3 = new Vector3();
const v4 = new Vector3();
const q1 = new Quaternion();
const q2 = new Quaternion();
const q3 = new Quaternion();
const m1 = new Matrix4();
const m2 = new Matrix4();

function find(root: Object3D, name: string) {
  let b: Bone | null = null;
  root.traverse((o) => {
    if (o.name === name) b = o as Bone;
  });
  if (!b) throw new Error(`No bone ${name}`);
  return b as Bone;
}

const worldPos = (o: Object3D, out: Vector3) => out.setFromMatrixPosition(o.matrixWorld);

/**
 * Measures one hand of a person whose world matrices are up to date, posed by
 * a recorded movement (relaxed fingers show which side the palm is). `bind`
 * holds each bone's rotation in the model's own rest pose, which the grip
 * bends from.
 */
export function makeHand(root: Object3D, side: "L" | "R", bind: Map<Object3D, Quaternion>): Hand {
  const B = (n: string) => find(root, `Bip01_${side}_${n}`);
  const upper = B("UpperArm");
  const fore = B("Forearm");
  const hand = B("Hand");
  const lenA = worldPos(upper, v1).distanceTo(worldPos(fore, v2));
  const lenB = worldPos(fore, v1).distanceTo(worldPos(hand, v2));

  // Offsets from the wrist, in metres, turned into the hand's own frame (the model is scaled, so not its matrix).
  const handQ = hand.getWorldQuaternion(new Quaternion()).invert();
  const wristAt = worldPos(hand, new Vector3());
  const at = (n: string, out: Vector3) => worldPos(B(n), out).sub(wristAt).applyQuaternion(handQ);
  const index = at("Finger1", new Vector3());
  const middle = at("Finger2", new Vector3());
  const little = at("Finger4", new Vector3());
  const middleTip = at("Finger22", new Vector3());
  const f = middle.clone().normalize();
  const a = little.clone().sub(index);
  a.addScaledVector(f, -a.dot(f)).normalize();
  // The palm is the side the relaxed fingers curl towards.
  const curl = middleTip.clone().sub(middle);
  curl.addScaledVector(f, -curl.dot(f));
  let s = 1;
  const n = new Vector3().crossVectors(f, a);
  if (n.dot(curl) < 0) {
    n.negate();
    s = -1;
  }
  const palm = middle.clone().multiplyScalar(0.55).addScaledVector(n, 0.016);

  // Each finger bends about the knuckle line, measured in its own bone's space.
  const finger = (names: string[], about: Vector3): Finger => {
    const bones = names.map(B);
    return {
      bones,
      rest: bones.map((b) => (bind.get(b) ?? b.quaternion).clone()),
      axis: bones.map((b) => {
        // The bend axis, from the hand's frame into this bone's.
        b.getWorldQuaternion(q1);
        const inHand = q2.copy(handQ).multiply(q1);
        return about.clone().applyQuaternion(inHand.invert()).normalize();
      }),
    };
  };
  const fingers = [1, 2, 3, 4].map((k) => finger([`Finger${k}`, `Finger${k}1`, `Finger${k}2`], a));
  // The thumb closes across the palm: about the finger direction.
  const thumb = finger(["Finger0", "Finger01", "Finger02"], f);
  const thumbSwing = finger(["Finger0"], n).axis[0];
  return { upper, fore, hand, lenA, lenB, f, a, n, s, palm, fingers, thumb, thumbSwing };
}

/** Rotates `bone` (in world space) by the turn that takes direction `from` to `to`. */
function turnBone(bone: Bone, from: Vector3, to: Vector3) {
  q1.setFromUnitVectors(from.normalize(), to.normalize());
  bone.getWorldQuaternion(q2);
  bone.parent!.getWorldQuaternion(q3);
  bone.quaternion.copy(q3.invert().multiply(q1).multiply(q2));
  bone.updateMatrixWorld(true);
}

/**
 * The world rotation that gives a hand this grip: `toward` points out of the
 * palm (into what it holds), `along` runs along the knuckles from the index
 * finger to the little finger. The fingers point wherever that leaves them.
 */
export function gripRotation(h: Hand, toward: Vector3, along: Vector3, out = new Quaternion()) {
  const N = v1.copy(toward).normalize();
  const A = v2.copy(along).addScaledVector(N, -along.dot(N)).normalize();
  const F = v3.crossVectors(A, N).multiplyScalar(h.s);
  m1.makeBasis(F, A, N);
  m2.makeBasis(h.f, h.a, h.n).transpose();
  return out.setFromRotationMatrix(m1.multiply(m2));
}

/**
 * The shape a hand closes to round one thing: how far each finger joint bends
 * (radians, from the knuckle out) and the thumb's, measured on the people's
 * own hands so the skin comes to rest on the thing's surface, not inside it.
 * `swing` turns the thumb at its root, across the palm towards the fingers
 * (positive) or out to the side (negative).
 */
export type Shape = { fingers: readonly number[]; thumb: readonly number[]; swing?: number };
/** Closed round something thin. */
export const FIST: Shape = { fingers: [0.95, 1.15, 0.7], thumb: [0.35, 0.45, 0.35] };

/** Between two shapes. */
export function blendShape(a: Shape, b: Shape, t: number): Shape {
  if (t <= 0 || a === b) return a;
  if (t >= 1) return b;
  const l = (x: readonly number[], y: readonly number[]) => x.map((v, i) => v + (y[i] - v) * t);
  return { fingers: l(a.fingers, b.fingers), thumb: l(a.thumb, b.thumb), swing: (a.swing ?? 0) + ((b.swing ?? 0) - (a.swing ?? 0)) * t };
}

export type Pose = {
  /** Where the palm's middle should be, and how the hand is turned (world). */
  palm: Vector3;
  rotation: Quaternion;
  /** Which way the elbow points (a point in the world it bends towards). */
  pole: Vector3;
  /** How far the fingers close: 0 open/relaxed (as recorded), 1 all the way to `shape`. */
  grip: number;
  /** What they close round (a fist, if not given). */
  shape?: Shape;
  /** How much of this pose to take over the recording: 0 none, 1 all. */
  weight: number;
};

const saved = [new Quaternion(), new Quaternion(), new Quaternion()];

/** Poses an arm. Call after the person's movement has been applied and world matrices updated. */
export function reach(h: Hand, p: Pose) {
  if (p.weight <= 0) return;
  const w = Math.min(1, p.weight);
  saved[0].copy(h.upper.quaternion);
  saved[1].copy(h.fore.quaternion);
  saved[2].copy(h.hand.quaternion);

  // Where the wrist must be for the palm to land on `palm`.
  const wrist = v4.copy(h.palm).applyQuaternion(p.rotation).negate().add(p.palm);

  const shoulder = worldPos(h.upper, new Vector3());
  const toT = new Vector3().subVectors(wrist, shoulder);
  const d = Math.min(Math.max(toT.length(), 0.05), (h.lenA + h.lenB) * 0.999);
  const dir = toT.normalize();
  const cosA = (h.lenA * h.lenA + d * d - h.lenB * h.lenB) / (2 * h.lenA * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const bend = new Vector3().subVectors(p.pole, shoulder);
  bend.addScaledVector(dir, -bend.dot(dir));
  if (bend.lengthSq() < 1e-8) bend.set(0, -1, 0).addScaledVector(dir, -dir.y);
  bend.normalize();
  const elbow = shoulder.clone().addScaledVector(dir, cosA * h.lenA).addScaledVector(bend, sinA * h.lenA);

  turnBone(h.upper, worldPos(h.fore, new Vector3()).sub(shoulder), elbow.clone().sub(shoulder));
  const e = worldPos(h.fore, new Vector3());
  turnBone(h.fore, worldPos(h.hand, new Vector3()).sub(e), wrist.clone().sub(e));
  h.hand.parent!.getWorldQuaternion(q1);
  h.hand.quaternion.copy(q1.invert().multiply(p.rotation));

  if (w < 1) {
    h.upper.quaternion.slerpQuaternions(saved[0], h.upper.quaternion, w);
    h.fore.quaternion.slerpQuaternions(saved[1], h.fore.quaternion, w);
    h.hand.quaternion.slerpQuaternions(saved[2], h.hand.quaternion, w);
  }
  close(h, p.grip * w, p.shape);
  h.upper.updateMatrixWorld(true);
}

/** Closes the fingers by `k` (0–1) from their recorded pose towards `shape`. */
export function close(h: Hand, k: number, shape: Shape = FIST) {
  if (k <= 0) return;
  const sign = -h.s;
  const apply = (fg: Finger, bend: readonly number[], spread: number) =>
    fg.bones.forEach((b, i) => {
      q1.setFromAxisAngle(fg.axis[i], sign * bend[i] * spread);
      q2.copy(fg.rest[i]).multiply(q1);
      if (fg === h.thumb && i === 0 && shape.swing) q2.multiply(q3.setFromAxisAngle(h.thumbSwing, sign * shape.swing));
      b.quaternion.slerp(q2, k);
    });
  h.fingers.forEach((fg, i) => apply(fg, shape.fingers, 1 - i * 0.04));
  apply(h.thumb, shape.thumb, 1);
}

/**
 * Bends a chain of spine bones by `angle` radians towards `toward` (a world
 * direction, level), so a reach looks carried by the body. Negative leans away.
 */
export function lean(bones: Bone[], toward: Vector3, angle: number) {
  if (Math.abs(angle) < 1e-4) return;
  const per = angle / bones.length;
  for (const b of bones) {
    // Turning about up × toward tips the bone's top towards `toward`; carried into the bone's own space.
    b.getWorldQuaternion(q1);
    const ax = v1.set(0, 1, 0).cross(toward).applyQuaternion(q1.invert()).normalize();
    b.quaternion.multiply(q2.setFromAxisAngle(ax, per));
    b.updateMatrixWorld(true);
  }
}

export const findBone = find;
