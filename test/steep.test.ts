// Pre-wind, grabs at landing, walking and the drop map.
import { describe as group, expect, test } from 'vitest';
import { DROPS, hill } from '../src/terrain';
import { TUNE, deepSnow, newRider, walkPace, type StepEvents } from '../src/rider';
import { TRICK, land, landingOdds, newTricks, stepTricks, trickRiderInput, type TrickInput } from '../src/tricks';
import { windFrom } from '../src/input';
import { mapPos } from '../src/dropmap';

const H = 1 / 120;
const idle = (): TrickInput => ({ x: 0, y: 0, grab: false, grabDir: 'mute', pivot: false });
const noEv = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });

group('pre-wind', () => {
  test('a small sideways move while loading winds up; too far or too soon is steering', () => {
    expect(windFrom(5, 3, 390, true)).toBe(0);
    expect(windFrom(35, 4, 390, true)!).toBeGreaterThan(0.9);
    expect(windFrom(-20, 0, 390, true)!).toBeLessThan(-0.5);
    expect(windFrom(30, 0, 390, false)).toBeNull(); // not loading yet: a steer
    expect(windFrom(70, 0, 390, true)).toBeNull();  // too far: a steer
    expect(windFrom(10, 40, 390, true)).toBeNull(); // down: a brake
  });

  test('you take off with a gentle spin the way you wound, and it does not touch the steering', () => {
    const r = newRider(hill);
    r.v = 12;
    const t = newTricks();
    for (let i = 0; i < 0.4 / H; i++) stepTricks(t, r, { ...idle(), x: 0.3, wind: 1 }, H, noEv());
    expect(t.wind).toBeGreaterThan(0.9);
    expect(trickRiderInput(t, { steer: 0.3, brake: 0, jump: true }).steer).toBe(0.3);
    r.air = true; r.airTime = 0;
    stepTricks(t, r, { ...idle(), wind: 1 }, H, { takeoff: true, land: 0, hit: 0 });
    expect(t.windSpin).toBeGreaterThan(4);
    // about a 180 in a one second air without touching anything, not a 360
    for (let i = 0; i < 1 / H; i++) stepTricks(t, r, idle(), H, noEv());
    expect(t.spin).toBeGreaterThan(Math.PI * 0.75);
    expect(t.spin).toBeLessThan(Math.PI * 1.4);
    const l = newTricks();
    for (let i = 0; i < 0.4 / H; i++) stepTricks(l, newRider(hill), { ...idle(), wind: -1 }, H, noEv());
    expect(l.wind).toBeLessThan(-0.9);
  });
});

group('grabs at the landing', () => {
  function airGrab(holdAtLanding: boolean) {
    const r = newRider(hill);
    r.v = 14;
    const t = newTricks();
    r.air = true; r.airTime = 0;
    stepTricks(t, r, idle(), H, { takeoff: true, land: 0, hit: 0 });
    for (let i = 0; i < 0.9 / H; i++) stepTricks(t, r, { ...idle(), grab: true, grabDir: 'tail' }, H, noEv());
    if (!holdAtLanding) for (let i = 0; i < 0.15 / H; i++) stepTricks(t, r, idle(), H, noEv());
    expect(landingOdds(t)).toBe(holdAtLanding ? 'sketchy' : 'clean');
    return land(t, r, 1.1);
  }
  test('let go before you land and it is clean (and tweaked); still holding it is sketchy', () => {
    const clean = airGrab(false), held = airGrab(true);
    expect(clean.result).toBe('clean');
    expect(clean.name).toBe('Tweaked Tail');
    expect(held.result).toBe('sketchy');
    expect(held.points).toBeLessThan(clean.points);
  });

  test('the odds follow the rotation: on a half turn clean, a bit off sketchy, sideways a crash', () => {
    const t = newTricks();
    t.spin = Math.PI;
    expect(landingOdds(t)).toBe('clean');
    t.spin = Math.PI + (TRICK.SPIN_CLEAN + TRICK.SPIN_OK) / 2;
    expect(landingOdds(t)).toBe('sketchy');
    t.spin = Math.PI / 2;
    expect(landingOdds(t)).toBe('crash');
  });
});

group('walking', () => {
  test('a run when you drag far, slower in deep snow and uphill', () => {
    expect(walkPace(0.05, 0, false)).toBe(0);
    expect(walkPace(0.5, 0, false)).toBeCloseTo(TUNE.WALK, 5);
    expect(walkPace(1, 0, false)).toBeCloseTo(TUNE.RUN, 5);
    expect(walkPace(1, 0, true)).toBeLessThan(walkPace(1, 0, false) * 0.7);
    expect(walkPace(0.5, 0.4, false)).toBeLessThan(TUNE.WALK);
  });

  test('deep snow is off the groomed park and over the top, not in the park or the town', () => {
    expect(deepSnow(0, -300)).toBe(false);
    expect(deepSnow(60, -300)).toBe(true);
    expect(deepSnow(0, 80)).toBe(true); // the back side
    expect(deepSnow(50, -1950)).toBe(false); // the town
  });
});

group('the drop map', () => {
  test('every drop is on the map, top to bottom in order down the mountain, none on top of another', () => {
    const ps = DROPS.map((d) => ({ d, ...mapPos(d.x, d.s) }));
    for (const p of ps) {
      expect(p.u).toBeGreaterThan(0); expect(p.u).toBeLessThan(1);
      expect(p.v).toBeGreaterThan(0); expect(p.v).toBeLessThan(1);
    }
    expect(mapPos(0, 0).v).toBeLessThan(mapPos(0, 500).v);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      // on a map about 150 by 340 pixels, dots at least 14 pixels apart
      expect(Math.hypot((ps[i].u - ps[j].u) * 150, (ps[i].v - ps[j].v) * 340)).toBeGreaterThan(14);
    }
  });
});
