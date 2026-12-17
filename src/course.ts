// What sits on the course: trees and rocks you can hit, snowflakes to collect (freestyle),
// and gates (slalom). Plain data, no three.js. Placed with a fixed seed, so the course is the same every run;
// only the houses (homes.ts) are new each time.
import { BACK, DROPS, HILL_L, KICKERS, PIPE, PIPE_HALF, TOWN_S0, WORLD_X, baseHeight, hill, ridgeSwing } from './terrain';
import { newRider, stepRider, type StepEvents } from './rider';
import { HITS, LAKE, inHit, type Hit } from './wild';
import { HomeMap, areaDist, footprint, inTheWay, planHomes, roofFlakes, wayOn, type Area, type Home } from './homes';
import { JIB_SPANS } from './jibspans';
import { SEED } from './seed';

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
  for (let s = 300; s <= 1700; s += 45) { t.push({ x: -135 + 6 * Math.sin(s / 70), s, up: 0.9 }); t.push({ x: 135 + 6 * Math.sin(s / 80 + 1), s: s + 20, up: 0.9 }); }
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
    out.some((o) => Math.hypot(o.x - x, o.s - s) < gap) || FIXED_TOKENS.some((t) => Math.hypot(t.x - x, t.s - s) < 2.2);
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
  // no rocks in the old village's street
  return out.filter((o) => o.kind === 'tree' || o.s > 256).sort((a, b) => a.s - b.s);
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

/** The flight of a rider who meets a hit at speed v, heading `turn` radians off straight across it, down the hill. */
export function hitFlight(f: Hit, v: number, turn = 0, at = 0.5): { path: { x: number; s: number; up: number }[]; land: number; after: number } {
  const ridge = (f.kind === 'lip' || f.kind === 'cornice') && Math.abs(f.x) > 50;
  // from the ridge crest (riding along it and turning off), else from a little before the take-off
  const u0 = ridge ? -(Math.abs(f.x) - 55) : -f.up - 10, w = f.len * at;
  const r = newRider(hill, f.x + f.dx * w + f.nx * u0, -(f.s + f.ds * w + f.ns * u0));
  // turned towards the way the snow falls along the line (down the front face is +s, on the back side -s)
  const down = Math.abs(f.ns) > 0.5 ? 0 : f.s < -60 ? -1 : 1;
  const along = f.ds * down >= 0 ? 1 : -1;
  const hx = f.nx * Math.cos(turn) + f.dx * along * Math.sin(turn), hs = f.ns * Math.cos(turn) + f.ds * along * Math.sin(turn);
  r.yaw = Math.atan2(hx, hs);
  r.v = v;
  // the first air of a quarter second or more, how hard it lands, and the speed half a second later
  const path: { x: number; s: number; up: number }[] = [];
  let land = 0, ground = 0;
  for (let i = 0; i < 1200 && ground < 60; i++) {
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, { steer: 0, brake: 0, jump: false }, hill, 1 / 120, ev);
    if (land) { ground++; continue; }
    if (ev.takeoff) path.length = 0;
    if (r.air) path.push({ x: r.x, s: -r.z, up: r.y - baseHeight(r.x, r.z) });
    if (ev.land && path.length > 30) land = ev.land;
  }
  return { path, land, after: r.v };
}

/** Flakes out in the wild: in the air off the hits, over the pillows, along the spines and the rollers. */
function buildWildTokens(): Token[] {
  const t: Token[] = [];
  const air = (f: Hit, v: number, turn: number, at: number[]) => {
    const { path } = hitFlight(f, v, turn);
    if (path.length < 50) return;
    for (const k of at) { const p = path[Math.floor(path.length * k)]; t.push({ x: p.x, s: p.s, up: p.up + 0.2 }); }
  };
  for (const f of HITS) {
    if (f.kind === 'cornice') air(f, f.s < -60 ? 7 : 12, 0.4, [0.3, 0.55, 0.8]);
    else if (f.kind === 'lip') air(f, 12, 0.4, [0.5]);
    else if (f.kind === 'cliff') air(f, 15, 0.3, [0.3, 0.55, 0.8]);
    else if (f.kind === 'knoll') air(f, 17, 0, [0.35, 0.65]);
    else if (f.kind === 'pillows') for (const d of f.domes) t.push({ x: d.x, s: d.s, up: 1.1 });
    else if (f.kind === 'spine') for (let v = 0.3; v <= 0.71; v += 0.2) t.push({ x: f.x + f.dx * f.len * v, s: f.s + f.ds * f.len * v, up: 1.0 });
    else if (f.kind === 'rollers') for (let u = f.drop / 4; u < f.out; u += f.drop) t.push({ x: f.x + f.dx * f.len * 0.5 + f.nx * u, s: f.s + f.ds * f.len * 0.5 + f.ns * u, up: 1.2 });
  }
  // round the frozen lake
  for (let i = 0; i < 8; i++) t.push({ x: LAKE.x + Math.cos(i * 0.785) * (LAKE.R - 4), s: LAKE.s + Math.sin(i * 0.785) * (LAKE.R - 4), up: 0.9 });
  return t;
}

const BASE_TOKENS = buildTokens();
const WILD_TOKENS = buildWildTokens();
/** The flakes that are always in the same place (the ones over the houses' roofs come on top, in TOKENS). */
export const FIXED_TOKENS = [...BASE_TOKENS, ...WILD_TOKENS];
export const OBSTACLES = buildObstacles();
export const GATES = buildGates();

// ---- the forest: all over the mountain, off the groomed middle, with glades; every tree is solid ----
export const LIFT_X = -50;

/** A way through the trees beside the run, every 110 m or so on each side. */
const glade = (x: number, s: number) => Math.sin(s * 0.057 + (x < 0 ? 0 : 2.6) + Math.abs(x) * 0.02) > 0.8;

/** How far (x, s) is from the slalom line, straight from gate to gate. */
export function gateDist(x: number, s: number): number {
  let best = Infinity;
  for (let i = 0; i < GATES.length; i++) {
    const a = GATES[i], b = GATES[Math.min(i + 1, GATES.length - 1)];
    if (Math.max(a.s, b.s) < s - 12 || a.s > s + 12) continue;
    const dx = b.x - a.x, ds = b.s - a.s, l = dx * dx + ds * ds;
    const t = l ? Math.min(1, Math.max(0, ((x - a.x) * dx + (s - a.s) * ds) / l)) : 0;
    best = Math.min(best, Math.hypot(a.x + dx * t - x, a.s + ds * t - s), Math.abs(x - a.x) < a.w ? Math.abs(s - a.s) + Math.max(0, Math.abs(x - a.x) - a.w / 2) : Infinity);
  }
  return best;
}
// ---- fixed places: the town's street, square, rink and church, the lift's two stations, the village's chapel and tree ----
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
/** The old village: the lit tree beside the start, and the chapel on the right with its clock tower at the street. */
export const VTREE = { x: -17, s: -11, r: 1.7, h: 9 };
export const CHAPEL = { x: 23.2, s: 30, hx: 4, hs: 2.8, wall: 4.2, roof: 3.4, tower: 1.35, towerX: 18, towerH: 10 };
/** The chairlift's top station, up a lane off the start on the left. */
export const LIFT_TOP = { s: -20, hx: 3.5, hs: 4.5, wheel: 4.4 };

/** The ski jet rental on the right, just inside the town: where the one you can rent stands, and the hut behind it. */
export const RENT = { x: 11.9, s: 1895, yaw: -0.2, reach: 16 };
export const HUT = { x: 18.4, s: 1895, hx: 1.7, hs: 2.5, h: 3 };

// ---- the houses: new ones every time (see homes.ts) ----
const area = (x: number, s: number, hu: number, hv: number): Area => ({ x, s, yaw: 0, hu, hv });
const KEEP: Area[] = [
  area(0, -6, 13, 24), area(VTREE.x, VTREE.s, 3, 3), area(-16.6, 1, 2, 2), area(17.6, -17.5, 2, 6), // the start and its square
  area(CHAPEL.x, CHAPEL.s, CHAPEL.hx + 1.2, CHAPEL.hs + 1.2), area(CHAPEL.towerX, CHAPEL.s, 2.6, 2.6),
  area(LIFT_X, LIFT_TOP.s, 5, 7), area((LIFT_X - 15) / 2, LIFT_TOP.s, (-LIFT_X - 15) / 2, 2.2), area(LIFT_X, 900, 4.8, 1000),
  area(PIPE.x, (PIPE.s0 + PIPE.s1) / 2, PIPE_HALF + 7, (PIPE.s1 - PIPE.s0) / 2 + 25), // the halfpipe, with room to fly out
  area(0, (TOWN_S0 + CHURCH_TOWER_S) / 2, 8, (CHURCH_TOWER_S - TOWN_S0) / 2), area(0, (SQUARE.s0 + SQUARE.s1) / 2, SQUARE.half - 0.5, (SQUARE.s1 - SQUARE.s0) / 2 + 1.5),
  area(CHURCH.x, CHURCH.s - 2, CHURCH.hx + 3, CHURCH.hs + 5), area(LIFT_X, LIFT_BASE.s, LIFT_BASE.hx + 3, LIFT_BASE.hs + 3),
  area(16.2, RENT.s, 4.8, 4.6),
  area((LIFT_X - STREET) / 2, LIFT_BASE.s, (-LIFT_X - STREET) / 2, LIFT_BASE.lane + 0.8),
];
export const planFor = (seed: number): Home[] => planHomes(seeded(seed * 7919 + 17), {
  posts: [...OBSTACLES, { x: CHAPEL.towerX, s: CHAPEL.s, r: 2 }, { x: CHAPEL.x, s: CHAPEL.s, r: 5 }, VTREE], // nothing solid in the way onto a roof
  keep: KEEP, flakes: FIXED_TOKENS, line: gateDist, drops: DROPS, rails: JIB_SPANS,
});
export const HOMES = planFor(SEED);
export const HOME_MAP = new HomeMap(HOMES);
/** A roof in the way of a fixed flake takes its place: the roof has its own. */
export const TOKENS: Token[] = [...FIXED_TOKENS.filter((t) => !HOMES.some((h) => h.drift && Math.abs(h.s - t.s) < 40 && (areaDist(footprint(h), t.x, t.s) < 1.8 || areaDist(wayOn(h), t.x, t.s) < 0.5))), ...roofFlakes(HOMES)];

/** Too near the slalom line or a park obstacle for a tree. */
const offLimits = (x: number, s: number) =>
  gateDist(x, s) < 4 || OBSTACLES.some((o) => Math.abs(o.s - s) < 5 && Math.hypot(o.x - x, o.s - s) < 5);

function buildForest(): Obstacle[] {
  const rnd = seeded(99);
  const out: Obstacle[] = [];
  const near = (x: number, s: number, d: number) => BASE_TOKENS.some((t) => Math.abs(t.s - s) < d && Math.hypot(t.x - x, t.s - s) < d);
  const STEP = 6.5;
  for (let s = -BACK + 12; s < HILL_L - 10; s += STEP) for (let x0 = 8 - WORLD_X; x0 <= WORLD_X - 8; x0 += STEP) {
    const x = x0 + rnd(-2.6, 2.6), ss = s + rnd(-2.6, 2.6), a = Math.abs(x);
    // clumps and clearings
    const clump = 0.5 + 0.5 * Math.sin(x * 0.05 + ss * 0.031) * Math.sin(ss * 0.021 - x * 0.043);
    let d: number;
    const b = a - ridgeSwing(ss);                              // the ridges swing out at the town
    if (ss > TOWN_S0 - 25 && a < 75) d = 0;                    // the town has its own
    else if (ss > -46 && ss < 256) d = a < 49 ? 0 : 0.25 * clump; // the top village, a thin wood behind it
    else if (ss < -40) d = a < 34 ? 0.05 * clump : 0.35 * clump; // the back side: open powder up the middle
    else if (a < 22.5) d = a > 15.5 && a < 17.5 && !inClear(ss) ? 0.12 : 0; // the run, with a few loose trees at its edge
    else if (ss > 1080 && ss < 1400 && a < 38) d = 0;           // the slalom goes round the halfpipe
    else if (b < 48) d = glade(x, ss) ? 0.06 : 0.6 + 0.35 * clump; // deep forest right beside the run, with glades to dive into
    else if (b < 66) d = glade(x, ss) ? 0.06 : 0.45 * clump;    // the ridges
    else if (b < 120) d = 0.42 * clump + 0.06;                  // the steep forest faces
    else if (b < 150) d = 0.25 * clump;                         // the valley floors
    else d = 0.28;                                              // the walls
    if (Math.abs(x - LIFT_X) < 4.5 && ss > -30) d = 0;
    if (rnd() >= d) continue;
    if (DROPS.some((p) => Math.hypot(p.x - x, p.s - ss) < 14) || near(x, ss, 3) || (a < 42 && offLimits(x, ss))) continue;
    const h = rnd(3.6, 8.5);
    out.push({ x, s: ss, r: 0.32 + h * 0.07, h, kind: 'tree' });
  }
  return out;
}
/** Boulders out in the wild (solid, all the time): off the park, clear of the hits, the drop points and the flakes. */
function buildBoulders(): Obstacle[] {
  const rnd = seeded(4242);
  const out: Obstacle[] = [];
  for (let tries = 0; out.length < 80 && tries < 8000; tries++) {
    const side = rnd() < 0.5 ? -1 : 1, x = side * rnd(50, 176), s = rnd(-320, 1840), a = Math.abs(x);
    const r = rnd(0.7, 1.9), h = r * rnd(0.9, 1.4);
    if (s > 1760 && a < 110) continue;
    if (Math.abs(x - LIFT_X) < 5) continue;
    if (DROPS.some((p) => Math.hypot(p.x - x, p.s - s) < 25) || inHit(x, s, 4)) continue;
    if (FIXED_TOKENS.some((k) => Math.abs(k.s - s) < 7 && Math.hypot(k.x - x, k.s - s) < 7)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.s - s) < 14)) continue;
    out.push({ x, s, r, h, kind: 'rock' });
  }
  return out.sort((p, q) => p.s - q.s);
}
export const BOULDERS = buildBoulders();

/** A log cabin by the frozen lake in the back basin. */
export const CABIN = { x: -34, s: -278, hx: 3.4, hs: 2.8, wall: 2.8, roof: 2 };

// the forest, kept off the wild's hits, its flakes, its boulders and the cabin
export const FOREST = buildForest().filter((o) =>
  !inHit(o.x, o.s) &&
  !WILD_TOKENS.some((k) => Math.abs(k.s - o.s) < 3.5 && Math.hypot(k.x - o.x, k.s - o.s) < 3.5) &&
  !BOULDERS.some((b) => Math.abs(b.s - o.s) < 4 && Math.hypot(b.x - o.x, b.s - o.s) < b.r + o.r + 1) &&
  Math.hypot(o.x - CABIN.x, o.s - CABIN.s) > 8 && !(Math.abs(o.x) < 60 && inTheWay(HOMES, o.x, o.s, o.r + 1)));

/** Everything solid out in the wild besides the forest: the boulders and the cabin (as a round post). */
export const WILD_SOLID: Obstacle[] = [...BOULDERS, { x: CABIN.x, s: CABIN.s, r: 4, h: CABIN.wall + CABIN.roof, kind: 'rock' }];

