// The course: its shape as plain functions (no three.js), so physics and tests can use it.
// World axes: x across the hill, y up, and downhill is -z. s = -z is the distance down the run.

export const HILL_W = 64;
export const HILL_L = 1060;
/** The snow starts this far above the start, so the camera behind the skier always looks at snow. */
export const BEHIND = 40;
/** Where the timed run starts and ends. */
export const START_S = 8;
export const FINISH_S = 985;

/**
 * Slope steepness in degrees at points down the run; straight lines between them.
 * Each jump line is a flatter deck (about 13 degrees) with the kickers at its end and a steep landing after it.
 */
const SLOPE: [number, number][] = [
  [0, 5], [15, 12], [35, 19], [105, 20],
  [112, 13], [130, 13], [133, 25], [168, 24], [178, 18],      // jump line A
  [255, 17], [262, 19], [330, 19],                             // rollers, the tree glade
  [338, 13], [356, 13], [359, 26], [398, 25], [408, 18],      // jump line B
  [490, 18], [497, 16], [555, 16],                             // side hits, whoops
  [562, 13], [580, 13], [583, 25], [618, 24], [628, 18],      // jump line C
  [700, 19], [708, 16], [800, 16],                             // open part, the gully
  [808, 12], [830, 12], [833, 27], [880, 26], [892, 18],      // the big air
  [960, 15], [975, 8], [995, 3], [1060, 2],                    // rollers, the finish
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

// Lips sit 3 m before each landing starts. The first one is the middle kicker of line A.
export const KICKERS: Kicker[] = [
  { x: 0, s0: 121, L: 6, H: 1.6, w: 6 },
  { x: -10, s0: 123, L: 4, H: 0.9, w: 4 },
  { x: 10, s0: 119, L: 8, H: 2.3, w: 6 },
  { x: -7, s0: 344, L: 9, H: 2.6, w: 7 },
  { x: 8, s0: 347, L: 6, H: 1.5, w: 5 },
  { x: 19, s0: 430, L: 4, H: 1.0, w: 3.5 },
  { x: -19, s0: 462, L: 4, H: 1.0, w: 3.5 },
  { x: -11, s0: 572, L: 5, H: 1.2, w: 4 },
  { x: 0, s0: 570, L: 7, H: 1.9, w: 6 },
  { x: 11, s0: 572, L: 5, H: 1.2, w: 4 },
  { x: 0, s0: 816, L: 11, H: 3.3, w: 8 },
  { x: -13, s0: 822, L: 5, H: 1.1, w: 4 },
  { x: 13, s0: 822, L: 5, H: 1.1, w: 4 },
];

/** Kickers can be taken away (the slalom has none); the terrain stays. */
export const features = { kickers: true };

export function kickerAdd(k: Kicker, x: number, s: number): number {
  if (Math.abs(x - k.x) > k.w / 2 || s < k.s0 || s > k.s0 + k.L) return 0;
  const t = (s - k.s0) / k.L;
  return k.H * t * t;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The snow without kickers. */
export function baseHeight(x: number, z: number): number {
  const s = -z;
  let y = profile(s);
  // gentle rolls across the slope
  y += 0.22 * Math.sin(x * 0.35 + s * 0.05) + 0.15 * Math.sin(x * 0.11 - s * 0.031);
  // banks at the sides of the run, then the valley sides beyond it
  const side = Math.max(0, Math.abs(x) - 23);
  y += 0.12 * Math.min(side, 8) ** 2 + Math.max(0, side - 8) * 0.5;
  // rollers, for natural little airs
  if (s > 185 && s < 245) y += 0.8 * Math.sin((2 * Math.PI * (s - 185)) / 20) * Math.sin((Math.PI * (s - 185)) / 60);
  // whoops: short, quick bumps to pump through
  if (s > 497 && s < 555) y += 0.28 * Math.sin((2 * Math.PI * (s - 497)) / 11.6) * Math.sin((Math.PI * (s - 497)) / 58);
  // the gully: the run dips into a U, so you can carve up the walls
  const g = smooth(705, 720, s) * (1 - smooth(785, 800, s));
  if (g > 0) y += g * 0.012 * Math.min(Math.abs(x), 30) ** 2;
  // rollers before the finish
  if (s > 900 && s < 958) y += 0.45 * Math.sin((2 * Math.PI * (s - 900)) / 19.3) * Math.sin((Math.PI * (s - 900)) / 58);
  // the end: a soft wall that stops you
  if (s > 1040) y += (s - 1040) * (s - 1040) * 0.05;
  return y;
}

export function height(x: number, z: number): number {
  const y = baseHeight(x, z);
  if (!features.kickers) return y;
  const s = -z;
  let add = 0;
  for (const k of KICKERS) if (s >= k.s0 && s <= k.s0 + k.L) add = Math.max(add, kickerAdd(k, x, s));
  return y + add;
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
