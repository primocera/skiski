// Where trees, houses, rocks and posts stand. Pure, so the simulation collides with the same things you see.
import { mulberry, dist2d, noise } from './math.js';
export function plan(T) {
  if (T.scene) return T.scene; const D = T.def, r = mulberry(321 + D.id.length), M = T.main, q = {}, S = T.scene = { trees: [], houses: [], rocks: [], lamps: [], mush: [], hay: [], curbs: [], signs: [], crystals: [] };
  const solid = (x, z, rad, y) => T.colliders.push({ x, z, r: rad, y: y ?? 1e9 });
  const edge = (x, z) => { let e = 99; for (const p of T.paths) { T.onPath(p, x, z, -1, q); if (q.i >= 0) e = Math.min(e, q.d - p.half); } return e; };
  T.edgeAt = edge;
  const wet = (x, z, m) => T.water.some(w => !w.gap && dist2d(x, z, w.x, w.z) < w.r + m) || T.gaps.some(g => { const dx = x - g.x, dz = z - g.z; return Math.abs(dx * g.tx + dz * g.tz) < g.len / 2 + 2 + m && Math.abs(dx * g.tz - dz * g.tx) < g.wide + 8; });
  const free = (x, z, m) => { for (const l of [S.trees, S.houses, S.rocks, S.mush, S.hay]) for (const o of l) if (dist2d(x, z, o.x, o.z) < m + (o.r || 2)) return false; return true; };
  if (D.mill) { S.mill = { x: D.mill[0], z: D.mill[1], ry: D.mill[2], r: 5 }; S.houses.push({ ...S.mill, mill: true }); solid(S.mill.x, S.mill.z, 4); }
  D.village.forEach(([x, z, ry], i) => { S.houses.push({ x, z, ry, r: 5, roof: i }); solid(x, z, 3.3); });
  for (const [x, z] of D.hay || []) { S.hay.push({ x, z, r: 1.6, s: 1.2 + r() * 0.4, ry: r() * 6 }); solid(x, z, 1.6); }
  // stones along the outside of bends, lamps where the road needs light, arrows before the tight ones
  for (let i = 0; i < M.n; i += 2) { const k = M.K[i]; if (Math.abs(k) < 0.02 || T.inGap({ path: M, m: i })) continue; const s = Math.sign(k); for (const o of Math.abs(k) > 0.032 ? [s, -s] : [s]) { const l = o * (M.half + 0.15), x = M.X[i] - M.TZ[i] * l, z = M.Z[i] + M.TX[i] * l; let ok = true; for (const c of T.paths.slice(1)) { T.onPath(c, x, z, -1, q); if (q.i >= 0 && q.d < c.half + 0.8) ok = false; } if (ok) S.curbs.push({ x, z, yaw: Math.atan2(M.TX[i], M.TZ[i]), n: i >> 1 }); } }
  for (let i = 0, last = -99; i < M.n; i++) { if (Math.abs(M.K[i]) > 0.045 && i - last > 45) { last = i; for (const d of [0, 7, 14]) { const j = (i + d) % M.n, s = Math.sign(M.K[i]), l = s * (M.half + 3), x = M.X[j] - M.TZ[j] * l, z = M.Z[j] + M.TX[j] * l; if (edge(x, z) > 2) S.signs.push({ x, z, yaw: Math.atan2(-M.TX[j], -M.TZ[j]), left: s > 0 }); } } }
  for (let i = 14, s = 1; i < M.n; i += D.id === 'hollow' ? 26 : 38, s = -s) { const l = s * (M.half + 2.1), x = M.X[i] - M.TZ[i] * l, z = M.Z[i] + M.TX[i] * l; if (edge(x, z) > 1.6 && !wet(x, z, 0) && free(x, z, 0.5)) { S.lamps.push({ x, z, yaw: Math.atan2(M.X[i] - x, M.Z[i] - z) }); solid(x, z, 0.3); } }
  if (D.mush) { // giant mushrooms crowd the hollow and arch over the road
    for (let k = 0, n = 0; k < 2600 && n < D.mush; k++) { const a = r() * 6.283, d = 146 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, e = edge(x, z), big = r(); if (e < 2.6 || e > 26 || wet(x, z, 3) || !free(x, z, 2.6 + big * 2)) continue; const s = 0.9 + big * 2.1; S.mush.push({ x, z, s, h: 1.8 + s * 2, R: 1 + s * 0.95, r: 2, c: n & 3 }); solid(x, z, 0.5 + s * 0.24); n++; }
  }
  const kinds = D.snow ? ['pine'] : ['big', 'wide', 'big', 'wide', 'fruit'], greens = ['#5a9440', '#79a63a', '#468a4c', '#92b03c', '#569450'], reds = ['#e2405c', '#d8365a', '#ee5a66'], blues = ['#2f86d8', '#2a9fd6', '#3a72d2', '#27b2d8'], violets = ['#a03ad8', '#8a3ee0', '#c044cc'], pick = a => a[r() * a.length | 0];
  const put = (x, z, kind, s) => { const red = r() < 0.17; S.trees.push({ x, z, kind, s, r: kind === 'bush' ? 1 : 3.4, ry: r() * 6.283, day: pick(red ? reds : greens), night: pick(red || r() < 0.24 ? violets : blues) }); };
  const want = D.snow ? 230 : D.id === 'hollow' ? 62 : 84;
  for (let k = 0, n = 0; k < 6000 && n < want; k++) { const a = r() * 6.283, d = 152 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, e = edge(x, z); if (e < (D.snow ? 3.6 : 4.6) || e > 48 || wet(x, z, 3) || noise(x * 0.04 + 3, z * 0.04) < 0.3 || !free(x, z, D.snow ? 1.2 : 4)) continue; const s = 0.8 + r() * (D.snow ? 0.75 : 0.5); put(x, z, pick(kinds), s); solid(x, z, 0.62 * s); n++; }
  for (let k = 0, n = 0; k < 900 && n < 40; k++) { const a = r() * 6.283, d = 145 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, e = edge(x, z); if (e < 2.4 || e > 20 || wet(x, z, 2) || !free(x, z, 1.6)) continue; if (!D.snow && k % 2) put(x, z, 'bush', 0.8 + r() * 0.7); else { const s = 0.5 + r() * r() * 1.5; S.rocks.push({ x, z, r: s, ry: a }); if (s > 0.55) solid(x, z, s * 0.95); } n++; }
  if (D.snow) for (let k = 0, n = 0; k < 900 && n < 26; k++) { const a = r() * 6.283, d = 140 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, e = edge(x, z); if (e < 2 || e > 9 || wet(x, z, 2) || !free(x, z, 2)) continue; S.crystals.push({ x, z, s: 0.7 + r() * 1.3, ry: a }); S.rocks.push({ x, z, r: 0, ry: 0 }); solid(x, z, 0.8); n++; }
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 + r() * 0.07, d = 176 + r() * 46; put(Math.cos(a) * d, Math.sin(a) * d, D.snow ? 'pine' : 'far', (D.snow ? 1.5 : 1.25) + r() * 0.8); }
  return S;
}
