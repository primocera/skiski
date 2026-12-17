// The skier's physics: plain numbers, no three.js, so it can be tested and tuned on its own.
// An arcade model: on the snow you move along it at a speed; off a lip you fly; landing projects
// your velocity back onto the slope.
import { TOWN_S0, WORLD_X, type Ground } from './terrain';

export const TUNE = {
  G: 13.2,          // gravity, a little stronger than real for snappier airs
  DRAG: 0.0085,     // air drag: top speed about 23 m/s on a 20 degree slope
  FRICTION: 0.35,   // snow friction, m/s²
  TURN: 1.7,        // turn rate at full steer, rad/s (less at high speed)
  CARVE_LOSS: 0.06, // speed lost while turning
  BRAKE: 10,        // deceleration of a full sideways stop, m/s²
  JUMP: 5.2,        // jump push off the snow, m/s
  JUMP_MAX: 7.8,    // ...with the jump fully loaded (hold, then let go)
  EDGE: WORLD_X - 4, // the edge of the world
  WALK: 3.8,        // walking pace on the flat, m/s
  RUN: 6.2,         // a run, dragging far, m/s
  DEEP: 0.6,        // pace kept wading through deep snow off the groomed park
};

export interface Rider {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number; // used in the air
  v: number;          // speed along the snow
  yaw: number;        // heading: 0 = straight down the hill, positive = to the right (+x)
  yawRate: number;
  brake: number;      // 0..1, smoothed
  air: boolean;
  airTime: number;
  groundTime: number;
}

export interface RiderInput { steer: number; brake: number; jump: boolean; charge?: number }

export interface StepEvents {
  takeoff: boolean;
  land: number; // impact speed into the snow, 0 = none
  hit: number;  // speed into a tree or rock, 0 = none
  revert?: boolean; // stopped facing up a slope and slid back the other way (now riding switch)
}

/** A solid thing on the snow: a circle at (x, z) with radius r, from its base up to y = top. */
export interface Post { x: number; z: number; r: number; top: number }

export function newRider(g: Ground, x = 0, z = -6): Rider {
  return { x, y: g.height(x, z), z, vx: 0, vy: 0, vz: 0, v: 4, yaw: 0, yawRate: 0, brake: 0, air: false, airTime: 0, groundTime: 0 };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** An angle brought back into -pi..pi. */
export const wrap = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

/** Slope under the skier along the heading, measured behind the feet (the snow you are on). */
export function pitchBehind(r: Rider, g: Ground): number {
  const d = 0.6, fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  return Math.atan2(g.height(r.x, r.z) - g.height(r.x - fx * d, r.z - fz * d), d);
}

export function stepRider(r: Rider, inp: RiderInput, g: Ground, h: number, ev: StepEvents): void {
  const T = TUNE;
  if (!r.air) {
    r.groundTime += h;
    const target = clamp(inp.steer, -1, 1) * T.TURN * clamp(16 / Math.max(r.v, 1), 0.55, 1.4);
    r.yawRate += (target - r.yawRate) * Math.min(1, 8 * h);
    r.yaw = wrap(r.yaw + r.yawRate * h);
    r.brake += (clamp(inp.brake, 0, 1) - r.brake) * Math.min(1, 10 * h);

    const p0 = pitchBehind(r, g);
    const acc = -T.G * Math.sin(p0) - T.DRAG * r.v * r.v - T.FRICTION - T.BRAKE * r.brake - Math.abs(r.yawRate) * r.v * T.CARVE_LOSS;
    r.v = Math.max(0, r.v + acc * h);
    // run out of speed facing up a slope (a pipe wall, a ridge): slide back down the other way round
    if (r.v <= 0 && p0 > 0.12) { r.yaw = wrap(r.yaw + Math.PI); r.yawRate = 0; r.v = 0.3; ev.revert = true; }

    if (inp.jump) {
      const n = g.normal(r.x, r.z);
      const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
      const push = T.JUMP + (T.JUMP_MAX - T.JUMP) * clamp(inp.charge ?? 0, 0, 1);
      r.vx = fx * r.v * Math.cos(p0) + n[0] * push;
      r.vy = r.v * Math.sin(p0) + n[1] * push;
      r.vz = fz * r.v * Math.cos(p0) + n[2] * push;
      r.air = true; r.airTime = 0; ev.takeoff = true;
      return;
    }

    const ds = r.v * h;
    const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
    const oy = r.y;
    r.x += fx * ds * Math.cos(p0);
    r.z += fz * ds * Math.cos(p0);
    if (Math.abs(r.x) > T.EDGE) { r.x = Math.sign(r.x) * T.EDGE; r.v *= 0.98; }
    const p1 = pitchBehind(r, g);
    // The snow drops away faster than gravity can hold you on it: you fly.
    if (r.v > 3 && ds > 0 && (p0 - p1) / ds > (T.G * Math.cos(p0)) / (r.v * r.v) + 0.02) {
      r.vx = fx * r.v * Math.cos(p0); r.vy = r.v * Math.sin(p0); r.vz = fz * r.v * Math.cos(p0);
      r.y = oy + r.vy * h;
      r.air = true; r.airTime = 0; ev.takeoff = true;
    } else {
      r.y = g.height(r.x, r.z);
    }
    return;
  }

  r.airTime += h;
  const sp = Math.hypot(r.vx, r.vy, r.vz);
  const d = 1 - T.DRAG * 0.5 * sp * h;
  r.vx *= d; r.vy *= d; r.vz *= d;
  r.vy -= T.G * h;
  r.x += r.vx * h; r.y += r.vy * h; r.z += r.vz * h;
  if (Math.abs(r.x) > T.EDGE + 2) { r.x = Math.sign(r.x) * (T.EDGE + 2); r.vx = 0; }
  const gy = g.height(r.x, r.z);
  if (r.airTime > 0.06 && r.y <= gy) {
    const n = g.normal(r.x, r.z);
    const vn = r.vx * n[0] + r.vy * n[1] + r.vz * n[2];
    const impact = Math.max(0, -vn);
    const tx = r.vx - n[0] * vn, ty = r.vy - n[1] * vn, tz = r.vz - n[2] * vn;
    r.v = Math.hypot(tx, ty, tz) * (1 - Math.min(0.25, impact * 0.012));
    if (Math.hypot(tx, tz) > 0.3) r.yaw = Math.atan2(tx, -tz);
    r.yawRate = 0;
    r.y = gy;
    r.air = false; r.groundTime = 0;
    ev.land = Math.max(impact, 0.01);
  }
}

const BODY = 0.35; // the skier's radius for hitting things

/** Bump off trees and rocks: pushed out, the speed into them mostly lost. Clear them in the air and nothing happens. */
export function collide(r: Rider, posts: readonly Post[], ev: StepEvents): void {
  for (const p of posts) {
    if (Math.abs(p.z - r.z) > p.r + BODY + 0.5) continue;
    const dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz), min = p.r + BODY;
    if (d >= min || r.y > p.top) continue;
    const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
    r.x = p.x + nx * min; r.z = p.z + nz * min;
    if (r.air) {
      const vn = r.vx * nx + r.vz * nz;
      if (vn < 0) { r.vx -= 1.5 * vn * nx; r.vz -= 1.5 * vn * nz; r.vx *= 0.6; r.vz *= 0.6; ev.hit = Math.max(ev.hit, -vn); }
      continue;
    }
    let fx = Math.sin(r.yaw) * r.v, fz = -Math.cos(r.yaw) * r.v;
    const vn = fx * nx + fz * nz;
    if (vn >= 0) continue;
    fx -= 1.4 * vn * nx; fz -= 1.4 * vn * nz;
    r.v = Math.hypot(fx, fz) * 0.55;
    // turned off along the side of it, so you slide round
    if (Math.hypot(fx, fz) > 0.5) r.yaw = Math.atan2(fx, -fz);
    r.yawRate = 0;
    ev.hit = Math.max(ev.hit, -vn);
  }
}

/** A solid box standing on the snow (a house): centre, half sizes across (x) and along (z), top height. */
export interface Block { x: number; z: number; hx: number; hz: number; top: number }

/** Bump off houses the same way as off trees: pushed out of the nearest side, most of the speed into it lost. */
export function collideBlocks(r: Rider, blocks: readonly Block[], ev: StepEvents): void {
  for (const b of blocks) {
    const dx = r.x - b.x, dz = r.z - b.z;
    const ox = b.hx + BODY - Math.abs(dx), oz = b.hz + BODY - Math.abs(dz);
    if (ox <= 0 || oz <= 0 || r.y > b.top) continue;
    const nx = ox < oz ? Math.sign(dx) || 1 : 0, nz = ox < oz ? 0 : Math.sign(dz) || 1;
    if (nx) r.x = b.x + nx * (b.hx + BODY); else r.z = b.z + nz * (b.hz + BODY);
    if (r.air) {
      const vn = r.vx * nx + r.vz * nz;
      if (vn < 0) { r.vx -= 1.5 * vn * nx; r.vz -= 1.5 * vn * nz; r.vx *= 0.6; r.vz *= 0.6; ev.hit = Math.max(ev.hit, -vn); }
      continue;
    }
    let fx = Math.sin(r.yaw) * r.v, fz = -Math.cos(r.yaw) * r.v;
    const vn = fx * nx + fz * nz;
    if (vn >= 0) continue;
    fx -= vn * nx; fz -= vn * nz; // slide along the wall
    r.v = Math.hypot(fx, fz) * 0.7;
    if (Math.hypot(fx, fz) > 0.3) r.yaw = Math.atan2(fx, -fz);
    r.yawRate = 0;
    ev.hit = Math.max(ev.hit, -vn);
  }
}

/** Posts sorted into a grid, so only the few near the skier are looked at. */
export class PostGrid {
  private cells = new Map<number, Post[]>();
  private static C = 8;
  private out: Post[] = [];
  constructor(posts: readonly Post[]) {
    for (const p of posts) {
      const k = PostGrid.key(Math.floor(p.x / PostGrid.C), Math.floor(p.z / PostGrid.C));
      let c = this.cells.get(k);
      if (!c) this.cells.set(k, (c = []));
      c.push(p);
    }
  }
  private static key(i: number, j: number) { return (i + 1000) * 4096 + (j + 2000); }
  /** The posts within a cell of (x, z). */
  near(x: number, z: number): Post[] {
    const i0 = Math.floor(x / PostGrid.C), j0 = Math.floor(z / PostGrid.C);
    this.out.length = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const c = this.cells.get(PostGrid.key(i, j));
      if (c) for (const p of c) this.out.push(p);
    }
    return this.out;
  }
}

/** Off the groomed park (out past the trees' edge, or over the top on the back side), but not in the town. */
export function deepSnow(x: number, z: number): boolean {
  const s = -z;
  return (Math.abs(x) > 38 || s < -20) && s < TOWN_S0 - 30;
}

/**
 * Walking pace for a drag of `m` (0..1): a walk that builds to full by halfway, a run past 0.7,
 * slower uphill and in deep snow.
 */
export function walkPace(m: number, grade: number, deep: boolean): number {
  const T = TUNE;
  if (m <= 0.08) return 0;
  const run = clamp((m - 0.7) / 0.3, 0, 1);
  const pace = T.WALK * clamp(m / 0.5, 0, 1) + (T.RUN - T.WALK) * run;
  return pace * clamp(1 - Math.max(0, grade) * 1.1, 0.3, 1) * (deep ? T.DEEP : 1);
}

/**
 * On foot: walk the way the stick points (a world direction, length 0..1; far is a run), slower
 * uphill and in deep snow, turning to face where you go. A tap hops. Off the ground the usual air physics carries you.
 */
export function stepWalk(r: Rider, dx: number, dz: number, jump: boolean, g: Ground, h: number, ev: StepEvents): void {
  const T = TUNE;
  if (r.air) { stepRider(r, { steer: 0, brake: 0, jump: false }, g, h, ev); return; }
  r.groundTime += h;
  const m = Math.min(1, Math.hypot(dx, dz));
  if (m > 0.08) {
    const want = Math.atan2(dx, -dz);
    r.yaw = wrap(r.yaw + wrap(want - r.yaw) * Math.min(1, 10 * h));
  }
  const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  const grade = (g.height(r.x + fx * 0.5, r.z + fz * 0.5) - g.height(r.x, r.z)) / 0.5;
  const target = walkPace(m, grade, deepSnow(r.x, r.z));
  r.v += (target - r.v) * Math.min(1, (target > r.v ? 5 : 8) * h);
  r.yawRate = 0;
  r.brake = 0;
  if (jump) {
    r.vx = fx * r.v; r.vz = fz * r.v; r.vy = 4.2;
    r.air = true; r.airTime = 0; ev.takeoff = true;
    return;
  }
  r.x = clamp(r.x + fx * r.v * h, -T.EDGE, T.EDGE);
  r.z += fz * r.v * h;
  r.y = g.height(r.x, r.z);
}
