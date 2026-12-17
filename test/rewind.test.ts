import { describe as group, expect, test } from 'vitest';
import { Rewind, blendRider, blendTricks, copyTricks } from '../src/rewind';
import { hill } from '../src/terrain';
import { newRider } from '../src/rider';
import { newTricks } from '../src/tricks';

group('rewind buffer', () => {
  test('keeps a snapshot every 0.1 s, and only the last 10 s', () => {
    const rw = new Rewind<number>(10, 0.1);
    for (let i = 0; i <= 1500; i++) rw.record(i / 120, () => i / 120); // 12.5 s at 120 steps a second
    expect(rw.size).toBeLessThanOrEqual(101);
    expect(rw.newest).toBeGreaterThan(12.4);
    expect(rw.newest - rw.oldest).toBeLessThanOrEqual(10 + 1e-6);
    expect(rw.newest - rw.oldest).toBeGreaterThan(9.8);
  });

  test('finds the two snapshots either side of a time, and clamps to what it has', () => {
    const rw = new Rewind<number>(10, 0.1);
    for (let i = 0; i <= 20; i++) rw.record(i * 0.1, () => i);
    const m = rw.at(0.55)!;
    expect(m.a).toBe(5);
    expect(m.b).toBe(6);
    expect(m.k).toBeCloseTo(0.5, 5);
    expect(rw.at(-3)!.a).toBe(0);
    expect(rw.at(99)!.b).toBe(20);
    expect(new Rewind<number>().at(1)).toBeNull();
  });

  test('cutting drops what came after, and recording carries on from there', () => {
    const rw = new Rewind<number>(10, 0.1);
    for (let i = 0; i <= 50; i++) rw.record(i * 0.1, () => i);
    rw.cut(2.05);
    expect(rw.newest).toBeCloseTo(2, 5);
    expect(rw.at(4)!.a).toBe(20);
    expect(rw.record(2.1, () => 99)).toBe(true);
    expect(rw.at(2.1)!.a).toBe(99);
    rw.clear();
    expect(rw.size).toBe(0);
  });

  test('wraps round the ring many times without losing order', () => {
    const rw = new Rewind<number>(1, 0.1);
    for (let i = 0; i < 1000; i++) rw.record(i * 0.1, () => i);
    const m = rw.at(rw.newest - 0.25)!;
    expect(m.b - m.a).toBe(1);
    expect(m.b).toBe(997);
  });
});

group('rewind blending', () => {
  test('the rider moves smoothly between snapshots and turns the short way round', () => {
    const a = newRider(hill, 0, -10), b = newRider(hill, 2, -14);
    a.yaw = 3.0; b.yaw = -3.0; // 0.28 rad apart across the back
    const out = blendRider(newRider(hill), a, b, 0.5);
    expect(out.x).toBeCloseTo(1, 5);
    expect(out.z).toBeCloseTo(-12, 5);
    expect(Math.abs(out.yaw)).toBeGreaterThan(3.1);
  });

  test('a copy of the tricks shares nothing, and blending leaves the snapshots alone', () => {
    const t = newTricks();
    t.grabTime.mute = 0.5;
    const c = copyTricks(t);
    c.grabTime.mute = 2;
    expect(t.grabTime.mute).toBe(0.5);
    const a = newTricks(), b = newTricks();
    b.spin = Math.PI;
    const m = blendTricks(a, b, 0.5);
    expect(m.spin).toBeCloseTo(Math.PI / 2, 5);
    expect(b.spin).toBe(Math.PI);
  });
});
