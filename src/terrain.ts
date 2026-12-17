// The mountain: its shape as plain functions (no three.js), so physics and tests can use it.
// World axes: x across the mountain, y up, and down the front face is -z. s = -z is the distance down it.
// The front face is the park run (kickers, rails, the halfpipe) down to a town; a ridge each side drops
// into a forest valley; behind the start the summit falls away down the back side.
import { LAKE, setLakeLevel, wildHeight } from './wild';

export const HILL_W = 64;   // the groomed park down the middle (where ski tracks are kept)
export const HILL_L = 2150;
/** The track map starts this far above the start. */
export const BEHIND = 40;
/** The mountain goes on behind the start: over the summit and down the back side. */
export const BACK = 340;
/** How far the mountain reaches to each side (high walls at the edge). */
export const WORLD_X = 185;
/** Where the timed run starts and ends (the finish is the gate into the town). */
export const START_S = 8;
export const FINISH_S = 1880;
/** The town at the bottom. */
export const TOWN_S0 = 1860, TOWN_S1 = 2080;

/**
 * Slope steepness in degrees at points down the front face; straight lines between them.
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
  [960, 17], [1000, 20], [1100, 21], [1140, 17],              // rollers, the long cruise
  [1345, 17],                                                  // the halfpipe
  [1365, 12], [1385, 12], [1388, 26], [1425, 25], [1435, 18], // jump line D, first step
  [1445, 12], [1465, 12], [1468, 25], [1505, 24], [1515, 18], // second step
  [1600, 21], [1700, 18],                                      // the lower glades
  [1760, 12], [1820, 7], [1860, 4], [1900, 3], [2150, 2],     // into the town
];

function smooth(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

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

const T5 = Math.tan((5 * Math.PI) / 180);
/** Behind the start: a gentle rise to the summit at s = -70, then the back face falls away at about 32 degrees to a basin. */
function backProfile(s: number): number {
  if (s >= -40) return -s * T5;
  const top = 40 * T5 + 3;
  if (s >= -70) return 40 * T5 + 3 * Math.sin((((-40 - s) / 30) * Math.PI) / 2);
  const d = -70 - s;
  return top - (d < 160 ? 0.62 * d : 0.62 * 160 + 0.62 * 40 * (1 - Math.exp(-(d - 160) / 40)));
}

/** Height of the front face's centre line at distance s. */
function profile(s: number): number {
  if (s <= 0) return backProfile(s);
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
  // line D: two steps down below the halfpipe
  { x: 0, s0: 1375, L: 10, H: 3.0, w: 8 },
  { x: -12, s0: 1379, L: 6, H: 1.6, w: 5 },
  { x: 12, s0: 1379, L: 6, H: 1.6, w: 5 },
  { x: 0, s0: 1457, L: 8, H: 2.4, w: 7 },
  { x: -11, s0: 1460, L: 5, H: 1.2, w: 4 },
  { x: 11, s0: 1460, L: 5, H: 1.2, w: 4 },
];

/** Kickers can be taken away (the slalom has none); the terrain stays. */
export const features = { kickers: true };

export function kickerAdd(k: Kicker, x: number, s: number): number {
  if (Math.abs(x - k.x) > k.w / 2 || s < k.s0 || s > k.s0 + k.L) return 0;
  const t = (s - k.s0) / k.L;
  return k.H * t * t;
}

/** The halfpipe: dug into the front face below the long cruise, running straight down the hill. */
export const PIPE = { x: 0, s0: 1165, s1: 1335, floor: 4, R: 5.5, maxA: (82 * Math.PI) / 180, ease: 14, easeIn: 22 };
/** Half the pipe's width, coping to coping, and how deep it is. */
export const PIPE_HALF = PIPE.floor + PIPE.R * Math.sin(PIPE.maxA);
export const PIPE_DEPTH = PIPE.R * (1 - Math.cos(PIPE.maxA));

/** 0 outside the pipe, 1 along its full depth (it eases in and out at the ends). */
export function pipeAmt(s: number): number {
  if (s <= PIPE.s0 || s >= PIPE.s1) return 0;
  return smooth(PIPE.s0, PIPE.s0 + PIPE.easeIn, s) * (1 - smooth(PIPE.s1 - PIPE.ease, PIPE.s1, s));
}

/** How far below the deck the pipe is at x (0 on the deck). */
function pipeCut(x: number, s: number): number {
  const e = pipeAmt(s);
  if (!e) return 0;
  const u = Math.abs(x - PIPE.x);
  if (u >= PIPE_HALF) return 0;
  const w = u <= PIPE.floor ? 0 : PIPE.R - Math.sqrt(Math.max(0, PIPE.R * PIPE.R - (u - PIPE.floor) ** 2));
  return e * (PIPE_DEPTH - w);
}

/**
 * Near the top of a pipe wall (where an air goes straight up and comes back down), which wall:
 * -1 the left one, +1 the right one, 0 not there.
 */
export function pipeWall(x: number, s: number): number {
  if (pipeAmt(s) < 0.3) return 0;
  const u = x - PIPE.x;
  if (Math.abs(u) < PIPE.floor + PIPE.R * 0.55 || Math.abs(u) > PIPE_HALF + 1.2) return 0;
  return Math.sign(u);
}

/** Drop points around the mountain, like a map of where to start: x, s, and the way you face (yaw). */
export interface Drop { id: string; name: string; note: string; x: number; s: number; yaw: number }
export const DROPS: Drop[] = [
  { id: 'summit', name: 'Top village', note: 'Through the village, the forest and the town', x: 0, s: -6, yaw: 0 },
  { id: 'back', name: 'Back side', note: 'Steep powder over the top', x: 0, s: -76, yaw: Math.PI },
  { id: 'left', name: 'Left ridge', note: 'Into the left forest valley', x: -57, s: 240, yaw: -1.2 },
  { id: 'right', name: 'Right ridge', note: 'Into the right forest valley', x: 57, s: 620, yaw: 1.2 },
  { id: 'pipe', name: 'Halfpipe', note: 'Ride wall to wall', x: 0, s: 1135, yaw: 0 },
  { id: 'town', name: 'Town', note: 'Lights and rails', x: 0, s: 1866, yaw: 0 },
];

/**
 * Across the mountain: a wide open face in the middle (a gentle bowl), a ridge each side, steep
 * forest faces down into a valley on each side, and high walls at the very edge.
 */
function across(a: number, town: number, s: number): number {
  let y = 0.0006 * Math.min(a, 45) ** 2 * (1 - 0.8 * town);
  const b = a - ridgeSwing(s);
  if (b > 46 && b < 66) y += 4.5 * Math.sin((Math.PI * (b - 46)) / 20) ** 2;
  y -= 32 * smooth(64, 120, b);
  if (b > 126) y += 0.004 * (b - 126) ** 2;
  if (b > 150) y += 0.035 * (b - 150) ** 2;
  return y;
}

/** The ridges and all outside them swing this far outwards at the town, to give it room. */
export function ridgeSwing(s: number): number { return 26 * smooth(1770, 1850, s); }

/** The snow without kickers. */
export function baseHeight(x: number, z: number): number {
  const s = -z;
  let y = profile(s);
  const town = smooth(TOWN_S0 - 30, TOWN_S0, s);
  const pipe = pipeAmt(s);
  const a = Math.abs(x);
  // gentle rolls across the slope (none in the pipe or the town streets), bigger lumps out in the wild
  const calm = (1 - (a < 14 ? pipe : 0)) * (1 - 0.85 * town);
  y += calm * (0.22 * Math.sin(x * 0.35 + s * 0.05) + 0.15 * Math.sin(x * 0.11 - s * 0.031));
  y += smooth(40, 70, a) * (1.6 * Math.sin(x * 0.045 + s * 0.021) * Math.sin(s * 0.013 - x * 0.02) + 0.6 * Math.sin(x * 0.13 + s * 0.09));
  y += across(a, town, s);
  // rollers, for natural little airs
  if (s > 185 && s < 245) y += 0.8 * Math.sin((2 * Math.PI * (s - 185)) / 20) * Math.sin((Math.PI * (s - 185)) / 60);
  // whoops: short, quick bumps to pump through
  if (s > 497 && s < 555) y += 0.28 * Math.sin((2 * Math.PI * (s - 497)) / 11.6) * Math.sin((Math.PI * (s - 497)) / 58);
  // the gully: the run dips into a U, so you can carve up the walls
  const g = smooth(705, 720, s) * (1 - smooth(785, 800, s));
  // (its walls fall away again past the park, so the wild either side has no wall across it)
  if (g > 0) y += g * 0.012 * Math.min(a, 30) ** 2 * (1 - smooth(38, 62, a));
  // rollers before the old finish, and big ones down the long cruise
  if (s > 900 && s < 958) y += 0.45 * Math.sin((2 * Math.PI * (s - 900)) / 19.3) * Math.sin((Math.PI * (s - 900)) / 58);
  if (s > 1000 && s < 1100) y += 0.9 * Math.sin((2 * Math.PI * (s - 1000)) / 25) * Math.sin((Math.PI * (s - 1000)) / 100) * (1 - smooth(30, 60, a));
  y -= pipeCut(x, s);
  // natural hits out in the wild (see wild.ts)
  y = wildHeight(x, s, y);
  // the ends: past the town and down in the back basin the snow rises and stops you
  if (s > TOWN_S1) y += (s - TOWN_S1) * (s - TOWN_S1) * 0.02;
  if (s < -300) y += (-300 - s) * (-300 - s) * 0.05;
  return y;
}

setLakeLevel(baseHeight(LAKE.x, -LAKE.s));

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

/** Which way is straight down the snow at (x, z), as a yaw (0 = down the front face). */
export function fallLine(x: number, z: number): number {
  const n = normal(x, z);
  return Math.atan2(n[0], -n[2]);
}
