// Pre-wind, grabs at landing, walking and the drop map.
import { describe as group, expect, test } from 'vitest';
import { DROPS, hill } from '../src/terrain';
import { TUNE, deepSnow, newRider, walkPace, type StepEvents } from '../src/rider';
import { TRICK, land, landingOdds, newTricks, stepTricks, trickRiderInput, type TrickInput } from '../src/tricks';
import { windFrom } from '../src/input';
import { CLOUDS, Relief, Z_BACK, Z_FRONT, fromMap, surface, toMap } from '../src/mapshape';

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
  test('a tap on the map finds the place it shows', () => {
    for (const s of [-280, -150, -20, 60, 300, 700, 1200, 1700, 1900, 2060]) for (const x of [-120, -60, 0, 30, 110]) {
      const [X, , Z] = toMap(x, s), p = fromMap(X, Z);
      expect(Math.abs(p.x - x)).toBeLessThan(0.5); expect(Math.abs(p.s - s)).toBeLessThan(1);
    }
  });
  test('it is a mountain: the village at the top, the town low at the front, the flanks falling into the clouds', () => {
    const top = toMap(0, -70);
    for (const d of DROPS) expect(toMap(d.x, d.s)[1]).toBeLessThanOrEqual(top[1] + 1);
    expect(toMap(0, 1900)[1]).toBeGreaterThan(CLOUDS + 10);
    for (const [X, Z] of [[600, 0], [-600, 0], [0, Z_FRONT - 230], [0, Z_BACK + 390], [420, -400], [-420, -400]]) expect(surface(X, Z)).toBeLessThan(CLOUDS);
  });
  test('a ray from above hits the snow, and one at the sky hits nothing', () => {
    const R = new Relief(), [X, Y, Z] = toMap(40, 500), p = R.hit([X, Y + 600, Z], [0, -1, 0])!;
    expect(Math.abs(p[1] - Y)).toBeLessThan(6);
    expect(R.hit([X, Y + 600, Z], [0, 1, 0])).toBe(null);
  });
  test('the places are apart on it, and each side has its own', () => {
    const P = DROPS.map((d) => toMap(d.x, d.s));
    P.forEach((a, i) => P.forEach((b, j) => { if (i < j) expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(45); }));
    expect(DROPS.find((d) => d.name === 'Left side')!.x).toBeGreaterThan(50); // seen from the front
    expect(DROPS.find((d) => d.name === 'Right side')!.x).toBeLessThan(-50);
  });
});
