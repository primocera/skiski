// What sits on the course: trees and rocks you can hit, snowflakes to collect (freestyle),
// and gates (slalom). Plain data, no three.js. Placed with a fixed seed, so the course is the same every run.
import { KICKERS, baseHeight, hill } from './terrain';
import { newRider, stepRider, type StepEvents } from './rider';

/** Something solid: a circle on the snow, as tall as `h`. */
export interface Obstacle { x: number; s: number; r: number; h: number; kind: 'tree' | 'rock' }
/** A snowflake: `up` metres above the snow. */
export interface Token { x: number; s: number; up: number }
/** A slalom gate: pass between its two poles. */
export interface Gate { x: number; s: number; w: number; red: boolean }

function seeded(seed: number) {
  let a = seed >>> 0;
  return (lo = 0, hi = 1) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return lo + (hi - lo) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}

/** Kicker zones: the deck before each line and its landing stay clear. */
const CLEAR: [number, number][] = [[100, 175], [330, 400], [420, 500], [555, 625], [800, 885]];
const inClear = (s: number) => CLEAR.some(([a, b]) => s > a && s < b);

function buildTokens(): Token[] {
  const t: Token[] = [];
  // a snake down the warm-up
  for (let s = 42; s <= 100; s += 5) t.push({ x: 7 * Math.sin((s - 42) / 9), s, up: 0.9 });
  // on the crests of the rollers
  for (let i = 0; i < 3; i++) for (const x of [-5, 0, 5]) t.push({ x: x + (i - 1) * 2, s: 190 + i * 20, up: 1.4 });
  // threading the glade
  for (let s = 266; s <= 326; s += 6) t.push({ x: 9 * Math.sin((s - 266) / 11), s, up: 0.9 });
  // down the whoops
  for (let s = 500; s <= 552; s += 6) t.push({ x: -4, s, up: 1.0 });
  // high on the gully walls
  for (let s = 722; s <= 782; s += 10) t.push({ x: (s / 10) % 2 ? 17 : -17, s, up: 0.9 });
  // through the open part and the finish rollers
  for (let s = 640; s <= 696; s += 7) t.push({ x: -10 + (s - 640) * 0.35, s, up: 0.9 });
  for (let s = 904; s <= 952; s += 6) t.push({ x: 6 * Math.sin((s - 904) / 7), s, up: 1.0 });
  // in the air above each big kicker, on the path of a straight hit at a normal speed
  for (const k of KICKERS) {
    if (k.H < 1.4) continue;
    const r = newRider(hill, k.x, -(k.s0 - 20));
    r.v = 17;
    const path: { x: number; s: number; up: number }[] = [];
    for (let i = 0; i < 900; i++) {
      const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
      stepRider(r, { steer: 0, brake: 0, jump: false }, hill, 1 / 120, ev);
      if (r.air) path.push({ x: r.x, s: -r.z, up: r.y - baseHeight(r.x, r.z) });
      if (ev.land) break;
    }
    for (const f of [0.35, 0.5, 0.65]) {
      const p = path[Math.floor(path.length * f)];
      if (p) t.push({ x: p.x, s: p.s, up: p.up - 0.6 });
    }
  }
  return t;
}

function buildObstacles(): Obstacle[] {
  const rnd = seeded(7);
  const out: Obstacle[] = [];
  const tooClose = (x: number, s: number, gap: number) =>
    out.some((o) => Math.hypot(o.x - x, o.s - s) < gap) || TOKENS.some((t) => Math.hypot(t.x - x, t.s - s) < 2.2);
  // the glade: pines in the middle of the run, with room to weave between them
  for (let tries = 0, n = 0; n < 26 && tries < 2000; tries++) {
    const x = rnd(-21, 21), s = rnd(262, 330);
    if (tooClose(x, s, 6)) continue;
    out.push({ x, s, r: 0.7, h: 4.5, kind: 'tree' });
    n++;
  }
  // rocks here and there, low enough to jump
  for (let tries = 0, n = 0; n < 34 && tries < 4000; tries++) {
    const x = rnd(-21, 21), s = rnd(180, 970);
    if (inClear(s) || (s > 262 && s < 330) || tooClose(x, s, 9)) continue;
    const r = rnd(0.5, 1.1);
    out.push({ x, s, r, h: r * 1.1, kind: 'rock' });
    n++;
  }
  return out.sort((a, b) => a.s - b.s);
}

function buildGates(): Gate[] {
  const rnd = seeded(21);
  const g: Gate[] = [];
  let side = 1;
  for (let s = 40; s < 970; s += rnd(19, 25)) {
    side = -side;
    const steep = s > 330 && s < 420 ? 0.6 : 1; // calmer on the steep landing
    g.push({ x: side * rnd(4, 7.5) * steep + rnd(-2, 2), s, w: 4.5, red: side > 0 });
  }
  return g;
}

export const TOKENS = buildTokens();
export const OBSTACLES = buildObstacles();
export const GATES = buildGates();
