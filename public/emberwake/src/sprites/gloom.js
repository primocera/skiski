// Tools for the creatures of the Glowing Wood: split stone, limbs with flat faces, blades, cloth that is cut, rim light. Units are pixels, facing +z.
import { V, frame, at, sub, dirOf, Raster } from './raster.js'; import { loft, curve } from './sweep.js';
export { V, frame, at, sub, dirOf, loft, curve };
export const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, abs = Math.abs, fl = Math.floor;
export const hash = (a, b = 0) => { const v = S(a * 127.1 + b * 311.7) * 43758.5; return v - fl(v); };
export const add = (...p) => p.reduce((a, b) => V.add(a, b)), O = frame([0, 0, 0]);
export const glow = (...c) => ({ e: 1, c });
// one flat triangle; q: any numbers per corner, handed to pat(q) for every pixel -> tone change or [material, tone change]
export function ftri(R, v, n, q, mat, o, pat, bias = 0) {
  const A = R.pt(v[0]), B = R.pt(v[1]), D = R.pt(v[2]), area = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); if (abs(area) < 1e-4) return;
  let N = R.dir(n); if (N[2] < 0) N = V.mul(N, -1); const T = R.tone(N[0], N[1], N[2], 0), L = q[0].length, Q = new Array(L);
  const x0 = Math.max(1, fl(Math.min(A[0], B[0], D[0]))), x1 = Math.min(R.w - 2, Math.ceil(Math.max(A[0], B[0], D[0]))), y0 = Math.max(1, fl(Math.min(A[1], B[1], D[1]))), y1 = Math.min(R.h - 2, Math.ceil(Math.max(A[1], B[1], D[1])));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + .5, py = y + .5, b = ((px - A[0]) * (D[1] - A[1]) - (py - A[1]) * (D[0] - A[0])) / area, c = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / area, a = 1 - b - c; if (a < -.02 || b < -.02 || c < -.02) continue;
    const z = A[2] * a + B[2] * b + D[2] * c + bias * R.s, i = y * R.w + x; if (z <= R.z[i]) continue; let m = mat, t = T + o;
    if (pat) { for (let k = 0; k < L; k++) Q[k] = q[0][k] * a + q[1][k] * b + q[2][k] * c; const g = pat(Q); if (g === null) continue; if (g) { if (typeof g === 'number') t += g; else { m = g[0] || m; t = g[2] ? g[1] : t + g[1]; } } }
    R.put(i, x, y, z, m, t, N[0], N[1]);
  }
}
// ---- a limb or body with flat faces: rings at the points, N sides, nothing rounded. rs: r or [across, up]; pat(s, angle from the top, r, face)
export function prism(R, pts, rs, mat, { N = 6, o = 0, pat = null, hint = [1, 0, 0], bias = 0, turn = .5, jag = 0, seed = 1, caps = 1, vary = 0, keep = 0 } = {}) {
  R.part++; const F = []; let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], T = V.norm(V.sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); if (i) s += V.len(V.sub(p, pts[i - 1])); let X = V.sub(hint, V.mul(T, V.dot(T, hint))); if (V.len(X) < .05) X = V.sub([0, 0, 1], V.mul(T, T[2])); X = V.norm(X); const r = rs[i] ?? rs.at(-1), [a, b] = Array.isArray(r) ? r : [r, r]; let Y = V.cross(T, X); if (!keep && Y[1] + Y[2] * .9 < 0) Y = V.mul(Y, -1); F.push({ o: p, X, Y, Z: T, a, b, s }); }
  const ring = F.map((f, i) => Array.from({ length: N + 1 }, (_, j) => { const a = ((j + turn) / N * 2 - 1) * PI, k = 1 + jag * (hash(i * 7 + j % N, seed) - .5); return [at(f, S(a) * f.a * k, C(a) * f.b * k, 0), [f.s, a, (f.a + f.b) / 2]]; }));
  for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < N; j++) { const a = ring[i][j], b = ring[i + 1][j], c = ring[i + 1][j + 1], d = ring[i][j + 1], vo = vary ? (hash(i * 13 + j, seed) > 1 - vary ? 1 : hash(i * 13 + j, seed) < vary ? -1 : 0) : 0; let n = V.cross(V.sub(b[0], d[0]), V.sub(c[0], a[0])); const l = V.len(n); if (l < 1e-6) continue; n = V.mul(n, 1 / l); if (V.dot(n, V.sub(V.mix(a[0], c[0], .5), V.mix(F[i].o, F[i + 1].o, .5))) < 0) n = V.mul(n, -1); if (R.dir(n)[2] < -.02) continue;
    const g = pat && (q => pat(q[0], q[1], q[2], j)); ftri(R, [a[0], b[0], c[0]], n, [a[1], b[1], c[1]], mat, o + vo, g, bias); ftri(R, [a[0], c[0], d[0]], n, [a[1], c[1], d[1]], mat, o + vo, g, bias); }
  if (caps) for (const [r, f, k] of [[ring[0], F[0], -1], [ring.at(-1), F.at(-1), 1]]) if (f.a > .8) { const n = V.mul(f.Z, k); if (R.dir(n)[2] < 0) continue; for (let j = 0; j < N; j++) ftri(R, [f.o, r[j][0], r[j + 1][0]], n, [[f.s, 0, 0], r[j][1], r[j + 1][1]], mat, o, pat && (q => pat(q[0], q[1], q[2], j)), bias); }
  return F;
}
// a blade: thorn, claw, tooth, lock of hair. w across, th thick, bend: how far the middle is pushed
export const blade = (R, a, b, w, mat, o = 0, { bend = null, th = .5, hint = [1, 0, 0], N = 4, bias = 0, pat = null, fat = 1 } = {}) => { const p = bend ? [a, add(V.mix(a, b, .36), V.mul(bend, .85)), add(V.mix(a, b, .7), V.mul(bend, .75)), b] : [a, V.mix(a, b, .4), b]; prism(R, p, bend ? [[w, w * th], [w * .92 * fat, w * th * .9 * fat], [w * .55 * fat, w * th * .55 * fat], [.12, .12]] : [[w, w * th], [w * .86 * fat, w * th * .86 * fat], [.12, .12]], mat, { N, o, hint, bias, pat, turn: 0, caps: 0 }); };
// ---- a split stone: a block cut by planes
const cache = new Map();
function hull(seed, cuts) {
  const key = seed + '/' + cuts; if (cache.has(key)) return cache.get(key); let k = 0; const r = () => hash(seed * 3.7 + 1.3, ++k), P = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[i] = s; const t = V.norm(V.add(n, [(r() - .5) * .3, (r() - .5) * .3, (r() - .5) * .3])); P.push([t, .86 + r() * .14]); }
  for (let i = 0; i < cuts; i++) { const a = (i + r() * .7) / cuts * TAU * 2.4, y = 1 - 2 * (i + .5) / cuts, q = Math.sqrt(1 - y * y); P.push([V.norm([S(a) * q, y + (r() - .5) * .4, C(a) * q]), .92 + r() * .26]); }
  const faces = P.map(([n, d], fi) => { const X = V.norm(V.cross(n, abs(n[1]) < .8 ? [0, 1, 0] : [1, 0, 0])), Y = V.cross(n, X), c = V.mul(n, d); let q = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([a, b]) => add(c, V.mul(X, a), V.mul(Y, b))); P.forEach(([m, e], j) => { if (j === fi) return; const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], u = V.dot(m, a) - e, v = V.dot(m, b) - e; if (u <= 0) o.push(a); if (u * v < 0) o.push(V.mix(a, b, u / (u - v))); } q = o; }); return { n, q, fi }; }).filter(f => f.q.length > 2);
  const cells = Array.from({ length: 11 }, () => V.mul(V.norm([r() - .5, r() - .5, r() - .5]), .75 + r() * .35)), h = { P, faces, cells }; cache.set(key, h); return h;
}
// F: frame of its middle, r: half sizes. crack: material of the light in it, open: 0..1 how much of the net is lit
export function stone(R, F, r, seed, mat, { cuts = 9, o = 0, crack = 0, open = .6, wide = 1.1, moss = 0, chip = 1, bias = 0 } = {}) {
  R.part++; const h = hull(seed, cuts), m3 = (r[0] + r[1] + r[2]) / 3, W = p => at(F, p[0] * r[0], p[1] * r[1], p[2] * r[2]);
  for (const f of h.faces) { const n = V.norm(dirOf(F, f.n[0] / r[0], f.n[1] / r[1], f.n[2] / r[2])); if (R.dir(n)[2] < 0) continue; const vo = hash(f.fi, seed) > .74 ? 1 : hash(f.fi, seed) < .24 ? -1 : 0;
    const pat = p => { let e = 9; for (const [k, d] of h.P) if (k !== f.n) { const v = d - V.dot(k, p); if (v < e) e = v; } let a = 9, b = 9, ia = 0, ib = 0; for (let i = 0; i < h.cells.length; i++) { const c = h.cells[i], d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (d < a) { b = a; ib = ia; a = d; ia = i; } else if (d < b) { b = d; ib = i; } } const ca = h.cells[ia], cb = h.cells[ib], k = (b * b - a * a) / (2 * Math.hypot(ca[0] - cb[0], ca[1] - cb[1], ca[2] - cb[2])) * m3 * 1.5, lit = crack && hash(Math.min(ia, ib) * 5 + seed, Math.max(ia, ib)) < open;
      if (lit && k < wide) return [crack, k < wide * .5 ? 5 : 3, 1]; if (k < wide * (lit ? 2.1 : m3 > 9 ? .8 : 0)) return -2; if (moss && n[1] > .45 && hash(fl(p[0] * 7 + p[1] * 3), fl(p[2] * 7 + seed)) < moss) return [moss.m || R.moss, hash(fl(p[0] * 9), fl(p[2] * 9)) > .5 ? 0 : -1]; return e * m3 < 1.3 * chip * (m3 > 9 ? 1 : .6) ? (n[1] > -.2 ? 1 : 0) : hash(fl(p[0] * m3 / 2.4 + p[1] * 2), fl(p[1] * m3 / 2.4 + p[2] * m3 / 2.4)) > .93 ? -1 : 0; };
    const q = f.q; for (let i = 1; i < q.length - 1; i++) ftri(R, [W(q[0]), W(q[i]), W(q[i + 1])], n, [q[0], q[i], q[i + 1]], mat, o + vo, pat, bias); }
}
export const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const BONE = ['#241c14', '#6b5a42', '#a8946c', '#d6c294', '#f2e6bc', '#fffce8'], DARK = ['#020304', '#040609', '#07090e', '#0b0e15', '#11151e', '#1a202b'];
export const GREEN = glow('#00641c', '#009a28', '#00d83a', '#0cff52', '#58ff80', '#ccffc8'), TEAL = glow('#006a70', '#009ca0', '#00d4d0', '#08fff0', '#5cfff0', '#d4fffa'), FIRE = glow('#b02800', '#e84400', '#ff6800', '#ff8c04', '#ffc030', '#fff0a8'), VIO = glow('#5a00c0', '#8010f0', '#a428ff', '#c44cff', '#e084ff', '#f8d8ff');
// cloth: rings from top to bottom, folds that run all the way down, hem(angle) = how far down it is whole (0..1)
export function cloth(R, pts, rs, mat, { N = 40, fold = 9, deep = .16, hem = () => 1, pat = null, o = 0, seed = 1, hint = [1, 0, 0], bias = 0 } = {}) {
  R.part++; const rings = [], M = 7; const P = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < M; j++) P.push([V.mix(pts[i], pts[i + 1], j / M), [mix(rs[i][0], rs[i + 1][0], sm(0, 1, j / M)), mix(rs[i][1], rs[i + 1][1], sm(0, 1, j / M))]]); P.push([pts.at(-1), rs.at(-1)]);
  P.forEach(([p, r], i) => { const v = i / (P.length - 1), T = V.norm(V.sub(P[Math.min(P.length - 1, i + 1)][0], P[Math.max(0, i - 1)][0])); let X = V.norm(V.sub(hint, V.mul(T, V.dot(T, hint)))), Y = V.cross(T, X); if (Y[2] + Y[1] < 0) Y = V.mul(Y, -1); rings.push(Array.from({ length: N + 1 }, (_, j) => { const a = (j / N * 2 - 1) * PI, k = 1 + deep * v * (C(a * fold + seed) * .7 + C(a * (fold * 2 + 1) + seed * 2) * .3); return [add(p, V.mul(X, S(a) * r[0] * k), V.mul(Y, C(a) * r[1] * k)), [v, a, k]]; })); });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][j + 1], d = rings[i][j + 1]; let n = V.cross(V.sub(b[0], d[0]), V.sub(c[0], a[0])); if (V.len(n) < 1e-6) continue; n = V.norm(n); const g = q => { if (q[0] > hem(q[1])) return null; const k = (q[2] - 1) / (deep * q[0] + 1e-4); const t = k < -.55 ? -1 : k > .7 ? 1 : 0, x = pat && pat(q[0], q[1]); return x ? (typeof x === 'number' ? x + t : [x[0], x[1] + (x[2] ? 0 : t), x[2]]) : t; }; ftri(R, [a[0], b[0], c[0]], n, [a[1], b[1], c[1]], mat, o, g, bias); ftri(R, [a[0], c[0], d[0]], n, [a[1], c[1], d[1]], mat, o, g, bias); }
}
// light of the glowing parts on everything next to them, then a cold light from behind along the upper edges. glows: ids, lit: material close to the light
export function light(R, { glows, lit = 0, r = 9, rim = 0, keep = [], wide = 2 }) {
  const { w, h, m, t } = R, X0 = Math.max(3, R.x0), X1 = Math.min(w - 4, R.x1), Y0 = Math.max(3, R.y0), Y1 = Math.min(h - 4, R.y1), D = new Float32Array(w * h).fill(99); if (glows.length) {
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * w + x; if (glows.includes(m[i])) D[i] = 0; else D[i] = Math.min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.4, D[i - w + 1] + 1.4); }
    for (let y = Y1; y >= Y0; y--) for (let x = X1; x >= X0; x--) { const i = y * w + x; D[i] = Math.min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.4, D[i + w - 1] + 1.4); } }
  const M = m.slice(), T = t.slice(); for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * w + x; if (!M[i] || glows.includes(M[i]) || keep.includes(M[i])) continue;
    if (lit && D[i] <= 1.5 + r * .16) { m[i] = lit; t[i] = Math.min(5, Math.max(1, T[i])); } else if (D[i] < r) t[i] = Math.min(5, T[i] + (D[i] < r * .5 ? 2 : 1));
    if (!rim) continue; const thick = M[i + w] && M[i + 2 * w] && M[i + 3 * w], up = !M[i - w] ? 1 : !M[i - 2 * w] ? 2 : 0, side = !M[i - 1] || !M[i + 1]; if (thick && up && up <= wide) { m[i] = rim; t[i] = up === 1 ? 5 : 3; } else if (side && R.ny[i] > -10 && M[i - 1] + M[i + 1] && (M[i - 1] ? M[i - 2] : M[i + 2])) { m[i] = rim; t[i] = 3; } }
}
// joints: everything drawn after it is turned round a point, L: [point, yaw, pitch, roll, push]. sq: how much of the height is left (what falls lies flat)
export const joint = (R, sq, ...L) => { delete R.dir; delete R.pt; const T = L.filter(l => l[1] || l[2] || l[3] || l[4]).map(l => [l[0], frame([0, 0, 0], l[1] || 0, l[2] || 0, l[3] || 0), l[4] || [0, 0, 0]]); if (!T.length && sq === 1) return; const dir = Raster.prototype.dir;
  R.dir = v => { for (const t of T) v = dirOf(t[1], v[0], v[1], v[2]); return dir.call(R, v); }; R.pt = v => { for (const [o, f, a] of T) v = V.add(V.add(o, a), dirOf(f, v[0] - o[0], v[1] - o[1], v[2] - o[2])); const d = dir.call(R, sq === 1 ? v : [v[0], v[1] * sq, v[2]]); return [R.cx + d[0] * R.s, R.cy - d[1] * R.s, d[2] * R.s]; }; };
// the moves all of them share: y up and down, tw lean roll of the body, ar / al the arms, wr / wl how far they go out, l0..l3 the legs [up, ahead], jaw, sq. Few drawings: the sheets of six creatures have to be there soon
const SH = [1, 1, 1, 3, 3], FR = [0, 1, 1, 3, 3], O3 = [0, 0, 0];
export const def = (mats, cell, scale, m, draw) => ({ mats, cell, scale, view: .24, line: 3, atlas: 2048, base: { t: 0, y: 0, z: 0, tw: 0, lean: 0, roll: 0, ar: 0, al: 0, wr: 0, wl: 0, nod: 0, jaw: 0, walk: 0, step: 0, sq: 1, ...m.base }, draw, anims: {
  idle: { n: 2, fps: 2, loop: 1, fn: t => t < .4 ? {} : { y: m.bob, nod: .04, ...m.breath } },
  run: { n: 4, fps: m.fps, loop: 1, dirs: [0, 1, 1, 3, 4], fn: t => ({ walk: 1, step: t, ...m.run(S(t * TAU), C(t * TAU)) }) },
  tell: { n: 2, fps: 4, dirs: FR, keys: [[0, m.tell[0]], [1, m.tell[1]]] }, atk: { n: 2, fps: 8, hit: .3, dirs: FR, keys: [[0, m.atk[0]], [1, m.atk[1]]] },
  hurt: { n: 1, fps: 4, dirs: SH, fn: () => m.hurt }, stagger: { n: 1, fps: 3, loop: 1, dirs: SH, fn: () => m.stagger }, die: { n: 3, fps: 4, dirs: SH, keys: [[0, m.hurt], [.5, { ...m.stagger, sq: .6 }], [1, { ...m.stagger, sq: m.flat, lean: m.stagger.lean + .3 }]] } } });
// a leg that walks: ph 0 or .5
export const stride = (p, ph, l, h) => { const a = (p.step + ph) * TAU; return [0, p.walk * Math.max(0, C(a)) * h, p.walk * S(a) * l]; };
