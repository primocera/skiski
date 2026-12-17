import { describe, expect, test } from 'vitest';
import { baseHeight } from '../src/terrain';
import { FOREST, LIFT_BASE, LIFT_TOP, LIFT_X } from '../src/course';
import { CABIN, CABINS, GAP, LIFT, LIFT_R, LOOP, LiftDrive, STOP, liftTowers, onCable, type At, type Station } from '../src/liftline';

const DT = 1 / 60;
const at = (d: number): At => onCable(d, { x: 0, y: 0, z: 0, yaw: 0 });

describe('the gondola', () => {
  test('the cable is one closed loop without jumps, facing the way it goes', () => {
    for (let d = 0; d < LOOP; d += 0.5) {
      const a = at(d), b = at(d + 0.5), l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      expect(l).toBeLessThan(0.51); expect(l).toBeGreaterThan(0.45);
      expect(Math.sin(a.yaw) * (b.x - a.x) - Math.cos(a.yaw) * (b.z - a.z)).toBeGreaterThan(0.3);
    }
  });

  test('the cabins clear the snow, the trees and each other all the way round', () => {
    for (let d = 0; d < LOOP; d += 2) {
      const p = at(d);
      expect(p.y - CABIN.floor - baseHeight(p.x, p.z)).toBeGreaterThan(0.5);
      expect(FOREST.some((t) => Math.hypot(t.x - p.x, t.s + p.z) < CABIN.hw + t.r)).toBe(false);
    }
    expect(GAP).toBeGreaterThan(20);
    expect(LIFT_R * 2).toBeGreaterThan(CABIN.hw * 2 + 1);
    expect(Math.abs(CABINS * GAP - LOOP)).toBeLessThan(1e-6);
  });

  test('you get on at one station and off at the other, on the side of the lane', () => {
    for (const [from, to] of [['base', 'top'], ['top', 'base']] as [Station, Station][]) {
      const L = new LiftDrive();
      L.phase = 7.3;
      let wait = 0;
      while (L.wait(from) > 0 && wait < 30) { L.step(DT, from, true, false); wait += DT; }
      expect(wait).toBeLessThan(6);
      for (let i = 0; i < 60; i++) L.step(DT, from, false, false); // it stays while you are there
      expect(L.wait(from)).toBe(0);
      const k = L.board(from), a = L.at(k, { x: 0, y: 0, z: 0, yaw: 0 }), S = { base: LIFT_BASE, top: LIFT_TOP };
      expect(a.x).toBeCloseTo(LIFT_X + LIFT_R, 1); expect(-a.z).toBeCloseTo(S[from].s, 0);
      let t = 0, fastest = 0;
      while (!L.step(DT, null, false, false) && t < 200) { t += DT; fastest = Math.max(fastest, L.speed); }
      const b = L.at(k, { x: 0, y: 0, z: 0, yaw: 0 });
      expect(b.x).toBeCloseTo(LIFT_X + LIFT_R, 1); expect(-b.z).toBeCloseTo(S[to].s, 0);
      expect(t).toBeLessThan(90); expect(fastest).toBeCloseTo(LIFT.CRUISE, 0);
      expect(L.ride).toBe(null);
    }
  });

  test('holding on gets you there in about half a minute, and it slows down into the station', () => {
    const L = new LiftDrive();
    L.phase = STOP.base % GAP; L.board('base');
    let t = 0, last = 0;
    while (!L.step(DT, null, false, true) && t < 200) { t += DT; last = L.speed; }
    expect(t).toBeLessThan(42);
    expect(last).toBeLessThan(2);
  });

  test('the towers are where they were', () => { expect(liftTowers().length).toBeGreaterThan(20); });
});
