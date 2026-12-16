import { afterEach, describe, expect, test } from 'vitest';
import { FINISH_S, KICKERS, baseHeight, features, hill } from '../src/terrain';
import { collide, newRider, stepRider, type StepEvents } from '../src/rider';
import { GATES, OBSTACLES, TOKENS } from '../src/course';
import { TILE_L, TILE_S0 } from '../src/tracks';

const H = 1 / 120;
const ev = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });

afterEach(() => { features.kickers = true; });

describe('the course', () => {
  test('a straight run with no input gets past the finish', () => {
    const r = newRider(hill);
    for (let t = 0; t < 120 && -r.z < FINISH_S + 5; t += H) stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev());
    expect(-r.z).toBeGreaterThan(FINISH_S);
  });

  test('the slalom (no kickers) also gets to the finish', () => {
    features.kickers = false;
    const r = newRider(hill);
    for (let t = 0; t < 120 && -r.z < FINISH_S + 5; t += H) stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev());
    expect(-r.z).toBeGreaterThan(FINISH_S);
  });

  test('no kicker sits across two track tiles', () => {
    for (const k of KICKERS) expect(Math.floor((k.s0 - TILE_S0) / TILE_L)).toBe(Math.floor((k.s0 + k.L - TILE_S0) / TILE_L));
  });

  test('has plenty on it', () => {
    expect(TOKENS.length).toBeGreaterThan(60);
    expect(OBSTACLES.filter((o) => o.kind === 'tree').length).toBeGreaterThan(15);
    expect(OBSTACLES.filter((o) => o.kind === 'rock').length).toBeGreaterThan(20);
    expect(GATES.length).toBeGreaterThan(35);
    for (const g of GATES) expect(Math.abs(g.x) + g.w / 2).toBeLessThan(23);
  });
});

describe('hitting things', () => {
  const post = (x: number, z: number) => ({ x, z, r: 0.7, top: baseHeight(x, z) + 4 });

  test('a tree straight ahead stops you short and you lose most of your speed', () => {
    const r = newRider(hill, 0, -300); r.v = 18;
    const e = ev();
    const p = post(0, -301);
    for (let i = 0; i < 30; i++) { stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, e); collide(r, [p], e); }
    expect(e.hit).toBeGreaterThan(10);
    expect(r.v).toBeLessThan(11);
    expect(Math.hypot(r.x - p.x, r.z - p.z)).toBeGreaterThanOrEqual(0.7 + 0.35 - 1e-6);
  });

  test('flying over a low rock is fine', () => {
    const r = newRider(hill, 0, -300); r.v = 18; r.air = true; r.y = baseHeight(0, -300) + 3; r.vz = -18;
    const e = ev();
    collide(r, [{ x: 0, z: -300, r: 0.8, top: baseHeight(0, -300) + 0.9 }], e);
    expect(e.hit).toBe(0);
  });
});
