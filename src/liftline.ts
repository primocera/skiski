// The gondola, as plain numbers (no three.js): the cable's loop, up one side, round the wheel at the top,
// down the other side and round the wheel at the bottom, and how it runs. A cabin waits in the station when you
// are near; with you in it the whole line runs faster, and slows down into the station at the other end.
import { TOWN_S0, baseHeight } from './terrain';
import { LIFT_BASE, LIFT_TOP, LIFT_X, seeded } from './course';

/** How far out from the middle the two cables hang, and the cable's height at a tower. */
export const LIFT_R = 2.1, CABLE_UP = 8.8;
/** A cabin: its floor this far under the cable, half its width and half its length. */
export const CABIN = { floor: 2.3, hw: 0.6, hl: 0.8 };
export const LIFT = {
  IDLE: 2.4,    // m/s with nobody in it
  DOCK: 5,      // bringing the next cabin in when you are near
  CALL: 11,     // ...and when you have asked for it
  CRUISE: 28,   // with you in it
  FAST: 70,     // ...holding to go faster
  ACC: 9, SLOW: 12,
};
export type Station = 'base' | 'top';

/** Where the towers stand (distance down the hill), from just above the town to below the top station. */
export function liftTowers(): number[] {
  const out: number[] = [];
  for (let s = TOWN_S0 - 20; s >= 0; s -= 72) out.push(s);
  out.push(4); // one more near the top, so the cabins clear the snow on the way in
  return out;
}

export interface At { x: number; y: number; z: number; yaw: number }
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The points of one side, bottom to top (y is the cable's). */
const PTS = [
  { z: -LIFT_BASE.s, y: baseHeight(LIFT_X, -LIFT_BASE.s) + LIFT_BASE.wheel },
  ...liftTowers().map((s) => ({ z: -s, y: baseHeight(LIFT_X, -s) + CABLE_UP })),
  { z: -LIFT_TOP.s, y: baseHeight(LIFT_X, -LIFT_TOP.s) + LIFT_TOP.wheel },
];
const LEN = PTS.reduce<number[]>((l, p, i) => (i ? [...l, l[i - 1] + Math.hypot(p.z - PTS[i - 1].z, p.y - PTS[i - 1].y)] : [0]), []);
const UP = LEN[LEN.length - 1], ARC = Math.PI * LIFT_R;
/** Once round; the cabins hang evenly along it. */
export const LOOP = 2 * (UP + ARC);
export const CABINS = Math.round(LOOP / 30), GAP = LOOP / CABINS;
/** Where you get on and off, measured along the loop: on the side of the lane, before the wheel at the bottom, after it at the top. */
export const STOP: Record<Station, number> = { base: LOOP - ARC, top: UP + ARC };
/** The same for every cabin: its colour and how it sways. */
export const PAINT = (() => { const rnd = seeded(808); return Array.from({ length: CABINS }, () => Math.floor(rnd(0, 5))); })();

export const cablePoints = (side: -1 | 1) => PTS.map((p) => [LIFT_X + side * LIFT_R, p.y, p.z] as const);

/** The point `d` metres along the loop (from the bottom, going up first), and the way it travels there (as a rider's yaw). */
export function onCable(d: number, out: At): At {
  d = mod(d, LOOP);
  const arcAt = d < UP ? 0 : d < UP + ARC ? 1 : d < 2 * UP + ARC ? 2 : 3;
  if (arcAt === 1 || arcAt === 3) {
    const a = (d - (arcAt === 1 ? UP : 2 * UP + ARC)) / LIFT_R, e = arcAt === 1 ? PTS[PTS.length - 1] : PTS[0], k = arcAt === 1 ? 1 : -1;
    out.x = LIFT_X - k * LIFT_R * Math.cos(a); out.z = e.z + k * LIFT_R * Math.sin(a); out.y = e.y;
    out.yaw = Math.atan2(k * Math.sin(a), -k * Math.cos(a));
    return out;
  }
  const q = arcAt === 0 ? d : 2 * UP + ARC - d;
  let lo = 1, hi = LEN.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (LEN[m] < q) lo = m + 1; else hi = m; }
  const a = PTS[lo - 1], b = PTS[lo], t = (q - LEN[lo - 1]) / (LEN[lo] - LEN[lo - 1]);
  out.x = LIFT_X + (arcAt === 0 ? -LIFT_R : LIFT_R);
  out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t;
  out.yaw = arcAt === 0 ? Math.PI : 0;
  return out;
}

/** How the line runs. */
export class LiftDrive {
  phase = 0;
  speed = LIFT.IDLE;
  /** The cabin you are in, how far it still has to go, and where to. */
  ride: { cabin: number; left: number; to: Station } | null = null;

  /** Where cabin k hangs. */
  at(k: number, out: At): At { return onCable(k * GAP + this.phase, out); }

  /** Metres until the next cabin is at the station (0 = one is waiting there). */
  wait(st: Station): number {
    const left = mod(STOP[st] - this.phase, GAP);
    return left > GAP - 0.02 || left < 0.02 ? 0 : left;
  }

  /** Get into the cabin waiting at `from` (only when one is). */
  board(from: Station): number {
    const cabin = mod(Math.round((STOP[from] - this.phase) / GAP), CABINS);
    const to: Station = from === 'base' ? 'top' : 'base';
    this.ride = { cabin, to, left: mod(STOP[to] - STOP[from], LOOP) };
    this.speed = 0;
    return cabin;
  }

  /** Run on: `near` is the station you stand at, if any, `call` that you asked to get on. True when your cabin has arrived. */
  step(dt: number, near: Station | null, call: boolean, fast: boolean): boolean {
    const r = this.ride;
    let left = Infinity, top = LIFT.IDLE;
    if (r) { left = r.left; top = fast ? LIFT.FAST : LIFT.CRUISE; }
    else if (near) { left = this.wait(near); top = call ? LIFT.CALL : LIFT.DOCK; }
    const want = left <= 0 ? 0 : Math.min(top, Math.sqrt(2 * LIFT.SLOW * 0.7 * left) + 0.2);
    this.speed += Math.max(-LIFT.SLOW * 2 * dt, Math.min(LIFT.ACC * dt, want - this.speed));
    const d = Math.min(left, this.speed * dt);
    this.phase = mod(this.phase + d, LOOP);
    if (!r) return false;
    r.left -= d;
    if (r.left > 1e-6) return false;
    this.ride = null; this.speed = 0;
    return true;
  }
}
