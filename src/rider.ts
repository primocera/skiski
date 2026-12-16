// The skier's physics: plain numbers, no three.js, so it can be tested and tuned on its own.
// An arcade model: on the snow you move along it at a speed; off a lip you fly; landing projects
// your velocity back onto the slope.
import type { Ground } from './terrain';

export const TUNE = {
  G: 13.2,          // gravity, a little stronger than real for snappier airs
  DRAG: 0.0085,     // air drag: top speed about 23 m/s on a 20 degree slope
  FRICTION: 0.35,   // snow friction, m/s²
  TURN: 1.7,        // turn rate at full steer, rad/s (less at high speed)
  MAX_YAW: 1.25,    // furthest you can point across the hill
  CARVE_LOSS: 0.06, // speed lost while turning
  BRAKE: 10,        // deceleration of a full sideways stop, m/s²
  JUMP: 5.2,        // jump push off the snow, m/s
  EDGE: 26,         // the run's half width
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

export interface RiderInput { steer: number; brake: number; jump: boolean }

export interface StepEvents {
  takeoff: boolean;
  land: number; // impact speed into the snow, 0 = none
  hit: number;  // speed into a tree or rock, 0 = none
}

/** A solid thing on the snow: a circle at (x, z) with radius r, from its base up to y = top. */
export interface Post { x: number; z: number; r: number; top: number }

export function newRider(g: Ground, x = 0, z = -6): Rider {
  return { x, y: g.height(x, z), z, vx: 0, vy: 0, vz: 0, v: 4, yaw: 0, yawRate: 0, brake: 0, air: false, airTime: 0, groundTime: 0 };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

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
    r.yaw += r.yawRate * h;
    if (Math.abs(r.yaw) > T.MAX_YAW) { r.yaw = Math.sign(r.yaw) * T.MAX_YAW; r.yawRate = 0; }
    r.brake += (clamp(inp.brake, 0, 1) - r.brake) * Math.min(1, 10 * h);

    const p0 = pitchBehind(r, g);
    const acc = -T.G * Math.sin(p0) - T.DRAG * r.v * r.v - T.FRICTION - T.BRAKE * r.brake - Math.abs(r.yawRate) * r.v * T.CARVE_LOSS;
    r.v = Math.max(0, r.v + acc * h);

    if (inp.jump) {
      const n = g.normal(r.x, r.z);
      const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
      r.vx = fx * r.v * Math.cos(p0) + n[0] * T.JUMP;
      r.vy = r.v * Math.sin(p0) + n[1] * T.JUMP;
      r.vz = fz * r.v * Math.cos(p0) + n[2] * T.JUMP;
      r.air = true; r.airTime = 0; ev.takeoff = true;
      return;
    }

    const ds = r.v * h;
    const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
    const oy = r.y;
    r.x += fx * ds * Math.cos(p0);
    r.z += fz * ds * Math.cos(p0);
    if (Math.abs(r.x) > T.EDGE) { r.x = Math.sign(r.x) * T.EDGE; r.yaw *= 0.98; r.v *= 0.995; }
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
    r.yaw = clamp(Math.atan2(tx, -tz), -T.MAX_YAW, T.MAX_YAW);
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
    // a glancing hit turns you along the side of it; a head-on one leaves you pointing down the hill
    if (fz < -0.5) r.yaw = clamp(Math.atan2(fx, -fz), -TUNE.MAX_YAW, TUNE.MAX_YAW);
    else r.yaw = (nx >= 0 ? 1 : -1) * 0.7; // head-on: turned off to the side, so you slide round it
    r.yawRate = 0;
    ev.hit = Math.max(ev.hit, -vn);
  }
}
