// The mountain map's shape, as plain numbers (no three.js): the real mountain pulled together into one you
// can see all of at once. The long front face is squeezed down its length, and past the edges of what you
// can ride the sides fall away as rocky flanks into the clouds. Everything on it sits where it is in the game.
// Map axes: X across, Y up, Z as in the game (the front face runs down towards -Z).
import { baseHeight, ridgeSwing } from './terrain';

export const KX = 1.15, KY = 0.62;
const S0 = -298, S1 = 2072;            // the part of the length you can ride
/** How far out you can ride at s. */
export const edgeAt = (s: number) => 138 + ridgeSwing(s);

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const S = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---- down the length: the top and the town keep more of their size than the long middle ----
const scaleAt = (s: number) => (s < 0 ? 0.75 : s < 1000 ? 0.6 - 0.36 * S((s - 120) / 260) : 0.24 + 0.3 * S((s - 1700) / 160));
const STEP = 5, N = Math.ceil((S1 - S0) / STEP);
const ZS = new Float32Array(N + 1); // how far down the map each 5 m is
for (let i = 1; i <= N; i++) ZS[i] = ZS[i - 1] + scaleAt(S0 + (i - 0.5) * STEP) * STEP;
const at0 = (() => { const f = -S0 / STEP, i = Math.floor(f); return ZS[i] + (ZS[i + 1] - ZS[i]) * (f - i); })();
const downOf = (s: number) => { const f = clamp((s - S0) / STEP, 0, N - 1e-6), i = Math.floor(f); return ZS[i] + (ZS[i + 1] - ZS[i]) * (f - i) - at0; };
export const Z_BACK = -downOf(S0), Z_FRONT = -downOf(S1);
function sOf(Z: number): number {
  const d = clamp(-Z + at0, 0, ZS[N]);
  let a = 0, b = N;
  while (b - a > 1) { const m = (a + b) >> 1; if (ZS[m] <= d) a = m; else b = m; }
  return S0 + (a + (d - ZS[a]) / (ZS[b] - ZS[a] || 1)) * STEP;
}

/** Where the clouds lie round the foot of the mountain. */
export const CLOUDS = baseHeight(0, -2000) * KY - 62;

// ---- the flanks: ribs and gullies ----
const hash = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = S(x - i), v = S(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const ridged = (x: number, y: number) => 1 - Math.abs(2 * noise(x, y) - 1);

/** Rock horns round the top, outside what you can ride: X, Z, height, how wide. */
const HORNS = [[-262, 40, 150, 105], [268, -70, 165, 110], [-285, -205, 105, 95], [292, -300, 95, 95], [-205, 330, 90, 90], [190, 345, 120, 100], [-300, -390, 60, 80]];

/** How far off the part you can ride a spot on the map is (0 = you can ride there). */
export function offEdge(X: number, Z: number): number {
  const e = edgeAt(sOf(Z)) * KX;
  return Math.hypot(Math.max(0, Math.abs(X) - e), Math.max(0, Z - Z_BACK, Z_FRONT - Z));
}

/** Height of the map at (X, Z). */
export function surface(X: number, Z: number): number {
  const s = sOf(Z), e = edgeAt(s), x = clamp(X / KX, -e, e);
  const y = baseHeight(x, -s) * KY, d = offEdge(X, Z);
  if (d <= 0) return y;
  const rib = ridged(X * 0.011 + 3, Z * 0.013) * 0.65 + ridged(X * 0.027, Z * 0.03 + 9) * 0.35;
  let h = y - 1.05 * (d * d) / (d + 26) + (rib - 0.5) * Math.min(62, d * 0.55);
  for (const [hx, hz, up, R] of HORNS) {
    const q = Math.hypot(X - hx, Z - hz) / R;
    if (q < 1) h += up * (1 - q) ** 1.15 * (0.75 + 0.5 * rib) * S(d / 45);
  }
  return h;
}

/** A place in the game (x, s), `up` metres over the snow, on the map. */
export function toMap(x: number, s: number, up = 0): [number, number, number] {
  const Z = -downOf(s), X = clamp(x, -edgeAt(s), edgeAt(s)) * KX;
  return [X, baseHeight(X / KX, -clamp(s, S0, S1)) * KY + up, Z];
}

/** The nearest place you can ride to a spot on the map. */
export function fromMap(X: number, Z: number): { x: number; s: number } {
  const s = sOf(Z), e = edgeAt(s) - 4;
  return { x: clamp(X / KX, -e, e), s };
}

/** The heights on an even grid, for quick looks: rays, shadows, what is hidden behind the mountain. */
export class Relief {
  readonly cell = 8;
  readonly x0 = -640; readonly z0 = Z_FRONT - 260;
  readonly nx = 161; readonly nz = Math.ceil((Z_BACK + 420 - this.z0) / this.cell) + 1;
  private h = new Float32Array(this.nx * this.nz);
  constructor() {
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) this.h[k] = surface(this.x0 + i * this.cell, this.z0 + j * this.cell);
  }
  at(X: number, Z: number): number {
    const fx = (X - this.x0) / this.cell, fz = (Z - this.z0) / this.cell;
    if (fx < 0 || fz < 0 || fx >= this.nx - 1 || fz >= this.nz - 1) return -1e4;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * this.nx + i, h = this.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + this.nx] * (1 - u) + h[k + this.nx + 1] * u) * v;
  }
  /** Where a ray (from o along the unit vector d) meets the mountain above the clouds, or null. */
  hit(o: readonly number[], d: readonly number[], far = 4000): [number, number, number] | null {
    const STEP = 7;
    for (let t = 10; t < far; t += STEP) {
      if (o[1] + d[1] * t > this.at(o[0] + d[0] * t, o[2] + d[2] * t)) continue;
      let a = t - STEP, b = t;
      for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o[1] + d[1] * m > this.at(o[0] + d[0] * m, o[2] + d[2] * m)) a = m; else b = m; }
      const p: [number, number, number] = [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b];
      return p[1] > CLOUDS ? p : null;
    }
    return null;
  }
  /** 0..1, how much of the light from direction L reaches a spot (soft at the edges of the shadows). */
  light(X: number, Y: number, Z: number, L: readonly number[]): number {
    let open = 1;
    for (let t = 14; t < 420; t *= 1.22) {
      const over = this.at(X + L[0] * t, Z + L[2] * t) - (Y + 2 + L[1] * t);
      open = Math.min(open, 0.5 - (over / t) * 7);
      if (open <= 0) return 0;
    }
    return clamp(open, 0, 1);
  }
}
