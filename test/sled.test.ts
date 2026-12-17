import { describe, expect, test } from 'vitest';
import { TOWN_S0, baseHeight, hill } from '../src/terrain';
import { HOMES, HUT, RENT } from '../src/course';
import { areaDist, footprint } from '../src/homes';
import { newRider, type StepEvents } from '../src/rider';
import { SLED, stepSled } from '../src/sled';
import { townColliders } from '../src/town';
import { RENT_PRICE, addFlakes, isUnlocked, lifetime, rent, rentPrice, skisById, wallet, type Store } from '../src/gear';

const DT = 1 / 120;
const ev = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });
const drive = (r: ReturnType<typeof newRider>, inp: { gas: number; brake: number; steer: number }, secs: number) => { for (let t = 0; t < secs; t += DT) stepSled(r, inp, hill, DT, ev()); };
const store = (): Store => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };

describe('the ski jet', () => {
  test('it drives from the town to the top of the mountain, and is quicker down', () => {
    const r = newRider(hill, 0, -1850); r.v = 0; r.yaw = Math.PI;
    let t = 0;
    for (; t < 240 && -r.z > 20; t += DT) { r.x = 30; stepSled(r, { gas: 1, brake: 0, steer: 0 }, hill, DT, ev()); }
    expect(-r.z).toBeLessThanOrEqual(20);
    expect(t).toBeLessThan(130);
    const d = newRider(hill, 30, -40); d.v = 0;
    drive(d, { gas: 1, brake: 0, steer: 0 }, 8);
    expect(d.v).toBeGreaterThan(SLED.TOP * 0.85);
  });

  test('it climbs the steep back side too', () => {
    const r = newRider(hill, 0, 230); r.v = 0; r.yaw = 0;
    drive(r, { gas: 1, brake: 0, steer: 0 }, 20);
    expect(r.z).toBeLessThan(80);
  });

  test('let go and it stops, and stays put on a slope; pull down and it backs up', () => {
    const r = newRider(hill, 0, -1910); r.v = 15;
    drive(r, { gas: 0, brake: 0, steer: 0 }, 7);
    expect(Math.abs(r.v)).toBeLessThan(0.3);
    const p = newRider(hill, 30, -80); p.v = 0;
    const z = p.z;
    drive(p, { gas: 0, brake: 0, steer: 0 }, 3);
    expect(Math.abs(p.z - z)).toBeLessThan(0.5);
    drive(r, { gas: 0, brake: 1, steer: 0 }, 2);
    expect(r.v).toBeLessThan(-2);
  });

  test('it turns even when it stands still, and never leaves the snow in a bad state', () => {
    const r = newRider(hill, 0, -1910); r.v = 0;
    drive(r, { gas: 0.2, brake: 0, steer: 1 }, 2);
    expect(Math.abs(r.yaw)).toBeGreaterThan(0.6);
    const q = newRider(hill, 0, -100);
    for (let i = 0; i < 60 * 120; i++) {
      stepSled(q, { gas: 1, brake: 0, steer: Math.sin(i * 0.004) }, hill, DT, ev());
      if (!Number.isFinite(q.x + q.y + q.z + q.v)) throw new Error('bad number');
      expect(q.y).toBeGreaterThanOrEqual(baseHeight(q.x, q.z) - 0.6);
    }
  });

  test('the hut stands inside the town, clear of the houses, with room round the machines', () => {
    expect(RENT.s).toBeGreaterThan(TOWN_S0);
    const { blocks, posts } = townColliders();
    for (const h of HOMES) for (const s of [RENT.s - 3, RENT.s, RENT.s + 3]) expect(areaDist(footprint(h), RENT.x, s)).toBeGreaterThan(1.5);
    for (const h of HOMES) expect(areaDist(footprint(h), HUT.x, HUT.s)).toBeGreaterThan(2);
    for (const p of posts) expect(Math.hypot(p.x - RENT.x, -p.z - RENT.s)).toBeGreaterThan(p.r + 1.2);
    for (const b of blocks) expect(Math.max(Math.abs(b.x - RENT.x) - b.hx, Math.abs(-b.z - RENT.s) - b.hz)).toBeGreaterThan(1.2);
  });
});

describe('paying for it', () => {
  test('the first ride is free, then it costs flakes, and your skis stay unlocked', () => {
    const s = store();
    expect(rentPrice(s)).toBe(0);
    expect(rent(s)).toBe(true);
    expect(rentPrice(s)).toBe(RENT_PRICE);
    expect(rent(s)).toBe(false); // nothing to pay with
    addFlakes(s, 26);
    expect(rent(s)).toBe(true);
    expect(wallet(s)).toBe(26 - RENT_PRICE);
    expect(rent(s)).toBe(true);
    expect(rent(s)).toBe(false);
    expect(lifetime(s)).toBe(26);
    expect(isUnlocked(skisById('pink')!, lifetime(s))).toBe(true);
  });
});
