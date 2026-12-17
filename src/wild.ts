// Natural hits out in the wild, off the park: wind lips and cornices on the ridges, cliff bands and
// pillow lines in the forest faces, knolls, rollers and a spine down the valleys, and more on the back side.
// Plain data and a height function (no three.js): terrain.ts adds wildHeight to the snow.

export type HitKind = 'lip' | 'cornice' | 'cliff' | 'knoll' | 'rollers' | 'spine' | 'pillows';

/** A pillow: a round dome of snow. */
export interface Dome { x: number; s: number; R: number; P: number }

/**
 * A hit along a straight line from (x, s), `len` long in the direction (dx, ds); u is the distance across
 * the line, positive down the hill (along nx, ns). The ends fade out over `taper`.
 * Steps (lip, cornice, cliff, knoll): a ramp `up` long rising to H at the lip (u = 0), then the snow drops
 * D deeper over `drop`, A more over `apron` (a steep landing), and comes back from `rec` on over `out`.
 * A ridge lip has `fill` instead: below its lip the snow runs straight down to the forest face (0.5 m steps).
 * Rollers: H high, `drop` apart, `out` long. Spine: H high, `up` wide each side.
 */
export interface Hit {
  kind: HitKind;
  x: number; s: number; dx: number; ds: number; nx: number; ns: number; len: number; taper: number;
  H: number; up: number; D: number; drop: number; A: number; apron: number; rec: number; out: number;
  fill: Float32Array | null;
  domes: Dome[];
  /** The box it changes the snow in. */
  x0: number; x1: number; s0: number; s1: number;
}

const S = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

interface Shape { H: number; up?: number; D?: number; drop?: number; A?: number; apron?: number; rec?: number; out?: number; taper?: number; fill?: Float32Array }

/** A hit along the line from a to b; (hx, hs) points roughly down the hill. */
function line(kind: HitKind, ax: number, as: number, bx: number, bs: number, hx: number, hs: number, p: Shape): Hit {
  const len = Math.hypot(bx - ax, bs - as), dx = (bx - ax) / len, ds = (bs - as) / len;
  let nx = -ds, ns = dx;
  if (nx * hx + ns * hs < 0) { nx = -nx; ns = -ns; }
  const h: Hit = {
    kind, x: ax, s: as, dx, ds, nx, ns, len, taper: p.taper ?? 10,
    H: p.H, up: p.up ?? 0, D: p.D ?? 0, drop: p.drop ?? 1, A: p.A ?? 0, apron: p.apron ?? 1, rec: p.rec ?? 0, out: p.out ?? 1, fill: p.fill ?? null, domes: [],
    x0: 0, x1: 0, s0: 0, s1: 0,
  };
  const [u0, u1] = reach(h);
  const xs: number[] = [], ss: number[] = [];
  for (const u of [u0, u1]) for (const v of [0, len]) { xs.push(ax + dx * v + nx * u); ss.push(as + ds * v + ns * u); }
  h.x0 = Math.min(...xs); h.x1 = Math.max(...xs); h.s0 = Math.min(...ss); h.s1 = Math.max(...ss);
  return h;
}

/** How far across its line a hit reaches, uphill and downhill. */
export function reach(h: Hit): [number, number] {
  if (h.kind === 'rollers') return [0, h.out];
  if (h.kind === 'spine') return [-h.up, h.up];
  if (h.fill) return [-h.up, (h.fill.length - 1) / 2];
  return [-h.up, Math.max(h.drop, h.apron, h.rec + h.out)];
}

/** A line of pillows from (x, s) heading (hx, hs), `n` of them `gap` apart, zig-zagging a little. */
function pillows(x: number, s: number, hx: number, hs: number, n: number, gap: number, R: number, P: number): Hit {
  const l = Math.hypot(hx, hs), fx = hx / l, fs = hs / l;
  const domes: Dome[] = [];
  for (let i = 0; i < n; i++) {
    const side = ((i * 7) % 5) / 2 - 1; // -1..1, a fixed wobble
    const r = R * (0.85 + 0.3 * (((i * 3) % 4) / 3)), p = P * (0.8 + 0.4 * (((i * 5) % 3) / 2));
    domes.push({ x: x + fx * gap * i - fs * side * 2.2, s: s + fs * gap * i + fx * side * 2.2, R: r, P: p });
  }
  const pad = R * 1.2;
  return {
    kind: 'pillows', x, s, dx: fx, ds: fs, nx: fx, ns: fs, len: gap * (n - 1), taper: 0, H: P, up: 0, D: 0, drop: 1, A: 0, apron: 1, rec: 0, out: 1, fill: null, domes,
    x0: Math.min(...domes.map((d) => d.x)) - pad, x1: Math.max(...domes.map((d) => d.x)) + pad,
    s0: Math.min(...domes.map((d) => d.s)) - pad, s1: Math.max(...domes.map((d) => d.s)) + pad,
  };
}

// the ridge crest is at |x| = 85, its outer side falls steeply to 98; the forest faces fall from 95 to 190,
// steepest round 140; the valley floors are 190..250 across
/** The ridge and the top of the forest face across the mountain, as in terrain.ts across(). */
function crossAt(a: number): number {
  return (a > 72 && a < 98 ? 6 * Math.sin((Math.PI * (a - 72)) / 26) ** 2 : 0) - 55 * S((a - 95) / 95);
}
/**
 * Below a ridge lip at aLip: the snow D under the lip runs straight down to the face at aEnd, so the flatter
 * shelf at the foot of the ridge is cut away and every landing is on a steady slope.
 */
function ridgeFill(aLip: number, D: number, aEnd: number): Float32Array {
  const n = Math.round((aEnd - aLip) * 2) + 1, top = crossAt(aLip) - D, g = (top - crossAt(aEnd)) / (aEnd - aLip);
  const f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = top - g * (i / 2) - crossAt(aLip + i / 2);
  return f;
}
const LIP = { H: 0.6, up: 4, D: 1.0, drop: 2.5, taper: 8, fill: ridgeFill(87, 1.0, 128) };
const CORNICE = { H: 1.0, up: 6, D: 2.0, drop: 3, taper: 9, fill: ridgeFill(88, 2.0, 130) };
const BACK_CORNICE = { H: 1.0, up: 6, D: 3, drop: 3.5, A: 4, apron: 20, rec: 14, out: 36, taper: 9 };
// (a cliff high on the face, so long airs off it land where the face is steepest)
const CLIFF = { H: 0.15, up: 3, D: 4, drop: 2.5, A: 3, apron: 22, rec: 22, out: 30, taper: 12 };
const KNOLL = { H: 1.5, up: 10, D: 1.2, drop: 10, out: 30, taper: 9 };
const ROLLERS = { H: 0.9, drop: 22, out: 110, taper: 14 };

function build(): Hit[] {
  const h: Hit[] = [];
  for (const side of [-1, 1]) {
    // wind lips and cornices along the outer edge of each ridge (u is outwards)
    const lips = side < 0 ? [[130, 175], [300, 345], [470, 515], [760, 800], [1010, 1055], [1300, 1340], [1560, 1605]]
      : [[170, 215], [380, 425], [520, 560], [870, 915], [1120, 1160], [1400, 1445], [1640, 1680]];
    for (const [a, b] of lips) h.push(line('lip', side * 87, a, side * 87, b, side, 0, LIP));
    const cornices = side < 0 ? [[560, 610], [1150, 1200]] : [[255, 305], [980, 1030]];
    for (const [a, b] of cornices) h.push(line('cornice', side * 88, a, side * 88, b, side, 0, CORNICE));
    // cliff bands across the forest faces, a little slanted
    const cliffs = side < 0 ? [[108, 262, 114, 330, 4], [110, 880, 115, 950, 4], [108, 1400, 112, 1465, 4]]
      : [[108, 628, 114, 698, 4], [108, 1050, 113, 1118, 4], [108, 1500, 112, 1560, 4]];
    for (const [a0, s0, a1, s1, D] of cliffs) h.push(line('cliff', side * a0, s0, side * a1, s1, side, 0, { ...CLIFF, D }));
    // pillow lines down the forest faces
    if (side < 0) { h.push(pillows(-106, 392, -0.92, 0.4, 9, 11, 5, 0.9)); h.push(pillows(-108, 1000, -0.9, 0.45, 8, 11, 5, 0.9)); }
    else { h.push(pillows(106, 800, 0.92, 0.4, 9, 11, 5, 0.9)); h.push(pillows(108, 1250, 0.9, 0.45, 8, 11, 5, 0.9)); }
    // knolls (natural kickers) and rollers across the valley floors (u is down the hill)
    const knolls = side < 0 ? [430, 600, 820, 1330, 1520] : [760, 930, 1210, 1470, 1600];
    for (const k of knolls) h.push(line('knoll', side * 176, k, side * 244, k, 0, 1, KNOLL));
    const roll = side < 0 ? 650 : 1300;
    h.push(line('rollers', side * 176, roll, side * 244, roll, 0, 1, ROLLERS));
    // a spine down the middle of the valley: ride up and over it, or along it
    const sp = side < 0 ? [1150, 1270] : [1660, 1760];
    h.push(line('spine', side * 218, sp[0], side * 218, sp[1], side, 0, { H: 3, up: 8, taper: 24 }));
  }
  // the back side: downhill is -s
  // a cornice along the summit each side of the drop point
  h.push(line('cornice', 14, -71, 62, -71, 0, -1, BACK_CORNICE));
  h.push(line('cornice', -62, -71, -14, -71, 0, -1, BACK_CORNICE));
  // a cliff band to the right, pillows to the left
  h.push(line('cliff', 18, -104, 56, -114, 0, -1, { ...CLIFF, D: 4.5 }));
  h.push(pillows(-32, -100, 0.08, -1, 9, 11, 5, 0.9));
  // wind lips on the back ridges
  h.push(line('lip', -87, -200, -87, -150, -1, 0, LIP));
  h.push(line('lip', 87, -180, 87, -130, 1, 0, LIP));
  // a knoll where the back face runs out into the basin
  h.push(line('knoll', -42, -226, 42, -226, 0, -1, { ...KNOLL, H: 1.1, D: 1.0, taper: 10 }));
  return h;
}

export const HITS = build();

/** The frozen lake in the back basin: flat ice. */
export const LAKE = { x: 10, s: -284, R: 15 };
let lakeLevel = NaN;
/** Set once the snow is known (terrain.ts does it). */
export function setLakeLevel(y: number): void { lakeLevel = y - 0.4; }

// the hits sorted into 25 m bins down the mountain, so each height only looks at the few nearby
const BIN = 25, BIN0 = -400;
const BINS: Hit[][] = [];
for (const f of HITS) {
  for (let i = Math.floor((f.s0 - BIN0) / BIN); i <= Math.floor((f.s1 - BIN0) / BIN); i++) (BINS[i] ??= []).push(f);
}

function bandHeight(f: Hit, x: number, s: number): number {
  const px = x - f.x, ps = s - f.s;
  const v = px * f.dx + ps * f.ds;
  if (v <= 0 || v >= f.len) return 0;
  const u = px * f.nx + ps * f.ns;
  const w = S(v / f.taper) * S((f.len - v) / f.taper);
  if (!w) return 0;
  if (f.kind === 'rollers') return u <= 0 || u >= f.out ? 0 : w * f.H * Math.sin((2 * Math.PI * u) / f.drop) * Math.sin((Math.PI * u) / f.out);
  if (f.kind === 'spine') return w * f.H * (1 - S(Math.abs(u) / f.up));
  if (u <= -f.up) return 0;
  if (u < 0) { const t = 1 + u / f.up; return w * f.H * t * t; }
  const d = S(u / f.drop);
  if (f.fill) {
    const k = u * 2, i = Math.floor(k);
    if (i >= f.fill.length - 1) return 0;
    return w * (f.H * (1 - d) + d * (f.fill[i] + (f.fill[i + 1] - f.fill[i]) * (k - i)));
  }
  return w * (f.H * (1 - d) - f.D * d - f.A * S(u / f.apron) + (f.D + f.A) * S((u - f.rec) / f.out));
}

/** The wild's hits on top of the snow height y at (x, s). */
export function wildHeight(x: number, s: number, y: number): number {
  const list = BINS[Math.floor((s - BIN0) / BIN)];
  if (list) {
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (x < f.x0 || x > f.x1 || s < f.s0 || s > f.s1) continue;
      if (f.kind !== 'pillows') { y += bandHeight(f, x, s); continue; }
      for (const d of f.domes) {
        const q = ((x - d.x) ** 2 + (s - d.s) ** 2) / (d.R * d.R);
        if (q < 1) y += d.P * (1 - q) * (1 - q);
      }
    }
  }
  if (s < -262 && s > -306 && lakeLevel === lakeLevel) {
    const d = Math.hypot(x - LAKE.x, s - LAKE.s);
    if (d < LAKE.R + 6) y += (lakeLevel - y) * S((LAKE.R + 6 - d) / 6);
  }
  return y;
}

/**
 * Inside a hit's take-off or landing (or close to a pillow, or on the spine): the forest and the boulders
 * stay out of here. `pad` widens it.
 */
export function inHit(x: number, s: number, pad = 0): boolean {
  for (const f of HITS) {
    if (x < f.x0 - pad - 8 || x > f.x1 + pad + 8 || s < f.s0 - pad - 8 || s > f.s1 + pad + 8) continue;
    if (f.kind === 'pillows') {
      if (f.domes.some((d) => Math.hypot(x - d.x, s - d.s) < d.R + 2.5 + pad)) return true;
      continue;
    }
    const px = x - f.x, ps = s - f.s, v = px * f.dx + ps * f.ds, u = px * f.nx + ps * f.ns;
    if (v < -pad || v > f.len + pad) continue;
    if (f.kind === 'spine' && Math.abs(u) < f.up + 3 + pad) return true;
    if (f.kind === 'rollers') continue;
    if (u > -f.up - 6 - pad && u < (f.fill ? 30 : Math.max(f.drop, f.apron) + 14) + pad) return true;
  }
  return Math.hypot(x - LAKE.x, s - LAKE.s) < LAKE.R + 4 + pad;
}
