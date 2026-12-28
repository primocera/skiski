// The Frozen Peaks: a ridge of snow over the sea of cloud, a chain bridge, two stone dragons, and a stair of ice fields up to a round floor under the summit.
// Nothing burns up there: the mountain is a glacier with a cold light in it, and a storm that never leaves. The warm things are the few fires people left.
import * as THREE from 'three';
import { landSteps } from './land.js';
import { finish } from './engine.js';
import { noise, fbm, lerp, clamp, smooth, mulberry, road, segD } from './engine.js';
import { L } from '../world/tex.js';
import { sky, bolts, sheets, dragon, ice } from './peaks-ice.js';
import { mountains, lair } from './peaks-mount.js';
import * as WIDE from './peaks-wide.js'; // the land to both sides
import * as SECRET from './peaks-secret.js'; // the ways nobody shows her
const PI = Math.PI, far = r => { r.bb = [r.bb[0] - 60, r.bb[1] + 60, r.bb[2] - 14, r.bb[3] + 14]; return r; };
export const ARENA = { x: 0, z: -92, r: 14.4, y: 36.5 }, BRIDGE = { x: .6, z0: -6.9, z1: -21.1 }, GATE = { x: .3, z: -74.8 };
const ROADS = [
  [1.7, [[-2.2, 17, -.4], [-1, 10, 0], [.1, 4, .3], [.6, -3, .6], [.6, -7.4, .72]]],
  [1.7, [[.6, -20.6, 2.05], [.4, -25, 2.2], [-2.6, -29, 2.9], [-7, -33.5, 4.1], [-8, -37, 4.2]]],
  [1.35, [[-8, -37, 4.2], [-4.4, -42.6, 4.5], [.6, -46.4, 7.9], [5.4, -50, 11.1], [9, -54.5, 11.4]]],
  // the climb: three times across the face of the ice, up to the gate
  [1.35, [[9, -55, 11.4], [4.6, -58.6, 11.8], [-.6, -60.5, 15.1], [-5.6, -61.8, 18.3], [-9, -62.4, 18.6]]],
  [1.35, [[-8, -64.4, 18.6], [-6, -65, 19], [-1, -65.8, 21.8], [5, -66.4, 24.8], [11, -67.4, 27.8], [14, -69.6, 29.1], [12.6, -72.4, 30.2], [7, -72.8, 32.4], [2.2, -72, 34.2], [.4, -73.2, 34.8], [.2, -77, 36], [0, -80, 36.5]]],
  [1.05, [[-.8, -27.6, 2.55], [3.6, -29.2, 2.5], [8.6, -29.4, 2.5], [13, -30, 2.5], [16.4, -33.6, 2.5]]], // behind the ice: hardly to be seen
  [.9, [[-1, 8.6, .05], [-3.6, 7.6, .1], [-6.2, 6.4, .15]]],
].map(([w, p]) => far(road(w, p))).concat(WIDE.WAYS);
const FLATS = [[3.0, .4, 3.7, .45], [-6.2, 6.4, 2.5, .15], [-8, -36.4, 7.6, 4.2], [9.8, -54.8, 6.4, 11.4], [-10, -62.6, 4.3, 18.6], [16.8, -34.6, 2.9, 2.5], [ARENA.x, ARENA.z, ARENA.r, ARENA.y], ...WIDE.FLATS];
// how far from the edge of the nearest way or floor, its height, how far from a way; then how much this nearest one counts here, and the height of the next one
const SE = new Float64Array(99), SH = new Float64Array(99), near1 = (x, z) => { let d = 1e9, y = 0, W = 0, path = 1e9, w1 = 0, h1 = 0, w2 = 0, h2 = 0; const put = (e, h, s) => { const w = 1 / (Math.max(0, e + s) + .25) ** 4; y += h * w; W += w; if (w > w1) { if (Math.abs(h - h1) > 2) { w2 = w1; h2 = h1; } w1 = w; h1 = h; } else if (w > w2 && Math.abs(h - h1) > 2) { w2 = w; h2 = h; } };
  for (const r of ROADS) { if (z < r.bb[2] || z > r.bb[3] || x < r.bb[0] || x > r.bb[1]) continue; const P = r.p, n = P.length - 1; let a = 1e18, h = 0; for (let i = 0; i < n; i++) { const A = P[i], B = P[i + 1], X = B[0] - A[0], Z = B[1] - A[1], u = x - A[0], v = z - A[1], t = clamp((u * X + v * Z) / (X * X + Z * Z || 1)), e = (u - X * t) * (u - X * t) + (v - Z * t) * (v - Z * t), g = A[2] + (B[2] - A[2]) * t; SE[i] = e; SH[i] = g; if (e < a) { a = e; h = g; } } a = Math.sqrt(a); put(a - r.w, h, r.w * .5); let b = 1e18, hb = 0; for (let i = 0; i < n; i++) if (SE[i] < b && Math.abs(SH[i] - h) > 3.2) { b = SE[i]; hb = SH[i]; } b = Math.sqrt(b); if (b < 12) put(b - r.w, hb, r.w * .5); /* a way that turns back above itself */ path = Math.min(path, a - r.w); }
  d = path; for (const [X, Z, R, h] of FLATS) { const q = Math.hypot(x - X, z - Z) - R; if (q < 14) put(q, h, 1.1); d = Math.min(d, q); } y /= W || 1; for (const [X, Z, R, h] of FLATS) { const q = Math.hypot(x - X, z - Z) - R; if (q < .4) y = lerp(y, h, smooth(.4, -1.6, q)); } return [d, y, path, w1 / (w1 + w2 || 1), h2]; };
// asked for the same places again and again while the land is made: every quarter metre is worked out once
const BOX = [-68, -120, 168, 144], MW = (BOX[2] + 4) * 4, MH = (BOX[3] + 4) * 4; let memo = null; const near = (x, z) => { const i = (x - BOX[0] + 2) * 4, j = (z - BOX[1] + 2) * 4; if (!memo || i % 1 || j % 1 || i < 0 || j < 0 || i >= MW || j >= MH) return near1(x, z); const k = (j * MW + i) * 5; if (memo[k + 2] === 0 && memo[k + 3] === 0) { const v = near1(x, z); memo.set(v, k); return v; } return [memo[k], memo[k + 1], memo[k + 2], memo[k + 3], memo[k + 4]]; };
const rough = (x, z) => (noise(x * .55 + 9, z * .55) - .5) * 1.3 + (noise(x * 1.7, z * 1.7 + 5) - .5) * .35;
const onPlanks = (x, z) => { for (const [X, Z, a, Y, g] of PLANKS) { const u = (x - X) * Math.sin(a) + (z - Z) * Math.cos(a), v = (x - X) * Math.cos(a) - (z - Z) * Math.sin(a); if (Math.abs(u) < 1.75 && Math.abs(v) < 1.6) return Y + g * u; } return null; };
const onBridge = (x, z) => z < BRIDGE.z0 + .4 && z > BRIDGE.z1 - .4 && Math.abs(x - BRIDGE.x) < 1.35, deckY = z => { const t = clamp((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0)); return lerp(.76, 2.1, t) - Math.sin(t * PI) * .75; };
const roomD0 = (x, z) => { const gap = Math.min(z - BRIDGE.z1, BRIDGE.z0 - z); if (gap > 0 && Math.abs(x) < 24) return Math.abs(x - BRIDGE.x) - 1.0; const [d] = near(x, z); return Math.max(d + rough(x, z) * smooth(-1.2, .4, d), gap + .05 > 0 && Math.abs(x) < 24 ? Math.abs(x - BRIDGE.x) - 1.0 : -9) + .15; };
export const roomD = (x, z) => Math.min(roomD0(x, z), SECRET.d(x, z));
const eastWall = z => Math.max(smooth(-22, -26, z) * smooth(-47, -41, z), smooth(-71, -76, z) * .9);
let G0 = null; // the heights before the secret ways were laid over them
function at(x, z) { const o = at0(x, z), i = (x - BOX[0]) * 4, j = (z - BOX[1]) * 4, room = roomD0(x, z); if (G0 && i % 1 === 0 && j % 1 === 0) G0[j * (BOX[2] * 4 + 1) + i] = o.y; const y = Math.max(SECRET.ground(x, z, o.y, room), -15); if (y !== o.y) { o.y = y; o.water = clamp(y / 14, -2.9, 2.9); if (room > .1) o.path = 0; } return o; }
function at0(x, z) {
  let [d, y, pd, own, next] = near(x, z); d += rough(x, z) * smooth(-1.2, .4, d); const inGap = z < -7.6 && z > -20.4 && Math.abs(x) < 24, flat = Math.hypot(x - ARENA.x, z - ARENA.z) - ARENA.r;
  y += (fbm(x * .3, z * .3) - .5) * .5 * smooth(-.6, 1.2, pd) * smooth(-2, .6, flat);
  let e = inGap ? Math.max(d, Math.min(z + 20.4, -7.6 - z) + .3) : d;
  if (e > 0) { const h = .75, gz = (near(x, z + h)[0] - near(x, z - h)[0]) / (2 * h), gx = (near(x + h, z)[0] - near(x - h, z)[0]) / (2 * h), side = gx < .15 ? smooth(-21, -24.5, z) : lerp(smooth(-21, -24.5, z) * smooth(.75, .15, gx), 1, eastWall(z)); let up = smooth(.62, .02, gz) * lerp(side, smooth(.85, .3, Math.abs(gx)), smooth(-55, -61, z)); if (z > -20.8) up = 0; if (z < -77 && flat < pd) up = smooth(.45, .8, (ARENA.z - z) / (flat + ARENA.r)); const k = smooth(.55, .97, own);
    const n = noise(x * .35 + 4, z * .35), T = 3.6 + 4.6 * n + 2.4 * noise(x * .12, z * .12 + 8) - (z < -90 ? 2 : 0) + (x > 30 ? WIDE.lift(x, z) : 0), wall = y + (next > y + 2 ? Math.min(T, (next - y) * .55) : T) * k * (1 - Math.exp(-Math.max(0, e - .15) * (1.0 + n * 1.1))) + e * .22 * k, drop = y - k * Math.min(e * 3.4, 4.5) - k * Math.max(0, e - .9) * (1.6 + n * 1.2);
    y = lerp(drop, wall, up * (1 - smooth(3.4, 2.2, Math.abs(z - GATE.z)) * smooth(5.4, 4.4, Math.abs(x - GATE.x)))); { const o = (noise(x * .9, z * .9 + 7) - .5) * 1.6; y = Math.max(y, lerp(y, 33.6, smooth(5.8, 4.1, Math.abs(x - GATE.x) + o) * smooth(3.6, 2.0, Math.abs(z - GATE.z) + o * .6))); } }
  for (const [X, Z, a, Y] of PLANKS) { const u = (x - X) * Math.sin(a) + (z - Z) * Math.cos(a), v = (x - X) * Math.cos(a) - (z - Z) * Math.sin(a); if (Math.abs(u) < 1.6 && Math.abs(v) < 4) y = Math.min(y, lerp(y, Y - 5 - noise(x, z), smooth(1.55, .95, Math.abs(u)) * smooth(3.6, 1.9, Math.abs(v)))); }
  if (Math.abs(x) > 30 && e > 17) y = lerp(y, -15, smooth(17, 24, e + (noise(x * .2, z * .2) - .5) * 6) * smooth(30, 37, Math.abs(x))); // far behind the walls the rock breaks off, nobody sees it
  y = Math.max(y, -15); return { y, path: e > .1 ? 0 : smooth(.4, -.5, pd + 1.0 + (fbm(x * .7 + 30, z * .7) - .5) * .9) * (flat < -1 ? 0 : 1), pave: smooth(.3, -1.6, flat + (noise(x * .8, z * .8) - .5) * 1.6), water: clamp(y / 14, -2.9, 2.9) };
}
// where the way has fallen out: [x, z, direction, height, how steep]
const PLANKS = [[3, 0, -60.2], [4, 8, -66.9]].map(([n, X, Z]) => { const p = ROADS[n].p; let i = 0, e = 1e9; for (let j = 0; j < p.length - 1; j++) { const q = segD(X, Z, p[j], p[j + 1])[0]; if (q < e) { e = q; i = j; } } const a = p[i], b = p[i + 1], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), t = .5; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1]), lerp(a[2], b[2], t), (b[2] - a[2]) / L0]; });
const ST = '#7f8794', DK = '#5a6270', PALE = '#a2abba', W = '#5e4636', IRON = '#474e5a', CLOTH = '#c2702e';
function* build(ctx) {
  yield;
  const undo = SECRET.before(ctx, { G0, room: roomD0, keep: SECRET.keep }), { kit, map, trees, fires, lamps, U, rnd: r, mobile } = ctx, y = map.ground, X = BRIDGE.x; U.uFade.value = 1; peaks.ctx = ctx;
  yield;
  const lantern = (x, Y, z, s = 1, hang = 0, k = kit(z, x)) => { k.at(x, Y, z); if (hang) k.rod([0, .5 * s, 0], [0, .5 * s + hang, 0], .018, '#2c3038', L.metal); k.box(0, -.03, 0, .34 * s, .05, .34 * s, '#3a404b', L.metal).box(0, .02, 0, .25 * s, .40 * s, .25 * s, '#ffc070', L.soft, { e: 2.4, shade: 0 }).cyl(0, .42 * s, 0, .27 * s, .05, .18 * s, '#3a404b', L.metal, 4).end(); lamps.push({ x, y: Y + .2, z, size: 3.4 * s, c: [.36, .17, .05], k: .8 }); fires.push({ x, y: Y, z, size: 0, r: 8 * s, k: .9 }); };
  // the chain bridge
  yield;
  { const n = 34, h = t => deckY(lerp(BRIDGE.z0, BRIDGE.z1, t)) - .04, z = t => lerp(BRIDGE.z0, BRIDGE.z1, t); for (let i = 0; i < n; i++) { const t = (i + .5) / n; if (i === 13 || i === 22) continue; kit(-14, X).at(X, h(t), z(t), (r() - .5) * .06, 0, (r() - .5) * .05).box(0, -.05, 0, 2.1, .09, .34, i % 3 ? W : '#6d5240', L.plank).end(); }
    for (const s of [-1, 1]) { const k = kit(-14, X), x = X + s * 1.08, N = mobile ? 20 : 34, up = a => h(a) + 1.05 + .25 * (2 * a - 1) ** 2; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; k.rod([x, h(a), z(a)], [x, h(b), z(b)], .05, IRON, L.metal).rod([x, up(a), z(a)], [x, up(b), z(b)], i % 2 ? .05 : .032, IRON, L.metal); } for (let i = 1; i < 10; i++) { const a = i / 10; k.rod([x, h(a), z(a)], [x, up(a), z(a)], .025, IRON, L.metal); if (i % 2) ice.hang(k, x, h(a) - .03, z(a), .35 + r() * .55, i); }
      for (const q of [BRIDGE.z0, BRIDGE.z1]) { const g = deckY(q), j = kit(q, X); j.box(X + s * 1.42, g - 1.4, q, .62, 3.1, .62, ST, L.brick, { shade: .3 }).box(X + s * 1.42, g + 1.7, q, .82, .2, .82, PALE, L.soft); map.solids.push({ x: X + s * 1.42, z: q, r: .42 }); } lantern(X + s * 1.42, deckY(BRIDGE.z0) + 1.93, BRIDGE.z0, 1.05); } for (const t of [.3, .7]) lantern(X - 1.08, h(t) + .55, z(t), .8, .1); }
  // the two dragons keep the far end, bowls of fire at their feet
  yield;
  { const g = dragon(mobile ? .27 : .2); for (const s of [-1, 1]) { const x = X + s * 4.2, z = -23.9, b = 2.2, a = -s * .42, k = kit(z, x); k.at(x, b + .5, z, a).box(0, -6, -.7, 3.6, 6.1, 3.6, ST, L.brick, { shade: .4 }).box(0, 0, -.7, 4.0, .3, 4.0, PALE, L.soft).add(g, '#7d8593', L.rock, { shade: .35 }); for (const q of [-1, 1]) { const e = new THREE.SphereGeometry(.17, 7, 5); e.translate(q * .6, 6.72, 1.45); k.add(e, '#8fd8ff', L.soft, { e: 3, shade: 0 }); } for (let i = 0; i < 7; i++) ice.hang(k, (i - 3) * .55, .0, 1.32, .5 + r() * .8, i); k.end(); const c = Math.cos(a), n = Math.sin(a); lamps.push({ x: x + 1.6 * n, y: b + 7.2, z: z + 1.7 * c, size: 3.0, c: [.05, .20, .36] }); for (const [ox, oz] of [[-1, .5], [1, .5], [0, -.7], [-1, -1.8], [1, -1.8], [0, .7]]) map.stamp(x + ox * c + oz * n, z - ox * n + oz * c, 1.05);
      { const x = X + s * 2.35, z = -21.9, q = kit(z, x); q.cyl(x, b - 1, z, .34, .26, 1.8, ST, L.brick, 9).cyl(x, b + .75, z, .3, .68, .42, IRON, L.metal, 10); fires.push({ x, y: b + 1.45, z, size: 1.3, r: 11, k: 1.15 }); map.stamp(x, z, .42); } } }
  // the camp of whoever came before: a small fire, a shelter of hides, out of the wind
  yield;
  { const x = 3.7, z = -.2, g = .45, k = kit(z, x), F = [x - 1.5, z + 1.7]; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.rock(F[0] + Math.cos(a) * .5, g + .03, F[1] + Math.sin(a) * .46, .17, .85, i + 2, ST); } for (let i = 0; i < 5; i++) { const a = i * 1.257; k.rod([F[0] + Math.cos(a) * .4, g + .03, F[1] + Math.sin(a) * .4], [F[0] - Math.cos(a) * .06, g + .36, F[1] - Math.sin(a) * .06], .06, W, L.bark, { e: .5 }); } fires.push({ x: F[0], y: g + .2, z: F[1], size: 1.15, r: 11, k: 1.4 }); map.stamp(F[0], F[1], .5);
    const A = [x + .2, g + 2.3, z + .5], B = [x + .5, g + 1.7, z - 2.1], quad = (a, b, c, d, col) => { for (const o of [[a, b, c, a, c, d], [a, c, b, a, d, c]]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(o.flat(), 3)); q.computeVertexNormals(); k.add(q, col, L.cloth, { shade: .2 }); } }; k.rod([x - .9, g - .1, z + .5], [x + .35, g + 2.6, z + .5], .055, W, L.bark).rod([x + 1.4, g - .3, z + .5], [x + .05, g + 2.6, z + .5], .055, W, L.bark).rod(A, B, .05, W, L.bark); quad(A, B, [x - .6, g, z - 2.2], [x - .95, g, z + .4], '#8a5f45'); quad(A, B, [x + 1.7, g - .3, z - 2.2], [x + 1.5, g - .2, z + .4], '#74503c'); k.box(x + .2, g + .02, z - .7, 1.3, .12, 1.7, '#a8875f', L.cloth); for (const [a, b] of [[-.3, 0], [.6, 0], [-.1, -1], [.8, -1], [.3, -1.8]]) map.stamp(x + a, z + b, .7); }
  // the stair up the face: slabs, a rope on the side of the drop, a torch at every turn, and two places where only planks go across
  yield;
  const steps = [];
  yield;
  for (const [n, a, b] of [[2, .30, .70], [3, .33, .80], [4, .08, .95]]) { const q = ROADS[n].p, L0 = q.slice(1).map((p, i) => Math.hypot(p[0] - q[i][0], p[1] - q[i][1])), T = L0.reduce((u, v) => u + v), at = s => { let i = 0; while (i < L0.length - 1 && s > L0[i]) s -= L0[i++]; const t = clamp(s / L0[i]), p = q[i], o = q[i + 1]; return { x: lerp(p[0], o[0], t), z: lerp(p[1], o[1], t), y: lerp(p[2], o[2], t), a: Math.atan2(o[0] - p[0], o[1] - p[1]) }; };
    for (let s = T * a, i = 0; s < T * b; s += .62, i++) { const p = at(s); if (PLANKS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.75)) continue; kit(p.z, p.x).at(p.x + (r() - .5) * .12, y(p.x, p.z) - .22, p.z, p.a + (r() - .5) * .10).box(0, 0, 0, 1.9 + r() * .35, .30, .63, i % 3 ? '#5f6876' : '#727c8b', L.rock, { shade: .3 }).end(); }
    let last = null; for (let s = T * a, i = 0; s < T * b; s += 2.1, i++) { const p = at(s), c = Math.cos(p.a), n2 = -Math.sin(p.a), lowS = y(p.x + c * 2.6, p.z + n2 * 2.6) < y(p.x - c * 2.6, p.z - n2 * 2.6) ? 1 : -1, x = p.x + c * 1.42 * lowS, z = p.z + n2 * 1.42 * lowS, g = Math.max(y(x, z), p.y - 1.4), k = kit(z, x); k.rod([x, g - .5, z], [x, p.y + .92, z], .055, W, L.bark); if (last && last.s === lowS) { const m = [(x + last.x) / 2, (p.y + last.y) / 2 + .56, (z + last.z) / 2]; k.rod([last.x, last.y + .84, last.z], m, .026, '#8a6c4c', L.cloth).rod(m, [x, p.y + .84, z], .026, '#8a6c4c', L.cloth); } last = { x, z, y: p.y, s: lowS }; if (i % 3 === 1) steps.push([p.x - c * 1.32 * lowS, p.z - n2 * 1.32 * lowS]); } }
  yield;
  for (const [X, Z, a, Y, g] of PLANKS) { const c = Math.sin(a), s = Math.cos(a); for (let i = -6; i <= 6; i++) { const o = i * .29, x = X + c * o, z = Z + s * o, h = Y + g * o; kit(z, x).at(x, h - .06, z, a + (r() - .5) * .08, 0, (r() - .5) * .05).box(0, 0, 0, 2.0, .09, .24, i % 3 ? W : '#6d5240', L.plank).end(); } for (const q of [-1, 1]) { const x = X + s * q * .9, z = Z - c * q * .9, k = kit(z, x); k.rod([x - c * 2.1, Y - g * 2.1 - .1, z - s * 2.1], [x + c * 2.1, Y + g * 2.1 - .1, z + s * 2.1], .09, W, L.bark); ice.hang(k, x, Y - .14, z, .8, 1); ice.hang(k, x + c * .7, Y + g * .7 - .14, z + s * .7, .5, 2); } }
  // poles with torches and torn cloth show where the way goes
  yield;
  for (const [x, z] of [[-3.4, 2.6], [-6, -29.2], [-13.6, -39.4], [14.6, -49.6], ...steps]) { const g = y(x, z), k = kit(z, x); k.rod([x, g - .4, z], [x, g + 1.9, z], .07, W, L.bark).cyl(x, g + 1.75, z, .1, .22, .3, IRON, L.metal, 7); fires.push({ x, y: g + 2.05, z, size: 1.0, r: 9, k: .72 }); map.solids.push({ x, z, r: .2 }); }
  yield;
  for (const [x, z, h, s] of [[-2.6, -4.2, 4.2, 1], [-15, -35, 4.6, 1], [15.6, -60, 4.6, -1], [-3.6, -75, 5, -1], [4.4, -75.4, 5, 1]]) { const g = y(x, z), k = kit(z, x); k.rod([x, g - .6, z], [x + .1, g + h, z], .07, W, L.bark).rod([x, g + h - .15, z], [x + s * 1.05, g + h - .05, z], .045, W, L.bark); map.solids.push({ x, z, r: .22 }); const p = new THREE.PlaneGeometry(.85, 2.2, 4, 9), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const v = (1.1 - a.getY(i)) / 2.2, u = a.getX(i); a.setX(i, u + s * v * v * .75); a.setZ(i, Math.sin(v * 5 + u * 2) * .16 * v); if (v > .8) a.setY(i, a.getY(i) + noise(u * 9, x) * .55); } p.computeVertexNormals(); p.translate(x + s * .53, g + h - 1.25, z); k.add(p, CLOTH, L.cloth, { shade: .1, e: .08 }); const b = p.clone(); b.setIndex([...p.index.array].reverse()); b.computeVertexNormals(); k.add(b, CLOTH, L.cloth, { shade: .1, e: .08 }); }
  // the frozen beacon on its terrace
  yield;
  { const x = -10.6, z = -63.8, g = 18.6, k = kit(z, x); k.cyl(x, g - .4, z, 2.5, 2.4, .56, PALE, L.flag, 20); for (let h = 0; h < 3; h++) for (let i = 0; i < 12; i++) { const a = (i + h * .5) / 12 * 6.283; k.at(x + Math.sin(a) * 1.25, g + .16 + h * .5, z + Math.cos(a) * 1.25, a).box(0, 0, 0, .78, .48, .6, (i * 7 + h * 3) % 5 < 2 ? PALE : ST, L.brick, { fix: 1 }).end(); } k.cyl(x, g + 1.65, z, 1.7, 1.65, .22, PALE, L.soft, 18).cyl(x, g + 1.95, z, .5, 1.25, .7, IRON, L.metal, 12); for (let i = 0; i < 10; i++) { const a = i * .628; k.rod([x + Math.sin(a) * 1.2, g + 2.5, z + Math.cos(a) * 1.2], [x + Math.sin(a) * 1.4, g + 3.15, z + Math.cos(a) * 1.4], .05, IRON, L.metal); ice.hang(k, x + Math.sin(a) * 1.68, g + 1.66, z + Math.cos(a) * 1.68, .4 + r() * .7, i); } for (let i = 0; i < 8; i++) { const a = i * 2.4, d = .2 + i * .09; k.rod([x + Math.sin(a) * d, g + 2.4, z + Math.cos(a) * d], [x - Math.sin(a) * d * .7, g + 2.95, z - Math.cos(a) * d * .5], .1, W, L.bark); } map.stamp(x, z, 1.85); fires.push({ x, y: g + 3.0, z, size: 2.6, r: 24, k: 1.25, dyn: 1 }); }
  // ice: spires in rows along the walls, blocks, and one tall curtain in front of the hidden way
  yield;
  const low = (x, z, q) => Math.min(y(x + q, z), y(x - q, z), y(x, z + q), y(x, z - q), y(x, z)), spire = (x, z, h, w, i) => { const b = low(x, z, w * 1.5) - .3, e = Math.min(y(x, z) - b, 7); ice.spire(kit(z, x), x, y(x, z) - e, z, h + e, w * (1 + e * .07), i, r); }; // the foot goes down into the wall
  yield;
  for (let i = 0, n = 0; i < 1400 && n < 90; i++) { const z = -22 - r() * 92, x = -26 + r() * 52, d = roomD0(x, z); if (d < .5 || d > 4.6 || z < -56 && z > -80 || y(x, z) < 1) continue; const south = roomD0(x, z - 2.2) < -.2; if (south || y(x, z) < near(x, z)[1] + .2 || y(x, z) - low(x, z, .6) > 2.2) continue; n++; spire(x, z, 1.4 + r() * r() * 5.2, .28 + r() * .42, i); }
  yield;
  for (let i = 0; i < 15; i++) { const a = -2.62 + i / 14 * 5.24, d = ARENA.r + 1.9 + (i % 2) * 1.1, x = ARENA.x + Math.sin(a) * d, z = ARENA.z - Math.cos(a) * d; if (Math.cos(a) < .62) continue; spire(x, z, 2.4 + 3 * Math.cos(a) + (i % 3) * 1.2, .75 + (i % 2) * .25, i + 200); } // the crown round the floor
  yield;
  for (const [x, z, s] of [[-12.6, -32.2, .8], [-3.4, -35, .7], [14.2, -53.6, .7], [-9, 9, .9]]) { ice.block(kit(z, x), x, y(x, z), z, s, r); map.solids.push({ x, z, r: s * .95 }); }
  // the hidden hollow: somebody's lantern still burns in there
  yield;
  { const x = 18.4, z = -36.2, g = 2.5; lantern(x, g + .02, z, 1.25); map.solids.push({ x, z, r: .3 }); lamps.push({ x: 17, y: g + 2, z: -37, size: 9, c: [.03, .13, .24] }); for (let i = 0; i < 9; i++) { const a = -1.5 + i * .375; spire(16.8 + Math.sin(a) * 3.9, -34.6 - Math.cos(a) * 3.9, 3 + r() * 3.5, .5 + r() * .3, i + 60); } }
  // the floor under the summit: a ring of old slabs, cold light in the joints
  yield;
  { const k = kit(ARENA.z, 0, 's'), g = ARENA.y; for (const [R, n, s] of [[13.1, 44, 0], [6.2, 22, 1], [2.2, 9, 2]]) for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283, w = 2 * PI * R / n * .94; if ((i * 5 + s) % 11 === 3) continue; k.at(ARENA.x + Math.sin(a) * R, g - .16, ARENA.z + Math.cos(a) * R, a).box(0, 0, 0, w, .21, s === 2 ? 1.5 : .85, i % 3 ? ST : PALE, L.flag).end(); } for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.283; k.at(ARENA.x + Math.sin(a) * 11.9, g - .15, ARENA.z + Math.cos(a) * 11.9, a).box(0, 0, 0, i % 2 ? .1 : .42, .185, i % 2 ? .95 : .1, '#7cc4ef', L.soft, { e: .5, shade: 0 }).end(); } }
  yield;
  for (const s of [-1, 1]) { const x = GATE.x + s * 2.7, z = GATE.z, g = y(GATE.x, z), k = kit(z, x); k.box(x, g - 5.5, z, 1.2, 9.6, 1.2, ST, L.brick, { shade: .3 }).box(x, g + 4.1, z, 1.5, .3, 1.5, PALE, L.soft); ice.spire(k, x, g + 4.2, z, 2.2, .45, 7 + s, r); for (let i = 0; i < 4; i++) ice.hang(k, x + (i - 1.5) * .36, g + 4.12, z + .74, .5 + r() * .9, i); map.stamp(x, z, .85); fires.push({ x: x - s * .1, y: g + 2.1, z: z + .95, size: .9, r: 7, k: .6 }); k.cyl(x - s * .1, g + 1.8, z + .95, .12, .26, .3, IRON, L.metal, 7).rod([x - s * .1, g + 1.9, z + .5], [x - s * .1, g + 1.8, z + .95], .04, IRON, L.metal); }
  // stones and a few pines that still hold on
  yield;
  for (let i = 0; i < 90; i++) { const z = 14 - r() * 92, x = (r() - .5) * 30, d = roomD0(x, z); if (d < .2 || d > 2.4 || z < -5.5 && z > -22.5) continue; const s = .25 + r() * r() * 1.1; if (y(x, z) - low(x, z, s) > s * .7) continue; kit(z, x).rock(x, y(x, z) + s * .15, z, s, .9, i, DK); }
  yield;
  for (const [x, z, s] of [[-4.4, 0, .95], [-9.2, 6.8, 1.0], [7.2, 2.0, 1.05], [2.6, 8.6, .8], [-14.8, -31, 1.2], [-16.8, -36, 1.3], [-13, -28, 1.05], [-1.2, -33.4, .85], [17.8, -51, 1.1], [-14.4, -60.4, 1.0], [-14, -66, 1.1]]) { trees.push({ k: 'pine', x, z, s, ry: x, tone: r(), lean: [.10, 0] }); map.solids.push({ x, z, r: .4 }); }
  yield;
  sky(ctx, MIST); mountains(ctx, MIST); sheets(ctx, MIST); ctx.lair = lair(ctx, MIST, ARENA.y); ctx.storm = bolts(ctx);
  yield* WIDE.build(ctx, { roomD: roomD0, near }); undo(); G0 = null; yield* SECRET.build(ctx);
}
export const spots = { next: { x: ARENA.x, z: ARENA.z - ARENA.r + 1.6 }, arrive: { x: -1.6, z: 13.4 }, spawn: { x: -1.6, z: 13.4 }, campfire: { x: 2.2, z: 1.5 }, bossGate: { x: GATE.x, z: GATE.z }, bossCentre: { x: ARENA.x, z: ARENA.z }, chests: [{ x: -7, z: 5.4 }, { x: 14.4, z: -57 }, { x: 16.4, z: -35.8 }, ...WIDE.chests, ...SECRET.chests], beacons: [{ x: -10.6, z: -63.8 }], climbs: [], secret: { x: 16.8, z: -34.2 } };
export const camps = [{ x: -8.6, z: -36.6, r: 3.4, kinds: ['rimehorn'] }, { x: 9.8, z: -55, r: 3.4, kinds: ['rimehorn', 'rimehorn'] }, { x: -7.4, z: -61.6, r: 2, kinds: ['rimehorn'] }, ...WIDE.camps];
const COLD = 'normalize(vec3(.045, .42, -1.))';
export const MIST = { head: `uniform float uFlash; vec3 skyAt(vec3 r) { float h = clamp(r.y, 0., 1.), d = max(dot(r, ${COLD}), 0.); vec3 c = mix(vec3(.120, .215, .400), vec3(.016, .034, .100), smoothstep(.0, .55, h)); c += vec3(.30, .58, .82) * (pow(d, 26.) * .26 + pow(d, 160.) * .34); return c * (1. + uFlash * .9) + vec3(.05, .07, .11) * uFlash; }
vec3 airOver(vec3 c, vec3 p) { vec3 r = p - cameraPosition; float d = length(r); if (d < 60.) return c; vec3 q = r / d; float f = 1. - exp(-pow((d - 60.) / 430., 1.15) * 2.2); return mix(c, skyAt(normalize(vec3(q.x, max(q.y, .02), q.z))), min(f, .97)); }`, frag: 'gl_FragColor.rgb = airOver(gl_FragColor.rgb, vW);' };
const NAMES = [[-20, 'ridge', 'The White Ridge'], [-76, 'icefall', 'The Icefall'], [-999, 'crown', 'The Crown of Ice']];
export const peaks = { id: 'peaks', name: 'The Frozen Peaks', box: BOX, spots, camps, roomD, mapD: roomD0, dry: 1, tall: 1, lean: 1, void: 999, seed: 9, night: 1, fire: 1.05, shadow: 23, east: 1, pitch: 47, grain: .8, mist: MIST,
  areaAt: (x, z) => { const w = WIDE.areaAt(x, z); if (w) return w; const a = NAMES.find(n => z > n[0]); return { id: a[1], name: a[2] }; },
  sun: ['#b9cdf5', 2.0, [-9, 10, 4]], sky: ['#587bb0', '#2b3750', 1.3], fog: ['#1a2840', 900, 1200, '#1a2840'], cover: ['#b4c8e4', .74, 0], wind: [.3, .2, .3, 0], leaves: ['#5f7d86', '#6d8a90', '#577480'], flowers: [], uniforms: { uFlash: { value: 0 }, uDeck: { value: -7.6 } },
  treeTop: 'if (vK > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .71, .86), smoothstep(.45, .85, vS) * .75);', at, build,
  ground: /* glsl */`c = mix(vec3(.36, .45, .60), vec3(.60, .69, .82), smoothstep(.25, .75, nB.r * .6 + big * .4)) * mix(vec3(1.), lay(px, 0.), .45);
    float pt = smoothstep(.40, .66, m.g + rnd * .2); c = mix(c, mix(vec3(.23, .25, .30), vec3(.34, .37, .42), nB.r) * mix(vec3(1.), lay(px, 8.), .8), floor(pt * 3. + .5) / 3. * smoothstep(.36, .52, nB.r + pt * .14) * .85);
    float pv = m.b; c = mix(c, mix(vec3(.20, .27, .36), vec3(.36, .46, .58), nB.r) * mix(vec3(1.), lay(px, 8.), .9), pv * smoothstep(.30, .52, nA.b * .5 + nB.g * .5) * .85);
    float cl = step(wn.y, .72 + (nB.b - .5) * .22); if (cl > .5) { vec2 s = side; float a = texture2D(uNoise, vec2(s.x * .16 + s.y * .012, s.y * .022)).r, b = texture2D(uNoise, vec2(s.x * .42, s.y * .05 + .3)).b, k = abs(texture2D(uNoise, vec2(s.x * .11 + .6, s.y * .009)).b - .5); vec3 q = mix(vec3(.10, .25, .42), vec3(.40, .66, .84), smoothstep(.30, .72, a * .6 + b * .4)); q = mix(q, vec3(.74, .87, .96), smoothstep(.60, .80, b * .7 + rnd * .3 + .1)); q *= mix(.62, 1., smoothstep(.0, .05, k)); c = q; }`,
  groundGlow: 'if (vNw.y < .72) totalEmissiveRadiance += vec3(.012, .045, .085);',
  air: [{ n: 1100, size: .055, solid: 1, vert: 'p += vec3(-t * (4.5 + s * 4.), -t * (1.8 + s * 1.4), t * 1.0) + vec3(sin(t * 2. + s * 40.) * .4, 0., 0.); k = .7 + s * 1.2; c = vec4(vec3(.72, .82, .97), .7);' }] };
export const createPeaks = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  memo = new Float64Array(MW * MH * 5); G0 = new Float32Array((BOX[2] * 4 + 1) * (BOX[3] * 4 + 1)); const w = yield* landSteps(scene, peaks, opts), { storm, U, lair: nest } = peaks.ctx; let shut = 0, goal = 0, next = 4, warm = false;
  // ice that grows across the gate while she fights
  const gate = storm.gate(w.heightAt(GATE.x, GATE.z)); scene.add(gate); const white = SECRET.whiteout(scene, (x, z) => w.heightAt(x, z));
  const api = { bare: SECRET.hidden2,
    heightAt: (x, z) => onBridge(x, z) ? deckY(z) : z < -54 ? onPlanks(x, z) ?? w.heightAt(x, z) : w.heightAt(x, z),
    collide: (p, r = .35) => { w.collide(p, r); if (goal && Math.abs(p.z - GATE.z) < r + .5 && Math.abs(p.x - GATE.x) < 3) p.z = GATE.z + (p.z > GATE.z ? 1 : -1) * (r + .5); return p; },
    // Skaldra as she is seen from below: true = she sits on her crag, false = she leaves it (flies down to the floor in 1.3 s, or is simply gone)
    lair(on, instant) { nest.set(!!on, instant); }, get lairOn() { return nest.on; }, get lairFlying() { return nest.flying; },
    setGate(open, instant) { goal = open ? 0 : 1; if (instant) shut = goal; }, get gateShut() { return !!goal; },
    // lightning on the land at (x, z): bolt, light on the ground, the sky goes pale. far: only somewhere behind the summit
    strike(x, z) { storm.hit(x, api.heightAt(x, z), z); }, onThunder: null, far: 330, warm() { warm = true; white.show(); gate.visible = true; storm.show(); nest.show(); }, safe: () => null,
    // 0..1: how far the camera of the game should come down here, so that the summit is seen (arrival and bridge, and once more at the gate)
    vista: p => Math.max(smooth(-27, -17, p.z) * smooth(24, 13, p.x), lerp(.34, .86, smooth(-70.5, -74, p.z) * smooth(6, 2.5, Math.abs(p.x))) * smooth(-63.5, -67.5, p.z) * smooth(-84.5, -78.5, p.z)), view: { pitch: 41, fov: 24, up: 6.4, back: -8, far: 330 },
    update(dt, p, cam, h) { w.update(dt, p, cam, h); if (warm) { warm = false; return; } white.update(dt, p, cam); dt = Math.min(dt, .1); if (shut !== goal) shut = goal > shut ? Math.min(1, shut + dt * 2.6) : Math.max(0, shut - dt * 1.6); gate.visible = shut > 0; gate.scale.y = Math.max(.001, shut * shut * (3 - 2 * shut)); if ((next -= dt) < 0) { next = 5 + Math.random() * 7; storm.far(); api.onThunder?.('far', .25 + Math.random() * .3); } storm.update(dt); nest.update(dt); const deck = lerp(-7.6, 26.5, smooth(9, 36, p.y)), gap = deck - U.uDeck.value; U.uDeck.value += gap * (Math.abs(gap) > 14 ? 1 : Math.min(1, dt * 1.5)); /* the cloud comes up after her */ },
  };
  memo = null; const own = Object.getOwnPropertyDescriptors(api);
  return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { if (k in own) o[k] = v; else w[k] = v; return true; } });
}
