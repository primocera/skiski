// The ground of the arena as plain data: no three.js here, so the server, the tests and the drawing all read the same map.
// It is the Glowing Wood as it stood on 28 Dec 2026 (src/areas/grove.js, before it was made wider), turned by 90 degrees clockwise: its south end is the left base, the lair lies top middle.
// Only that half is built. Everything on the right is its exact mirror image. Inside this file a place is [u, o]: u is z in the arena (south is plus), o how far it is from the middle line.
import { noise, clamp, lerp, smooth, mulberry, edt } from '../world/map.js';
const { sin, cos, abs, hypot, max, min } = Math, MID = -89, K = 1.3, KU = 1.62, wide = P => P.map(([u, o]) => [u * KU, o * K]); // KU: the room between the lanes, where the wild ones live, is made wider (user, 28 Dec)
export const BOX = [-140, -94, 280, 180], LAIR = { x: 0, z: -58, r: 14 }, HOME = 94, RING_R = 8.6, START = 118; // START: the middle of the floor where one begins, with the stump at its north edge as in the story; // HOME: how far the middle of a base is from the middle line
export const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const line = (P, u, o) => { let d = 99; for (let i = 0; i < P.length - 1; i++) d = min(d, segD(u, o, P[i], P[i + 1])); return d; };
const across = (P, o) => { for (let i = 0; i < P.length - 1; i++) if (o <= P[i][1] && o >= P[i + 1][1]) return lerp(P[i][0], P[i + 1][0], (P[i][1] - o) / (P[i][1] - P[i + 1][1])); return 0; };
const TOP = wide([[-25, 57], [-31, 43], [-28, 28], [-17, 12], [-14, 0]]), LOW = wide([[25, 57], [32, 43], [30, 22], [27, 0]]);
// the two lanes from the left base to the right one, as [x, z]; the first and last point stand before the great fire
export const LANES = [TOP, LOW].map(P => { const half = [[P[0][0] * .2, HOME - 3], [P[0][0] * .55, 80], ...P].map(([u, o]) => [-o, u]); return [...half, ...half.slice(0, -1).reverse().map(([x, z]) => [-x, z])]; });
const MOUTH_T = [[-40.5, 74.1], [-31, 78], [-18, 81]], MOUTH_L = [[40.5, 74.1], [31, 78], [18, 81]]; // from the end of each lane into the base
const BLOCKS = [ // wood one walks round: a line and how thick it is
  [[[-24, 41.5], [-23, 35]], 1.9], [[[-18.5, 32], [-10.5, 20.5], [-5, 24.5]], 1.9], [[[-18, 46], [-9, 41], [0, 39.5], [9, 41], [18, 46]], 3.3], [[[12, 32], [17.5, 31.5], [22, 40.5]], 1.9], [[[8.4, 12.5], [16.5, 14.5], [19, 24]], 2],
  [[[12.6, 4.2], [12.6, 0]], 3.2], [[[-4.4, 13], [-4.4, 0]], 2.7], [[[-21.6, 6.4], [-21.6, 0]], 2.4]].map(([p, w]) => [wide(p), w * K]);
// where the wild ones live, left half and middle. The numbers of each kind stand in rules.js
const HALF = [{ u: 3.2 * KU, o: 27.5 * K, r: 5.7, kinds: ['stone', 'stone'] }, { u: 13 * KU, o: 23 * K, r: 5, kinds: ['stag'] }, { u: -15, o: 39, r: 4, kinds: ['stone', 'stone'] }, { u: 20.5, o: 48, r: 3.6, kinds: ['stag'] }]; // the last two: the black dots of the user, 28 Dec
export const CAMPS = [...HALF.flatMap(c => [-1, 1].map(s => ({ x: s * c.o, z: c.u, r: c.r, kinds: c.kinds }))), { x: 0, z: 4 * KU, r: 5.3, kinds: ['stonebig'] }, { x: 0, z: LAIR.z - 1, r: 8, kinds: ['nythera'], lair: true }];
// towers: lane 0 top, 1 bottom, 2 the three round the great fire: before it, left and right; tier 0 stands furthest out. They stand at the side of the lane, never in it
export const TOWERS = [0, 1].flatMap(team => { const s = team ? 1 : -1; return [
  { lane: 0, tier: 0, o: 49, u: -55 }, { lane: 0, tier: 1, o: 72, u: -34 }, { lane: 1, tier: 0, o: 48, u: 56 }, { lane: 1, tier: 1, o: 72, u: 34 }, { lane: 2, tier: 2, o: 84.5, u: 0 }].map(t => ({ team, lane: t.lane, tier: t.tier, x: s * t.o, z: t.u })); });
export const WARDS = [0, 1].flatMap(team => [0, 1].map(lane => ({ team, lane, x: (team ? 1 : -1) * 81, z: lane ? 20 : -20 }))); // the two inhibitors: one behind the inner tower of each lane
// tall grass one can hide in: middle, half width, half depth, turn. Left half; the middle ones stand once
const TALL = [[0, -14.2, 6, 1.5, 0], [0, 48.1, 6, 1.4, 0], [-19.4, -35.8, 3.2, 1.3, .75], [-30, -44, 3.4, 1.4, .5], [-59.6, -52, 3.4, 1.4, -.55], [-30, 52, 4.2, 1.2, -.12], [-21, 40.5, 3.2, 1.5, -.1], [-56, 46, 3, 1.5, .5], [-34, 36, 3, 1.4, -.1], [-24, -4, 3, 1.6, 1.3], [-46.2, 5.5, 3.2, 1.4, 1.5], [-37, 13.2, 3, 1.5, .2], [-12, 24, 2.6, 1.3, 1.4], [-45.5, -20.5, 2.8, 1.4, -.5], [-44.3, 15, 2.6, 1.3, .2], [-23.4, 20.5, 2.6, 1.3, 1.45], [-8, 1, 2.6, 1.4, 1.3]];
export const BUSHES = TALL.flatMap(([x, z, a, b, t]) => x ? [{ x, z, a, b, t }, { x: -x, z, a, b, t: -t }] : [{ x, z, a, b, t }]);
// which bush a place lies in, -1 none
export const bushAt = (x, z) => { for (let i = 0; i < BUSHES.length; i++) { const b = BUSHES[i], dx = x - b.x, dz = z - b.z; if (abs(dx) > 7 || abs(dz) > 7) continue; const u = (dx * cos(b.t) + dz * sin(b.t)) / (b.a + .2), v = (dz * cos(b.t) - dx * sin(b.t)) / (b.b + .2); if (u * u + v * v < 1) return i; } return -1; };
export const FIRES = [0, 1].map(team => ({ team, x: team ? HOME : -HOME, z: 0 })), SHOPS = [-START, START].map(x => ({ x, z: -RING_R - .8 })), SPAWNS = FIRES.map(f => [1, 0, 2].map(i => ({ x: (f.team ? 1 : -1) * START + (i - 1) * 2.4, z: 1.2 })));
export const atHome = (team, x, z) => hypot(x - (team ? 1 : -1) * START, z) < 10.6; // the spawn and the shop: here one heals and buys
// ---- how far a place is outside the ground one can walk on; below 0 is inside
const laneU = (u, o) => min(line(TOP, u, o), line(LOW, u, o));
export const laneD = (x, z) => laneU(z, abs(x)), baseD = (x, z) => (hypot(z / 37, (abs(x) - 89) / 27.5) - 1) * 27.5, ringD = (x, z) => min(hypot(abs(x) - HOME, z), hypot(abs(x) - START, z)) - RING_R, lairD = (x, z) => hypot(x, z - LAIR.z) - LAIR.r;
// ---- the bases stand high: glowing stairs lead up from each lane, and once more up to the floor where one begins. All of it counted with |x| and |z|
export const RISE = 1.5, UP = 1.3, STAIR = { x: 78.8, half: 4.6, from: 31, to: 24.6, n: 8 }, STEPS = { half: 3.7, from: 103.8, to: 108.6, n: 6 };
export const onStair = (x, z) => abs(abs(x) - STAIR.x) < STAIR.half && abs(z) < STAIR.from && abs(z) > STAIR.to, onSteps = (x, z) => abs(z) < STEPS.half && abs(x) > STEPS.from && abs(x) < STEPS.to;
const flight = (v, s) => clamp((v - s.from) / (s.to - s.from)), stairs = (v, s) => Math.ceil(flight(v, s) * s.n) / s.n; // the slope of the ground, and the step one stands on
// how high the ground lies there: 0 in the base, -RISE in the wood and the lanes, UP where one begins; `step`: as one stands on the stairs
export function lift(x, z, step) { const m = abs(x), n = abs(z), f = step ? stairs : flight; let R = n > STAIR.to && abs(m - STAIR.x) < STAIR.half ? f(n, STAIR) : smooth(27.5, 26.7, n); if (!(abs(m - STAIR.x) < STAIR.half && n > STAIR.to && n < 34)) R = min(R, smooth(4, .5, baseD(x, z))); R = max(R, smooth(20, 14, hypot(m - START, z)));
  const d = hypot(m - START, z), s = n < STEPS.half + .1 && m < STEPS.to ? f(m, STEPS) : max(smooth(11, 10.3, d), smooth(0, 2, baseD(x, z)) * smooth(18, 14, d)); return (R - 1) * RISE + s * UP; }
// the fence: along the edge of the high ground, beside the stairs and round the floor where one begins, left half and both signs of z. GUARDS: the tower behind that floor
export const GUARDS = [-1, 1].map((s, team) => ({ team, x: s * (START + 12.4), z: 0 })), FENCES = (() => { const P = [], arc = []; for (const s of [-1, 1]) P.push([[69.4, s * 27], [73.9, s * 27], [73.9, s * 31.3]], [[108.5, s * 27], [83.7, s * 27], [83.7, s * 31.3]], [[STEPS.from - .2, s * 3.95], [STEPS.to - .5, s * 3.95]]); let run = null; for (let i = 0; i <= 40; i++) { const a = .383 + i / 40 * (2 * Math.PI - .766), x = START - 10.6 * cos(a), z = 10.6 * sin(a); if (z < 0 && abs(x - START) < 2.9) { run = null; continue; } if (!run) arc.push(run = []); run.push([x, z]); } return [...P, ...arc]; })();
export function roomD(x, z) {
  const u = z, o = abs(x); let d = min(laneU(u, o) - 6, line(MOUTH_T, u, o) - 5.4, line(MOUTH_L, u, o) - 5.4, baseD(x, z), hypot(o - START, u) - 11.4, lairD(x, z), max(abs(u + 36) - 13, o - 17)); if (o < 65) d = min(d, max(across(TOP, o) - u, u - across(LOW, o), o - 65)); if (d > 6) return d;
  let b = 99; for (const [p, r] of BLOCKS) b = min(b, line(p, u, o) - r); const v = MID + o; return max(d, -b) + (noise(u * .7 + 4, v * .7) - .5) * .8 + (noise(u * .23 + 9, v * .23) - .5) * 1.5 * smooth(3, 9, abs(u));
}
const TRAILS = [[1.0, [[-26, 31.2], [-14.3, 40.3], [3.9, 36.4], [16.9, 35.1], [32.5, 35.1]]], [1.0, [[3.9, 36.4], [5.2, 18.2], [5.2, 0]]], [1.0, [[-22.1, 14.3], [-33.8, 13], [-41.6, 3.9]]], [1.3, [[-31, 73], [-15, 86], [0, 81], [18, 80], [32, 73]]]];
export const trailD = (x, z) => { let d = 99; for (const [w, p] of TRAILS) d = min(d, line(p, z, abs(x)) - w); return d; };
export const placeD = (x, z) => { let d = lairD(x, z); for (const c of CAMPS) d = min(d, hypot(x - c.x, z - c.z) - c.r); return d; }, towerD = (x, z) => { let d = 99; for (const t of TOWERS) d = min(d, hypot(x - t.x, z - t.z)); return d; }, shopD = (x, z) => hypot(abs(x) - abs(SHOPS[0].x), z - SHOPS[0].z);
const onWay = (x, z) => laneD(x, z) < 3.6 || trailD(x, z) < -.2;

// ---- what stands there. TREE_* are the measures of the seven dead trees in areas/grove-kit.js (a test compares them)
export const TREE_H = [3.6, 2.4, 5, 8.5, 5.8, 9.1, 6.1], TREE_R = [1.058, .966, 1.012, .874, 1.104, .966, .782], FACES = [0, 2, 4, 5];
let made = null;
export function things() {
  if (made) return made; const q = mulberry(17), trunks = [], caps = [], rocks = [], solids = [], cells = new Map(), cell = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
  // the solid things that are drawn elsewhere: floor pillars, towers, great fires, the shop stump, the bones of the lair
  const both = (x, z, r) => { solids.push({ x, z, r }); if (abs(x) > .01) solids.push({ x: -x, z, r }); };
  for (let j = 0; j < 6; j++) { const a = j / 6 * 2 * Math.PI + .52; if (abs(cos(a)) < .1) continue; both(-HOME + sin(a) * 9.6, cos(a) * 9.6, .6); both(-START + sin(a) * 9.6, cos(a) * 9.6, .6); }
  for (const L of FENCES) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / .6); for (let j = i > 1 ? 1 : 0; j <= m; j++) both(-lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m), .34); } both(GUARDS[0].x, 0, 1.8);
  for (const t of TOWERS) if (!t.team) both(t.x, t.z, 1.25); both(-HOME, 0, 2.3); both(SHOPS[0].x, SHOPS[0].z - .4, 1.7); for (const w of WARDS) if (!w.team) both(w.x, w.z, 1.5); for (const [x, z, r] of [[-12, -2, 1], [-9.6, -6.6, 1.1], [-5.6, -9.4, 1.1], [0, -10, 1.3]]) both(LAIR.x + x, LAIR.z + z, r);
  const near = (x, z, d) => solids.some(s => hypot(s.x - x, s.z - z) < s.r + d), crowded = (x, z, gap) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of cells.get(cell(x + a * 5, z + b * 5)) || []) if (hypot(t.x - x, t.z - z) < gap + t.s * .4) return true; return false; };
  const head = (x, z) => { for (let k = .6; k < 11; k += .7) if (roomD(x, z - k) < -.4) return k * .98 + 1.7; return 99; }; // how high a thing may be before it hides somebody who walks behind it
  for (let i = 0, n = 0; i < 26500 && n < 700; i++) { const x = -(1 + q() * 131), z = -83 + q() * 158, D = roomD(x, z); if (D < .75 || D > (z > 20 ? 24 : 14)) continue; let s = .8 + q() * .5; if (D < TREE_R[0] * s + .1 && D < 1.1) s = .72; if (crowded(x, z, D < 3 ? 1.75 : D < 6 ? 2.6 : 3.6) || near(x, z, .9)) continue;
    const h = head(x, z), gx = roomD(x - .8, z) - roomD(x + .8, z), gz = roomD(x, z - .8) - roomD(x, z + .8), seen = D < 3.2 && gz > .1, fit = v => TREE_H[v] * s <= h; let v = q() * 7 | 0; if (seen && q() < .72) v = FACES[q() * 4 | 0]; if (D > 5 && q() < .5) v = 3 + (q() * 4 | 0); for (let k = 0; k < 5 && !fit(v); k++) v = [2, 0, 1, 1, 1][k]; if (!fit(v)) s = max(.6, h / TREE_H[v]);
    const t = { v, x, z, s, sy: .94 + q() * .14, ry: seen || FACES.includes(v) ? clamp(Math.atan2(gx, gz), -.7, .7) * .7 + (q() - .5) * .5 : q() * 6.28, tone: q() }; trunks.push(t); (cells.get(cell(x, z)) || cells.set(cell(x, z), []).get(cell(x, z))).push(t); both(x, z, TREE_R[v] * s); n++; }
  for (const c of CAMPS) if (c.kinds[0] === 'stonebig') for (let i = 0; i < 5; i++) { const a = Math.PI + .35 + i * .62, x = min(-.9, c.x + sin(a) * (c.r + .4)), z = c.z + cos(a) * (c.r + .4), s = .5 + q() * .5; if (trailD(x, z) > .5 && !near(x, z, .9)) { rocks.push({ x, z, s, sy: 1.1 }); both(x, z, s * .85); } }
  for (let i = 0, n = 0; i < 5700 && n < 350; i++) { const x = -(.6 + q() * 124), z = -76 + q() * 134, D = roomD(x, z), big = D > .45 && D < 3 && noise(z * .12 + 20, x * .12) > .52; if (D > 5 || D < -.9) continue; const s = big ? .8 + q() * .9 : .16 + q() * q() * .5; if (near(x, z, big ? s * .55 : s) || D < 0 && (onWay(x, z) || ringD(x, z) < 1.4) || big && s * 1.8 > head(x, z)) continue; rocks.push({ x, z, s, sy: big ? 1.1 + q() * .7 : .8 }); if (big || s > .34 && D < .5) both(x, z, s * .85); n++; }
  const hue = () => { const k = q(); return k < .40 ? 0 : k < .74 ? 1 : k < .87 ? 2 : 3; };
  for (let i = 0, n = 0; i < 16500 && n < 420; i++) { const x = -(.6 + q() * 124), z = -84 + q() * 150, D = roomD(x, z); if (D < -1.5 || D > 5 || noise(z * .15 + 7, x * .15) < .45) continue; let s = q() < .30 ? 1.3 + q() * .9 : .35 + q() * .65; if (D < s * .35) s = min(s, .35 + q() * .4); if (s * 1.6 > head(x, z) || ringD(x, z) < 1.4 + s || placeD(x, z) < s - .6 || onWay(x, z) || towerD(x, z) < 3 || shopD(x, z) < 4.6 || near(x, z, .1 + s * .5) || caps.some(t => hypot(t.x - x, t.z - z) < (t.s + s) * .48)) continue;
    caps.push({ v: hue(), x, z, s, sy: .9 + q() * .25, ry: q() * 6.28 }); n++; if (s > .8) both(x, z, .27 * s); }
  const mirror = L => L.concat(L.map(t => ({ ...t, x: -t.x, ry: -(t.ry || 0), twin: 1 }))); return made = { trunks: mirror(trunks), caps: mirror(caps), rocks: mirror(rocks), solids };
}

// ---- the ground as the game walks on it: how far the next thing in the way is, four samples a metre, and what pushes a body out of it (the same as areas/land.js)
const N = 4, GW = BOX[2] * N + 1, GH = BOX[3] * N + 1; let nav = null;
export function ground() {
  if (nav) return nav; const [X0, Z0] = BOX, n = GW * GH, blocked = new Uint8Array(n), half = GW - 1 >> 1;
  for (let j = 0; j < GH; j++) for (let k = 0; k <= half; k++) { const b = roomD(X0 + k / N, Z0 + j / N) > -.05 ? 1 : 0; blocked[j * GW + k] = blocked[j * GW + GW - 1 - k] = b; }
  for (const s of things().solids) for (let j = max(0, Math.floor((s.z - s.r - Z0) * N)); j <= min(GH - 1, Math.ceil((s.z + s.r - Z0) * N)); j++) for (let k = max(0, Math.floor((s.x - s.r - X0) * N)); k <= min(GW - 1, Math.ceil((s.x + s.r - X0) * N)); k++) if (hypot(X0 + k / N - s.x, Z0 + j / N - s.z) < s.r + .02) blocked[j * GW + k] = 1;
  const D = edt(blocked, GW, GH, 1 / N), out = edt(blocked.map(v => 1 - v), GW, GH, 1 / N); for (let i = 0; i < n; i++) D[i] += (blocked[i] ? .12 : -.12) - out[i];
  const dist = (x, z) => { const a = clamp((x - X0) * N, 0, GW - 1.001), b = clamp((z - Z0) * N, 0, GH - 1.001), k = a | 0, j = b | 0, u = a - k, v = b - j, i = j * GW + k; return lerp(lerp(D[i], D[i + 1], u), lerp(D[i + GW], D[i + GW + 1], u), v); };
  const collide = (p, r = .35) => { for (let q = 0; q < 6; q++) { const d = dist(p.x, p.z), h = .3; if (d >= r) break; let gx = dist(p.x + h, p.z) - dist(p.x - h, p.z), gz = dist(p.x, p.z + h) - dist(p.x, p.z - h), l = hypot(gx, gz); if (l < 1e-3) { gx = p.x > 0 ? -1 : 1; gz = .3; l = 1.05; } const m = min(r - d, .6); p.x += gx / l * m; p.z += gz / l * m; } return p; };
  const clear = (ax, az, bx, bz, r = .3) => { const l = hypot(bx - ax, bz - az), m = Math.ceil(l / .4); for (let i = 1; i < m; i++) if (dist(ax + (bx - ax) * i / m, az + (bz - az) * i / m) < r) return false; return true; };
  // ways for bots and wild ones: from every metre of ground, how many steps it is to one place. Kept, because the same places are asked for again and again
  const W = BOX[2], H = BOX[3], ok = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) ok[j * W + k] = dist(X0 + k + .5, Z0 + j + .5) > .42 ? 1 : 0;
  const maps = new Map(), cellOf = (x, z) => clamp(Math.floor(z - Z0), 0, H - 1) * W + clamp(Math.floor(x - X0), 0, W - 1);
  const field = (x, z) => { const c0 = cellOf(x, z); let f = maps.get(c0); if (f) return f; if (maps.size > 90) maps.delete(maps.keys().next().value); f = new Uint16Array(W * H).fill(65535); let q = [c0]; f[c0] = 0; if (!ok[c0]) for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1, 2, -2, 2 * W, -2 * W]) if (ok[c0 + d]) { f[c0 + d] = 1; q.push(c0 + d); }
    while (q.length) { const next = []; for (const c of q) { const v = f[c] + 1; for (const d of [1, -1, W, -W]) if (ok[c + d] && f[c + d] > v) { f[c + d] = v; next.push(c + d); } } q = next; } maps.set(c0, f); return f; };
  // the direction to walk from p to reach (x, z)
  const steer = (p, x, z) => { const l = hypot(x - p.x, z - p.z) || 1; if (l < 14 && clear(p.x, p.z, x, z, .4)) return { x: (x - p.x) / l, z: (z - p.z) / l }; const f = field(x, z); let c = cellOf(p.x, p.z), bx = p.x, bz = p.z; if (f[c] === 65535) { let b = 65535, e = c; for (let a = -2; a < 3; a++) for (let d = -2; d < 3; d++) { const i = c + a * W + d; if (f[i] < b) { b = f[i]; e = i; } } if (b === 65535) return { x: (x - p.x) / l, z: (z - p.z) / l }; c = e; bx = c % W + X0 + .5; bz = (c / W | 0) + Z0 + .5; }
    for (let n = 0; n < 7 && f[c] > 0; n++) { let b = f[c], e = c; for (const d of [1, -1, W, -W]) if (f[c + d] < b) { b = f[c + d]; e = c + d; } for (const [d, i, j] of [[W + 1, W, 1], [W - 1, W, -1], [-W + 1, -W, 1], [-W - 1, -W, -1]]) if (f[c + d] < b && ok[c + i] && ok[c + j]) { b = f[c + d]; e = c + d; } if (e === c) break; c = e; const tx = c % W + X0 + .5, tz = (c / W | 0) + Z0 + .5; if (n && !clear(p.x, p.z, tx, tz, .34)) break; bx = tx; bz = tz; }
    const m = hypot(bx - p.x, bz - p.z) || 1; return { x: (bx - p.x) / m, z: (bz - p.z) / m }; };
  return nav = { dist, collide, clear, steer, field, cellOf, ok };
}
