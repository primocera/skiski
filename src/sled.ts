// The ski jet you rent in town (a snowmobile): how it drives. Plain numbers, no three.js.
// Hold for gas, let go and it rolls to a stop, pull down to brake and then back up. It is strong enough to
// climb any face of the mountain, so you can ride from the town all the way to the top, and it flies off
// kickers and roofs like a skier does.
import { TUNE, pitchBehind, stepRider, wrap, type Rider, type StepEvents } from './rider';
import type { Ground } from './terrain';

export const SLED = {
  PUSH: 15,       // the engine from a standstill, m/s²
  TOP: 31,        // flat out, m/s (about 110 km/h)
  ROLL: 2.6,      // slowing when you let go, m/s²
  BRAKE: 17,
  BACK: 5,        // backing up, m/s
  TURN: 2.1,      // turn rate at full steer, rad/s (less at speed)
  EDGE: TUNE.EDGE,
};
export interface SledInput { gas: number; brake: number; steer: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Towards zero by at most d, never past it. */
const ease = (v: number, d: number) => (Math.abs(v) <= d ? 0 : v - Math.sign(v) * d);

export function stepSled(r: Rider, inp: SledInput, g: Ground, h: number, ev: StepEvents): void {
  if (r.air) { stepRider(r, { steer: 0, brake: 0, jump: false }, g, h, ev); return; }
  r.groundTime += h;
  const speed = Math.abs(r.v);
  // it turns on the spot a little, so you never get stuck facing a tree
  const grip = clamp(0.35 + speed / 6, 0, 1) * clamp(15 / Math.max(speed, 1), 0.5, 1) * (r.v < -0.3 ? -1 : 1);
  r.yawRate += (clamp(inp.steer, -1, 1) * SLED.TURN * grip - r.yawRate) * Math.min(1, 7 * h);
  r.yaw = wrap(r.yaw + r.yawRate * h);

  const p0 = pitchBehind(r, g), gas = clamp(inp.gas, 0, 1), brake = clamp(inp.brake, 0, 1);
  r.brake += ((r.v > 1 ? brake : 0) - r.brake) * Math.min(1, 10 * h);
  // the track loses its hold where it is as steep as a wall
  const hold = clamp((1.25 - p0) / 0.35, 0, 1), q = speed / SLED.TOP;
  r.v -= TUNE.G * Math.sin(p0) * h;
  if (brake > 0.1) {
    if (r.v > 0.2) r.v = Math.max(0, r.v - SLED.BRAKE * brake * h);
    else r.v += (-SLED.BACK * brake - r.v) * Math.min(1, 3 * h);
  } else if (gas > 0) r.v += SLED.PUSH * gas * hold * Math.max(-1, 1 - q * q * Math.sign(r.v || 1)) * h;
  else r.v = ease(r.v, (SLED.ROLL + (speed < 4 ? 9 : 0)) * h); // parked, it stays put on a slope
  r.v = clamp(r.v - Math.abs(r.yawRate) * r.v * 0.05 * h, -SLED.BACK - 8, SLED.TOP * 1.35);

  const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw), ds = r.v * h, oy = r.y;
  r.x += fx * ds * Math.cos(p0);
  r.z += fz * ds * Math.cos(p0);
  if (Math.abs(r.x) > SLED.EDGE) { r.x = Math.sign(r.x) * SLED.EDGE; r.v *= 0.98; }
  const p1 = pitchBehind(r, g);
  // the snow drops away faster than gravity can hold it down: it flies
  if (r.v > 4 && r.groundTime > 0.1 && (p0 - p1) / ds > (TUNE.G * Math.cos(p0)) / (r.v * r.v) + 0.02) {
    r.vx = fx * r.v * Math.cos(p0); r.vy = r.v * Math.sin(p0); r.vz = fz * r.v * Math.cos(p0);
    r.y = oy + r.vy * h;
    r.air = true; r.airTime = 0; ev.takeoff = true;
  } else r.y = g.height(r.x, r.z);
}
