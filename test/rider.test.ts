import { describe, expect, test } from 'vitest';
import { hill, KICKERS, height } from '../src/terrain';
import { newRider, stepRider, type Rider, type RiderInput, type StepEvents } from '../src/rider';

const H = 1 / 120;
const none: RiderInput = { steer: 0, brake: 0, jump: false };

function ride(r: Rider, seconds: number, inp: RiderInput = none, onEvent?: (ev: StepEvents, r: Rider) => void) {
  for (let i = 0; i < seconds / H; i++) {
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, inp, hill, H, ev);
    onEvent?.(ev, r);
  }
}

describe('the test hill', () => {
  test('goes down the whole way to the end', () => {
    expect(height(0, -100)).toBeLessThan(height(0, -10));
    expect(height(0, -300)).toBeLessThan(height(0, -100));
  });
  test('a kicker rises to its height at the lip and drops behind it', () => {
    const k = KICKERS[0];
    const z = -(k.s0 + k.L);
    expect(height(k.x, z + 0.01) - height(k.x, z - 0.2)).toBeGreaterThan(k.H * 0.9);
  });
});

describe('the rider', () => {
  test('speeds up going down the hill', () => {
    const r = newRider(hill);
    ride(r, 4);
    expect(r.v).toBeGreaterThan(10);
    expect(r.z).toBeLessThan(-20);
  });

  test('flies off the first kicker and lands again further down', () => {
    const r = newRider(hill);
    let tookOff = 0, landed = 0, maxAbove = 0;
    ride(r, 14, none, (ev, rr) => {
      if (ev.takeoff && !tookOff) tookOff = -rr.z;
      if (ev.land && tookOff && !landed) landed = -rr.z;
      if (rr.air) maxAbove = Math.max(maxAbove, rr.y - height(rr.x, rr.z));
    });
    const lip = KICKERS[0].s0 + KICKERS[0].L;
    expect(tookOff).toBeGreaterThan(lip - 1);
    expect(tookOff).toBeLessThan(lip + 1);
    expect(landed - tookOff).toBeGreaterThan(8);
    expect(maxAbove).toBeGreaterThan(1.5);
  });

  test('steering moves across the hill, braking slows down', () => {
    const a = newRider(hill), b = newRider(hill);
    ride(a, 3); ride(b, 3);
    ride(a, 1.5, { steer: 1, brake: 0, jump: false });
    expect(a.x).toBeGreaterThan(2);
    const before = b.v;
    ride(b, 1, { steer: 0, brake: 1, jump: false });
    expect(b.v).toBeLessThan(before - 4);
  });

  test('a jump leaves the snow', () => {
    const r = newRider(hill);
    ride(r, 2);
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, { steer: 0, brake: 0, jump: true }, hill, H, ev);
    expect(ev.takeoff).toBe(true);
    expect(r.air).toBe(true);
  });
});
