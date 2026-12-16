// The test hill for step 1: its shape as plain functions (no three.js), so physics and tests can use it.
// World axes: x across the hill, y up, and downhill is -z. s = -z is the distance down the run.

export const HILL_W = 64;
export const HILL_L = 380;

/** Slope steepness in degrees at points down the run; straight lines between them. */
const SLOPE: [number, number][] = [
  [0, 5], [12, 12], [25, 20], [105, 20], [118, 14], [133, 14], [136, 25], [172, 24], [182, 18],
  [250, 17], [258, 13], [272, 13], [275, 27], [318, 26], [335, 8], [350, 2], [380, 2],
];

function slopeAt(s: number): number {
  if (s <= SLOPE[0][0]) return SLOPE[0][1];
  for (let i = 1; i < SLOPE.length; i++) {
    const [s1, d1] = SLOPE[i];
    if (s <= s1) {
      const [s0, d0] = SLOPE[i - 1];
      return d0 + ((d1 - d0) * (s - s0)) / (s1 - s0);
    }
  }
  return SLOPE[SLOPE.length - 1][1];
}

const RES = 0.25;
const COUNT = Math.ceil(HILL_L / RES) + 2;
const PROFILE = new Float64Array(COUNT);
for (let i = 1, y = 0; i < COUNT; i++) {
  y -= Math.tan((slopeAt((i - 0.5) * RES) * Math.PI) / 180) * RES;
  PROFILE[i] = y;
}

/** Height of the run's centre line at distance s. */
function profile(s: number): number {
  if (s <= 0) return -s * Math.tan((5 * Math.PI) / 180);
  const f = s / RES;
  const i = Math.floor(f);
  if (i >= COUNT - 1) return PROFILE[COUNT - 1];
  return PROFILE[i] + (PROFILE[i + 1] - PROFILE[i]) * (f - i);
}

/** A kicker: a ramp that curves up (height H at its lip) with a straight drop at the back. */
export interface Kicker { x: number; s0: number; L: number; H: number; w: number }

export const KICKERS: Kicker[] = [
  { x: 0, s0: 126, L: 6, H: 1.6, w: 6 },
  { x: 12, s0: 200, L: 4, H: 0.9, w: 4 },
  { x: -2, s0: 262, L: 9, H: 2.6, w: 7 },
];

export function kickerAdd(k: Kicker, x: number, s: number): number {
  if (Math.abs(x - k.x) > k.w / 2 || s < k.s0 || s > k.s0 + k.L) return 0;
  const t = (s - k.s0) / k.L;
  return k.H * t * t;
}

/** The snow without kickers. */
export function baseHeight(x: number, z: number): number {
  const s = -z;
  let y = profile(s);
  // gentle rolls across the slope, and banks at the sides
  y += 0.22 * Math.sin(x * 0.35 + s * 0.05) + 0.15 * Math.sin(x * 0.11 - s * 0.031);
  const side = Math.max(0, Math.abs(x) - 23);
  y += side * side * 0.12;
  // rollers in the middle part, for natural little airs
  if (s > 185 && s < 245) y += 0.8 * Math.sin((2 * Math.PI * (s - 185)) / 20) * Math.sin((Math.PI * (s - 185)) / 60);
  // the end: a soft wall that stops you
  if (s > 362) y += (s - 362) * (s - 362) * 0.05;
  return y;
}

export function height(x: number, z: number): number {
  const s = -z;
  let add = 0;
  for (const k of KICKERS) add = Math.max(add, kickerAdd(k, x, s));
  return baseHeight(x, z) + add;
}

/** Surface normal (unit vector) at x, z. */
export function normal(x: number, z: number): [number, number, number] {
  const e = 0.3;
  const hx = (height(x + e, z) - height(x - e, z)) / (2 * e);
  const hz = (height(x, z + e) - height(x, z - e)) / (2 * e);
  const l = Math.hypot(hx, 1, hz);
  return [-hx / l, 1 / l, -hz / l];
}

export interface Ground {
  height(x: number, z: number): number;
  normal(x: number, z: number): [number, number, number];
}

export const hill: Ground = { height, normal };
