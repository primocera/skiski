import { describe, expect, test } from 'vitest';
import { baseHeight } from '../src/terrain';
import { FOREST, OBSTACLES, WILD_SOLID, seeded } from '../src/course';
import { PostGrid } from '../src/rider';
import { Herd, KINDS, NATURE, type You } from '../src/animals';
import { wildLand } from '../src/land';
import { TOWN_TREES, townColliders } from '../src/town';
import { villageColliders } from '../src/villagemap';

const DT = 1 / 60;
const town = townColliders(), top = villageColliders();
const post = (o: { x: number; s: number; r: number; h: number }) => ({ x: o.x, z: -o.s, r: o.r, top: baseHeight(o.x, -o.s) + o.h });
const land = wildLand([new PostGrid([...[...FOREST, ...OBSTACLES, ...WILD_SOLID].map(post), ...town.posts, ...top.posts])], [...town.blocks, ...top.blocks]);
const herd = (seed = 5) => new Herd(land, seeded(seed), TOWN_TREES);

describe('the animals', () => {
  test('squirrels in town, the rest out on the mountain, nobody inside anything', () => {
    for (const seed of [1, 2, 3]) {
      const all = herd(seed).all;
      const of = (k: string) => all.filter((a) => a.kind === k);
      for (const k of KINDS) expect(of(k).length, k).toBeGreaterThan(9);
      expect(of('squirrel').filter((a) => a.s > 1870).length).toBeGreaterThan(10);
      for (const a of all) {
        expect(land.blocked(a.x, a.s, NATURE[a.kind].r)).toBe(false);
        if (a.kind !== 'squirrel') expect(a.s).toBeLessThan(1850);
      }
      expect(all.length).toBeLessThan(220);
    }
  });

  test('left alone they stay about home and never walk into anything', () => {
    const H = herd();
    for (const k of KINDS) {
      const a = H.all.find((q) => q.kind === k)!;
      let moved = 0, x = a.x, s = a.s;
      for (let t = 0; t < 60; t += DT) {
        H.update(DT, a.homeX, a.homeS, null);
        moved += Math.hypot(a.x - x, a.s - s); x = a.x; s = a.s;
        expect(land.blocked(a.x, a.s, NATURE[k].r * 0.9)).toBe(false);
      }
      expect(moved, k).toBeGreaterThan(1);
      expect(Math.hypot(a.x - a.homeX, a.s - a.homeS), k).toBeLessThan(NATURE[k].roam + 14);
    }
  });

  test('they look up when you come near, and get away from you when you come closer', () => {
    const H = herd();
    for (const k of KINDS.filter((q) => q !== 'squirrel')) {
      const a = H.all.find((q) => q.kind === k)!, N = NATURE[k], you: You = { x: a.x + N.run * 1.5, s: a.s, v: 0, loud: 1 };
      for (let t = 0; t < 0.3; t += DT) H.update(DT, a.x, a.s, you);
      expect(a.doing, k).toBe('watch');
      you.x = a.x + N.run * 0.7; you.s = a.s;
      let far = 0;
      for (let t = 0; t < 5; t += DT) { H.update(DT, a.x, a.s, you); far = Math.max(far, Math.hypot(a.x - you.x, a.s - you.s)); }
      expect(far, k).toBeGreaterThan(N.run * 1.2);
    }
  });

  test('a squirrel runs up the nearest tree, waits there, and comes down when you have gone', () => {
    const H = herd();
    const a = H.all.filter((q) => q.kind === 'squirrel').find((q) => land.tree(q.x, q.s, 6))!;
    const you: You = { x: a.x + 3, s: a.s, v: 0, loud: 1 };
    let up = 0;
    for (let t = 0; t < 8; t += DT) { H.update(DT, a.x, a.s, you); up = Math.max(up, a.climb); }
    expect(a.doing).toBe('up');
    expect(up).toBeGreaterThan(0.8);
    you.x += 60;
    for (let t = 0; t < 12; t += DT) H.update(DT, a.x, a.s, you);
    expect(a.doing).toBe('calm');
    expect(a.climb).toBe(0);
  });
});
