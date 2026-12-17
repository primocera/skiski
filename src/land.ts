// What the animals know of the mountain: where they can stand and go, and the tree to run up.
import { HILL_L, KICKERS, PIPE, PIPE_HALF, WORLD_X, BACK } from './terrain';
import { FOREST, HOMES } from './course';
import { areaDist, footprint } from './homes';
import type { Block, PostGrid } from './rider';
import { TOWN_TREES } from './town';
import type { Land, Tree } from './animals';

const CELL = 12;
const key = (i: number, j: number) => (i + 500) * 4096 + (j + 500);

export function wildLand(posts: readonly PostGrid[], blocks: readonly Block[]): Land {
  // every tree, by the square it stands in (the forest's firs are cones 0.31 of their height wide)
  const trees = new Map<number, Tree[]>();
  for (const t of [...TOWN_TREES, ...FOREST.map((f) => ({ x: f.x, s: f.s, r: f.h * 0.31, h: f.h - 0.3 }))]) {
    const k = key(Math.floor(t.x / CELL), Math.floor(t.s / CELL)), l = trees.get(k);
    if (l) l.push(t); else trees.set(k, [t]);
  }
  const feet = HOMES.map(footprint);
  return {
    blocked(x, s, r) {
      if (Math.abs(x) > WORLD_X - 22 || s < 30 - BACK || s > HILL_L - 75) return true;
      if (Math.abs(x - PIPE.x) < PIPE_HALF + 2 && s > PIPE.s0 - 14 && s < PIPE.s1 + 14) return true;
      if (KICKERS.some((k) => Math.abs(k.x - x) < k.w / 2 + 0.5 && s > k.s0 - 1 && s < k.s0 + k.L + 1)) return true;
      for (const g of posts) for (const p of g.near(x, -s)) if (Math.hypot(p.x - x, p.z + s) < p.r + r) return true;
      for (const b of blocks) if (Math.abs(b.x - x) < b.hx + r && Math.abs(b.z + s) < b.hz + r) return true;
      return HOMES.some((h, i) => Math.abs(h.s - s) < 25 && Math.abs(h.x - x) < 25 && areaDist(feet[i], x, s) < r + 0.2);
    },
    tree(x, s, d) {
      let best: Tree | null = null, near = d;
      const i0 = Math.floor(x / CELL), j0 = Math.floor(s / CELL);
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const t of trees.get(key(i, j)) ?? []) {
        const q = Math.hypot(t.x - x, t.s - s);
        if (q < near) { near = q; best = t; }
      }
      return best;
    },
  };
}
