import { describe, expect, test } from 'vitest';
import { DROPS, PIPE, PIPE_HALF, baseHeight, pipeAmt } from '../src/terrain';
import { newRider, pipeLaunch, stepRider, type Rider, type StepEvents } from '../src/rider';
import { park } from '../src/rails';
import { newTricks, pipeLanding, stepTricks, type TrickInput } from '../src/tricks';

const H = 1 / 120;
const ev = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });
const DROP = DROPS.find((d) => d.id === 'pipe')!;

interface Hit { s: number; air: number; time: number; impact: number }
interface Run { hits: Hit[]; reverts: number }

/**
 * A steering bot like a thumb on the phone: once the pipe is deep enough, drag towards the other
 * wall until you face about `aim` radians off straight down the hill, then let go. After each air
 * (or a slide back off a wall) go for the other wall. With `hold` it keeps dragging to stay on that line.
 */
function ride(r: Rider, aim: number, hold = false): Run {
  let side = 1, held = true, pipeAir = false, top = -1e9, reverts = 0;
  const hits: Hit[] = [];
  for (let t = 0; t < 70 && -r.z < PIPE.s1 - PIPE.ease; t += H) {
    const e = ev();
    let steer = 0;
    if (!r.air && pipeAmt(-r.z) > 0.5) {
      const off = side * aim - r.yaw;
      if (Math.abs(off) < 0.15) held = false;
      steer = (held || hold) && Math.abs(off) > 0.15 ? Math.sign(off) : 0;
    }
    stepRider(r, { steer, brake: 0, jump: false }, park, H, e);
    if (e.takeoff && pipeLaunch(r)) { pipeAir = true; top = -1e9; }
    // height above the coping beside you
    if (r.air && pipeAir) top = Math.max(top, r.y - baseHeight(PIPE.x + Math.sign(r.x - PIPE.x) * PIPE_HALF, r.z));
    if (e.land && pipeAir) { hits.push({ s: -r.z, air: top, time: r.airTime, impact: e.land }); pipeAir = false; side = -side; held = true; }
    if (e.revert) { reverts++; side = -side; held = true; }
  }
  return { hits, reverts };
}

const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** Wall to wall for the whole pipe, with fun airs and soft landings. */
function expectFlow({ hits, reverts }: Run) {
  expect(reverts).toBe(0);
  expect(hits.length).toBeGreaterThanOrEqual(5);
  expect(hits[0].s).toBeLessThan(PIPE.s0 + 40);
  expect(hits[hits.length - 1].s).toBeGreaterThan(PIPE.s1 - PIPE.ease - 30);
  for (let i = 1; i < hits.length; i++) expect(hits[i].s - hits[i - 1].s).toBeLessThan(26);
  const airs = hits.map((h) => h.air);
  expect(median(airs)).toBeGreaterThan(1.5);
  expect(median(airs)).toBeLessThan(3.5);
  for (const a of airs) { expect(a).toBeGreaterThan(1); expect(a).toBeLessThan(4.5); }
  // long enough in the air to spin, and back in high on the wall where it is steep: no slam
  for (const h of hits) { expect(h.time).toBeGreaterThan(1.1); expect(h.impact).toBeLessThan(5); }
}

describe('the halfpipe', () => {
  test('drop in at 10 m/s and carve wall to wall all the way down', () => {
    for (const aim of [0.8, 1.0, 1.2]) {
      for (const hold of [false, true]) {
        const r = newRider(park, PIPE.x, -PIPE.s0); r.v = 10;
        expectFlow(ride(r, aim, hold));
      }
    }
  });

  test('from the halfpipe drop point too', () => {
    for (const aim of [0.8, 1.0, 1.2]) {
      const r = newRider(park, DROP.x, -DROP.s); r.yaw = DROP.yaw; r.v = 2;
      expectFlow(ride(r, aim));
    }
  });

  test('riding straight down the middle with no input goes right through', () => {
    for (const [s, v] of [[DROP.s, 2], [1000, 15]]) {
      const r = newRider(park, 0, -s); r.v = v;
      let maxX = 0, maxLand = 0;
      for (let t = 0; t < 40 && -r.z < PIPE.s1 + 5; t += H) {
        const e = ev();
        stepRider(r, { steer: 0, brake: 0, jump: false }, park, H, e);
        if (-r.z > PIPE.s0 && -r.z < PIPE.s1) maxX = Math.max(maxX, Math.abs(r.x - PIPE.x));
        if (e.land) maxLand = Math.max(maxLand, e.land);
      }
      expect(-r.z).toBeGreaterThan(PIPE.s1);
      expect(maxX).toBeLessThan(1);
      expect(r.v).toBeGreaterThan(12);
      // a fast drop in (and the kick out at the bottom) lands softly
      expect(maxLand).toBeLessThan(6.5);
    }
  });

  test('too slow for the top of the wall: you slide back down it, riding switch', () => {
    const s = (PIPE.s0 + PIPE.s1) / 2;
    const r = newRider(park, PIPE.x + 2, -s); r.yaw = Math.PI / 2; r.v = 7;
    let reverted = false, took = false;
    for (let i = 0; i < 600; i++) {
      const e = ev();
      stepRider(r, { steer: 0, brake: 0, jump: false }, park, H, e);
      reverted ||= !!e.revert; took ||= e.takeoff;
    }
    expect(took).toBe(false);
    expect(reverted).toBe(true);
    expect(Math.abs(r.x - PIPE.x)).toBeLessThan(PIPE_HALF - 1);
    expect(r.v).toBeGreaterThan(3);
  });

  test('a carve that does not reach the top turns back down the wall by itself', () => {
    const s = (PIPE.s0 + PIPE.s1) / 2;
    const r = newRider(park, PIPE.x, -s); r.yaw = 0.9; r.v = 9;
    let reverted = false, back = false;
    for (let i = 0; i < 480; i++) {
      const e = ev();
      stepRider(r, { steer: 0, brake: 0, jump: false }, park, H, e);
      reverted ||= !!e.revert;
      if (r.x > PIPE.floor + 1 && r.yaw < 0) back = true;
    }
    expect(reverted).toBe(false);
    expect(back).toBe(true);
  });

  test('spins: no spin lands fakie, a 180 lands forwards, a 360 fakie again', () => {
    const spin = (halves: number) => {
      const r = newRider(park, PIPE.x, -PIPE.s0); r.v = 10;
      const t = newTricks();
      let pipeAir = false;
      for (let i = 0; i < 60 / H; i++) {
        const e = ev();
        let steer = 0;
        if (!r.air && pipeAmt(-r.z) > 0.5) { const off = 1 - r.yaw; steer = Math.abs(off) > 0.15 ? Math.sign(off) : 0; }
        stepRider(r, { steer, brake: 0, jump: false }, park, H, e);
        if (e.takeoff && pipeLaunch(r)) pipeAir = true;
        // drag to spin, let go a quarter turn early: it carries on round and settles
        const inp: TrickInput = { x: pipeAir && t.spin < halves * Math.PI - 1.6 ? 1 : 0, y: 0, grab: false, grabDir: 'mute', pivot: false };
        const tev = stepTricks(t, r, inp, H, e);
        if (tev.landing && pipeAir) {
          expect(tev.landing.result).not.toBe('crash');
          pipeLanding(t, tev.landing);
          return t.switch;
        }
      }
      throw new Error('never got air off the wall');
    };
    expect(spin(0)).toBe(true);
    expect(spin(1)).toBe(false);
    expect(spin(2)).toBe(true);
  });
});
