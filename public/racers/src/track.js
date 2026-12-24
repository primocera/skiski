// A track is a closed road (plus shortcuts) and the land it lies in. Pure maths: the world, the cars and the tests all read it from here.
import { mulberry, clamp, lerp, smooth, noise, fbm, dist2d } from './math.js';

export const TRACKS = {
  meadow: {
    id: 'meadow', name: 'Windmill Meadow', clock: 0.415, half: 6.5, hills: 5,
    pts: [[60, 88, 0], [20, 93, 0], [-25, 89, 0], [-72, 92, 1], [-106, 68, 2], [-109, 24, 3], [-80, -3, 3], [-46, 13, 1.5], [-16, 34, 0.5], [13, 20, 0.5], [9, -16, 1.5], [-22, -40, 3], [-62, -54, 4.5], [-90, -84, 5.5], [-60, -113, 6], [-8, -106, 5], [36, -88, 2.5], [56, -52, 1], [56, -10, 0], [90, 14, 0], [113, 48, 0], [96, 80, 0]],
    start: [36, 92],
    cuts: [{ half: 2.7, pts: [[-33, 23, 1], [-23, 20, 1.1], [-13, 4, 1.8], [-10, -16, 2.6], [-14, -30, 2.7], [-27, -42.5, 3.2]] }],
    ramps: [{ at: [-38, -112], len: 13, h: 1.7, w: 5 }, { at: [-12, -2], len: 7, h: 0.9, w: 2.4 }, { at: [-76, 91], len: 10, h: 1.1, w: 3 }],
    pads: [[-66, -112, 0], [56, -30, -2.6], [-108, 44, 2.6], [104, 30, 0]],
    lift: [{ at: [-23, -110], len: 15, up: 26 }],
    pods: [[-46, 90], [-93, 8], [-62, -54], [58, -40], [106, 66]],
    ponds: [{ x: 22, z: -58, r: 13, y: 0.1 }, { x: -48, z: 52, r: 14, y: -0.4 }],
    village: [[-38, -2, 0.9], [-1, 2, -1.1], [-27, 3, 1.4], [30, 72, 2.9], [48, 70, 3.3], [8, 108, 0.1]], mill: [-16, -91, 0], hay: [[-20, -12], [-2, -10], [70, -40], [84, 40], [-92, 40]],
  },
  hollow: {
    id: 'hollow', name: 'Glowcap Hollow', clock: 0.0, half: 6.5, hills: 6,
    pts: [[20, 105, 0], [-22, 103, 0], [-68, 92, 1], [-100, 60, 3], [-100, 22, 4], [-74, -4, 3], [-88, -38, 1.5], [-82, -78, 1.2], [-40, -100, 1.6], [6, -88, 1.6], [24, -50, 2], [2, -16, 3.5], [14, 20, 4.5], [50, 30, 4], [80, 6, 3], [78, -42, 2.5], [88, -82, 2.5], [106, -92, 2.5], [124, -76, 2.5], [128, -26, 2.5], [122, 24, 2.5], [112, 68, 1.5], [70, 96, 0]],
    start: [-4, 104],
    cuts: [{ half: 2.6, deck: true, pts: [[-88, -47, 1.5], [-80, -55, 1.3], [-58, -61, 0.7], [-32, -58, 0.6], [-6, -61, 0.8], [8, -72, 1.5], [15, -73, 1.7]] }],
    ramps: [{ at: [128, -40], len: 9, h: 1.0, w: 6 }],
    pads: [[125, -58, 0], [-100, 40, 2.6], [112, 60, -2.6], [66, 22, 0]],
    gaps: [{ at: [128, -8], len: 44, depth: 5, wide: 26, water: 1.0 }],
    caps: [{ off: -12, r: 8 }, { off: 7.5, r: 8 }],
    pods: [[-46, 99], [-88, 8], [-62, -91], [6, -3], [80, -22], [117, 48]],
    ponds: [{ x: -34, z: -52, r: 23, y: 0.1 }],
    village: [], mush: 46,
  },
  pass: {
    id: 'pass', name: 'Snowbell Pass', clock: 0.737, half: 6.5, hills: 8, snow: true,
    pts: [[2, 107, 0], [-40, 105, 0.5], [-86, 92, 2.5], [-114, 58, 6], [-100, 18, 10], [-108, -22, 14], [-84, -58, 18], [-40, -62, 20.5], [-6, -40, 21], [30, -46, 20.5], [66, -66, 16.5], [102, -58, 13.5], [120, -20, 11.5], [104, 10, 9.5], [66, 10, 7.5], [30, 6, 6], [10, 30, 4.5], [32, 54, 3.5], [76, 56, 2], [98, 72, 1.2], [94, 98, 0.4], [60, 108, 0]],
    start: [22, 107],
    cuts: [{ half: 3, ice: true, pts: [[52, 8, 7], [38, 14, 6.2], [31, 28, 5.2], [34, 43, 4.2], [48, 56, 3]] }],
    ramps: [{ at: [31, -46.5], len: 12, h: 1.6, w: 6 }, { at: [-101, 22], len: 10, h: 1.0, w: 3 }],
    pads: [[12, -42, 0], [-100, 74, 2.6], [120, -34, 0], [-62, 100, -2.6]],
    gaps: [{ at: [48, -55], len: 16, depth: 20, wide: 40 }],
    pods: [[-62, 100], [-104, 4], [-62, -62], [88, -63], [46, 8], [86, 72]],
    ponds: [], village: [[-14, 88, 2.9], [40, 88, 3.0], [18, 88, 3.2]],
    balls: [{ at: [-109, -8] }, { at: [119, -8] }],
  },
};
export const EXTENT = 170; // half size of the detailed land

function resample(pts, closed) { // centripetal-ish Catmull-Rom, then even 1 m steps
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], raw = [], segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), t2 = t * t, t3 = t2 * t, q = [];
    for (let j = 0; j < 3; j++) { const A = a[j] ?? 0, B = b[j] ?? 0, C = c[j] ?? 0, D = d[j] ?? 0; q.push(0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t2 + (3 * B - A - 3 * C + D) * t3)); }
    raw.push(q);
  }
  raw.push(closed ? raw[0] : [...pts[n - 1]]);
  if (closed) for (let r = 0; r < 5; r++) { const m = raw.length - 1, q = raw.slice(0, m); for (let i = 0; i < m; i++) { let x = 0, z = 0; for (let j = -9; j <= 9; j++) { const e = q[(i + j + m) % m]; x += e[0]; z += e[1]; } raw[i] = [x / 19, z / 19, q[i][2]]; } raw[m] = raw[0]; }
  const acc = [0]; for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + dist2d(raw[i][0], raw[i][1], raw[i - 1][0], raw[i - 1][1]));
  const L = acc[acc.length - 1], N = Math.round(L), st = L / N, m = closed ? N : N + 1, X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m);
  for (let i = 0, j = 0; i < m; i++) { const s = Math.min(L, i * st); while (j < acc.length - 2 && acc[j + 1] < s) j++; const t = (s - acc[j]) / (acc[j + 1] - acc[j] || 1); X[i] = lerp(raw[j][0], raw[j + 1][0], t); Z[i] = lerp(raw[j][1], raw[j + 1][1], t); Y[i] = lerp(raw[j][2], raw[j + 1][2], t); }
  return { L, st, n: m, X, Y, Z };
}
const CELL = 3, GN = Math.ceil(EXTENT * 2 / CELL);

export class Track {
  constructor(def) {
    this.def = def; this.id = def.id; this.half = def.half; this.paths = [this.path(def.pts, true, def.half)]; const M = this.main = this.paths[0]; this.L = M.L;
    // progress zero is the start line
    const o = this.near(M, def.start[0], def.start[1]); for (const k of ['X', 'Y', 'Z', 'TX', 'TZ', 'K', 'B']) { const a = M[k], b = a.slice(); for (let i = 0; i < M.n; i++) b[i] = a[(i + o) % M.n]; M[k] = b; }
    for (const c of def.cuts || []) {
      const p = this.path(c.pts, false, c.half); p.deck = !!c.deck; p.ice = !!c.ice; const e = p.n - 1, a = this.near(M, p.X[0], p.Z[0]), b = this.near(M, p.X[e], p.Z[e]);
      p.s0 = a * M.st; p.s1 = b * M.st; p.a = a; p.b = b; // progress runs evenly from one mouth to the other
      const ya = M.Y[a], yb = M.Y[b]; for (let i = 0; i < p.n; i++) { const d = i * p.st, u = (p.n - 1 - i) * p.st; p.Y[i] = lerp(ya, p.Y[i], smooth(2, 14, d)); p.Y[i] = lerp(yb, p.Y[i], smooth(2, 14, u)); }
      this.paths.push(p);
    }
    for (const p of this.paths) this.index(p);
    this.sOf = (x, z) => this.near(M, x, z) * M.st;
    const feat = (f, len) => { const s = this.where(f.at[0], f.at[1]); return { ...f, path: s.p, i: s.i, s0: s.i * s.p.st - len / 2, s1: s.i * s.p.st + len / 2 }; };
    this.ramps = (def.ramps || []).map(f => feat(f, f.len)); this.lift = (def.lift || []).map(f => feat(f, f.len));
    this.gaps = (def.gaps || []).map(f => { const g = feat(f, f.len), i = g.i; return { ...g, x: M.X[i], z: M.Z[i], tx: M.TX[i], tz: M.TZ[i], y: M.Y[i] }; });
    this.pads = def.pads.map(([x, z, off]) => { const s = this.where(x, z); return this.place(s.p, s.i, off, 0.2); });
    this.caps = []; for (const c of def.caps || []) { const i = ((this.gaps[0].i + Math.round(c.off / M.st)) % M.n + M.n) % M.n; this.caps.push({ x: M.X[i], z: M.Z[i], y: M.Y[i] + 0.1, r: c.r, sq: 0 }); }
    this.podSpots = []; for (const [x, z] of def.pods) { const i = this.near(M, x, z); for (const o of [-3.9, -1.3, 1.3, 3.9]) this.podSpots.push(this.place(M, i, o, 1.1)); }
    for (const c of this.paths.slice(1)) this.podSpots.push(this.place(c, c.n >> 1, 0, 1.1));
    this.water = [...(def.ponds || []), ...this.gaps.filter(g => g.water !== undefined).map(g => ({ x: g.x, z: g.z, r: g.wide + 6, y: g.water, gap: true }))];
    this.colliders = []; this.balls = (def.balls || []).map(b => { const i = this.near(M, b.at[0], b.at[1]); return { i, x: M.X[i], z: M.Z[i], tx: M.TX[i], tz: M.TZ[i] }; });
    this.landscape(); this.line();
  }
  path(pts, closed, half) {
    const p = resample(pts, closed), n = p.n, w = i => closed ? (i + n) % n : clamp(i, 0, n - 1); Object.assign(p, { closed, half, TX: new Float32Array(n), TZ: new Float32Array(n), K: new Float32Array(n), B: new Float32Array(n) });
    for (let k = 0; k < 3; k++) { const y = p.Y.slice(); for (let i = 0; i < n; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += y[w(i + j)]; p.Y[i] = s / 7; } }
    for (let i = 0; i < n; i++) { const a = w(i - 1), b = w(i + 1), dx = p.X[b] - p.X[a], dz = p.Z[b] - p.Z[a], l = Math.hypot(dx, dz) || 1; p.TX[i] = dx / l; p.TZ[i] = dz / l; }
    for (let i = 0; i < n; i++) { const a = w(i - 4), b = w(i + 4), d = Math.atan2(p.TX[b], p.TZ[b]) - Math.atan2(p.TX[a], p.TZ[a]); p.K[i] = Math.atan2(Math.sin(d), Math.cos(d)) / (8 * p.st); } // + turns left
    for (let i = 0; i < n; i++) p.B[i] = clamp(p.K[i] * 2.6, -0.1, 0.1);
    { const b = p.B.slice(); for (let i = 0; i < n; i++) { let s = 0; for (let j = -8; j <= 8; j++) s += b[w(i + j)]; p.B[i] = s / 17; } }
    return p;
  }
  near(p, x, z) { let b = 1e9, k = 0; for (let i = 0; i < p.n; i++) { const d = (p.X[i] - x) ** 2 + (p.Z[i] - z) ** 2; if (d < b) { b = d; k = i; } } return k; }
  where(x, z) { let best; for (const p of this.paths) { const i = this.near(p, x, z), d = dist2d(p.X[i], p.Z[i], x, z) - (p === this.main ? 0 : 0.3); if (!best || d < best.d) best = { p, i, d }; } return best; }
  place(p, i, off, up) { const x = p.X[i] - p.TZ[i] * off, z = p.Z[i] + p.TX[i] * off; return { x, z, y: p.Y[i] - p.B[i] * -off * -1 + up, yaw: Math.atan2(p.TX[i], p.TZ[i]), s: this.progress(p, i), path: p, i, off }; }
  progress(p, i) { return p === this.main ? i * p.st : lerp(p.s0, p.s1, i / (p.n - 1)); }
  index(p) { // nearest sample per cell, then a short local walk refines it
    const g = p.grid = new Int16Array(GN * GN).fill(-1), step = 2;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = (i + 0.5) * CELL - EXTENT, z = (j + 0.5) * CELL - EXTENT; let b = 62 * 62, k = -1; for (let q = 0; q < p.n; q += step) { const dx = p.X[q] - x, dz = p.Z[q] - z, d = dx * dx + dz * dz; if (d < b) { b = d; k = q; } } g[j * GN + i] = k; }
  }
  /** Nearest point of one path. out: i, f, d (distance), lat (right is +), y. */
  onPath(p, x, z, hint, out) {
    let i = hint; if (i < 0) { const a = Math.floor((x + EXTENT) / CELL), b = Math.floor((z + EXTENT) / CELL); i = a >= 0 && b >= 0 && a < GN && b < GN ? p.grid[b * GN + a] : -1; if (i < 0) { out.d = 99; out.i = -1; return out; } }
    const n = p.n, w = p.closed ? k => (k + n) % n : k => clamp(k, 0, n - 1), D = k => (p.X[k] - x) ** 2 + (p.Z[k] - z) ** 2;
    let d = D(i); for (let k = 0; k < 24; k++) { const a = w(i + 1), b = w(i - 1), da = D(a), db = D(b); if (da < d) { i = a; d = da; } else if (db < d) { i = b; d = db; } else break; }
    const along = (x - p.X[i]) * p.TX[i] + (z - p.Z[i]) * p.TZ[i], j = w(i + (along > 0 ? 1 : -1)), f = j === i ? 0 : clamp(Math.abs(along) / p.st), X = lerp(p.X[i], p.X[j], f), Z = lerp(p.Z[i], p.Z[j], f), tx = p.TX[i], tz = p.TZ[i];
    out.i = i; out.f = along > 0 ? f : -f; out.lat = -(x - X) * tz + (z - Z) * tx; out.d = Math.hypot(x - X, z - Z); out.y = lerp(p.Y[i], p.Y[j], f) + lerp(p.B[i], p.B[j], f) * clamp(out.lat, -p.half, p.half); return out;
  }
  /** Where a car is. hint keeps it on the stretch it was on, even where two roads pass close by. */
  locate(x, z, out, hint = out.path ? out : null) {
    let best = null, bd = 1e9;
    for (let k = 0; k < this.paths.length; k++) { const p = this.paths[k], q = tmpQ[k]; let h = hint && hint.path === p && hint.i >= 0 ? hint.i : -1; this.onPath(p, x, z, h, q); if (h >= 0 && q.d > p.half + 7) this.onPath(p, x, z, -1, q); const e = q.d - p.half + (k ? 0.4 : 0); if (q.i >= 0 && e < bd) { bd = e; best = k; } }
    if (best === null) { out.d = 99; out.path = null; out.i = -1; out.edge = 99; return out; }
    const q = tmpQ[best], p = this.paths[best]; out.path = p; out.i = q.i; out.d = q.d; out.lat = q.lat; out.y = q.y; out.tx = p.TX[q.i]; out.tz = p.TZ[q.i]; out.k = p.K[q.i]; out.half = p.half; out.edge = q.d - p.half;
    out.s = p === this.main ? ((q.i + q.f) * p.st + this.L) % this.L : lerp(p.s0, p.s1, clamp((q.i + q.f) / (p.n - 1))); out.m = (q.i + q.f) * p.st; return out;
  }
  landscape() { // smooth land under everything, pulled towards nearby road heights
    const S = this.BS = 6, n = this.BN = Math.ceil(EXTENT * 2 / S) + 2, b = this.base = new Float32Array(n * n), M = this.main;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * S - EXTENT, z = j * S - EXTENT; let a = 0, w = 0; for (let k = 0; k < M.n; k += 6) { const d = (M.X[k] - x) ** 2 + (M.Z[k] - z) ** 2, q = 1 / (d * d * 0.002 + d + 30); a += M.Y[k] * q; w += q; } b[j * n + i] = a / w; }
  }
  heightAt(x, z) {
    const S = this.BS, n = this.BN, u = clamp((x + EXTENT) / S, 0, n - 1.001), v = clamp((z + EXTENT) / S, 0, n - 1.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j, b = this.base;
    let base = lerp(lerp(b[j * n + i], b[j * n + i + 1], fu), lerp(b[(j + 1) * n + i], b[(j + 1) * n + i + 1], fu), fv), dm = 99, wy = 0, ww = 0, road = 0;
    for (let k = 0; k < this.paths.length; k++) { const p = this.paths[k]; if (p.deck) continue; const q = this.onPath(p, x, z, -1, tmpH); if (q.i < 0) continue; const e = Math.max(0, q.d - p.half), w = 1 / (0.2 + e * e) * (1 - smooth(9, 14, e)); wy += q.y * w; ww += w; road = Math.max(road, 1 - smooth(1, 13, e)); dm = Math.min(dm, e); }
    const H = this.def.hills; let h = base + (Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) * 0.5 + Math.sin(x * 0.024 - z * 0.03) * 0.5 + Math.sin(x * 0.09 + z * 0.07) * 0.09 + 0.28) * H * smooth(3, 34, dm);
    if (ww > 0) h = lerp(h, wy / ww, road);
    for (const p of this.def.ponds || []) { const d = dist2d(x, z, p.x, p.z); if (d < p.r + 9) h = lerp(p.y - 2 + smooth(0, p.r, d) * 1.9, h, smooth(p.r - 2, p.r + 8, d)); }
    for (const g of this.gaps) { const dx = x - g.x, dz = z - g.z, a = Math.abs(dx * g.tx + dz * g.tz), l = Math.abs(dx * g.tz - dz * g.tx), hw = g.len / 2; if (a < hw + 1 && l < g.wide + 14) h = Math.min(h, lerp(g.y - g.depth, h, Math.max(smooth(hw - 3.2, hw, a), smooth(g.wide - 6, g.wide + 14, l)))); }
    const r = Math.hypot(x, z); return h + smooth(140, 230, r) * 16;
  }
  /** What wheels stand on: land, ramps and wooden decks. q is a locate() result. */
  groundAt(x, z, q) {
    let h = this.heightAt(x, z); const p = q.path; if (!p) return h;
    if (p.deck && Math.abs(q.lat) < p.half + 0.5) h = Math.max(h, q.y);
    for (const r of this.ramps) if (r.path === p && q.m >= r.s0 && q.m <= r.s1 && Math.abs(q.lat) < r.w) { const t = (q.m - r.s0) / (r.s1 - r.s0); h += r.h * t * t * (1.6 - 0.6 * t); }
    return h;
  }
  inGap(q) { if (q.path === this.main) for (const g of this.gaps) if (q.m > g.s0 + 0.6 && q.m < g.s1 - 0.6) return g; return null; }
  waterAt(x, z) { for (const w of this.water) if (dist2d(x, z, w.x, w.z) < w.r + 2) return w.y; return -1e9; }
  line() { // racing line: shorten and straighten inside the road, then a speed for every metre
    for (const p of this.paths) {
      const n = p.n, off = p.off = new Float32Array(n), w = p.closed ? i => (i + n) % n : i => clamp(i, 0, n - 1), lim = Math.max(0.2, p.half - 2.2);
      const x = i => p.X[i] - p.TZ[i] * off[i], z = i => p.Z[i] + p.TX[i] * off[i];
      if (p === this.main) for (let k = 0; k < 260; k++) { const st = k < 160 ? 14 : 6; for (let i = 0; i < n; i++) { const a = w(i - st), b = w(i + st), mx = (x(a) + x(b)) / 2 - x(i), mz = (z(a) + z(b)) / 2 - z(i); off[i] = clamp(off[i] + (-mx * p.TZ[i] + mz * p.TX[i]) * 0.3, -lim, lim); } }
      for (let r = 0; r < 3; r++) { const o = off.slice(); for (let i = 0; i < n; i++) { let q = 0; for (let j = -6; j <= 6; j++) q += o[w(i + j)]; off[i] = q / 13; } }
      const k = p.LK = new Float32Array(n), v = p.V = new Float32Array(n);
      for (let i = 0; i < n; i++) { const a = w(i - 5), b = w(i + 5), h1 = Math.atan2(x(i) - x(a), z(i) - z(a)), h2 = Math.atan2(x(b) - x(i), z(b) - z(i)), d = Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)); k[i] = d / (5 * p.st); }
      for (let i = 0; i < n; i++) v[i] = Math.min(60, Math.sqrt((p.ice ? 26 : 44) / Math.max(1e-3, Math.abs(k[i]))));
      for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[w(i + 1)] ** 2 + 2 * 11 * p.st));
    }
  }
  /** Start slots behind the line, two by two. */
  slot(k) { const M = this.main, m = -6 - k * 4.2, i = ((Math.round(m / M.st) % M.n) + M.n) % M.n; return this.place(M, i, k % 2 ? 2.3 : -2.3, 0); }
}
const tmpQ = [{}, {}, {}], tmpH = {};
