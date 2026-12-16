import { afterEach, describe, expect, test } from 'vitest';
import { DROPS, FINISH_S, KICKERS, PIPE, PIPE_HALF, baseHeight, features, hill } from '../src/terrain';
import { collide, newRider, stepRider, stepWalk, type StepEvents } from '../src/rider';
import { FOREST, GATES, OBSTACLES, TOKENS } from '../src/course';
import { TILE_L, TILE_S0 } from '../src/tracks';

const H = 1 / 120;
const ev = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });

afterEach(() => { features.kickers = true; });

describe('the course', () => {
  test('a straight run with no input gets past the finish', () => {
    const r = newRider(hill);
    for (let t = 0; t < 240 && -r.z < FINISH_S + 5; t += H) stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev());
    expect(-r.z).toBeGreaterThan(FINISH_S);
  });

  test('the slalom (no kickers) also gets to the finish', () => {
    features.kickers = false;
    const r = newRider(hill);
    for (let t = 0; t < 240 && -r.z < FINISH_S + 5; t += H) stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev());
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
    for (const g of GATES) {
      expect(Math.abs(g.x) + g.w / 2).toBeLessThan(36);
      // never in the halfpipe
      if (g.s > PIPE.s0 && g.s < PIPE.s1) expect(Math.abs(g.x - PIPE.x) - g.w / 2).toBeGreaterThan(PIPE_HALF);
    }
    expect(FOREST.length).toBeGreaterThan(2000);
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

describe('the mountain', () => {
  test('across the halfpipe you fly up off the wall', () => {
    const s = (PIPE.s0 + PIPE.s1) / 2;
    const r = newRider(hill, PIPE.x - 1, -s);
    r.yaw = 1.2; r.v = 13; // across, a little down the hill
    let took = false, top = -1e9;
    for (let i = 0; i < 600 && !took; i++) {
      const e = ev();
      stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, e);
      took = e.takeoff;
    }
    expect(took).toBe(true);
    // straight up, as the game does at the coping
    r.vx = -0.6;
    for (let i = 0; i < 600 && r.air; i++) { stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev()); top = Math.max(top, r.y - baseHeight(r.x, r.z)); }
    expect(top).toBeGreaterThan(0.3);
    expect(r.air).toBe(false);
    expect(Math.abs(r.x - PIPE.x)).toBeLessThan(PIPE_HALF);
  });

  test('every drop point is on open snow and you can get going from it', () => {
    for (const d of DROPS) {
      for (const t of FOREST) expect(Math.hypot(t.x - d.x, t.s - d.s)).toBeGreaterThan(5);
      const r = newRider(hill, d.x, -d.s); r.yaw = d.yaw; r.v = 2;
      for (let i = 0; i < 240; i++) stepRider(r, { steer: 0, brake: 0, jump: false }, hill, H, ev());
      if (d.id !== 'town') expect(r.v).toBeGreaterThan(3);
    }
  });

  test('you can turn right round and ride back across the hill', () => {
    const r = newRider(hill, 0, -60); r.v = 10;
    for (let i = 0; i < 240; i++) stepRider(r, { steer: 1, brake: 0, jump: false }, hill, H, ev());
    expect(Math.abs(r.yaw)).toBeGreaterThan(1.6);
  });

  test('on foot you walk uphill, slowly', () => {
    const r = newRider(hill, 0, -300); r.v = 0;
    const z0 = r.z;
    for (let i = 0; i < 600; i++) stepWalk(r, 0, 1, false, hill, H, ev()); // +z is up the front face
    expect(r.z - z0).toBeGreaterThan(3);
    expect(r.z - z0).toBeLessThan(20);
  });
});
