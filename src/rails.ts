// Rails and boxes: where they are and how you ride them, as plain functions (no three.js), so the
// physics can be tested on its own. Each one runs straight down the hill; its top is a line of straight
// pieces in 3D. A ramp of snow in front lets you ride straight on; higher rails have a small bump
// instead, so you pop on with a jump. On it you hold the balance yourself with small drags sideways.
import { TUNE, type Rider, type RiderInput, type StepEvents } from './rider';
import { baseHeight, hill, type Ground } from './terrain';
import { roofAdd } from './villagemap';

export type JibType = 'box' | 'rail';
/** A point on the top: s down the hill, `up` metres above the snow there. */
export interface JibPoint { s: number; up: number }
export interface Jib {
  type: JibType;
  x: number;           // across the hill (every feature runs straight down)
  w: number;           // width of the top
  lead: 'ramp' | 'bump'; // ramp: ride straight on; bump: a hump to pop on from with a tap
  wobble: number;      // how hard it is to stay on, 1 = normal
  pts: JibPoint[];
}

/** An easy wide box at the top, a jib line in the side-hits zone and the open part, a rainbow over a finish roller. */
const rainbow: JibPoint[] = Array.from({ length: 9 }, (_, i) => ({ s: 916 + i * 2, up: 0.4 + 0.95 * Math.sin((Math.PI * i) / 8) }));
export const JIBS: Jib[] = [
  { type: 'box', x: 0, w: 1.0, lead: 'ramp', wobble: 0.4, pts: [{ s: 56, up: 0.35 }, { s: 68, up: 0.35 }] },
  { type: 'rail', x: 10, w: 0.1, lead: 'ramp', wobble: 0.65, pts: [{ s: 76, up: 0.4 }, { s: 87, up: 0.4 }] },
  { type: 'rail', x: -5, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 432, up: 0.8 }, { s: 448, up: 0.8 }] },
  { type: 'rail', x: 5, w: 0.1, lead: 'bump', wobble: 1.15, pts: [{ s: 462, up: 0.75 }, { s: 470, up: 1.3 }, { s: 479, up: 0.45 }] },
  { type: 'box', x: -3.5, w: 0.6, lead: 'ramp', wobble: 0.75, pts: [{ s: 642, up: 0.4 }, { s: 654, up: 0.4 }] },
  { type: 'rail', x: 8, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 662, up: 0.85 }, { s: 679, up: 0.85 }] },
  { type: 'box', x: -4, w: 0.6, lead: 'ramp', wobble: 1, pts: [{ s: 681, up: 0.45 }, { s: 688, up: 0.95 }, { s: 696, up: 0.4 }] },
  { type: 'box', x: 12, w: 0.7, lead: 'ramp', wobble: 1, pts: rainbow },
  { type: 'box', x: -6, w: 0.8, lead: 'ramp', wobble: 0.55, pts: [{ s: 965, up: 0.35 }, { s: 979, up: 0.35 }] },
  { type: 'rail', x: 6, w: 0.1, lead: 'ramp', wobble: 0.8, pts: [{ s: 966, up: 0.45 }, { s: 980, up: 0.45 }] },
  // down the town street
  { type: 'box', x: -5, w: 0.8, lead: 'ramp', wobble: 0.5, pts: [{ s: 1898, up: 0.4 }, { s: 1912, up: 0.4 }] },
  { type: 'rail', x: 5, w: 0.1, lead: 'ramp', wobble: 0.75, pts: [{ s: 1904, up: 0.45 }, { s: 1920, up: 0.45 }] },
];

/** A feature worked out in world space: its top as points, the length of each piece, its direction. */
export interface JibLine {
  jib: Jib;
  s: number[];          // s of each point
  y: number[];          // world height of the top at each point
  cum: number[];        // distance along the top to each point
  dir: [number, number, number][]; // unit direction of each piece (x, y, z)
  length: number;
}

export function makeLine(jib: Jib, g: (x: number, z: number) => number = baseHeight): JibLine {
  const s = jib.pts.map((p) => p.s);
  const y = jib.pts.map((p) => g(jib.x, -p.s) + p.up);
  const cum = [0], dir: [number, number, number][] = [];
  for (let i = 1; i < s.length; i++) {
    const ds = s[i] - s[i - 1], dy = y[i] - y[i - 1], l = Math.hypot(ds, dy);
    cum.push(cum[i - 1] + l);
    dir.push([0, dy / l, -ds / l]);
  }
  return { jib, s, y, cum, dir, length: cum[cum.length - 1] };
}

export const LINES: JibLine[] = JIBS.map((j) => makeLine(j));

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** The piece of the top at distance s down the hill (the first or last piece beyond the ends). */
function pieceAt(l: JibLine, s: number): number {
  let i = 0;
  while (i < l.s.length - 2 && s > l.s[i + 1]) i++;
  return i;
}

/** Where on the top a point at (x, z) is: distance along it (negative before the start), top height, sideways offset. */
export function project(l: JibLine, x: number, z: number): { d: number; y: number; lat: number; piece: number } {
  const s = -z, i = pieceAt(l, s);
  const u = (s - l.s[i]) / (l.s[i + 1] - l.s[i]);
  return { d: l.cum[i] + u * (l.cum[i + 1] - l.cum[i]), y: l.y[i] + u * (l.y[i + 1] - l.y[i]), lat: x - l.jib.x, piece: i };
}

/** The point at distance d along the top, and the direction there. */
export function pointAt(l: JibLine, d: number): { x: number; y: number; z: number; dir: [number, number, number] } {
  let i = 0;
  while (i < l.dir.length - 1 && d > l.cum[i + 1]) i++;
  const u = (d - l.cum[i]) / (l.cum[i + 1] - l.cum[i]);
  const s = l.s[i] + u * (l.s[i + 1] - l.s[i]);
  return { x: l.jib.x, y: l.y[i] + u * (l.y[i + 1] - l.y[i]), z: -s, dir: l.dir[i] };
}

// ---- the snow in front: a ramp to ride on, or a bump to pop from ----

export const RAMP_L = (up: number) => Math.max(2.6, up * 9);
export const BUMP = { H: 0.3, from: 3.2, to: 0.4 }; // a hump between 3.2 m and 0.4 m before the start
/** Half width of the snow in front, and how far its sides take to fall away to the snow. */
export const leadHalfW = (j: Jib) => (j.lead === 'ramp' ? j.w / 2 + 0.35 : 0.9);
export const LEAD_EDGE = 0.3;

/** Where the snow in front of a feature starts and ends (s). */
export function leadSpan(j: Jib): [number, number] {
  const s0 = j.pts[0].s;
  return j.lead === 'ramp' ? [s0 - RAMP_L(j.pts[0].up), s0] : [s0 - BUMP.from, s0 - BUMP.to];
}

/** How much the snow in front of a feature adds at (x, s). */
export function leadAdd(j: Jib, x: number, s: number): number {
  const [a, b] = leadSpan(j);
  if (s <= a || s >= b) return 0;
  const side = clamp((leadHalfW(j) + LEAD_EDGE - Math.abs(x - j.x)) / LEAD_EDGE, 0, 1);
  if (side <= 0) return 0;
  const t = (s - a) / (b - a);
  const h = j.lead === 'ramp' ? j.pts[0].up * smooth(t) : BUMP.H * Math.sin(Math.PI * t) ** 2;
  return h * smooth(side);
}

/** The hill with the ramps and bumps, and the village's barn roofs, on it (freestyle only; the slalom rides the plain hill). */
export function parkHeight(x: number, z: number): number {
  const s = -z;
  let add = s < 250 ? roofAdd(x, s) : 0;
  for (const j of JIBS) {
    if (Math.abs(x - j.x) > 1.6 || s < j.pts[0].s - 6 || s > j.pts[0].s) continue;
    add = Math.max(add, leadAdd(j, x, s));
  }
  return hill.height(x, z) + add;
}

export const park: Ground = {
  height: parkHeight,
  normal(x, z) {
    const e = 0.3;
    const hx = (parkHeight(x + e, z) - parkHeight(x - e, z)) / (2 * e);
    const hz = (parkHeight(x, z + e) - parkHeight(x, z - e)) / (2 * e);
    const l = Math.hypot(hx, 1, hz);
    return [-hx / l, 1 / l, -hz / l];
  },
};

// ---- riding them ----

export const RAIL = {
  // gentle on purpose: there is no meter, so riding straight usually stays on and the lean is easy to catch
  TIP: 4,          // how fast a lean grows on its own (the higher, the twitchier)
  DAMP: 2.5,       // how fast a wobble settles
  HOLD: 7,         // how hard a full drag pushes the balance back
  PUSH: 2,         // the random push to start with...
  PUSH_T: 0.7,     // ...growing every second on it...
  PUSH_V: 0.05,    // ...and with speed
  FRICTION: 0.6,   // m/s² on a rail
  BOX_FRICTION: 1.1,
  SLIDE: 1.5,      // skis across rub harder
  POP: 4.6,        // jump off the top, m/s
  TOL: 0.4,        // how far beside the top you can be and still lock on (plus half its width)
  MAX_ANGLE: 1.2,  // the furthest across you can come in and still lock on (radians)
  ACROSS: 0.5,     // coming in further across than this turns the skis across: a slide
};

export type GrindKind = '50-50' | 'Slide' | 'Box 50-50' | 'Box slide';
export type GrindExit = 'end' | 'pop' | 'fall';

export interface Grind {
  line: number;     // which feature
  kind: GrindKind;
  across: boolean;  // skis turned across
  d: number;        // distance along the top
  d0: number;       // where you got on
  v: number;        // speed along it
  bal: number;      // balance: 0 = centred, ±1 = off (positive = falling to the right)
  balV: number;
  push: number; pushTo: number; pushT: number;
  time: number;
}

export interface GrindEvents {
  grindStart: { kind: GrindKind; line: number } | null;
  grindEnd: { kind: GrindKind; metres: number; clean: boolean; exit: GrindExit; side: number } | null;
}
export const noGrindEvents = (): GrindEvents => ({ grindStart: null, grindEnd: null });

export interface JibState {
  grind: Grind | null;
  cool: number;      // time left before you can get back on the feature you just left
  coolLine: number;
  rnd: () => number; // where the random wobble comes from (seeded in tests)
}
export const newJibState = (rnd: () => number = Math.random): JibState => ({ grind: null, cool: 0, coolLine: -1, rnd });

/** Points for a grind: 10 a metre, half as much again for a clean exit. */
export const grindPoints = (metres: number, clean: boolean) => Math.round(metres * 10 * (clean ? 1.5 : 1));

/** How the skier is heading and how fast, in the air or on the snow. */
function motion(r: Rider): { heading: number; speed: number; vy: number } {
  if (r.air) return { heading: Math.atan2(r.vx, -r.vz), speed: Math.hypot(r.vx, r.vy, r.vz), vy: r.vy };
  return { heading: r.yaw, speed: r.v, vy: 0 };
}

const near = (l: JibLine, x: number, s: number, pad: number) =>
  Math.abs(x - l.jib.x) < l.jib.w / 2 + pad && s > l.s[0] - pad && s < l.s[l.s.length - 1] + pad;

/**
 * Lock on when the skier's path crosses the top: within TOL beside it, near its height (a little below
 * counts, it reads as hopping up), heading within MAX_ANGLE of it. Call after the rider's step.
 */
export function tryMount(r: Rider, inp: RiderInput, js: JibState, ge: GrindEvents, lines: readonly JibLine[] = LINES): boolean {
  if (js.grind) return false;
  const s = -r.z;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (js.cool > 0 && js.coolLine === i) continue;
    if (!near(l, r.x, s, 1.5)) continue;
    const p = project(l, r.x, r.z);
    if (p.d < -0.3 || p.d > l.length - 0.5) continue;
    if (Math.abs(p.lat) > l.jib.w / 2 + RAIL.TOL) continue;
    const dy = r.y - p.y;
    if (r.air ? dy < -0.4 || dy > 0.6 : dy < -0.3 || dy > 0.35) continue;
    const m = motion(r);
    const ang = Math.abs(m.heading);
    if (ang > RAIL.MAX_ANGLE) continue;
    const dir = l.dir[p.piece];
    // coming down hard onto it costs a little speed
    const impact = r.air ? Math.max(0, -(m.vy - dir[1] * m.speed)) : 0;
    const v = m.speed * Math.cos(ang) * 0.95 * (1 - Math.min(0.2, impact * 0.02));
    if (v < 1.5) continue;
    const across = ang > RAIL.ACROSS || inp.brake > 0.5;
    const box = l.jib.type === 'box';
    const kind: GrindKind = box ? (across ? 'Box slide' : 'Box 50-50') : across ? 'Slide' : '50-50';
    const pushTo = (js.rnd() < 0.5 ? -1 : 1) * (0.5 + 0.5 * js.rnd()) * RAIL.PUSH * l.jib.wobble;
    const d = Math.max(0, p.d);
    js.grind = {
      line: i, kind, across, d, d0: d, v,
      // landing off the middle tips you that way; coming in at an angle wobbles you a bit
      bal: 0, balV: clamp(p.lat, -0.5, 0.5) * 1.2 + (js.rnd() - 0.5) * 0.6 * l.jib.wobble,
      push: 0, pushTo, pushT: 0.3 + 0.4 * js.rnd(), time: 0,
    };
    r.yawRate = 0;
    r.brake = 0;
    place(r, l, js.grind);
    ge.grindStart = { kind, line: i };
    return true;
  }
  return false;
}

/** Put the rider on the top at the grind's distance, moving along it. */
function place(r: Rider, l: JibLine, g: Grind): void {
  const p = pointAt(l, g.d);
  r.x = p.x; r.y = p.y; r.z = p.z;
  r.vx = p.dir[0] * g.v; r.vy = p.dir[1] * g.v; r.vz = p.dir[2] * g.v;
  r.v = g.v;
  r.yaw = 0;
  r.air = false;
}

function leave(r: Rider, js: JibState, ge: GrindEvents, ev: StepEvents, exit: GrindExit, vel: [number, number, number], cool: number): void {
  const g = js.grind!;
  r.vx = vel[0]; r.vy = vel[1]; r.vz = vel[2];
  r.air = true; r.airTime = 0; r.yawRate = 0;
  ev.takeoff = true;
  ge.grindEnd = { kind: g.kind, metres: Math.abs(g.d - g.d0), clean: exit !== 'fall', exit, side: exit === 'fall' ? Math.sign(g.bal) || 1 : 0 };
  js.coolLine = g.line; js.cool = cool;
  js.grind = null;
}

/**
 * One step on a rail or box: slide along it (gravity along its slope, less friction), hold the balance
 * with the steer, pop off with a jump. Past the balance limit you fall off to that side; at the end you
 * fly off along it.
 */
export function stepGrind(r: Rider, inp: RiderInput, js: JibState, h: number, ev: StepEvents, ge: GrindEvents, lines: readonly JibLine[] = LINES): void {
  const g = js.grind;
  if (!g) return;
  const l = lines[g.line], j = l.jib;
  g.time += h;
  let dir = pointAt(l, g.d).dir;

  const fric = (j.type === 'box' ? RAIL.BOX_FRICTION : RAIL.FRICTION) * (g.across ? RAIL.SLIDE : 1);
  g.v += (-TUNE.G * dir[1] - fric - TUNE.DRAG * g.v * g.v) * h;

  // the balance: a lean grows on its own, a random push wanders and grows, the drag pushes it back
  g.pushT -= h;
  if (g.pushT <= 0) {
    const amp = j.wobble * (RAIL.PUSH + RAIL.PUSH_T * g.time + RAIL.PUSH_V * g.v);
    g.pushTo = (js.rnd() * 2 - 1) * amp;
    g.pushT = 0.35 + 0.45 * js.rnd();
  }
  g.push += (g.pushTo - g.push) * Math.min(1, 5 * h);
  g.balV += (RAIL.TIP * g.bal + g.push + RAIL.HOLD * clamp(inp.steer, -1, 1) - RAIL.DAMP * g.balV) * h;
  g.bal += g.balV * h;

  const side = Math.sign(g.bal) || 1;
  if (Math.abs(g.bal) >= 1 || g.v < 0.8) {
    // off to the side: most of the speed gone, a stumble down onto the snow
    g.bal = clamp(g.bal, -1, 1);
    const v = g.v * 0.65;
    leave(r, js, ge, ev, 'fall', [side * 2.4, dir[1] * v + 0.8, dir[2] * v], 1.2);
    return;
  }
  if (inp.jump) {
    leave(r, js, ge, ev, 'pop', [0, dir[1] * g.v + RAIL.POP, dir[2] * g.v], 0.25);
    return;
  }
  g.d += g.v * h;
  if (g.d >= l.length) {
    g.d = l.length;
    dir = l.dir[l.dir.length - 1];
    place(r, l, g);
    leave(r, js, ge, ev, 'end', [dir[0] * g.v, dir[1] * g.v, dir[2] * g.v], 0.5);
    return;
  }
  place(r, l, g);
}

/** Count down the time before you can get back on what you just left. */
export function tickJibs(js: JibState, h: number): void { if (js.cool > 0) js.cool = Math.max(0, js.cool - h); }

const BODY = 0.35;

/**
 * Riding into the side or the end of one below its top bumps you off, like a tree: pushed out, the speed
 * into it lost. Over the top (or on the ramp up to it) nothing happens.
 */
export function bumpJibs(r: Rider, js: JibState, ev: StepEvents, lines: readonly JibLine[] = LINES): void {
  if (js.grind) return;
  const s = -r.z;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (js.cool > 0 && js.coolLine === i) continue;
    if (!near(l, r.x, s, 1)) continue;
    const p = project(l, r.x, r.z);
    if (r.y >= p.y - 0.3) continue;
    // the nearest point of the feature, seen from above: a line with round ends
    const sEnd = l.s[l.s.length - 1];
    const cs = clamp(s, l.s[0], sEnd);
    const dx = r.x - l.jib.x, ds = s - cs, dist = Math.hypot(dx, ds), min = l.jib.w / 2 + BODY;
    if (dist >= min) continue;
    // world normal pointing away from it (x, z)
    const nx = dist > 1e-4 ? dx / dist : 0, nz = dist > 1e-4 ? -ds / dist : 1;
    r.x = l.jib.x + nx * min; r.z = -cs + nz * min;
    if (r.air) {
      const vn = r.vx * nx + r.vz * nz;
      if (vn < 0) { r.vx -= 1.5 * vn * nx; r.vz -= 1.5 * vn * nz; r.vx *= 0.6; r.vz *= 0.6; ev.hit = Math.max(ev.hit, -vn); }
      continue;
    }
    let fx = Math.sin(r.yaw) * r.v, fz = -Math.cos(r.yaw) * r.v;
    const vn = fx * nx + fz * nz;
    if (vn >= 0) continue;
    fx -= 1.3 * vn * nx; fz -= 1.3 * vn * nz;
    r.v = Math.hypot(fx, fz) * 0.7;
    if (Math.hypot(fx, fz) > 0.5) r.yaw = Math.atan2(fx, -fz);
    r.yawRate = 0;
    ev.hit = Math.max(ev.hit, -vn);
  }
}
