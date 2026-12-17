import { describe, expect, test } from 'vitest';
import { KICKERS, baseHeight, hill } from '../src/terrain';
import { newRider, stepRider, type Rider, type RiderInput, type StepEvents } from '../src/rider';
import { OBSTACLES, TOKENS } from '../src/course';
import { TILE_L, TILE_S0 } from '../src/tracks';
import {
  JIBS, LINES, RAIL, bumpJibs, leadSpan, makeLine, newJibState, noGrindEvents, park, pointAt, project, stepGrind, tickJibs, tryMount,
  type GrindEvents, type Jib, type JibState,
} from '../src/rails';

const H = 1 / 120;
const none: RiderInput = { steer: 0, brake: 0, jump: false };
const ev = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a long plain rail for the balance tests, and a short one for the exit tests
const longRail: Jib = { type: 'rail', x: 0, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 300, up: 0.8 }, { s: 350, up: 0.8 }] };
const LONG = [makeLine(longRail)];
const SHORT = [makeLine({ type: 'rail', x: 0, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 300, up: 0.8 }, { s: 306, up: 0.8 }] })];

/** A rider dropping onto the start of the first line from just above it. */
function dropOn(lines: typeof LONG, opts: { heading?: number; lat?: number; above?: number; speed?: number } = {}): Rider {
  const l = lines[0], p = pointAt(l, 0.5);
  const sp = opts.speed ?? 14, hd = opts.heading ?? 0;
  const r = newRider(hill, p.x + (opts.lat ?? 0), p.z);
  r.air = true; r.y = p.y + (opts.above ?? 0.2);
  r.vx = Math.sin(hd) * sp; r.vz = -Math.cos(hd) * sp; r.vy = -1.5;
  return r;
}

/** Ride a grind to its end; `steer` is the balance input for each step. */
function grind(r: Rider, js: JibState, lines: typeof LONG, steer: (js: JibState) => number, limit = 20, jumpAt = -1) {
  let end: GrindEvents['grindEnd'] = null, t = 0;
  const e = ev();
  while (js.grind && t < limit) {
    const ge = noGrindEvents();
    stepGrind(r, { steer: steer(js), brake: 0, jump: jumpAt >= 0 && t >= jumpAt }, js, H, e, ge, lines);
    if (ge.grindEnd) end = ge.grindEnd;
    t += H;
  }
  return { end, t, ev: e };
}

/** A player who keeps the balance in the middle: pushes against the lean and how fast it is moving. */
const balancer = (js: JibState) => (js.grind ? Math.max(-1, Math.min(1, -(2 * js.grind.bal + 0.4 * js.grind.balV))) : 0);

describe('where they are', () => {
  test('there are 8 to 12, a mix of rails and boxes, kinked ones too', () => {
    expect(JIBS.length).toBeGreaterThanOrEqual(8);
    expect(JIBS.length).toBeLessThanOrEqual(12);
    expect(JIBS.some((j) => j.type === 'box')).toBe(true);
    expect(JIBS.some((j) => j.type === 'rail')).toBe(true);
    expect(JIBS.some((j) => j.pts.length > 2)).toBe(true);
  });

  test('every top stays above the snow and on the run', () => {
    for (const l of LINES) {
      expect(Math.abs(l.jib.x)).toBeLessThan(20);
      for (let d = 0; d <= l.length; d += 0.25) {
        const p = pointAt(l, d);
        expect(p.y - baseHeight(p.x, p.z)).toBeGreaterThan(0.2);
      }
    }
  });

  test('clear of the kicker lines, the glade, rocks and snowflakes', () => {
    for (const j of JIBS) {
      const [a] = leadSpan(j), b = j.pts[j.pts.length - 1].s;
      expect(a > 330 || b < 262).toBe(true); // the glade
      for (const k of KICKERS) {
        const overlap = a < k.s0 + k.L + 30 && b > k.s0 - 10;
        if (overlap) expect(Math.abs(k.x - j.x) - k.w / 2).toBeGreaterThan(6);
      }
      // nothing in the way from the ramp to a few metres after the end (where you land)
      for (const o of OBSTACLES) {
        const ds = o.s < a ? a - o.s : o.s > b + 6 ? o.s - b - 6 : 0;
        expect(Math.hypot(o.x - j.x, ds) - o.r).toBeGreaterThan(2);
      }
      for (const t of TOKENS) {
        const ds = t.s < a ? a - t.s : t.s > b ? t.s - b : 0;
        expect(Math.hypot(t.x - j.x, ds)).toBeGreaterThan(1.5);
      }
    }
  });

  test('no ramp sits across two track tiles', () => {
    for (const j of JIBS) {
      const [a, b] = leadSpan(j);
      expect(Math.floor((a - TILE_S0) / TILE_L)).toBe(Math.floor((b - TILE_S0) / TILE_L));
    }
  });

  test('a ramp meets the start of its box', () => {
    for (const l of LINES) {
      if (l.jib.lead !== 'ramp') continue;
      expect(park.height(l.jib.x, -(l.s[0] - 0.01))).toBeCloseTo(l.y[0], 1);
    }
  });
});

describe('getting on', () => {
  test('dropping onto a rail along it locks on: a 50-50', () => {
    const js = newJibState(seeded(1)), ge = noGrindEvents();
    const r = dropOn(LONG);
    expect(tryMount(r, none, js, ge, LONG)).toBe(true);
    expect(ge.grindStart?.kind).toBe('50-50');
    expect(r.x).toBe(0);
    expect(r.y).toBeCloseTo(project(LONG[0], r.x, r.z).y, 5);
    expect(r.air).toBe(false);
  });

  test('coming in across, or holding a skid, turns it into a slide', () => {
    let js = newJibState(seeded(1)), ge = noGrindEvents();
    expect(tryMount(dropOn(LONG, { heading: 0.8 }), none, js, ge, LONG)).toBe(true);
    expect(ge.grindStart?.kind).toBe('Slide');
    js = newJibState(seeded(1)); ge = noGrindEvents();
    expect(tryMount(dropOn(LONG), { steer: 0, brake: 1, jump: false }, js, ge, LONG)).toBe(true);
    expect(ge.grindStart?.kind).toBe('Slide');
  });

  test('a box gives box names', () => {
    const box = [makeLine({ ...longRail, type: 'box', w: 0.6 })];
    const js = newJibState(seeded(1)), ge = noGrindEvents();
    expect(tryMount(dropOn(box), none, js, ge, box)).toBe(true);
    expect(ge.grindStart?.kind).toBe('Box 50-50');
  });

  test('too far to the side, too low, too high or too far across: no lock', () => {
    const miss = (o: Parameters<typeof dropOn>[1]) => tryMount(dropOn(LONG, o), none, newJibState(seeded(1)), noGrindEvents(), LONG);
    expect(miss({ lat: 0.7 })).toBe(false);
    expect(miss({ above: -0.6 })).toBe(false);
    expect(miss({ above: 0.9 })).toBe(false);
    expect(miss({ heading: 1.35 })).toBe(false);
    expect(miss({ lat: 0.3 })).toBe(true);
  });

  test('riding straight down the warm-up ramp gets you on the box', () => {
    const r = newRider(hill, 0, -40);
    r.v = 12;
    const js = newJibState(seeded(3));
    let start: GrindEvents['grindStart'] = null;
    for (let t = 0; t < 4 && !start; t += H) {
      const e = ev(), ge = noGrindEvents();
      stepRider(r, none, park, H, e);
      tryMount(r, none, js, ge);
      if (!start) bumpJibs(r, js, e);
      start = ge.grindStart;
      expect(e.hit).toBe(0);
    }
    expect(start?.kind).toBe('Box 50-50');
    expect(start?.line).toBe(0);
  });

  test('a tap on the bump pops you onto a higher rail', () => {
    const i = JIBS.findIndex((j) => j.lead === 'bump');
    const l = LINES[i];
    const r = newRider(hill, l.jib.x, -(l.s[0] - 12));
    r.v = 14;
    const js = newJibState(seeded(4));
    let start: GrindEvents['grindStart'] = null, jumped = false;
    for (let t = 0; t < 3 && !start; t += H) {
      const e = ev(), ge = noGrindEvents();
      const jump = !jumped && -r.z > l.s[0] - 3.5;
      if (jump) jumped = true;
      stepRider(r, { steer: 0, brake: 0, jump }, park, H, e);
      tryMount(r, none, js, ge);
      start = ge.grindStart;
    }
    expect(start?.line).toBe(i);
  });

  test('riding into the end of a high rail without a jump bumps you off', () => {
    const l = LONG[0];
    const r = newRider(hill, 0, -(l.s[0] - 3));
    r.v = 12;
    const js = newJibState(seeded(5));
    let hit = 0;
    for (let t = 0; t < 1; t += H) {
      const e = ev(), ge = noGrindEvents();
      stepRider(r, none, hill, H, e);
      if (!tryMount(r, none, js, ge, LONG)) bumpJibs(r, js, e, LONG);
      hit = Math.max(hit, e.hit);
      expect(js.grind).toBe(null);
    }
    expect(hit).toBeGreaterThan(5);
    expect(-r.z).toBeLessThan(l.s[0]);
  });
});

describe('on the rail', () => {
  test('with good balance you stay on the whole long rail and leave clean', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const js = newJibState(seeded(seed));
      const r = dropOn(LONG, { speed: 12 });
      tryMount(r, none, js, noGrindEvents(), LONG);
      const { end } = grind(r, js, LONG, balancer);
      expect(end?.exit).toBe('end');
      expect(end?.clean).toBe(true);
      expect(end!.metres).toBeGreaterThan(45);
    }
  });

  test('with no input you nearly always stay on the rails in the park', () => {
    let falls = 0, rides = 0;
    for (const l of LINES) for (let seed = 1; seed <= 30; seed++) {
      const js = newJibState(seeded(seed));
      const r = dropOn([l], { speed: 12 });
      if (!tryMount(r, none, js, noGrindEvents(), [l])) continue;
      rides++;
      if (grind(r, js, [l], () => 0).end?.exit === 'fall') falls++;
    }
    expect(rides).toBeGreaterThan(200);
    expect(falls / rides).toBeLessThan(0.05);
  });

  test('holding a drag to one side takes you off that side, slower', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const js = newJibState(seeded(seed));
      const r = dropOn(LONG, { speed: 12 });
      tryMount(r, none, js, noGrindEvents(), LONG);
      const before = js.grind!.v;
      const { end, t, ev: e } = grind(r, js, LONG, () => 1);
      expect(end?.exit).toBe('fall');
      expect(end?.clean).toBe(false);
      expect(end!.side).toBe(1);
      expect(t).toBeLessThan(3);
      expect(r.air).toBe(true);
      expect(e.takeoff).toBe(true);
      expect(Math.sign(r.vx)).toBe(end!.side);
      expect(Math.hypot(r.vy, r.vz)).toBeLessThan(before + 12 * t);
    }
  });

  test('the balance leans the way it is falling and drags push it back', () => {
    const js = newJibState(seeded(9));
    const r = dropOn(LONG);
    tryMount(r, none, js, noGrindEvents(), LONG);
    js.grind!.bal = 0; js.grind!.balV = 0; js.grind!.push = 0; js.grind!.pushTo = 0; js.grind!.pushT = 10;
    for (let i = 0; i < 20; i++) stepGrind(r, { steer: 1, brake: 0, jump: false }, js, H, ev(), noGrindEvents(), LONG);
    expect(js.grind!.bal).toBeGreaterThan(0);
  });

  test('gravity along the rail speeds you up, friction is there', () => {
    const js = newJibState(seeded(1));
    const r = dropOn(LONG, { speed: 8 });
    tryMount(r, none, js, noGrindEvents(), LONG);
    const v0 = js.grind!.v;
    for (let i = 0; i < 60; i++) { stepGrind(r, { steer: 0, brake: 0, jump: false }, js, H, ev(), noGrindEvents(), LONG); js.grind!.bal = 0; js.grind!.balV = 0; }
    expect(js.grind!.v).toBeGreaterThan(v0);
    expect(r.y).toBeCloseTo(project(LONG[0], r.x, r.z).y, 5);
  });

  test('at the end you fly off along the rail with its speed', () => {
    const js = newJibState(seeded(2));
    const r = dropOn(SHORT, { speed: 14 });
    tryMount(r, none, js, noGrindEvents(), SHORT);
    let v = 0;
    const e = ev();
    while (js.grind) {
      v = js.grind.v;
      const ge = noGrindEvents();
      stepGrind(r, { steer: balancer(js), brake: 0, jump: false }, js, H, e, ge, SHORT);
      if (ge.grindEnd) {
        expect(ge.grindEnd.exit).toBe('end');
        expect(ge.grindEnd.clean).toBe(true);
      }
    }
    const dir = SHORT[0].dir[0];
    expect(r.air).toBe(true);
    expect(e.takeoff).toBe(true);
    expect(Math.hypot(r.vx, r.vy, r.vz)).toBeCloseTo(v, 0);
    expect(r.vy / r.vz).toBeCloseTo(dir[1] / dir[2], 5);
    expect(-r.z).toBeCloseTo(SHORT[0].s[1], 5);
    // and you come down on the snow after it
    let landed = false;
    for (let i = 0; i < 400 && !landed; i++) { const e2 = ev(); stepRider(r, none, hill, H, e2); landed = e2.land > 0; }
    expect(landed).toBe(true);
  });

  test('a tap pops you off into the air, clean', () => {
    const js = newJibState(seeded(3));
    const r = dropOn(LONG);
    tryMount(r, none, js, noGrindEvents(), LONG);
    const { end } = grind(r, js, LONG, balancer, 20, 0.3);
    expect(end?.exit).toBe('pop');
    expect(end?.clean).toBe(true);
    expect(r.air).toBe(true);
    expect(r.vy).toBeGreaterThan(LONG[0].dir[0][1] * Math.abs(r.vz) + RAIL.POP * 0.9);
  });

  test('you cannot lock straight back on after falling off', () => {
    const js = newJibState(seeded(1));
    const r = dropOn(LONG, { speed: 12 });
    tryMount(r, none, js, noGrindEvents(), LONG);
    grind(r, js, LONG, () => 1);
    r.x = 0; r.y = project(LONG[0], r.x, r.z).y + 0.1;
    expect(tryMount(r, none, js, noGrindEvents(), LONG)).toBe(false);
    tickJibs(js, 2);
    expect(tryMount(r, none, js, noGrindEvents(), LONG)).toBe(true);
  });
});
