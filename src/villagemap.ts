// The old village at the top of the mountain, as plain data (no three.js): the square at the start, the
// chapel and the lift's top station, which are always there, and between the houses (homes.ts, new every
// time) the lantern masts with their strings of lights, small firs, firewood and shovelled snow.
import { START_S, baseHeight } from './terrain';
import { CHAPEL, HOMES, LIFT_TOP, LIFT_X, VTREE, seeded } from './course';
import { areaDist, footprint, inTheWay, toWorld, type Home } from './homes';
import { SEED } from './seed';
import type { Block, Post } from './rider';
import type { Pool } from './glowmap';

export { CHAPEL, LIFT_TOP, VTREE } from './course';
export const VILLAGE = { s0: -34, s1: 248 };

interface Rect { x: number; s: number; hx: number; hs: number; h: number }
interface Round { x: number; s: number; r: number; h: number }
/** A string of lights between two points (heights above sea level), sagging in the middle. */
export interface String3 { a: [number, number, number]; b: [number, number, number]; sag: number; across: boolean }

// ---- where everything stands ----
interface Layout {
  houses: Home[];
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
const ground = (x: number, s: number) => baseHeight(x, -s);

export function layout(homes: readonly Home[], seed: number): Layout {
  const rnd = seeded(seed * 31 + 1871), C = CHAPEL, T = LIFT_TOP;
  const L: Layout = {
    houses: homes.filter((h) => h.zone === 'village'), stalls: [], masts: [], strings: [], trees: [], piles: [], logs: [], liftPosts: [],
    well: { x: -16.6, s: 1, r: 1.1, h: 1.1 },
    chapel: { x: C.x, s: C.s, hx: C.hx, hs: C.hs, h: C.wall + C.roof },
    tower: { x: C.towerX, s: C.s, hx: C.tower, hs: C.tower, h: C.towerH + 5 },
  };
  for (const s of [-21, -14]) L.stalls.push({ x: 17.6, s, hx: 1.1, hs: 1.45, h: 3.2, side: 1 });
  for (const sx of [-1, 1]) for (const ss of [-1, 1]) L.liftPosts.push({ x: LIFT_X + sx * 2.9, s: T.s + ss * 3.6, r: 0.15, h: 5.6 });
  L.liftPosts.push({ x: LIFT_X, s: T.s, r: 0.4, h: T.wheel });
  const rects = () => [L.chapel, L.tower, ...L.stalls, ...L.logs], rounds = () => [VTREE, L.well, ...L.masts, ...L.trees, ...L.piles];
  /** Room for something r wide here: off the run, clear of everything standing and of every way over a roof. */
  const free = (x: number, s: number, r: number) => Math.abs(x) - r > 14.6 && Math.abs(x - LIFT_X) > 4.6 + r && !inTheWay(L.houses, x, s, r + 0.3)
    && !rects().some((q) => Math.abs(q.x - x) < q.hx + r + 0.3 && Math.abs(q.s - s) < q.hs + r + 0.3) && !rounds().some((q) => Math.hypot(q.x - x, q.s - s) < q.r + r + 0.3);

  // masts here and there down both sides. Strings cross the run high up, at any angle, but not over the
  // jumps: there they go from mast to mast along the edges, out of everyone's way in the air
  const top = (m: Round, h: number): [number, number, number] => [m.x, ground(m.x, m.s) + h, m.s];
  const mast = (x: number, s: number): Round => ({ x, s, r: 0.14, h: MAST_H });
  const clearOver = (l: String3) => { for (let t = 0; t <= 1; t += 0.05) { const x = l.a[0] + (l.b[0] - l.a[0]) * t, s = l.a[2] + (l.b[2] - l.a[2]) * t; if (Math.abs(x) < 14.5 && l.a[1] + (l.b[1] - l.a[1]) * t - l.sag * 4 * t * (1 - t) - ground(x, s) < 6.6) return false; } return true; };
  for (let s = -29; s < 246; s += rnd(12, 29)) {
    const jumps = s > 80 && s < 210;
    for (let k = 0; k < 14; k++) {
      if (jumps) {
        const m = mast((rnd() < 0.5 ? -1 : 1) * rnd(16.6, 20), s + rnd(-5, 5));
        if (m.s < 84 || m.s > 207 || !free(m.x, m.s, 0.2)) continue;
        L.masts.push(m);
        break;
      }
      const a = mast(-rnd(15, 18.5), s + rnd(-6, 6)), b = mast(rnd(15, 18.5), s + rnd(-6, 6));
      if ([a, b].some((m) => (m.s > 82 && m.s < 208) || !free(m.x, m.s, 0.2))) continue;
      const l: String3 = { a: top(a, TIE), b: top(b, TIE), sag: rnd(0.8, 1.2), across: true };
      if (!clearOver(l)) continue;
      L.masts.push(a, b); L.strings.push(l);
      break;
    }
  }
  for (const side of [-1, 1]) {
    const row = L.masts.filter((m) => m.x * side > 0).sort((a, b) => a.s - b.s);
    for (let i = 1; i < row.length; i++) if (row[i].s - row[i - 1].s < 30 && rnd() < 0.7) L.strings.push({ a: top(row[i - 1], SIDE_TIE), b: top(row[i], SIDE_TIE), sag: rnd(0.6, 1), across: false });
  }

  // round the houses
  const by = (h: Home): [number, number] => { const a = rnd(0, 6.28), k = rnd(1.1, 1.7); return toWorld(h, Math.cos(a) * (h.hu + k), Math.sin(a) * (h.hv + k)); };
  for (const h of L.houses) for (let k = 0; k < 3; k++) {
    const [x, s] = by(h), what = rnd();
    if (areaDist(footprint(h), x, s) < 0.5) continue;
    if (what < 0.4) { const t = { x, s, r: 0.5, h: rnd(1.5, 2.8) }; if (free(x, s, 0.5)) L.trees.push(t); }
    else if (what < 0.65) { if (free(x, s, 1.4)) L.logs.push({ x, s, hx: 1.4, hs: 0.36, h: rnd(0.7, 1.2) }); }
    else { const r = rnd(0.6, 1.1); if (free(x, s, r)) L.piles.push({ x, s, r, h: r * rnd(0.7, 0.9) }); }
  }
  return L;
}
export const VMAP = layout(HOMES, SEED);

/** Everything solid in the village but the houses (those are in HOME_MAP). */
export function villageColliders(L: Layout = VMAP): { blocks: Block[]; posts: Post[] } {
  const block = (r: Rect): Block => ({ x: r.x, z: -r.s, hx: r.hx, hz: r.hs, top: ground(r.x, r.s) + r.h });
  const post = (c: Round): Post => ({ x: c.x, z: -c.s, r: c.r, top: ground(c.x, c.s) + c.h });
  return {
    blocks: [block(L.chapel), block(L.tower), ...L.stalls.map(block), ...L.logs.map(block)],
    posts: [...L.masts, ...L.trees, ...L.piles, ...L.liftPosts, L.well, VTREE].map(post),
  };
}

/** The light the houses throw on the snow: from the door and windows at the low end, and all round. */
export const homePools = (homes: readonly Home[]): Pool[] => homes.flatMap((h) => {
  const [x, s] = toWorld(h, 0, h.hv + 0.6);
  return [{ x, s, r: 3.8, amt: 0.6 }, { x: h.x, s: h.s, r: Math.max(h.hu, h.hv) + 4, amt: 0.3 }];
});

/** The light the village throws on the snow: its lanterns, stalls, the lit tree, the arch. */
export function villagePools(): Pool[] {
  const L = VMAP, out: Pool[] = [];
  for (const m of L.masts) out.push({ x: m.x - Math.sign(m.x) * 0.5, s: m.s, r: 4.6, amt: 0.6 });
  for (const t of L.stalls) out.push({ x: t.x - t.side * 2, s: t.s, r: 3, amt: 0.6 });
  for (const t of L.trees) out.push({ x: t.x, s: t.s, r: 2, amt: 0.4 });
  out.push({ x: CHAPEL.towerX - 2, s: CHAPEL.s, r: 6, amt: 0.6 }, { x: LIFT_X, s: LIFT_TOP.s, r: 7, amt: 0.8 }, { x: 0, s: START_S, r: 8, amt: 0.4 });
  out.push({ x: VTREE.x, s: VTREE.s, r: 6, amt: 0.6 }, { x: VTREE.x, s: VTREE.s, r: 4.5, amt: 0.4, color: [1, 0.2, 0.22] });
  return out;
}
