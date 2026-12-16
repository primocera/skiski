import { describe as group, expect, test } from 'vitest';
import { hill, KICKERS } from '../src/terrain';
import { newRider, stepRider, type Rider, type StepEvents } from '../src/rider';
import { TRICK, airIntent, describe, land, newTricks, onKicker, stepTricks, trickRiderInput, type TrickInput, type Tricks } from '../src/tricks';
import { Score } from '../src/score';

const H = 1 / 120;
const DEG = Math.PI / 180;
const idle = (): TrickInput => ({ x: 0, y: 0, grab: false, grabDir: 'mute', pivot: false });
const noEv = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });

/** A rider in the air with nothing under it (so the tricks can be stepped without landing). */
function inAir(): { r: Rider; t: Tricks } {
  const r = newRider(hill);
  r.air = true; r.airTime = 0.5;
  const t = newTricks();
  stepTricks(t, r, idle(), H, { takeoff: true, land: 0, hit: 0 });
  return { r, t };
}

function hold(t: Tricks, r: Rider, inp: TrickInput, seconds: number) {
  for (let i = 0; i < seconds / H; i++) stepTricks(t, r, inp, H, noEv());
}

group('air tricks', () => {
  test('a sideways drag spins, up flips back, down flips forward, diagonal is a cork', () => {
    expect(airIntent(1, 0).spin).toBeGreaterThan(0);
    expect(airIntent(-1, 0).spin).toBeLessThan(0);
    expect(airIntent(0, 1).flip).toBeGreaterThan(0);
    expect(airIntent(0, -1).flip).toBeLessThan(0);
    const c = airIntent(0.7, 0.7);
    expect(c.cork).toBe(1);
    expect(c.flip).toBe(0);
    expect(airIntent(0.05, 0.05)).toEqual({ spin: 0, flip: 0, cork: 0 });
  });

  test('spins add up while you drag, and settle onto a half turn when you let go', () => {
    const { r, t } = inAir();
    hold(t, r, { ...idle(), x: 1 }, 0.5);
    const mid = t.spin;
    expect(mid).toBeGreaterThan(200 * DEG);
    hold(t, r, { ...idle(), x: 1 }, 0.2);
    expect(t.spin).toBeGreaterThan(mid);
    // let go: it carries on a little, then stops
    const off = t.spin;
    hold(t, r, idle(), 1.5);
    expect(t.spin).toBeGreaterThan(off + 0.3);
    expect(Math.abs(t.spinRate)).toBeLessThan(0.01);
    // let go a little past a half turn: it settles onto it
    t.spin = Math.PI + 30 * DEG;
    hold(t, r, idle(), 1.5);
    expect(t.spin).toBeCloseTo(Math.PI, 2);
  });

  test('the drag speed follows how far you drag', () => {
    const a = inAir(), b = inAir();
    hold(a.t, a.r, { ...idle(), x: 0.4 }, 0.3);
    hold(b.t, b.r, { ...idle(), x: 1 }, 0.3);
    expect(b.t.spin).toBeGreaterThan(a.t.spin * 1.8);
  });

  test('a grab counts while it is held and names the trick', () => {
    const { r, t } = inAir();
    hold(t, r, { ...idle(), grab: true, grabDir: 'safety' }, 0.5);
    expect(t.grabTime.safety).toBeCloseTo(0.5, 1);
    t.spin = Math.PI * 2;
    expect(describe(t, 1).name).toBe('360 Safety');
  });
});

group('landing', () => {
  function landWith(spin: number, flip: number, grab = false) {
    const r = newRider(hill);
    r.v = 15;
    const t = newTricks();
    t.spin = spin; t.flip = flip;
    if (grab) t.grab = 'mute';
    return { l: land(t, r, 1.2), t, r };
  }

  test('near a half turn is clean, a bit off is sketchy, far off is a crash', () => {
    expect(landWith(Math.PI * 2 + 10 * DEG, 0).l.result).toBe('clean');
    expect(landWith(Math.PI * 2 + 40 * DEG, 0).l.result).toBe('sketchy');
    expect(landWith(Math.PI * 2 + 70 * DEG, 0).l.result).toBe('crash');
    expect(landWith(0, 2 * Math.PI - 20 * DEG).l.result).toBe('clean');
    expect(landWith(0, 2 * Math.PI - 50 * DEG).l.result).toBe('sketchy');
    expect(landWith(0, Math.PI).l.result).toBe('crash');
    expect(landWith(Math.PI, 0, true).l.result).toBe('sketchy'); // still grabbing
  });

  test('a crash slows you down, stops you steering and lasts about 1.3 s', () => {
    const { l, t, r } = landWith(Math.PI / 2, 0);
    expect(l.result).toBe('crash');
    expect(l.points).toBe(0);
    expect(r.v).toBeLessThan(6);
    expect(t.crash).toBeCloseTo(TRICK.CRASH_TIME);
    const inp = trickRiderInput(t, { steer: 1, brake: 0, jump: true });
    expect(inp.steer).toBe(0);
    expect(inp.jump).toBe(false);
  });

  test('a sketchy landing loses speed and points, a perfect one scores more than a clean one', () => {
    const clean = landWith(Math.PI * 2 + 20 * DEG, 0);
    const sketchy = landWith(Math.PI * 2 + 40 * DEG, 0);
    const perfect = landWith(Math.PI * 2, 0);
    expect(sketchy.r.v).toBeLessThan(15);
    expect(sketchy.l.points).toBeLessThan(clean.l.points);
    expect(perfect.l.perfect).toBe(true);
    expect(perfect.l.points).toBeGreaterThan(clean.l.points);
  });

  test('a 180, 540 or 900 leaves you riding switch; a 360 does not', () => {
    expect(landWith(Math.PI, 0).t.switch).toBe(true);
    expect(landWith(3 * Math.PI, 0).t.switch).toBe(true);
    expect(landWith(-5 * Math.PI, 0).t.switch).toBe(true);
    expect(landWith(2 * Math.PI, 0).t.switch).toBe(false);
  });
});

group('switch and the snow', () => {
  test('a quick swipe up turns you round, and again back', () => {
    const r = newRider(hill);
    const t = newTricks();
    const ev = stepTricks(t, r, { ...idle(), pivot: true }, H, noEv());
    expect(ev.pivot).toBe(true);
    expect(t.switch).toBe(true);
    hold(t, r, idle(), 0.4);
    stepTricks(t, r, { ...idle(), pivot: true }, H, noEv());
    expect(t.switch).toBe(false);
  });

  test('tricks started switch are called Switch', () => {
    const r = newRider(hill);
    const t = newTricks();
    t.switch = true;
    r.air = true;
    stepTricks(t, r, idle(), H, { takeoff: true, land: 0, hit: 0 });
    t.flip = 2 * Math.PI;
    expect(describe(t, 1).name).toBe('Switch Backflip');
  });

  test('holding the drag up presses the nose; sideways turns it into a butter that can land you switch', () => {
    const r = newRider(hill);
    const t = newTricks();
    hold(t, r, { ...idle(), y: 0.8 }, 0.3);
    expect(t.press).toBe(1);
    hold(t, r, { ...idle(), y: 0.8, x: 1 }, Math.PI / TRICK.BUTTER);
    const ev = stepTricks(t, r, idle(), H, noEv());
    expect(ev.butter?.name).toBe('Nose Butter 180');
    expect(ev.butter!.points).toBeGreaterThan(0);
    expect(t.switch).toBe(true);
  });

  test('holding Grab on the snow is a tail press', () => {
    const r = newRider(hill);
    const t = newTricks();
    hold(t, r, { ...idle(), grab: true }, 0.6);
    expect(t.press).toBe(-1);
    expect(stepTricks(t, r, idle(), H, noEv()).butter?.name).toBe('Tail Press');
  });
});

group('the wind-up', () => {
  test('a sideways drag on the kicker leaves the lip already spinning', () => {
    const k = KICKERS[0];
    const ride = (x: number) => {
      const r = newRider(hill, k.x, -(k.s0 - 30));
      r.v = 14;
      const t = newTricks();
      let spinAtTakeoff = 0;
      for (let i = 0; i < 4 / H && spinAtTakeoff === 0; i++) {
        const ev = noEv();
        const dx = onKicker(r.x, r.z) ? x : 0; // line up straight, drag once on the kicker
        const inp = trickRiderInput(t, { steer: dx, brake: 0, jump: false });
        stepRider(r, inp, hill, H, ev);
        stepTricks(t, r, { ...idle(), x: dx }, H, ev);
        if (ev.takeoff) { for (let j = 0; j < 12; j++) stepTricks(t, r, idle(), H, noEv()); spinAtTakeoff = t.spin || 1e-9; }
      }
      return spinAtTakeoff;
    };
    expect(ride(1)).toBeGreaterThan(0.3);
    expect(Math.abs(ride(0))).toBeLessThan(0.01);
  });
});

group('trick names', () => {
  test('are built from their parts', () => {
    const t = newTricks();
    t.spin = 4 * Math.PI; t.cork = 4 * Math.PI; t.grabTime.mute = 0.5; t.startSwitch = true;
    expect(describe(t, 1.5).name).toBe('Switch Cork 720 Mute');
    const b = newTricks();
    b.flip = 2 * Math.PI;
    expect(describe(b, 1).name).toBe('Backflip');
    const d = newTricks();
    d.flip = -4 * Math.PI; d.spin = Math.PI;
    expect(describe(d, 1.5).name).toBe('Double Frontflip 180');
    const w = newTricks();
    w.grabTime.japan = 1.2;
    expect(describe(w, 1.2).name).toBe('Tweaked Japan');
    expect(describe(newTricks(), 0.6).name).toBe('');
  });

  test('more rotation and longer grabs are worth more', () => {
    const a = newTricks(), b = newTricks();
    a.spin = 2 * Math.PI; b.spin = 4 * Math.PI;
    expect(describe(b, 1).points).toBeGreaterThan(describe(a, 1).points);
    const g1 = newTricks(), g2 = newTricks();
    g1.grabTime.mute = 0.4; g2.grabTime.mute = 1.2;
    expect(describe(g2, 1).points).toBeGreaterThan(describe(g1, 1).points * 2.5);
  });
});

group('the score', () => {
  test('tricks within the window chain into a combo that multiplies', () => {
    const s = new Score();
    s.addTrick('360', 500);
    s.update(1, true);
    s.addTrick('Backflip', 700);
    expect(s.multiplier).toBe(2);
    expect(s.comboValue).toBe(2400);
    expect(s.update(1, true)).toBe(0);
    expect(s.update(2, true)).toBe(2400);
    expect(s.total).toBe(2400);
    expect(s.chain.length).toBe(0);
  });

  test('time in the air does not run the combo down', () => {
    const s = new Score();
    s.addTrick('180', 200);
    s.update(2, true);
    s.update(5, false);
    expect(s.update(1, true)).toBe(0);
  });

  test('a crash loses the combo but keeps what was banked', () => {
    const s = new Score();
    s.addTrick('360', 500);
    s.update(3, true);
    s.addTrick('720', 1000);
    s.addTrick('Mute', 300);
    expect(s.crash()).toBe(2600);
    expect(s.total).toBe(500);
    expect(s.chain.length).toBe(0);
  });
});
