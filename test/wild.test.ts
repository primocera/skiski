import { describe, expect, test } from 'vitest';
import { DROPS, WORLD_X, baseHeight, hill } from '../src/terrain';
import { newRider, stepRider, wrap, type StepEvents } from '../src/rider';
import { HITS, LAKE, inHit, reach, type Hit } from '../src/wild';
import { BOULDERS, FOREST, GATES, TOKENS, WILD_SOLID, gateDist, hitFlight } from '../src/course';

const H = 1 / 120;

/** The hit you would take off from at (x, s): near its lip, on a pillow, the spine or the rollers. */
function hitAt(x: number, s: number): Hit | undefined {
  return HITS.find((f) => {
    if (x < f.x0 || x > f.x1 || s < f.s0 || s > f.s1) return false;
    if (f.kind === 'pillows') return f.domes.some((d) => Math.hypot(x - d.x, s - d.s) < d.R + 1);
    const px = x - f.x, ps = s - f.s, v = px * f.dx + ps * f.ds, u = px * f.nx + ps * f.ns;
    if (v < 0 || v > f.len) return false;
    if (f.kind === 'spine') return Math.abs(u) < f.up;
    if (f.kind === 'rollers') return u > 0 && u < f.out;
    return u > -f.up - 3 && u < f.drop + 3;
  });
}

interface Ride { airs: Hit[]; worst: number; slowest: number; x: number; s: number; t: number }

/**
 * A simple bot: from a drop point it steers for each point in turn (passing one when it is level with it
 * down the hill), with a little braking only if it gets very fast. Rides until `untilS` or `seconds`.
 */
function rideLine(id: string, points: [number, number][], seconds: number, untilS?: number): Ride {
  const d = DROPS.find((p) => p.id === id)!;
  const r = newRider(hill, d.x, -d.s);
  r.yaw = d.yaw; r.v = 2;
  const back = d.s < -60 ? -1 : 1; // which way is down the hill
  const out: Ride = { airs: [], worst: 0, slowest: 99, x: 0, s: 0, t: 0 };
  let k = 0;
  for (let i = 0; i < seconds / H; i++) {
    const s = -r.z;
    while (k < points.length && (points[k][1] - s) * back < 2) k++;
    let steer = 0;
    if (k < points.length) {
      const want = Math.atan2(points[k][0] - r.x, points[k][1] - s);
      steer = Math.max(-1, Math.min(1, wrap(want - r.yaw) * 2.5));
    }
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, { steer: r.air ? 0 : steer, brake: 0, jump: false }, hill, H, ev);
    if (ev.takeoff) { const f = hitAt(r.x, -r.z); if (f) out.airs.push(f); }
    if (ev.land) out.worst = Math.max(out.worst, ev.land);
    if (i * H > 3 && !r.air) out.slowest = Math.min(out.slowest, r.v);
    out.t = i * H;
    if (untilS !== undefined && (-r.z - untilS) * back > 0) break;
  }
  out.x = r.x; out.s = -r.z;
  return out;
}

describe('the wild', () => {
  test('there are plenty of hits of every kind, off the park', () => {
    for (const k of ['lip', 'cornice', 'cliff', 'knoll', 'rollers', 'spine', 'pillows'] as const) expect(HITS.filter((f) => f.kind === k).length).toBeGreaterThan(0);
    expect(HITS.length).toBeGreaterThan(40);
    for (const f of HITS) {
      // the back side's open middle may hold hits; the front face's park and its edges never do
      if (f.s0 > -40) expect(Math.min(Math.abs(f.x0), Math.abs(f.x1))).toBeGreaterThan(48);
      // and no drop point sits on one
      for (const d of DROPS) expect(inHit(d.x, d.s, 6)).toBe(false);
      expect(reach(f)[1]).toBeGreaterThan(0);
    }
  });

  test('every hit throws you in the air and you land softly, at the speeds you meet it', () => {
    for (const f of HITS) {
      if (f.kind === 'pillows' || f.kind === 'rollers') continue;
      const back = f.s < -60 && f.kind === 'cornice';
      const speeds = back ? [9, 12] : f.kind === 'knoll' ? [12, 17, 22] : f.kind === 'cliff' ? [10, 14, 18] : f.kind === 'spine' ? [16, 20] : [8, 11, 13]; // ridge lips: turning off the ridge top
      const turn = f.kind === 'knoll' ? 0 : f.kind === 'spine' ? 0.8 : 0.35;
      for (const v of speeds) {
        const fl = hitFlight(f, v, turn);
        const where = `${f.kind} at x ${f.x.toFixed(0)} s ${f.s.toFixed(0)}, ${v} m/s`;
        expect(fl.path.length, where).toBeGreaterThan(30); // a quarter second or more in the air
        expect(fl.land, where).toBeGreaterThan(0);
        expect(fl.land, where).toBeLessThan(12);
        expect(fl.after, where).toBeGreaterThan(5); // still going afterwards
      }
    }
  });

  test('left ridge: down the cliff band into the valley, over the knolls and rollers', () => {
    const r = rideLine('left', [[-75, 290], [-100, 330], [-130, 385], [-134, 430], [-134, 600], [-134, 700], [-134, 820], [-134, 900]], 60, 900);
    expect(r.s).toBeGreaterThan(900);
    expect(r.slowest).toBeGreaterThan(4);
    expect(r.worst).toBeLessThan(12);
    expect(r.airs.some((f) => f.kind === 'cliff')).toBe(true);
    expect(r.airs.filter((f) => f.kind === 'knoll').length).toBeGreaterThanOrEqual(2);
  });

  test('right ridge: off the cliff band and down the right valley', () => {
    const r = rideLine('right', [[76, 664], [100, 700], [130, 745], [134, 760], [134, 930], [134, 1210], [134, 1300]], 60, 1300);
    expect(r.s).toBeGreaterThan(1300);
    expect(r.slowest).toBeGreaterThan(4);
    expect(r.worst).toBeLessThan(12);
    expect(r.airs.some((f) => f.kind === 'cliff')).toBe(true);
    expect(r.airs.filter((f) => f.kind === 'knoll').length).toBeGreaterThanOrEqual(2);
  });

  test('back side: across to the cliff band, then down over the knoll to the lake', () => {
    const r = rideLine('back', [[28, -92], [28, -140], [10, -200], [0, -240]], 40, -250);
    expect(r.s).toBeLessThan(-250);
    expect(r.slowest).toBeGreaterThan(4);
    expect(r.worst).toBeLessThan(12);
    expect(r.airs.some((f) => f.kind === 'cliff')).toBe(true);
    expect(r.airs.some((f) => f.kind === 'knoll')).toBe(true);
  });

  test('a pillow line pops you from pillow to pillow', () => {
    for (const f of HITS.filter((h) => h.kind === 'pillows')) {
      const d0 = f.domes[0];
      const r = newRider(hill, d0.x - f.dx * 14, -(d0.s - f.ds * 14));
      r.yaw = Math.atan2(f.dx, f.ds); r.v = 11;
      let airs = 0, worst = 0, k = 0;
      for (let i = 0; i < 8 / H && k < f.domes.length; i++) {
        const d = f.domes[k];
        if ((r.x - d.x) * f.dx + (-r.z - d.s) * f.ds > 0) k++;
        const want = Math.atan2(d.x - r.x, d.s + r.z);
        const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
        stepRider(r, { steer: r.air ? 0 : Math.max(-1, Math.min(1, wrap(want - r.yaw) * 2)), brake: 0, jump: false }, hill, H, ev);
        if (ev.takeoff) airs++;
        if (ev.land) worst = Math.max(worst, ev.land);
      }
      expect(airs, `pillows at ${f.x} ${f.s}`).toBeGreaterThanOrEqual(3);
      expect(worst, `pillows at ${f.x} ${f.s}`).toBeLessThan(12);
      expect(r.v).toBeGreaterThan(5);
    }
  });

  test('no pits: nowhere on or round a hit is lower than everything around it', () => {
    for (const f of HITS) {
      for (let s = f.s0 - 10; s <= f.s1 + 10; s += 2.5) for (let x = f.x0 - 10; x <= f.x1 + 10; x += 2.5) {
        if (s < -262) continue; // the back basin is where the mountain ends
        const y = baseHeight(x, -s);
        let low = true;
        for (const d of [3, 9]) for (let k = 0; k < 8 && low; k++) {
          const a = (k * Math.PI) / 4;
          if (baseHeight(x + Math.cos(a) * d, -(s + Math.sin(a) * d)) < y) low = false;
        }
        expect(low, `pit at ${x} ${s}`).toBe(false);
      }
    }
  }, 60000);

  test('flakes ride the lines: over the hits, clear of trees and boulders', () => {
    const wild = TOKENS.filter((t) => Math.abs(t.x) > 48 || t.s < -60).filter((t) => hitAt(t.x, t.s) || Math.hypot(t.x - LAKE.x, t.s - LAKE.s) < LAKE.R);
    expect(wild.length).toBeGreaterThan(80);
    for (const t of wild) {
      for (const o of FOREST) if (Math.abs(o.s - t.s) < 3) expect(Math.hypot(o.x - t.x, o.s - t.s), `tree by flake ${t.x} ${t.s}`).toBeGreaterThan(2.5);
      for (const b of BOULDERS) expect(Math.hypot(b.x - t.x, b.s - t.s)).toBeGreaterThan(5);
    }
  });

  test('boulders stay out in the wild, off the hits and clear of the drop points', () => {
    expect(BOULDERS.length).toBeGreaterThan(50);
    expect(WILD_SOLID.length).toBe(BOULDERS.length + 1);
    for (const b of BOULDERS) {
      expect(Math.abs(b.x)).toBeGreaterThan(49);
      expect(inHit(b.x, b.s)).toBe(false);
      for (const d of DROPS) expect(Math.hypot(b.x - d.x, b.s - d.s)).toBeGreaterThan(20);
    }
  });
});

describe('the forest', () => {
  test('the straight run and the slalom line are clear of trees', () => {
    for (const o of FOREST) {
      if (o.s < -40) continue; // the back side
      expect(Math.abs(o.x) - o.r, `tree in the run at ${o.x} ${o.s}`).toBeGreaterThan(12);
      expect(gateDist(o.x, o.s) - o.r, `tree on the slalom line at ${o.x} ${o.s}`).toBeGreaterThan(2);
      for (const g of GATES) if (Math.abs(g.s - o.s) < 3) expect(Math.abs(g.x - o.x)).toBeGreaterThan(g.w / 2 + 1);
    }
  });

  test('room for the top village, deep forest close to the run below it, and not too many trees in all', () => {
    expect(FOREST.filter((o) => o.s > -40 && o.s < 250 && Math.abs(o.x) < 48).length).toBe(0);
    for (const side of [-1, 1]) for (let s = 270; s < 1070; s += 100)
      expect(FOREST.filter((o) => o.x * side > 22 && o.x * side < 46 && o.s >= s && o.s < s + 100).length, `${side} ${s}`).toBeGreaterThan(12);
    expect(FOREST.length).toBeLessThanOrEqual(6600);
  });

  test('nothing locks you in: from the run you ride out through the trees and over the ridge on both sides', () => {
    for (const side of [-1, 1]) for (const s0 of [300, 650, 1000, 1550]) {
      const r = newRider(hill, side * 20, -s0);
      r.yaw = side * 0.95; r.v = 16;
      let out = 0;
      for (let i = 0; i < 14 / H && out < 80; i++) {
        stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, { takeoff: false, land: 0, hit: 0 });
        out = Math.max(out, r.x * side);
      }
      expect(out, `${side} ${s0}`).toBeGreaterThan(80);
    }
  });

  test('no pits anywhere on the mountain above the town', () => {
    for (let s = -255; s < 1850; s += 5) for (let x = 5 - WORLD_X; x < WORLD_X - 5; x += 5) {
      const y = baseHeight(x, -s);
      let low = true;
      for (const d of [4, 10, 20]) for (let k = 0; k < 8 && low; k++) {
        const a = (k * Math.PI) / 4;
        if (Math.abs(x + Math.cos(a) * d) < WORLD_X && baseHeight(x + Math.cos(a) * d, -(s + Math.sin(a) * d)) < y) low = false;
      }
      expect(low, `pit at ${x} ${s}`).toBe(false);
    }
  }, 60000);
});
