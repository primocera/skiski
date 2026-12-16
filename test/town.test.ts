import { describe, expect, test } from 'vitest';
import { FINISH_S } from '../src/terrain';
import { CHURCH, CHURCH_TOWER_S, HOUSES, SQUARE, STREET } from '../src/course';
import { JIBS, leadSpan } from '../src/rails';
import { townColliders } from '../src/town';

const { blocks, posts } = townColliders();

/** Does anything solid reach into this box (x across, s down the hill)? */
function blocked(x0: number, x1: number, s0: number, s1: number): boolean {
  return blocks.some((b) => b.x + b.hx > x0 && b.x - b.hx < x1 && -b.z + b.hz > s0 && -b.z - b.hz < s1)
    || posts.some((p) => p.x + p.r > x0 && p.x - p.r < x1 && -p.z + p.r > s0 && -p.z - p.r < s1);
}

describe('the town', () => {
  test('every house and plenty more is solid', () => {
    expect(blocks.length).toBeGreaterThan(HOUSES.length + 20);
    expect(posts.length).toBeGreaterThan(40);
  });

  test('the finish line is clear across the run', () => {
    expect(blocked(-10, 10, FINISH_S - 1, FINISH_S + 1)).toBe(false);
  });

  test('the street is open from the arch to the square, and from the square to the church', () => {
    const w = STREET - 1.5;
    expect(blocked(-w, w, FINISH_S - 15, SQUARE.s0)).toBe(false);
    expect(blocked(-w, w, SQUARE.s1, CHURCH_TOWER_S - CHURCH.tower - 0.5)).toBe(false);
  });

  test('through the square there is a clear lane each side of the tree and the rink', () => {
    expect(blocked(10.5, 18.5, SQUARE.s0, SQUARE.s1)).toBe(false);
    expect(blocked(-18.5, -10.5, SQUARE.s0, SQUARE.s1)).toBe(false);
  });

  test('the street rails and the snow ramps up to them are clear', () => {
    const town = JIBS.filter((j) => j.pts[0].s > FINISH_S);
    expect(town.length).toBeGreaterThan(0);
    for (const j of town) {
      const [a] = leadSpan(j);
      expect(blocked(j.x - 2, j.x + 2, a - 3, j.pts[j.pts.length - 1].s + 3)).toBe(false);
    }
  });
});
