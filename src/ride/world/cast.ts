/**
 * The people of The Night Shelf: six real, rigged people (Microsoft Rocketbox,
 * MIT) moving with recorded motion: sitting at the bar, talking, laughing,
 * holding a drink. Built by scripts/people.mjs into public/people, and loaded
 * while the film is still out on the street, so the first frame never waits.
 *
 * Staged the way films stage extras: the guest is seen from behind and beside,
 * the bartender works the back bar with his back to the room until the night's
 * one bottle is found, and the crowd stands in twos and threes, facing each
 * other, at the high tables. Close shots land on hands and shoulders.
 */
import {
  AnimationMixer,
  CanvasTexture,
  Frustum,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Sphere,
  Vector3,
  type AnimationAction,
  type AnimationClip,
  type Bone,
  type Camera,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  type SkinnedMesh,
  type Texture,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BARTENDER, GUEST, STOOLS_Z } from "../layout";
import { findBone, makeHand, type Hand } from "./ik";

type Who = "guest" | "friend" | "bartender" | "crowd-a" | "crowd-b" | "crowd-c";
type Spot = {
  who: Who;
  /** The recorded movement they repeat. */
  move: string;
  x: number;
  z: number;
  /** Facing, radians about y. 0 faces +z (towards the door). */
  ry: number;
  seated?: boolean;
  /** Left out of the phone build. */
  full?: boolean;
  /** The guest and the bartender: their hands hold things, so they are posed in code too. */
  role?: "guest" | "bartender";
};

const SEAT = 0.75; // top of a bar stool

/** Two or three people at a table, turned to each other. */
function group(x: number, z: number, people: [Who, string, number][], full = false): Spot[] {
  return people.map(([who, move, a], i) => ({
    who,
    move,
    x: x + Math.sin(a) * 0.52,
    z: z + Math.cos(a) * 0.52,
    ry: a + Math.PI + (i % 2 ? 0.12 : -0.1),
    full: full || i > 1,
  }));
}

const SPOTS: Spot[] = [
  { who: "guest", move: "f-sit", x: GUEST.x, z: GUEST.z, ry: Math.PI, seated: true, role: "guest" },
  { who: "bartender", move: "m-stand", x: BARTENDER.x, z: BARTENDER.z, ry: Math.PI, role: "bartender" },
  { who: "friend", move: "m-sit-think", x: -0.8, z: STOOLS_Z, ry: Math.PI - 0.3, seated: true },
  // At the bar, further along
  { who: "crowd-c", move: "f-sit-breathe", x: -3.2, z: STOOLS_Z, ry: Math.PI + 0.1, seated: true },
  { who: "crowd-b", move: "m-sit", x: 3.1, z: STOOLS_Z, ry: Math.PI - 0.15, seated: true, full: true },
  // Around the high tables (room.ts), in groups
  ...group(-3, 2.9, [["crowd-a", "f-talk", 0.9], ["crowd-b", "m-laugh", 0.9 + Math.PI * 0.9], ["crowd-c", "f-drink", 0.9 + Math.PI * 1.45]]),
  ...group(3.1, 3.2, [["friend", "m-drink", -1.2], ["crowd-c", "f-talk", -1.2 + Math.PI]]),
  ...group(-2.3, 0.6, [["crowd-a", "f-drink", 1.6], ["bartender", "m-talk", 1.6 + Math.PI]], true),
  ...group(2.6, 0.7, [["crowd-c", "f-talk", -1.6], ["crowd-b", "m-stand", -1.6 + Math.PI]], true),
  ...group(-3.2, 6.1, [["friend", "m-talk", 0.4], ["crowd-a", "f-drink", 0.4 + Math.PI]], true),
];

export type Person = {
  spot: Spot;
  /** Placed and turned in the room; the model sits inside it. */
  root: Group;
  model: Object3D;
  mixer: AnimationMixer;
  action: AnimationAction;
  head: Bone;
  spine: Bone[];
  hands: { L: Hand; R: Hand } | null;
  /** The head's forward direction, in the head bone's space (measured once). */
  headForward: Vector3;
  /** The soft shadow on the floor under them. */
  shadow: Mesh;
};

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(0,0,0,0.62)");
  r.addColorStop(0.45, "rgba(0,0,0,0.32)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Warm the skin and clothes a touch at the edges, as the room's light wraps them. */
function finish(m: Material) {
  const s = m as MeshStandardMaterial;
  if (!s.isMeshStandardMaterial) return;
  s.envMapIntensity = 0.6;
  s.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `outgoingLight += vec3(1.0, 0.55, 0.28) * 0.05 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       #include <opaque_fragment>`,
    );
  };
  s.customProgramCacheKey = () => "np-person";
}

const skinnedIn = (root: Object3D) => {
  const list: SkinnedMesh[] = [];
  root.traverse((o) => (o as SkinnedMesh).isSkinnedMesh && list.push(o as SkinnedMesh));
  return list;
};

/**
 * The files keep each person in up to eighteen pieces, but only two or three
 * materials: joined by material they draw in two or three calls instead.
 * Only pieces that share a skeleton, a parent and a bind pose are joined.
 */
function joinByMaterial(model: Object3D) {
  const groups = new Map<string, SkinnedMesh[]>();
  for (const m of skinnedIn(model)) {
    if (Array.isArray(m.material) || Object.keys(m.geometry.morphAttributes).length || !m.geometry.index) continue;
    const key = [m.material.uuid, m.skeleton.uuid, m.parent?.uuid, m.matrix.elements.join(), m.bindMatrix.elements.join(), Object.keys(m.geometry.attributes).sort().join()].join("|");
    const list = groups.get(key);
    if (list) list.push(m);
    else groups.set(key, [m]);
  }
  for (const [first, ...rest] of groups.values()) {
    if (!rest.length) continue;
    const joined = mergeGeometries([first, ...rest].map((m) => m.geometry));
    if (!joined) continue;
    [first, ...rest].forEach((m) => m.geometry.dispose());
    first.geometry = joined;
    rest.forEach((m) => m.removeFromParent());
  }
}

/**
 * Copying a person gives each of their pieces its own copy of the skeleton:
 * one skeleton for all of them, so its bones are worked out and sent to the
 * graphics card once a frame, not once a piece.
 */
function shareSkeleton(model: Object3D) {
  const [first, ...rest] = skinnedIn(model);
  if (!first) return;
  const shared = first.skeleton;
  for (const m of rest) {
    const sk = m.skeleton;
    const same = sk.bones.length === shared.bones.length && sk.bones.every((b, i) => b === shared.bones[i] && sk.boneInverses[i].equals(shared.boneInverses[i]));
    if (!same) continue;
    sk.dispose();
    m.bind(shared, m.bindMatrix);
  }
}

export async function loadCast({ lite }: { lite: boolean }) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = `${import.meta.env.BASE_URL}people/`;
  const ids: Who[] = ["guest", "friend", "bartender", "crowd-a", "crowd-b", "crowd-c"];
  const [moves, ...models] = await Promise.all([
    loader.loadAsync(`${base}moves.glb`),
    ...ids.map((id) => loader.loadAsync(`${base}${id}${lite ? "-lite" : ""}.glb`)),
  ]);
  const byId = new Map<Who, GLTF>(ids.map((id, i) => [id, models[i]]));
  const clips = new Map<string, AnimationClip>(moves.animations.map((a) => [a.name, a]));
  const textures = new Set<Texture>();
  models.forEach((g) => joinByMaterial(g.scene));
  models.forEach((g) =>
    g.scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => {
        finish(mat);
        const s = mat as MeshStandardMaterial;
        [s.map, s.normalMap].forEach((t) => t && textures.add(t));
      });
    }),
  );

  const group = new Group();
  const shadowMat = new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
  const shadowGeo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const people: Person[] = [];
  const spots = SPOTS.filter((s) => !lite || !s.full);
  spots.forEach((spot, k) => {
    const src = byId.get(spot.who)!;
    const model = cloneSkinned(src.scene);
    shareSkeleton(model);
    model.traverse((o) => {
      if ((o as Mesh).isMesh) o.frustumCulled = false;
    });
    // The model's rest pose, before any movement: grips bend fingers from here.
    const bind = new Map<Object3D, Quaternion>();
    model.traverse((o) => bind.set(o, o.quaternion.clone()));

    const root = new Group();
    root.add(model);
    root.position.set(spot.x, 0, spot.z);
    root.rotation.y = spot.ry;
    group.add(root);
    // A soft contact shadow: under the feet, or under the stool.
    const sh = new Mesh(shadowGeo, shadowMat);
    sh.scale.setScalar(spot.seated ? 0.62 : 0.78);
    sh.position.set(spot.x, 0.004, spot.z + (spot.seated ? 0 : 0.02));
    sh.renderOrder = 1;
    group.add(sh);

    const mixer = new AnimationMixer(model);
    const clip = clips.get(spot.move);
    if (!clip) throw new Error(`No movement "${spot.move}"`);
    const action = mixer.clipAction(clip);
    action.play();
    // Everyone starts at a different moment of their movement.
    mixer.setTime((k * 3.7) % 9);
    root.updateMatrixWorld(true);

    const head = findBone(model, "Bip01_Head");
    const spine = ["Bip01_Spine", "Bip01_Spine1", "Bip01_Spine2"].map((n) => findBone(model, n));
    const hands = spot.role ? { L: makeHand(model, "L", bind), R: makeHand(model, "R", bind) } : null;
    // Which way the head looks, in its own space: the way the body faces.
    const fwd = new Vector3(Math.sin(spot.ry), 0, Math.cos(spot.ry));
    const headForward = fwd.applyQuaternion(head.getWorldQuaternion(new Quaternion()).invert()).normalize();
    people.push({ spot, root, model, mixer, action, head, spine, hands, headForward, shadow: sh });
  });

  // Seated movements were recorded on a dining chair; sit everyone on a bar stool instead.
  const pelvis = new Vector3();
  for (const p of people) {
    if (!p.spot.seated) continue;
    p.root.updateMatrixWorld(true);
    findBone(p.model, "Bip01_Pelvis").getWorldPosition(pelvis);
    p.model.position.y = SEAT + 0.1 - pelvis.y;
  }

  const guest = people.find((p) => p.spot.role === "guest")!;
  const bartender = people.find((p) => p.spot.role === "bartender")!;
  return { group, people, guest, bartender, textures: [...textures] };
}

export type Cast = Awaited<ReturnType<typeof loadCast>>;

const headAt = new Vector3();
const view = new Frustum();
const viewProj = new Matrix4();
const body = new Sphere(new Vector3(), 1.15);

/**
 * Moves everyone on by `dt` seconds of their recorded movement. Anyone the
 * camera is about to pass through steps out of shot.
 */
export function moveCast(cast: Cast, dt: number, camera: Camera) {
  view.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const p of cast.people) {
    p.mixer.update(dt);
    p.root.updateMatrixWorld(true);
    p.head.getWorldPosition(headAt);
    // Out of shot, nobody is drawn (a reaching arm stays inside this sphere).
    body.center.set(p.root.position.x, p.spot.seated ? 0.85 : 0.95, p.root.position.z);
    p.root.visible = headAt.distanceTo(camera.position) > 0.32 && view.intersectsSphere(body);
  }
}

const q1 = new Quaternion();
const q2 = new Quaternion();
const q3 = new Quaternion();
const v1 = new Vector3();
const v2 = new Vector3();

/** Turns a person's head (by `weight`, at most `limit` radians) to look at `target`. */
export function look(p: Person, target: Vector3, weight: number, limit = 0.9) {
  if (weight <= 0) return;
  p.head.getWorldQuaternion(q2);
  const now = v1.copy(p.headForward).applyQuaternion(q2);
  const want = v2.copy(target).sub(p.head.getWorldPosition(headAt)).normalize();
  const angle = now.angleTo(want);
  if (angle < 1e-4) return;
  q1.setFromUnitVectors(now, want);
  const k = (Math.min(angle, limit) / angle) * weight;
  q1.slerp(q3.identity(), 1 - k);
  p.head.parent!.getWorldQuaternion(q3);
  p.head.quaternion.copy(q3.invert().multiply(q1).multiply(q2));
  p.head.updateMatrixWorld(true);
}
