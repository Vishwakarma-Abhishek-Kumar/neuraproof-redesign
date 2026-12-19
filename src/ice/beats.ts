/**
 * The ice cube's way down the page, worked out from the page itself. No
 * three.js here: plain numbers, so the page measures and plans without the 3D
 * code.
 *
 * The cube is the one from the film's drink. Six stops, each pinned to
 * something on the page (`data-ice` on the element):
 *
 *   glass    Our Story: it is lifted out of the drink, dripping red.
 *   break    Where Things Break: it falls onto the leader that breaks off
 *            short, lands on a corner, chips and cracks.
 *   making   What We're Making: it stands and turns, the crack catching light.
 *   phone    The Product: beside the phone, in its cool light.
 *   skyline  Where We Are: it settles on the skyline's hairline and melts.
 *   cheers   Say Hello: what is left of it drops into a fresh drink.
 *
 * Each stop holds while its element crosses a band of the screen; between
 * stops the cube waits in a lane at the side, turning slowly. The page's scroll
 * position is the cube's position, so it scrubs both ways. A few things play
 * in real time once their moment is passed (the chips flying off, the splash):
 * the frame only says when that moment is.
 *
 * World units are metres; the camera looks down -z from `cam.d`. A point on the
 * screen at depth z is where the page's pixel would be if the page stood that
 * far away (see `toWorld`).
 */

export type V3 = [number, number, number];
export type Q = [number, number, number, number];

/** Half the camera's 30° field of view, as a tangent. */
export const TAN = Math.tan((15 * Math.PI) / 180);
/** The cube's edge (metres). */
export const CUBE = 0.026;
/** The film's glass, foot to rim, and its drink's surface (see ride/world/pour: GLASS_PROFILE, LEVEL). */
export const GLASS_H = 0.205;
export const LEVEL = 0.176;
/** The corner the cube lands on (object space, unit cube): bottom, front, right. */
export const CHIP_CORNER: V3 = norm([1, -1, 1]);
/** How round its edges are to begin with (share of the half-edge). */
export const ROUND = 0.14;
/** How far below its centre a corner reaches when it stands on that corner (metres). */
const CORNER_DEPTH = (CUBE / 2) * (Math.sqrt(3) * (1 - ROUND) + ROUND);

export type View = { w: number; h: number; wide: boolean; lite: boolean };
/**
 * The view and the camera: `d` its distance, `cube` the cube's size on screen
 * at depth 0 (CSS px), `e` how far above the screen's centre the eye is. The eye
 * looks a little down on everything (so tops of things and the meltwater show)
 * while the page's plane (depth 0) still maps to the screen one to one: the
 * lens is shifted to match (see the engine's camera).
 */
export type Cam = View & { d: number; cube: number; e: number };

export function camFor(v: View): Cam {
  const cube = clamp(Math.min(v.w, v.h) * 0.19, 86, 184);
  const d = (CUBE * v.h) / (2 * TAN * cube);
  return { ...v, cube, d, e: d * 0.26 };
}

/** Metres per CSS pixel at depth z. */
export const kAt = (c: Cam, z: number) => (2 * (c.d - z) * TAN) / c.h;
/** The world point under screen point (sx, sy) at depth z. */
export function toWorld(c: Cam, sx: number, sy: number, z: number): V3 {
  const ndc = 1 - (2 * sy) / c.h;
  return [(sx - c.w / 2) * kAt(c, z), c.e + (ndc - c.e / (c.d * TAN)) * (c.d - z) * TAN, z];
}
/** The depth at which something `m` metres tall stands `px` CSS pixels tall. */
export const depthFor = (c: Cam, m: number, px: number) => c.d - (m * c.h) / (2 * TAN * px);

/** How tall the glass stands at each end (CSS px). */
// On phones the last glass is smaller and sits low: the full-width Say Hello button is right above it.
const glassPx = (c: Cam, last: boolean) => (last ? (c.wide ? 0.32 * c.h : Math.min(0.15 * c.h, 125)) : c.wide ? 0.42 * c.h : Math.min(0.27 * c.h, 220));
/** The glass's width over its height (rim 0.092 m, 0.205 m tall). */
const GLASS_W = 0.449;

type Spot = {
  name: string;
  /** The element, if not the one marked data-ice="name". */
  sel?: string;
  /** The band of the screen (top of the screen 0, bottom 1) the anchor crosses while the stop holds. */
  win: [number, number];
  /** The anchor's screen point, from its element's box. */
  at: (r: DOMRect, c: Cam) => [number, number];
};

export const SPOTS: Spot[] = [
  {
    // The glass stands to the right of the opening lines, centred on them (its foot half its height below
    // their middle); on a phone, at the side, on their baseline. The anchor is the glass's foot.
    name: "glass",
    win: [0.95, 0.42],
    at: (r, c) => {
      const px = glassPx(c, false);
      const half = (px * GLASS_W) / 2;
      if (!c.wide) return [c.w - half * 1.2, r.bottom + 0.02 * c.h];
      return [Math.min(r.right + (c.w - r.right) / 2, c.w - half * 1.25), r.top + r.height / 2 + px / 2];
    },
  },
  {
    // Just past the end of the dotted line, where it breaks off.
    name: "break",
    win: [0.8, 0.36],
    at: (r, c) => [r.left + 0.58 * r.width + 0.72 * c.cube, r.top + r.height / 2],
  },
  {
    name: "making",
    sel: "#making-title",
    win: [0.74, 0.28],
    at: (r, c) => (c.wide ? [0.83 * c.w, r.top + r.height / 2 + 0.05 * c.h] : [0.78 * c.w, r.top - 0.06 * c.h]),
  },
  {
    name: "phone",
    sel: "#the-product figure",
    win: [0.78, 0.24],
    at: (r, c) => (c.wide ? [r.right + (c.w - r.right) * 0.7, r.top + 0.42 * r.height] : [c.w - 0.62 * c.cube, r.top + 0.32 * r.height]),
  },
  {
    // On the hairline, in front of the short bottle near the right end (viewBox -4..636 by -4..174, line at 172).
    name: "skyline",
    win: [0.86, 0.3],
    at: (r) => [r.left + (581 / 640) * r.width, r.top + (176 / 178) * r.height],
  },
  {
    // Low on the last page, where its warm light is.
    name: "cheers",
    win: [0.98, 0.6],
    at: (r, c) => (c.wide ? [0.79 * c.w, r.top + 0.86 * r.height] : [0.78 * c.w, r.bottom - 0.02 * c.h]),
  },
];

/* ── Small maths ───────────────────────────────────────────────────── */

function clamp(x: number, a: number, b: number) {
  return x < a ? a : x > b ? b : x;
}
const sat = (x: number) => clamp(x, 0, 1);
const ease = (t: number) => {
  t = sat(t);
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - sat(t)) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

const qAxis = (ax: V3, a: number): Q => {
  const s = Math.sin(a / 2);
  return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)];
};
const qX = (a: number) => qAxis([1, 0, 0], a);
const qY = (a: number) => qAxis([0, 1, 0], a);
const qZ = (a: number) => qAxis([0, 0, 1], a);
/** a·b: b first, then a (as three.js). */
function qMul(a: Q, b: Q): Q {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [ax * bw + aw * bx + ay * bz - az * by, ay * bw + aw * by + az * bx - ax * bz, az * bw + aw * bz + ax * by - ay * bx, aw * bw - ax * bx - ay * by - az * bz];
}
function qSlerp(a: Q, b: Q, t: number): Q {
  let [bx, by, bz, bw] = b;
  let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
  if (cos < 0) {
    cos = -cos;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  let k0 = 1 - t;
  let k1 = t;
  if (cos < 0.9995) {
    const th = Math.acos(cos);
    const s = Math.sin(th);
    k0 = Math.sin((1 - t) * th) / s;
    k1 = Math.sin(t * th) / s;
  }
  const q: Q = [a[0] * k0 + bx * k1, a[1] * k0 + by * k1, a[2] * k0 + bz * k1, a[3] * k0 + bw * k1];
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
/** The rotation taking unit vector a onto unit vector b. */
function qFromTo(a: V3, b: V3): Q {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const q: Q = [c[0], c[1], c[2], 1 + d];
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

/** Piecewise-linear keys over the timeline. */
function keys(pts: [number, number][]) {
  return (t: number) => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [t1, v1] = pts[i];
      if (t <= t1) {
        const [t0, v0] = pts[i - 1];
        return lerp(v0, v1, (t - t0) / (t1 - t0));
      }
    }
    return pts[pts.length - 1][1];
  };
}

/* ── The timeline ──────────────────────────────────────────────────── */
// T runs 0..11: stop i holds over [2i, 2i+1], the lane carries it over [2i+1, 2i+2].

/** When it lands on the leader, and when it drops into the last drink. */
export const IMPACT = 2.2;
export const PLUNGE = 10.38;
/** When it leaves the first drink. */
export const LIFT = 0.3;

const FILM = keys([[0.5, 1], [1, 0.9], [2, 0.15], [IMPACT, 0.05], [3, 0]]);
const WET = keys([[0, 1], [1, 1], [2, 0.75], [3, 0.55], [4, 0.5], [5, 0.62], [7, 0.8], [8.2, 0.9], [9, 1]]);
const FROST = keys([[IMPACT, 0], [IMPACT + 0.05, 0.4], [5, 0.3], [7, 0.16], [8.6, 0]]);
const MELT = keys([[0, 0.05], [6, 0.05], [7, 0.1], [8.18, 0.1], [8.86, 0.84], [10, 0.86]]);
const CRACK = keys([[IMPACT, 0], [IMPACT + 0.35, 1]]);
const COOL = keys([[6.08, 0], [6.3, 1], [6.8, 1], [7, 0]]);
const PUDDLE = keys([[8.18, 0], [8.9, 1]]);

/** The cube flat on its bottom face, turned so the chipped corner faces us, a little right. */
const YAW_FLAT = -0.42;
const Q_GLASS = qMul(qY(0.55), qMul(qX(0.06), qZ(0.04)));
const Q_CORNER = qMul(qY(YAW_FLAT + 0.2), qFromTo(CHIP_CORNER, [0, -1, 0]));
const Q_FLAT = qY(YAW_FLAT);
const Q_MELT = qY(YAW_FLAT + Math.PI * 2 - 0.35);
const qTurn = (yaw: number, tilt: number) => qMul(qX(tilt), qY(yaw));

export type Frame = {
  /** The cube: centre (world), rotation, the floor it rests on (world y at its depth) or null. */
  p: V3;
  q: Q;
  floor: number | null;
  /** Lifted this far off the floor (metres): the knock as it settles. */
  hop: number;
  show: boolean;
  melt: number;
  chip: number;
  crack: number;
  film: number;
  wet: number;
  frost: number;
  cool: number;
  /** How hard it drips (0..1) while in the air, and whether the drips are the red drink. */
  drip: number;
  red: boolean;
  /** The glass (its foot, world) and which one: the film's drink, or the last one. */
  glass: V3 | null;
  last: boolean;
  /** Ripples in the drink from the cube coming out (0..1, follows the scroll). */
  stir: number;
  /** Where it landed on the leader (world), once it has. */
  impact: V3 | null;
  /** The drink's surface where it plunged in (world), once it has. */
  plunge: V3 | null;
  /** Meltwater on the hairline. */
  puddle: { at: V3; size: number } | null;
  /** The timeline position, for the events that play in real time. */
  t: number;
  /** Reduced motion: nothing plays out; every moment is shown settled. */
  still: boolean;
};

export type Track = ReturnType<typeof createTrack>;

/**
 * Follows the anchors. `frame` reads their boxes (live, so pinned or animated
 * elements are followed exactly) and returns where everything is now, or null
 * if an anchor is missing.
 */
export function createTrack() {
  let els: (Element | null)[] = [];
  const find = () => {
    els = SPOTS.map((s) => document.querySelector(s.sel ?? `[data-ice="${s.name}"]`));
  };
  find();

  /** The anchors' screen points, or null if one is missing. */
  function anchors(c: Cam) {
    if (els.some((e) => !e || !e.isConnected)) find();
    const out: [number, number][] = [];
    for (let i = 0; i < SPOTS.length; i++) {
      const r = els[i]?.getBoundingClientRect();
      if (!r || (r.width === 0 && r.height === 0)) return null;
      out.push(SPOTS[i].at(r, c));
    }
    return out;
  }

  /** Where on the timeline scroll position `s` is, given the anchors' screen points now. */
  function timeline(s: number, a: [number, number][], c: Cam) {
    const n = SPOTS.length;
    const sin = a.map((p, i) => s + p[1] - SPOTS[i].win[0] * c.h);
    const sout = a.map((p, i) => s + p[1] - SPOTS[i].win[1] * c.h);
    // Stops close together (on a phone) share the space between them: each keeps a little hold and a little lane.
    const gap = 0.12 * c.h;
    const hold = 0.16 * c.h;
    for (let i = 0; i < n - 1; i++) {
      if (sin[i + 1] - sout[i] < gap) {
        const mid = (sout[i] + sin[i + 1]) / 2;
        sout[i] = Math.max(mid - gap / 2, sin[i] + hold);
        sin[i + 1] = sout[i] + gap;
        sout[i + 1] = Math.max(sout[i + 1], sin[i + 1] + hold);
      }
    }
    if (s <= sin[0]) return 0;
    for (let i = 0; i < n; i++) {
      if (s < sout[i]) return 2 * i + (s - sin[i]) / (sout[i] - sin[i]);
      if (i < n - 1 && s < sin[i + 1]) return 2 * i + 1 + (s - sout[i]) / (sin[i + 1] - sout[i]);
    }
    return 2 * n - 1;
  }

  /**
   * The lane: where the cube waits between stops, on the free side of the page.
   * It drifts and turns with the scroll (the lanes are long), and breathes a little by itself.
   */
  let px = 0;
  function lane(_T: number, c: Cam, time: number): V3 {
    const x = c.wide ? c.w * (0.87 + 0.014 * Math.sin(px * 0.0013)) : c.w - 0.6 * c.cube;
    const y = c.h * (c.wide ? 0.44 + 0.05 * Math.sin(px * 0.0017 + 1) : 0.4 + 0.035 * Math.sin(px * 0.0017));
    return add3(toWorld(c, x, y, 0), [0, 0.0012 * Math.sin(time * 1.1), 0]);
  }
  const laneQ = (_T: number, time: number) =>
    qMul(qX(0.22 + 0.1 * Math.sin(px * 0.0009)), qMul(qY(0.85 + px * 0.0011 + 0.12 * Math.sin(time * 0.37)), qZ(0.06 * Math.sin(time * 0.53) + 0.08 * Math.sin(px * 0.0007))));

  /** Reduced motion: one still per stop, at these points of its hold; nothing in between. */
  const STILL = [0.5, 0.6, 0.5, 0.5, 0.7, 0.9];

  function frame(scroll: number, c: Cam, time: number, reduce: boolean): Frame | null {
    const a = anchors(c);
    if (!a) return null;
    px = reduce ? 0 : scroll;
    let T = timeline(scroll, a, c);
    let show = true;
    if (reduce) {
      time = 0;
      const b = clamp(Math.round((T - 0.5) / 2), 0, SPOTS.length - 1);
      show = T - 2 * b < 1 || b === SPOTS.length - 1;
      T = 2 * b + STILL[b];
    }
    const b = Math.min(Math.floor(T / 2), SPOTS.length - 1);
    const h = T - 2 * b;

    let p: V3;
    let q: Q;
    let floor: number | null = null;
    let hop = 0;
    let stir = 0;
    let drip = 0;

    if (h > 1) {
      // In the lane, between stops.
      p = lane(T, c, time);
      q = laneQ(T, time);
      drip = T < 3 ? lerp(1, 0.35, h - 1) : T > 9 ? 0.7 : 0;
    } else {
      switch (b) {
        case 0: {
          // Floating in the film's drink, lifted out (dripping), then off to the lane.
          const G = toWorld(c, a[0][0], a[0][1], depthFor(c, GLASS_H, glassPx(c, false)));
          // It floats a little proud of the drink (held up by the glass's curve), so it reads.
          const dock = add3(G, [0, LEVEL - 0.0065 + 0.0005 * Math.sin(time * 1.3), 0]);
          const above = add3(G, [0, GLASS_H + 0.032, 0]);
          const lift = ease((h - 0.16) / 0.4);
          if (h < 0.56) {
            p = mix3(dock, above, lift);
            q = qMul(qZ(0.1 * Math.sin(Math.PI * lift)), qMul(Q_GLASS, qY(0.04 * Math.sin(time * 0.4))));
            stir = lift > 0 && lift < 0.6 ? Math.sin((Math.PI * lift) / 0.6) : 0;
            drip = lift > 0.42 ? 1 : 0;
          } else {
            const e = ease((h - 0.56) / 0.44);
            const L = lane(T, c, time);
            p = mix3(above, L, e);
            p[1] += Math.sin(Math.PI * e) * 0.25 * Math.abs(L[0] - above[0]);
            q = qSlerp(Q_GLASS, laneQ(T, time), e);
            drip = 1;
          }
          break;
        }
        case 1: {
          // It drops onto the leader, lands on its corner, chips, rocks over onto a face and lies there.
          const L = toWorld(c, a[1][0], a[1][1], 0);
          floor = L[1];
          if (h < 0.2) {
            const e = h / 0.2;
            const from = lane(2, c, time);
            p = [lerp(from[0], L[0], ease(e)), lerp(from[1], L[1] + CORNER_DEPTH, e * e), 0];
            q = qSlerp(laneQ(2, time), Q_CORNER, ease(e));
            drip = 0.35 * (1 - e);
          } else if (h < 0.78) {
            const e = sat((h - 0.2) / 0.14);
            p = [L[0], L[1], 0];
            // Tipping over speeds up as it goes, then settles with a small knock.
            q = qSlerp(Q_CORNER, Q_FLAT, e * e);
            if (e >= 1) hop = 0.0014 * Math.sin(Math.PI * sat((h - 0.34) / 0.05));
          } else {
            const e = ease((h - 0.78) / 0.22);
            const Ln = lane(T, c, time);
            p = mix3([L[0], L[1], 0], Ln, e);
            q = qSlerp(Q_FLAT, laneQ(T, time), e);
            if (e > 0.5) floor = null;
          }
          break;
        }
        case 2:
        case 3: {
          // Making: it stands and turns. The product: the same, beside the phone, in its light.
          const M = toWorld(c, a[b][0], a[b][1], 0);
          M[1] += 0.0008 * Math.sin(time * 0.9);
          const turn = b === 2 ? qTurn(YAW_FLAT + 2.6 * h, 0.17) : qTurn(YAW_FLAT + 2.6 + 1.2 * h, 0.12);
          const arrive = b === 2 ? 0.25 : 0.2;
          const leave = b === 2 ? 0.75 : 0.8;
          if (h < arrive) {
            const e = ease(h / arrive);
            p = mix3(lane(T, c, time), M, e);
            q = qSlerp(laneQ(T, time), turn, e);
          } else if (h > leave) {
            const e = ease((h - leave) / (1 - leave));
            p = mix3(M, lane(T, c, time), e);
            q = qSlerp(turn, laneQ(T, time), e);
          } else {
            p = M;
            q = turn;
          }
          break;
        }
        case 4: {
          // It comes down onto the hairline and melts there; the sliver left lifts off.
          const S = toWorld(c, a[4][0], a[4][1], 0);
          floor = S[1];
          if (h < 0.18) {
            const e = h / 0.18;
            p = mix3(lane(T, c, time), [S[0], S[1] + 0.004, 0], easeOut(e));
            q = qSlerp(laneQ(T, time), Q_MELT, ease(e));
          } else if (h < 0.86) {
            p = [S[0], S[1], 0];
            q = Q_MELT;
          } else {
            const e = ease((h - 0.86) / 0.14);
            p = mix3([S[0], S[1], 0], lane(T, c, time), e);
            q = qSlerp(Q_MELT, laneQ(T, time), e);
            if (e > 0.4) floor = null;
            drip = e;
          }
          break;
        }
        default: {
          // Over the last glass, and in: it plunges, bobs back up and floats.
          const G = toWorld(c, a[5][0], a[5][1], depthFor(c, GLASS_H, glassPx(c, true)));
          const dockY = G[1] + LEVEL - 0.0055;
          const above: V3 = [G[0], G[1] + GLASS_H + 0.07, G[2]];
          const rest = qMul(qX(0.05), qY(YAW_FLAT + 1.3 + 0.05 * Math.sin(time * 0.4)));
          if (h < 0.22) {
            const e = ease(h / 0.22);
            p = mix3(lane(T, c, time), above, e);
            q = qSlerp(laneQ(T, time), qMul(qZ(0.5), rest), e);
            drip = 1 - e;
          } else if (h < PLUNGE - 10) {
            const e = (h - 0.22) / (PLUNGE - 10 - 0.22);
            p = [G[0], lerp(above[1], dockY - 0.006, e * e), G[2]];
            q = qSlerp(qMul(qZ(0.5), rest), rest, e);
          } else {
            const e = sat((h - (PLUNGE - 10)) / 0.3);
            const bob = -0.006 * Math.exp(-4 * e) * Math.cos(e * 9) + 0.0005 * Math.sin(time * 1.3);
            p = [G[0], dockY + bob, G[2]];
            q = rest;
          }
        }
      }
    }

    const melt = MELT(T);
    const atSky = toWorld(c, a[4][0], a[4][1], 0);
    const landed = toWorld(c, a[1][0], a[1][1], 0);
    const lastGlass = toWorld(c, a[5][0], a[5][1], depthFor(c, GLASS_H, glassPx(c, true)));
    return {
      p,
      q,
      floor,
      hop,
      show,
      melt,
      chip: T >= IMPACT ? 1 : 0,
      crack: CRACK(T),
      film: FILM(T),
      wet: WET(T),
      frost: FROST(T),
      cool: COOL(T),
      drip: reduce ? 0 : drip,
      red: FILM(T) > 0.35,
      glass: T < 5 ? toWorld(c, a[0][0], a[0][1], depthFor(c, GLASS_H, glassPx(c, false))) : lastGlass,
      last: T >= 5,
      stir,
      impact: T >= IMPACT ? landed : null,
      plunge: T >= PLUNGE ? [lastGlass[0], lastGlass[1] + LEVEL, lastGlass[2]] : null,
      puddle: T >= 8.18 ? { at: atSky, size: PUDDLE(T) } : null,
      t: T,
      still: reduce,
    };
  }

  return { frame, find };
}
