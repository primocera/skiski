// The old village at the top of the mountain, as plain data (no three.js): where its houses, masts and
// strings of lights stand down both sides of the first part of the run, what is solid, and the two
// snowed-in barn roofs you can ride up and jump off. The run itself stays open: nothing solid within 15 m
// of the middle.
import { START_S, baseHeight } from './terrain';
import { FOREST, LIFT_X, seeded } from './course';
import type { Block, Post } from './rider';
import type { Pool } from './glowmap';

export const VILLAGE = { s0: -34, s1: 248 };
/** The houses stand back from the jump line here (its airs drift sideways). */
const JUMPS = { s0: 100, s1: 200 };
/** The lit tree beside the start, and the chapel on the right: its clock tower stands at the street. */
export const VTREE = { x: -17, s: -11, r: 1.7, h: 9 };
export const CHAPEL = { x: 23.2, s: 30, hx: 4, hs: 2.8, wall: 4.2, roof: 3.4, tower: 1.35, towerX: 18, towerH: 10 };
/** The chairlift's top station, up a lane off the start on the left. */
export const LIFT_TOP = { s: -20, hx: 3.5, hs: 4.5, wheel: 4.4 };

interface Rect { x: number; s: number; hx: number; hs: number; h: number }
interface Round { x: number; s: number; r: number; h: number }
/** An old house: the door stands at the snow on the street side, and stone fills in below down the slope. */
export interface OldHouse {
  x: number; s: number; hx: number; hs: number; wall: number; roof: number; side: number;
  y: number;      // the floor
  low: number;    // the lowest snow under its corners
  door: number;   // the door's s
  chimney: number; // -1, 1, or 0 for none
  look: number;   // 0..1, picks colours
  row: number;    // 0 along the street, 1 behind
}
/** A string of lights between two points (heights above sea level), sagging in the middle. */
export interface String3 { a: [number, number, number]; b: [number, number, number]; sag: number; across: boolean }

// ---- the barn roofs: a snow bank up onto a roof, along it, and off the end ----
export interface Roof { x: number; s0: number; ramp: number; len: number; H: number; w: number }
// (each one inside one tile of the track map, see tracks.ts)
export const ROOFS: Roof[] = [
  { x: -19, s0: 58, ramp: 20, len: 12, H: 2.6, w: 5.6 },
  { x: 21, s0: 182, ramp: 20, len: 12, H: 2.6, w: 5.6 },
];
export const roofEnd = (r: Roof) => r.s0 + r.ramp + r.len;
const ROOF_IN = 15, ROOF_LAND = 45; // metres kept open before the bank and past the end
const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const ROOF_Y = ROOFS.map((r) => [baseHeight(r.x, -r.s0), baseHeight(r.x, -roofEnd(r))]);

/** How much a barn roof and the bank up to it add to the snow at (x, s); freestyle only (see rails.ts park). */
export function roofAdd(x: number, s: number): number {
  for (let i = 0; i < ROOFS.length; i++) {
    const r = ROOFS[i], e = roofEnd(r);
    if (s < r.s0 || s > e || Math.abs(x - r.x) > r.w / 2) continue;
    // level across, and an even slope down the hill under the bank's rise
    const u = (s - r.s0) / (e - r.s0), line = ROOF_Y[i][0] + (ROOF_Y[i][1] - ROOF_Y[i][0]) * u + r.H * smooth((s - r.s0) / r.ramp);
    return Math.max(0, line - baseHeight(x, -s)) * smooth((s - r.s0) / 5);
  }
  return 0;
}

/** The sides of the roofs, in short pieces: solid from beside and below, clear once you are up on top. */
function roofBlocks(): Block[] {
  const out: Block[] = [];
  for (const r of ROOFS) {
    const at = (s: number, x: number) => baseHeight(x, -s) + roofAdd(x, s);
    for (let a = r.s0; a < roofEnd(r) - 0.01; a += 2) {
      let top = Infinity, add = Infinity;
      for (let s = Math.max(r.s0, a - 0.5); s <= Math.min(roofEnd(r), a + 2.5); s += 0.5) for (const k of [-0.98, 0, 0.98]) {
        const x = r.x + (k * r.w) / 2;
        top = Math.min(top, at(s, x)); add = Math.min(add, roofAdd(x, s));
      }
      if (add > 0.4) out.push({ x: r.x, z: -(a + 1), hx: r.w / 2, hz: 1, top: top - 0.15 });
    }
  }
  return out;
}

// ---- where everything stands ----
interface Layout {
  houses: OldHouse[];
  stalls: (Rect & { side: number })[];
  masts: Round[];     // tall poles with a lantern, the strings hang between them
  strings: String3[];
  trees: Round[];     // small lit firs
  piles: Round[];     // shovelled snow
  logs: Rect[];       // stacks of firewood
  well: Round;
  liftPosts: Round[];
  chapel: Rect; tower: Rect;
}
const MAST_H = 8.8, TIE = 8.6, SIDE_TIE = 6.2;
const overlaps = (a: Rect, b: Rect, m = 0) => Math.abs(a.x - b.x) < a.hx + b.hx + m && Math.abs(a.s - b.s) < a.hs + b.hs + m;
const rect = (c: Round): Rect => ({ x: c.x, s: c.s, hx: c.r, hs: c.r, h: c.h });
const ground = (x: number, s: number) => baseHeight(x, -s);

function layout(): Layout {
  const rnd = seeded(1871);
  const C = CHAPEL, T = LIFT_TOP;
  const L: Layout = {
    houses: [], stalls: [], masts: [], strings: [], trees: [], piles: [], logs: [], liftPosts: [],
    well: { x: -16.6, s: 1, r: 1.1, h: 1.1 },
    chapel: { x: C.x, s: C.s, hx: C.hx, hs: C.hs, h: C.wall + C.roof },
    tower: { x: C.towerX, s: C.s, hx: C.tower, hs: C.tower, h: C.towerH + 5 },
  };
  for (const side of [1]) for (const s of [-21, -14]) L.stalls.push({ x: side * 17.6, s, hx: 1.1, hs: 1.45, h: 3.2, side });
  for (const sx of [-1, 1]) for (const ss of [-1, 1]) L.liftPosts.push({ x: LIFT_X + sx * 2.9, s: T.s + ss * 3.6, r: 0.15, h: 5.6 });
  L.liftPosts.push({ x: LIFT_X, s: T.s, r: 0.4, h: T.wheel });
  // kept free: the roofs, the way on and the landings, the lift's line, the lane to its station
  const keep: Rect[] = [
    ...ROOFS.map((r) => ({ x: r.x, s: (r.s0 - ROOF_IN + roofEnd(r) + ROOF_LAND) / 2, hx: r.w / 2 + 0.9, hs: (roofEnd(r) + ROOF_LAND - r.s0 + ROOF_IN) / 2, h: 0 })),
    { x: LIFT_X, s: 100, hx: 4.6, hs: 160, h: 0 },
    { x: (LIFT_X - 15) / 2, s: T.s, hx: (-LIFT_X - 15) / 2, hs: 2.2, h: 0 },
    rect(VTREE), rect(L.well), L.chapel, L.tower, ...L.stalls,
  ];
  const taken: Rect[] = [];
  const tree = (r: Rect, m: number) => FOREST.some((f) => Math.abs(f.x - r.x) < r.hx + f.r + m && Math.abs(f.s - r.s) < r.hs + f.r + m);
  const free = (r: Rect, m = 0.5) => Math.abs(r.x) - r.hx > 15 && !keep.some((k) => overlaps(r, k, m)) && !taken.some((k) => overlaps(r, k, m)) && !tree(r, 0.6);

  // the houses: a row down each side of the run, and a few behind
  for (const side of [-1, 1]) for (const row of [0, 1]) {
    for (let s = VILLAGE.s0 + row * 9; s < VILLAGE.s1 - 7;) {
      const hs = rnd(2.7, 3.5), hx = rnd(3, 4), wall = rnd(3.1, 4.7), roof = rnd(2.1, 3), look = rnd(), jit = rnd(0, 1.5);
      const chimney = rnd() < 0.55 ? (rnd() < 0.5 ? -1 : 1) : 0, gap = rnd(4, 9) + row * rnd(14, 30);
      const c = s + hs, jump = c + hs > JUMPS.s0 && c - hs < JUMPS.s1, front = jump ? 19.6 : c < 6 ? 19 : 16.4;
      let put: OldHouse | null = null;
      for (const f of row ? [front + 11.5, front + 14] : [front, 23.6]) {
        const x = side * (f + hx + jit), r: Rect = { x, s: c, hx, hs, h: wall + roof };
        if (Math.abs(x) + hx > 45.5 || !free(r, 1)) continue;
        const door = c - hs * 0.5, y = ground(x - side * hx, door);
        const corner = [-1, 1].flatMap((a) => [-1, 1].map((b) => ground(x + a * hx, c + b * hs)));
        if (Math.max(...corner) - y > 1.3) continue; // dug in too deep
        put = { x, s: c, hx, hs, wall, roof, side, y, low: Math.min(...corner), door, chimney, look, row };
        break;
      }
      if (!put) { s += 3; continue; }
      L.houses.push(put);
      taken.push({ x: put.x, s: c, hx, hs, h: 0 });
      s = c + hs + gap;
    }
  }

  // masts in pairs, strings across between them high over the run; beside the jump line they stand back
  // and the strings run along the edges instead, out of everyone's way in the air
  const mast = (x: number, s: number) => { const m: Round = { x, s, r: 0.14, h: MAST_H }; L.masts.push(m); taken.push(rect(m)); return m; };
  const top = (m: Round, h: number): [number, number, number] => [m.x, ground(m.x, m.s) + h, m.s];
  for (const s of [-28, -4, 26, 44, 62, 80, 206, 222, 244]) {
    const a = mast(-15.4, s), b = mast(15.4, s);
    L.strings.push({ a: top(a, TIE), b: top(b, TIE), sag: 1.1, across: true });
  }
  for (const s of [98, 116, 134, 152, 170, 188]) for (const side of [-1, 1]) {
    const m: Round = { x: side * 17.6, s, r: 0.14, h: MAST_H };
    if (!keep.some((k) => overlaps(rect(m), k, 0.1)) && !taken.some((k) => overlaps(rect(m), k, 0.2))) mast(m.x, s);
  }
  for (const side of [-1, 1]) {
    const row = L.masts.filter((m) => m.x * side > 0).sort((a, b) => a.s - b.s);
    for (let i = 1; i < row.length; i++) if (row[i].s - row[i - 1].s < 32) L.strings.push({ a: top(row[i - 1], SIDE_TIE), b: top(row[i], SIDE_TIE), sag: 0.8, across: false });
  }

  // by the doors and between the houses
  const add = <T extends Round | Rect>(list: T[], it: T) => {
    const r = 'r' in it ? rect(it as Round) : (it as Rect);
    if (free(r, 0.15)) { list.push(it); taken.push(r); }
  };
  for (const h of L.houses) {
    const out = -h.side, fx = h.x + out * h.hx;
    if (rnd() < 0.6) add(L.trees, { x: fx + out * 0.9, s: h.door + 1.7, r: 0.5, h: rnd(1.6, 2.4) });
    if (rnd() < 0.6) add(L.logs, { x: h.x + h.side * rnd(0, 1), s: h.s + h.hs + 0.5, hx: 1.4, hs: 0.36, h: 1.1 });
    if (rnd() < 0.5) add(L.piles, { x: fx - out * 0.4, s: h.s - h.hs - 1.2, r: rnd(0.6, 0.95), h: rnd(0.5, 0.9) });
  }
  return L;
}
export const VMAP = layout();

/** Everything solid in the village. */
export function villageColliders(): { blocks: Block[]; posts: Post[] } {
  const L = VMAP;
  const block = (r: Rect, y = ground(r.x, r.s)): Block => ({ x: r.x, z: -r.s, hx: r.hx, hz: r.hs, top: y + r.h });
  const post = (c: Round): Post => ({ x: c.x, z: -c.s, r: c.r, top: ground(c.x, c.s) + c.h });
  return {
    blocks: [
      ...L.houses.map((h) => block({ x: h.x, s: h.s, hx: h.hx, hs: h.hs, h: h.wall + h.roof }, h.y)),
      block(L.chapel), block(L.tower), ...L.stalls.map((r) => block(r)), ...L.logs.map((r) => block(r)), ...roofBlocks(),
    ],
    posts: [...L.masts, ...L.trees, ...L.piles, ...L.liftPosts, L.well, VTREE].map(post),
  };
}

/** The light the village throws on the snow: its doors and windows, lanterns, stalls, the lit tree, the arch. */
export function villagePools(): Pool[] {
  const L = VMAP, out: Pool[] = [];
  for (const h of L.houses) out.push({ x: h.x - h.side * (h.hx + 0.8), s: h.door, r: 3.6, amt: 0.5 }, { x: h.x, s: h.s, r: h.hx + 4.5, amt: 0.28 });
  for (const m of L.masts) out.push({ x: m.x - Math.sign(m.x) * 0.5, s: m.s, r: 4.6, amt: 0.6 });
  for (const t of L.stalls) out.push({ x: t.x - t.side * 2, s: t.s, r: 3, amt: 0.6 });
  for (const t of L.trees) out.push({ x: t.x, s: t.s, r: 2, amt: 0.4 });
  out.push({ x: CHAPEL.towerX - 2, s: CHAPEL.s, r: 6, amt: 0.6 }, { x: LIFT_X, s: LIFT_TOP.s, r: 7, amt: 0.8 }, { x: 0, s: START_S, r: 8, amt: 0.4 });
  out.push({ x: VTREE.x, s: VTREE.s, r: 6, amt: 0.6 }, { x: VTREE.x, s: VTREE.s, r: 4.5, amt: 0.4, color: [1, 0.2, 0.22] });
  return out;
}
