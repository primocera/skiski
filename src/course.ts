// What sits on the course: trees and rocks you can hit, snowflakes to collect (freestyle),
// and gates (slalom). Plain data, no three.js. Placed with a fixed seed, so the course is the same every run.
import { BACK, DROPS, HILL_L, KICKERS, PIPE, PIPE_HALF, TOWN_S0, TOWN_S1, baseHeight, hill } from './terrain';
import { newRider, stepRider, type StepEvents } from './rider';

/** Something solid: a circle on the snow, as tall as `h`. */
export interface Obstacle { x: number; s: number; r: number; h: number; kind: 'tree' | 'rock' }
/** A snowflake: `up` metres above the snow. */
export interface Token { x: number; s: number; up: number }
/** A slalom gate: pass between its two poles. */
export interface Gate { x: number; s: number; w: number; red: boolean }

export function seeded(seed: number) {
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
const CLEAR: [number, number][] = [[100, 175], [330, 400], [420, 500], [555, 625], [800, 885], [1150, 1345], [1360, 1520]];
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
  // over the crests of the long cruise
  for (let s = 1006; s <= 1094; s += 12.5) t.push({ x: ((s - 1006) / 12.5) % 2 ? 4 : -4, s, up: 1.3 });
  // high up the halfpipe walls, both sides in turn
  for (let s = 1185, k = 0; s <= 1320; s += 15, k++) t.push({ x: PIPE.x + (k % 2 ? 1 : -1) * (PIPE_HALF - 0.6), s, up: 2.2 });
  // a snake through the lower glades
  for (let s = 1525; s <= 1690; s += 7) t.push({ x: 14 * Math.sin((s - 1525) / 16), s, up: 0.9 });
  // down both forest valleys, and down the back side
  for (let s = 300; s <= 1700; s += 45) { t.push({ x: -215 + 12 * Math.sin(s / 70), s, up: 0.9 }); t.push({ x: 215 + 12 * Math.sin(s / 80 + 1), s: s + 20, up: 0.9 }); }
  for (let s = -95; s >= -230; s -= 9) t.push({ x: 16 * Math.sin((-95 - s) / 14), s, up: 0.9 });
  // along the town street
  for (let s = 1872; s <= 1940; s += 8) t.push({ x: 0, s, up: 0.9 });
  // in the air above each big kicker, on the path of a straight hit at a normal speed
  for (const k of KICKERS) {
    if (k.H < 1.4) continue;
    const r = newRider(hill, k.x, -(k.s0 - 20));
    r.yaw = 0;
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
  // the lower glades
  for (let tries = 0, n = 0; n < 32 && tries < 3000; tries++) {
    const x = rnd(-32, 32), s = rnd(1530, 1690);
    if (tooClose(x, s, 6.5)) continue;
    out.push({ x, s, r: 0.7, h: rnd(4, 6), kind: 'tree' });
    n++;
  }
  return out.sort((a, b) => a.s - b.s);
}

/** The middle of the slalom: down the centre, round the side of the halfpipe. */
export function gateLine(s: number): number {
  const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return 22 * sm(1080, 1150, s) * (1 - sm(1345, 1400, s));
}

function buildGates(): Gate[] {
  const rnd = seeded(21);
  const g: Gate[] = [];
  let side = 1;
  for (let s = 40; s < TOWN_S0 - 10; s += rnd(19, 25)) {
    side = -side;
    const steep = (s > 330 && s < 420) || (s > 1380 && s < 1515) ? 0.6 : 1; // calmer on the steep landings
    g.push({ x: gateLine(s) + side * rnd(4, 7.5) * steep + rnd(-2, 2), s, w: 4.5, red: side > 0 });
  }
  return g;
}

export const TOKENS = buildTokens();
export const OBSTACLES = buildObstacles();
export const GATES = buildGates();

// ---- the forest: all over the mountain, off the groomed middle, with glades; every tree is solid ----
export const LIFT_X = -50;

function buildForest(): Obstacle[] {
  const rnd = seeded(99);
  const out: Obstacle[] = [];
  const near = (x: number, s: number, d: number) => TOKENS.some((t) => Math.abs(t.s - s) < d && Math.hypot(t.x - x, t.s - s) < d);
  const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const STEP = 6.5;
  for (let s = -BACK + 12; s < HILL_L - 10; s += STEP) for (let x0 = -292; x0 <= 292; x0 += STEP) {
    const x = x0 + rnd(-2.6, 2.6), ss = s + rnd(-2.6, 2.6), a = Math.abs(x);
    // clumps and clearings
    const clump = 0.5 + 0.5 * Math.sin(x * 0.05 + ss * 0.031) * Math.sin(ss * 0.021 - x * 0.043);
    let d: number;
    if (ss > TOWN_S0 - 25 && a < 75) d = 0;                    // the town has its own
    else if (ss < -40) d = a < 45 ? 0.05 * clump : 0.35 * clump; // the back side: open powder up the middle
    else if (a < 38) d = 0;                                     // the groomed park
    else if (a < 70) d = 0.18 * sm(38, 60, a) * clump;          // thin trees at the edge of the run
    else if (a < 98) d = 0.3 * clump;                           // the ridges
    else if (a < 195) d = 0.5 * clump + 0.06;                   // the steep forest faces
    else if (a < 250) d = 0.3 * clump;                          // the valley floors
    else d = 0.32;                                              // the walls
    if (Math.abs(x - LIFT_X) < 6 && ss > -30) d = 0;
    if (rnd() >= d) continue;
    if (DROPS.some((p) => Math.hypot(p.x - x, p.s - ss) < 14) || near(x, ss, 3)) continue;
    const h = rnd(3.6, 8.5);
    out.push({ x, s: ss, r: 0.32 + h * 0.07, h, kind: 'tree' });
  }
  return out;
}
export const FOREST = buildForest();

// ---- the town: a street of chalets down to a square with a big tree, a market and a rink, a church at the end ----
export interface House {
  x: number; s: number; hx: number; hs: number; wall: number; roof: number; color: number; side: number;
  row: number;       // 0 along the street, 1 behind
  balcony: boolean;  // a balcony on the end facing the street (tall front-row houses)
  chimney: number;   // which roof slope has a chimney: -1, 1, or 0 for none
}
export const STREET = 12;           // half width of the street
export const SQUARE = { s0: 1946, s1: 2008, half: 24 };
export const TOWN_TREE = { x: 0, s: 1960, r: 2.4, h: 13 };
/** The ice rink in the lower half of the square, with a gap in the boards at each end. */
export const RINK = { x: 0, s: 1992, hx: 8, hs: 6, gap: 2.5 };
/** The church closes the street at the bottom; its tower stands in front of the nave, facing up the street. */
export const CHURCH = { x: 0, s: 2062, hx: 5.5, hs: 9, wall: 6.5, roof: 4.5, tower: 1.8, towerH: 15 };
export const CHURCH_TOWER_S = CHURCH.s - CHURCH.hs - CHURCH.tower + 0.3;
/** The chairlift's bottom station, at the lift's x, up a lane off the top of the street on the left. */
export const LIFT_BASE = { s: 1890, hx: 4, hs: 5.5, wheel: 3.3, lane: 2.5 };

function buildTown(): House[] {
  const rnd = seeded(1225);
  const out: House[] = [];
  // no houses on the lift station, its yard, or the lane to it
  const keep = [
    { x: LIFT_X, s: LIFT_BASE.s, hx: LIFT_BASE.hx + 4, hs: LIFT_BASE.hs + 3 },
    { x: (LIFT_X - STREET) / 2, s: LIFT_BASE.s, hx: (STREET - LIFT_X) / 2, hs: LIFT_BASE.lane + 1 },
  ];
  for (const side of [-1, 1]) {
    // the front row along the street, then a second row behind
    for (const row of [0, 1]) {
      let s = 1884 + row * 6; // below the finish arch
      while (s < TOWN_S1 - 6) {
        const hs = rnd(3.4, 5), hx = rnd(3.6, 5.4);
        const inSquare = s + 2 * hs > SQUARE.s0 && s < SQUARE.s1;
        const edge = (inSquare ? SQUARE.half : STREET) + row * 17;
        const x = side * (edge + hx + rnd(0.5, 2)), wall = rnd(3.6, 5.5), roof = rnd(2.2, 3.4), color = Math.floor(rnd(0, 5));
        const balcony = rnd() < 0.75, chimney = rnd() < 0.65 ? (rnd() < 0.5 ? -1 : 1) : 0, room = rnd() < 0.75;
        const hit = keep.find((k) => Math.abs(k.x - x) < k.hx + hx && Math.abs(k.s - (s + hs)) < k.hs + hs);
        if (hit) { s = hit.s + hit.hs + 0.5; continue; }
        if (row === 0 || room) {
          out.push({ x, s: s + hs, hx, hs, wall, roof, color, side, row, balcony: balcony && row === 0 && wall > 4.6, chimney });
        }
        s += 2 * hs + rnd(2.5, 6);
      }
    }
  }
  return out;
}
export const HOUSES = buildTown();
