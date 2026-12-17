// Tricks: spins, flips, corks and grabs in the air, how you land them, switch riding (skiing
// backwards) with a quick pivot, a spin pre-wound while you load a jump, and presses and butters on the snow.
// Plain numbers, no three.js, so it can be tested. Angles are radians.
// Spin positive = turning to the right; flip positive = backflip; press +1 = nose, -1 = tail.
import type { Rider, RiderInput, StepEvents } from './rider';
import { KICKERS, features } from './terrain';

export type Grab = 'mute' | 'tail' | 'japan' | 'safety' | 'truck';
export const GRABS: readonly Grab[] = ['mute', 'tail', 'japan', 'safety', 'truck'];
const GRAB_NAME: Record<Grab, string> = { mute: 'Mute', tail: 'Tail', japan: 'Japan', safety: 'Safety', truck: 'Truck Driver' };

const DEG = Math.PI / 180;

export const TRICK = {
  SPIN: 10.5,         // spin rate at full drag, rad/s (about 600 degrees a second)
  FLIP: 7.5,          // flip rate at full drag, rad/s
  FOLLOW: 12,         // how fast the rotation picks up the drag, 1/s
  SETTLE: 6,          // how fast it dies away after you let go, 1/s
  DEAD: 0.12,         // a drag smaller than this does nothing
  CORK_LO: 25 * DEG,  // a drag between these angles from the horizontal is a cork
  CORK_HI: 65 * DEG,
  CORK_TILT: 1.15,    // how far a cork tips the spin axis, radians
  WIND_SPIN: 5.5,     // spin you take off with from a full pre-wind, rad/s (a head start, about a 180)
  WIND_UP: 8,         // how fast the pre-wind follows the finger, 1/s
  WIND_FADE: 1.2,     // how fast a wind-up spin fades in the air, 1/s
  WIND_STEER: 0.1,    // steering kept while you wind up (so you stay on the kicker)
  SPIN_OK: 50 * DEG,  // land a spin this close to a half turn, or crash
  FLIP_OK: 60 * DEG,  // land a flip this close to a whole turn, or crash
  SPIN_CLEAN: 25 * DEG,
  FLIP_CLEAN: 30 * DEG,
  SPIN_PERFECT: 10 * DEG,
  FLIP_PERFECT: 15 * DEG,
  SKETCHY_SPEED: 0.85, // speed kept on a sketchy landing
  CRASH_SPEED: 0.35,   // speed kept when you crash
  CRASH_TIME: 1.3,
  PIVOT_TIME: 0.3,
  WOBBLE_TIME: 0.7,
  GRAB_MIN: 0.2,      // a grab held shorter than this does not count
  TWEAK: 0.8,         // a grab held this long is tweaked: a style bonus
  PRESS_Y: 0.35,      // drag up this far and hold it for a nose press
  PRESS_HOLD: 0.25,   // ...this long (a quicker swipe up is the switch pivot)
  PRESS_MIN: 0.4,     // a press shorter than this does not score
  BUTTER: 5,          // butter spin rate at full drag, rad/s
  BUTTER_OK: 60 * DEG,
  PRESS_STEER: 0.65,  // steering kept while you press
};

/** What the player is doing this step. x: -1..1 (right +), y: -1..1 (up +). */
export interface TrickInput {
  x: number; y: number; grab: boolean; grabDir: Grab; pivot: boolean;
  wind?: number; // -1..1, a spin pre-wound while loading a jump (a small sideways move of the held finger)
}

export interface Tricks {
  switch: boolean;      // riding backwards
  startSwitch: boolean; // was riding backwards at takeoff
  spin: number; flip: number;          // rotation so far in this air
  spinRate: number; flipRate: number;
  windSpin: number;     // spin carried off the lip from the wind-up
  cork: number;         // how much of the spin was done off axis
  tilt: number;         // the cork's axis tilt right now (signed, eases in and out)
  grab: Grab | null;    // the grab held right now
  grabAmt: number;      // 0..1, the grab pose blending in
  grabTime: Record<Grab, number>;
  // on the snow
  wind: number;         // -1..1, the spin wound up on the kicker
  pivot: number;        // time left in a pivot
  press: number;        // +1 nose press, -1 tail press, 0 none
  pressAmt: number;     // 0..1, the press pose blending in
  pressTime: number;
  pressSwitch: boolean; // riding backwards when the press started
  upTime: number;       // how long the drag has been held up
  butter: number;       // spin done on the snow in this press
  spinLeft: number;     // what was left over from a spin at landing, eases out
  flipLeft: number;
  crash: number;        // time left in a crash
  wobble: number;       // time left of a sketchy landing's wobble
}

export interface Landing {
  result: 'clean' | 'sketchy' | 'crash';
  perfect: boolean; // clean and spot on
  name: string;     // '' when there was no trick
  points: number;   // 0 on a crash
  spinErr: number; flipErr: number; // how far off, radians
}

export interface TrickEvents {
  landing: Landing | null;
  pivot: boolean;
  butter: { name: string; points: number } | null; // a press or butter finished on the snow
}

export function newTricks(): Tricks {
  return {
    switch: false, startSwitch: false, spin: 0, flip: 0, spinRate: 0, flipRate: 0, windSpin: 0, cork: 0, tilt: 0,
    grab: null, grabAmt: 0, grabTime: { mute: 0, tail: 0, japan: 0, safety: 0, truck: 0 },
    wind: 0, pivot: 0, press: 0, pressAmt: 0, pressTime: 0, pressSwitch: false, upTime: 0, butter: 0,
    spinLeft: 0, flipLeft: 0, crash: 0, wobble: 0,
  };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number, h: number) => 1 - Math.exp(-k * h);

/** The drag split into a spin rate, a flip rate and whether it is a cork (and which way it tilts). */
export function airIntent(x: number, y: number): { spin: number; flip: number; cork: number } {
  const T = TRICK;
  const m = Math.hypot(x, y);
  if (m < T.DEAD) return { spin: 0, flip: 0, cork: 0 };
  const amt = clamp((m - T.DEAD) / (1 - T.DEAD), 0, 1);
  const a = Math.atan2(Math.abs(y), Math.abs(x));
  if (a < T.CORK_LO) return { spin: Math.sign(x) * amt * T.SPIN, flip: 0, cork: 0 };
  if (a > T.CORK_HI) return { spin: 0, flip: Math.sign(y) * amt * T.FLIP, cork: 0 };
  return { spin: Math.sign(x) * amt * T.SPIN, flip: 0, cork: Math.sign(y) };
}

/** Distance to the nearest multiple of `step`, signed. */
export function offBy(a: number, step: number): number { return a - Math.round(a / step) * step; }

/** On a kicker or just before one: where a sideways drag winds up a spin instead of carving. */
export function onKicker(x: number, z: number): boolean {
  if (!features.kickers) return false;
  const s = -z;
  return KICKERS.some((k) => Math.abs(x - k.x) <= k.w / 2 + 0.5 && s >= k.s0 - 4 && s <= k.s0 + k.L + 0.5);
}

function startAir(t: Tricks): void {
  t.startSwitch = t.press ? t.pressSwitch : t.switch;
  // ollie out of a butter and the spin you started on the snow carries on
  t.spin = t.press ? t.butter : 0;
  t.flip = 0; t.spinRate = 0; t.flipRate = 0; t.cork = 0; t.tilt = 0;
  t.windSpin = t.wind * TRICK.WIND_SPIN;
  t.wind = 0;
  t.grab = null; t.grabAmt = 0;
  for (const g of GRABS) t.grabTime[g] = 0;
  t.pivot = 0; t.spinLeft = 0; t.flipLeft = 0;
  t.press = 0; t.pressTime = 0; t.butter = 0; t.upTime = 0;
}

function rotate(t: Tricks, inp: TrickInput, h: number): void {
  const T = TRICK;
  const want = t.crash > 0 ? { spin: 0, flip: 0, cork: 0 } : airIntent(inp.x, inp.y);
  // the wind-up spin keeps going on its own and fades slowly; drag against it to check it
  const against = want.spin && Math.sign(want.spin) !== Math.sign(t.windSpin);
  t.windSpin *= Math.exp(-(against ? 8 : T.WIND_FADE) * h);
  if (want.spin) t.spinRate += (want.spin - t.spinRate) * ease(T.FOLLOW, h);
  else t.spinRate *= Math.exp(-T.SETTLE * h);
  const rate = t.spinRate + t.windSpin;
  if (!want.spin && Math.abs(rate) < 2) {
    // let go near a half turn: it settles onto it
    const off = offBy(t.spin, Math.PI);
    if (Math.abs(off) < 45 * DEG) t.spin -= off * ease(4, h);
  }
  if (want.flip) t.flipRate += (want.flip - t.flipRate) * ease(T.FOLLOW, h);
  else {
    t.flipRate *= Math.exp(-T.SETTLE * h);
    const off = offBy(t.flip, 2 * Math.PI);
    if (Math.abs(t.flipRate) < 2 && Math.abs(off) < 60 * DEG) t.flip -= off * ease(4, h);
  }
  t.spin += rate * h;
  t.flip += t.flipRate * h;
  if (want.cork) t.cork += Math.abs(rate) * h;
  t.tilt += (want.cork * T.CORK_TILT - t.tilt) * ease(want.cork ? 6 : 3, h);

  // grabs: the pose blends in, the time counts while it is held
  const g = inp.grab && t.crash <= 0 ? inp.grabDir : null;
  t.grab = g;
  t.grabAmt += ((g ? 1 : 0) - t.grabAmt) * ease(g ? 12 : 9, h);
  if (g) t.grabTime[g] += h;
}

/** A press or butter ends: a butter turned past a half turn leaves you the other way round. */
function endPress(t: Tricks, ev: TrickEvents): void {
  const T = TRICK;
  const halves = Math.round(Math.abs(t.butter) / Math.PI);
  const err = Math.abs(offBy(t.butter, Math.PI));
  if (halves % 2 === 1) t.switch = !t.switch;
  t.spinLeft = offBy(t.butter, Math.PI);
  const sloppy = err > T.BUTTER_OK;
  if (sloppy) t.wobble = T.WOBBLE_TIME;
  if (!sloppy && (t.pressTime >= T.PRESS_MIN || halves)) {
    const kind = t.press > 0 ? 'Nose' : 'Tail';
    let name = halves ? `${kind} Butter ${halves * 180}` : `${kind} Press`;
    let points = 120 * t.pressTime + (halves ? 150 * halves * (1 + 0.25 * (halves - 1)) : 0);
    if (t.pressSwitch) { name = `Switch ${name}`; points *= 1.2; }
    ev.butter = { name, points: Math.round(points / 10) * 10 };
  }
  t.press = 0; t.pressTime = 0; t.butter = 0;
}

function onSnow(t: Tricks, _r: Rider, inp: TrickInput, h: number, ev: TrickEvents): void {
  const T = TRICK;
  t.crash = Math.max(0, t.crash - h);
  t.wobble = Math.max(0, t.wobble - h);
  t.pivot = Math.max(0, t.pivot - h);
  t.spinLeft *= Math.exp(-10 * h);
  t.flipLeft *= Math.exp(-10 * h);
  t.grab = null;
  t.grabAmt += (0 - t.grabAmt) * ease(9, h);
  t.tilt *= Math.exp(-8 * h);
  const ok = t.crash <= 0;

  // a pre-wind while you load a jump: the upper body winds up, and you take off with a little spin.
  // It only adds to the takeoff; steering stays yours.
  const w = ok && !t.press ? clamp(inp.wind ?? 0, -1, 1) : 0;
  t.wind += (w - t.wind) * ease(T.WIND_UP, h);
  const wx = Math.abs(inp.x) > T.DEAD ? clamp(inp.x, -1, 1) : 0;

  // a press: hold the drag up for the nose
  t.upTime = ok && inp.y > T.PRESS_Y ? t.upTime + h : 0;
  const want = !ok ? 0 : t.upTime >= T.PRESS_HOLD ? 1 : 0;
  if (t.press && want !== t.press) endPress(t, ev);
  if (want && !t.press) { t.press = want; t.pressSwitch = t.switch; t.pressTime = 0; t.butter = 0; }
  if (t.press) {
    t.pressTime += h;
    // sideways while pressing turns you round on the snow: a butter
    if (wx) t.butter += wx * T.BUTTER * h;
  }
  t.pressAmt += ((t.press ? 1 : 0) - t.pressAmt) * ease(10, h);

  if (inp.pivot && ok && t.pivot <= 0 && !t.press) {
    t.switch = !t.switch;
    t.pivot = T.PIVOT_TIME;
    ev.pivot = true;
  }
}

/** The grab you held longest, if you held it long enough to count. */
export function mainGrab(t: Tricks): Grab | null {
  let best: Grab | null = null, bt = TRICK.GRAB_MIN - 1e-9;
  for (const g of GRABS) if (t.grabTime[g] > bt) { best = g; bt = t.grabTime[g]; }
  return best;
}

const NUM = ['', '', 'Double ', 'Triple ', 'Quad '];

/** The trick so far: its name and its points (before the landing counts). */
export function describe(t: Tricks, airTime: number): { name: string; points: number } {
  const T = TRICK;
  const halves = Math.round(Math.abs(t.spin) / Math.PI);
  const flips = Math.round(Math.abs(t.flip) / (2 * Math.PI));
  const grab = mainGrab(t);
  let grabPts = 0;
  for (const g of GRABS) {
    const gt = t.grabTime[g];
    // held past the tweak time, every extra moment counts half as much again
    if (gt >= T.GRAB_MIN) grabPts += 450 * gt + 225 * Math.max(0, gt - T.TWEAK);
  }
  const cork = halves >= 2 && t.cork >= 0.5 * Math.abs(t.spin);
  const parts: string[] = [];
  let points = 0;
  if (flips) {
    parts.push(`${NUM[Math.min(flips, 4)]}${t.flip > 0 ? 'Backflip' : 'Frontflip'}`);
    points += 600 * flips * (1 + 0.5 * (flips - 1));
  }
  if (halves) {
    parts.push(`${cork ? 'Cork ' : ''}${halves * 180}`);
    points += 180 * halves * (1 + 0.25 * (halves - 1)) * (cork ? 1.25 : 1);
  }
  if (grab) { parts.push(`${t.grabTime[grab] >= T.TWEAK ? 'Tweaked ' : ''}${GRAB_NAME[grab]}`); points += grabPts * (grab === 'truck' ? 1.25 : 1); }
  if (!parts.length) {
    if (airTime < 1.4) return { name: '', points: 0 };
    parts.push('Big Air');
  }
  points += 60 * airTime;
  let name = parts.join(' ');
  if (t.startSwitch) { name = `Switch ${name}`; points *= 1.2; }
  return { name, points: Math.round(points / 10) * 10 };
}

/**
 * How it would land right now: off the half turn (or whole flip) is a crash, a bit off is sketchy,
 * and so is landing with a grab still held (let go before you touch down to land clean).
 */
export function landingOdds(t: Tricks, spinErr = Math.abs(offBy(t.spin, Math.PI)), flipErr = Math.abs(offBy(t.flip, 2 * Math.PI))): Landing['result'] {
  const T = TRICK;
  if (spinErr > T.SPIN_OK || flipErr > T.FLIP_OK) return 'crash';
  if (spinErr > T.SPIN_CLEAN || flipErr > T.FLIP_CLEAN || t.grab) return 'sketchy';
  return 'clean';
}

/** Touch down: clean, sketchy or a crash, and the trick's name and points. */
export function land(t: Tricks, r: Rider, airTime: number): Landing {
  const T = TRICK;
  const spinErr = Math.abs(offBy(t.spin, Math.PI));
  const flipErr = Math.abs(offBy(t.flip, 2 * Math.PI));
  const trick = describe(t, airTime);
  // an odd number of half turns and you ride away the other way round
  if (Math.round(Math.abs(t.spin) / Math.PI) % 2 === 1) t.switch = !t.switch;
  t.spinLeft = offBy(t.spin, Math.PI);
  t.flipLeft = offBy(t.flip, 2 * Math.PI);
  t.spinRate = 0; t.flipRate = 0; t.windSpin = 0;
  const result = landingOdds(t, spinErr, flipErr);
  const perfect = result === 'clean' && spinErr <= T.SPIN_PERFECT && flipErr <= T.FLIP_PERFECT;
  if (result === 'crash') {
    t.crash = T.CRASH_TIME;
    t.grab = null;
    r.v *= T.CRASH_SPEED;
    return { result, perfect, name: trick.name, points: 0, spinErr, flipErr };
  }
  if (result === 'sketchy') { t.wobble = T.WOBBLE_TIME; r.v *= T.SKETCHY_SPEED; }
  // style: a perfect landing is worth half as much again, a clean one a fifth more, a sketchy one half
  const k = perfect ? 1.5 : result === 'clean' ? 1.2 : 0.5;
  return { result, perfect, name: trick.name, points: Math.round((trick.points * k) / 10) * 10, spinErr, flipErr };
}

/** Landed back in the pipe off its wall: you come down facing the other way, so no spin is fakie and a 180 is forwards. */
export function pipeLanding(t: Tricks, l: Landing): void {
  if (l.result !== 'crash') t.switch = !t.switch;
}

/** One physics step, after stepRider. */
export function stepTricks(t: Tricks, r: Rider, inp: TrickInput, h: number, ev: StepEvents): TrickEvents {
  const out: TrickEvents = { landing: null, pivot: false, butter: null };
  if (ev.takeoff) startAir(t);
  if (ev.land) { out.landing = land(t, r, r.airTime); return out; }
  if (r.air) {
    rotate(t, inp, h);
    t.crash = Math.max(0, t.crash - h);
  } else onSnow(t, r, inp, h, out);
  return out;
}

/**
 * What the tricks do to the riding: while you tumble you cannot steer or jump and the snow slows
 * you; pressing, a sideways drag goes partly into the butter, not the carve.
 */
export function trickRiderInput(t: Tricks, inp: RiderInput): RiderInput {
  if (t.crash > 0) { inp.steer = 0; inp.brake = 0.7; inp.jump = false; }
  else if (t.press) inp.steer *= TRICK.PRESS_STEER;
  return inp;
}

/** How the skier is turned for the tricks, for drawing: yaw (right +), flip (back +), cork tilt. */
export function trickPose(t: Tricks, air: boolean): { yaw: number; flip: number; tilt: number } {
  if (air) {
    return { yaw: (t.startSwitch ? Math.PI : 0) + t.spin, flip: t.flip, tilt: t.tilt * Math.abs(Math.sin(t.spin)) };
  }
  let yaw = (t.switch ? Math.PI : 0) + t.spinLeft + t.butter;
  if (t.pivot > 0) {
    const p = 1 - t.pivot / TRICK.PIVOT_TIME;
    yaw -= Math.PI * (1 - p * p * (3 - 2 * p)); // swing round from where you were facing
  }
  return { yaw, flip: t.flipLeft, tilt: 0 };
}

/** 0..1 through a crash, 0 when not crashing. */
export function crashProgress(t: Tricks): number {
  return t.crash > 0 ? 1 - t.crash / TRICK.CRASH_TIME : 0;
}
