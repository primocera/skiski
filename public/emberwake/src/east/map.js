// The whole valley as plain data: no three.js here, so it can be tested in node.
const W0 = 96; // how wide the old part is
export const X0 = -56, Z0 = -146, W = 120, H = 176, N = 4, GW = W * N + 1, GH = H * N + 1; // 4 samples a metre
import { LZ, lakeD, campDirt, cliffY, stoneD, FRAMED, P as LP, PATHS as LPATHS, STONES, LINKS, DECKS as LDECKS, TREES as LTREES } from './lakemap.js';
export { STONES, LZ };
import { NRIVERS, NPATHS, NDECKS, NRAISED, NWALLS, NCOLUMNS, NFIRES, NSPOTS, NCAMPS, NTREES, FALLS, YARD, TOWER } from './night.js';
import { RIGHT, RIGHT_LAKE, EPATHS, POND, ECAMPS, ECHEST_AT, EWALLS, ECOLUMNS, EFIRES } from './right.js';
import { PLACES, solidsOf, isNear } from '../game/riddle-places.js';
export { YARD, TOWER, FALLS };
import { WAY_CHESTS, WAY_FIRES, OAKS, shut } from './ways.js'; import { CAVE_CHEST, CAVE_FIRES, ledge, ledgeY } from './cave-at.js';
export const WL = -0.55; // water level
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const perm = new Float32Array(65536); { const r = mulberry(41); for (let i = 0; i < 65536; i++) perm[i] = r(); }
const at = (x, y) => perm[((y & 255) << 8) | (x & 255)];
export function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let a = x - ix, b = y - iy; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lerp(lerp(at(ix, iy), at(ix + 1, iy), a), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), a), b); }
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + noise(x * 4.3 + 2, y * 4.3 + 7) * 0.15;
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const polyD = (x, z, P) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x, z, P[i], P[i + 1])); return d; };

// ---- layout -------------------------------------------------------------
const PATHS0 = [...LPATHS, ...NPATHS];
export const PATHS = [...PATHS0, ...EPATHS];
export const DECKS = [...LDECKS, ...NDECKS]; // flat walkways over water
export const RAISED = [ // masonry blocks one can stand on
  ...NRAISED,
];
const EDGE = [[34, 25], [12, 40], [6, 26], [-12, 26], [-26, 20], [-36, 14], [-44, 19], [-52, 26.5], [-124, 26.5], [-134, 24], [-141, 15], [-146, 12]];
function halfWidth(z) { for (let i = 0; i < EDGE.length - 1; i++) { const a = EDGE[i], b = EDGE[i + 1]; if (z <= a[0] && z >= b[0]) return lerp(a[1], b[1], smooth(a[0], b[0], z)); } return EDGE[0][1]; }
const edge0 = (x, z, old) => Math.min((x > 0 && !old ? RIGHT : halfWidth(z)) - Math.abs(x) + (fbm(x * 0.13 + 3, z * 0.16) - 0.5) * 5, z + 139.6, 24.5 - z);

const edge1 = (x, z, old) => { const t = smooth(-37, -30, z); if (t <= 0) return edge0(x, z, old); const l = Math.min(x + 35.2, (old ? 31 : RIGHT_LAKE) - x, 24.5 - z) + (noise(x * 0.3, z * 0.3) - 0.5) * 1.2; return t >= 1 ? l : lerp(edge0(x, z, old), l, t); }, edgeOld = (x, z) => edge1(x, z, true);
const gorge = (x, z) => x > -28 ? -9 : 3 + (noise(x * 0.6, z * 0.6) - 0.5) * 1.4 - Math.abs(z - 11.6); // the way back to the valley
export const edgeD = (x, z) => Math.max(edge1(x, z), Math.min(gorge(x, z), x + 52));

const WATERS = [...NRIVERS, POND];
export function waterD(x, z, raw) { // below 0 = in water
  if (z > LZ) return lakeD(x, z, raw);
  let d = 7; for (const v of WATERS) if (z < -78) d = Math.min(d, polyD(x, z, v.p) - v.r + (fbm(x * 0.5, z * 0.5) - 0.5) * 1.3 * v.k);
  return d;
}
const step2 = (x, z) => (noise(x * 0.7, z * 0.7) - 0.5) * 0.9;
const cliffNW = (x, z) => smooth(0, 1.2, Math.min(-105 - z + step2(x, z), z + 110.4 + step2(z, x), -2.6 - x + step2(x, z), x + 34)); // the falls of S5 drop from this ridge
const cliffNE = (x, z) => smooth(0, 1.2, Math.min(-133.2 - z + step2(x, z), x - 10.5)); // and these of S6
const near = L => (x, z) => { let d = 1e9; for (const p of L) d = Math.min(d, polyD(x, z, p)); return d; };
export const pathD = near(PATHS); const pathOld = near(PATHS0), pathNew = near(EPATHS);
export function groundY(x, z, pd = pathD(x, z), e = edgeD(x, z), wd = waterD(x, z, true)) {
  const south = smooth(16, 24, z), c = Math.max(cliffNW(x, z), cliffNE(x, z));
  const lk = smooth(-37, -30, z); let h = (fbm(x * 0.11, z * 0.11) - 0.5) * 1.1 * smooth(0.5, 6, pd) * (1 - lk * (1 - 0.7 * smooth(0.6, 6, wd))) + 0.02 * (1 - lk);
  h += 0.9 * smooth(6.5, 2.5, Math.hypot(x + 5, z + 24.5));
  h += ((4.6 + fbm(x * 0.2, z * 0.2) * 1.8) * smooth(-0.1, -1.5, e) + Math.max(0, -e - 3) * 0.12) * (1 - south) * (1 - lk); // no cliff between camera and hero
  if (c > 0.02) h = Math.max(h, 7.2 * c);
  if (z > LZ) return lerp(h + cliffY(x, z, wd), WL - 0.9, smooth(-0.75, -1.15, wd)); // the land runs on under the water line, the shader cuts it at the shore
  const bed = WL - 0.35 - Math.min(1.1, Math.max(0, -wd) * 0.45);
  return lerp(h, bed, smooth(0.18, -0.4, wd));
}

// ---- things that stand in the world ----------------------------------------
export const GLADE = { x: -16, z: -60 }; // Rootback sleeps on the forest path, between the lake and the ruins
export const spots = {
  spawn: { x: -29.5, z: 12.4 }, dock: { x: 16.1, z: 1.75, dx: 0, dz: -1 }, fish: [{ x: -12.4, z: -83, dx: 0, dz: -1 }], campfire: { ...LP.fire },
  chests: [{ x: -7.4, z: 3.3 }, { x: 15.1, z: -7.95 }, ...NSPOTS.chests, ...ECHEST_AT, CAVE_CHEST],
  beacons: [{ x: -14, z: 8.6 }, { x: -20.2, z: -71 }, { x: 12.4, z: -69.6 }, { x: -2.6, z: -127.6 }], // the four flames: by the water, behind Rootback, in the yard, at the foot of the tower
  climbs: NSPOTS.climbs,
  well: NSPOTS.well, exit: { x: -32.6, z: 13.4 }, bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 },
};
export const camps = [
  { x: 16, z: -13, r: 3.5, kinds: ['imp', 'imp'] }, { x: -13, z: -13, r: 4, kinds: ['imp', 'imp', 'imp'] }, ...NCAMPS, ...ECAMPS,
];
export const walls = [ // centre, length, thickness, height, turn, how broken
  ...NWALLS, ...EWALLS,
].map(([x, z, l, d, h, ry, broken, cap]) => ({ x, z, l, d, h, ry, broken, cap: !!cap }));
export const columns = [...NCOLUMNS, ...ECOLUMNS].map(([x, z, h, r]) => ({ x, z, h, r }));
// flames: camp fire, own post, bracket on a wall, bowl on a stand, bowl on a column. y is above the ground there
export const fires = [
  { ...LP.fire, y: 0.25, size: 1.5, r: 10, k: 1.5, kind: 'camp' },
  ...[[-10.4, 17.7], [-4, 17.7], [-19.6, 4], [-25, 14.8], [18.7, 10.8], [-9.6, -12.9], [3.4, -13.4], [-7.4, -22.6]].map(([x, z]) => ({ x, z, y: 1.75, size: 0.55, r: 7.5, k: 1.05, kind: 'post' })),
  ...NFIRES, ...EFIRES, ...CAVE_FIRES,
];
export const props = { cart: { x: -20.5, z: 16.6 }, falls: FALLS };
export const trees = [], bushes = [], rocks = [], solids = [];
{
  const r = mulberry(7), far = (x, z, m) => { for (const t of trees) if (Math.hypot(t.x - x, t.z - z) < m) return false; return true; };
  const put = (x, z, s, kind = 'oak') => trees.push({ x, z, s, kind, ry: r() * 6.283, tone: r() });
  for (const [x, z, s, dy] of NTREES) { put(x, z, s); trees.at(-1).dy = dy; }
  const okSpot = (x, z) => waterD(x, z) > 1.2 && z > -139 && z < -37;
  for (let i = 0; i < 5200; i++) { const x = X0 + 2 + r() * (W0 - 4), z = -30 - r() * 110, e = edgeOld(x, z); if (e < -2.1 && e > -9 && okSpot(x, z) && cliffNW(x, z) < 0.01 && cliffNE(x, z) < 0.01 && far(x, z, 3.5)) put(x, z, 0.8 + r() * 0.45, r() < 0.22 ? 'pine' : 'oak'); }
  for (let i = 0; i < 700; i++) { const x = -34 + r() * 68, z = -106.8 - r() * 3, w = z - 29 * (r() < 0.4); if ((cliffNW(x, w) > 0.9 || cliffNE(x, w) > 0.9) && far(x, w, 2.9) && FALLS.every(f => Math.abs(f.x - x) > f.w / 2 + 1.2 || Math.abs(f.z - w) > 9)) put(x, w, 0.8 + r() * 0.3, r() < 0.35 ? 'pine' : 'oak'); }
  for (const [x, z, s, kind, ry, tone] of LTREES) trees.push({ x, z, s, kind, ry, tone });
  const clear = [spots.spawn, spots.exit, props.cart, ...camps, ...fires];
  for (let i = 0; i < 2600; i++) { // forest round the lake, thicker outside
    const x = X0 + 2 + r() * (W0 - 4), z = LZ - 7 + r() * 66, e = edgeOld(x, z), k = r(); if (z > 31 || FRAMED(x, z) || waterD(x, z) < 2 || z > 18.5 && z < 22.5 || pathOld(x, z) < 2.8 || k > (e < 0 ? 1 : x > 19 ? 0.5 : 0.16) || clear.some(c => Math.hypot(c.x - x, c.z - z) < 3.4) || !far(x, z, e < 0 ? 3.7 : 4.2)) continue;
    put(x, z, 0.82 + r() * 0.3, r() < 0.08 ? 'pine' : 'oak');
  }
  const key = [...spots.chests, ...spots.climbs.map(c => c.from), spots.spawn, spots.exit, spots.dock, spots.campfire, spots.well, ...fires, ...camps];
  const free = (x, z, m) => {
    if ((x > YARD.x0 - 1.6 && x < YARD.x1 + 0.6 && z > YARD.z0 - 0.6 && z < YARD.z1 + 0.8) || Math.hypot(x - TOWER.x, z - TOWER.z - 1) < 7) return false;
    for (const k of key) if (Math.hypot(k.x - x, k.z - z) < m) return false;
    for (const b of RAISED) if (x > b.x0 - 1.4 && x < b.x1 + 1.4 && z > b.z0 - 1 && z < b.z1 + 2) return false;
    for (const b of walls) { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; if (Math.abs(dx * c - dz * s) < b.l / 2 + 0.9 && Math.abs(dx * s + dz * c) < b.d / 2 + 0.9) return false; }
    return true;
  };
  for (let i = 0; i < 1500; i++) {
    const x = X0 + 4 + r() * (W0 - 8), z = 25 - r() * 160, e = edgeOld(x, z);
    if (FRAMED(x, z) || e < 0.3 || waterD(x, z) < 1 || pathOld(x, z) < 2.6 || !free(x, z, 2.4) || !far(x, z, 2.2) || bushes.some(b => Math.hypot(b.x - x, b.z - z) < 2.3)) continue;
    if (e < 2.4 || r() < 0.16) bushes.push({ x, z, s: 0.7 + r() * 0.5, ry: r() * 6.3, tone: r() });
  }
  for (let i = 0; i < 900; i++) {
    const x = X0 + 4 + r() * (W0 - 8), z = 24 - r() * 160, e = edgeOld(x, z), w = waterD(x, z), wet = z < LZ && w < -0.9 && w > -4 && r() < 0.5; if (FRAMED(x, z)) continue;
    if (!wet && (w < 0.8 || pathOld(x, z) < 2.4 || e < -0.6 || !(e < 1.2 || r() < 0.12))) continue;
    if (!free(x, z, 2.4) || rocks.some(b => Math.hypot(b.x - x, b.z - z) < (wet ? 4.5 : 3)) || DECKS.some(b => x > b.x0 - 1.8 && x < b.x1 + 1.8 && z > b.z0 - 3 && z < b.z1 + 1.5)) continue;
    rocks.push({ x, z, s: 0.5 + r() * 0.6, ry: r() * 6.3, wet });
  }
  { // the right side: where the old land ended the thicket opens, and the forest goes on to the new edge
    const q = mulberry(907), thin = (l, e, keep) => { for (let i = l.length; i--;) { const t = l[i]; if (t.x > 14 && t.dy === undefined && !(cliffNE(t.x, t.z) > 0.02) && (edgeOld(t.x, t.z) < e && q() > keep || pathNew(t.x, t.z) < 2)) l.splice(i, 1); } }; thin(trees, -1.2, 0.34); thin(bushes, 2.4, 0.4); thin(rocks, 1.2, 0.5);
    const span = (z, m) => { const x0 = z > LZ - 3 ? 30 : 25; return x0 + q() * (X0 + W - m - x0); }, open = (x, z, m) => pathD(x, z) > m && waterD(x, z) > 1.2 && cliffNE(x, z) < 0.01 && edgeOld(x, z) < 1 && free(x, z, 2.8) && !camps.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.8);
    for (let i = 0; i < 5200; i++) { const z = 30 - q() * 169, x = span(z, 2), e = edge1(x, z), k = q(), wood = noise(x * 0.13 + 5, z * 0.13); if (z > 18.5 && z < 22.5 || e < -10 || !open(x, z, 2.7) || !far(x, z, e < 0 ? 3.6 : wood > 0.52 ? 4 : 7) || e > 0 && k > (wood > 0.52 ? 0.5 : 0.12)) continue; trees.push({ x, z, s: 0.8 + q() * 0.4, kind: q() < 0.16 ? 'pine' : 'oak', ry: q() * 6.283, tone: q() }); }
    for (let i = 0; i < 420; i++) { const x = 34 + q() * 28, z = -135.8 - q() * 3; if (cliffNE(x, z) > 0.9 && far(x, z, 2.9)) trees.push({ x, z, s: 0.8 + q() * 0.3, kind: q() < 0.35 ? 'pine' : 'oak', ry: q() * 6.283, tone: q() }); }
    for (let i = 0; i < 1100; i++) { const z = 24 - q() * 160, x = span(z, 8), e = edge1(x, z); if (e < 0.3 || !open(x, z, 2.5) || !far(x, z, 2.2) || bushes.some(b => Math.hypot(b.x - x, b.z - z) < 2.3)) continue; if (e < 2.4 || q() < 0.16) bushes.push({ x, z, s: 0.7 + q() * 0.5, ry: q() * 6.3, tone: q() }); }
    for (let i = 0; i < 700; i++) { const z = 24 - q() * 160, x = span(z, 8), e = edge1(x, z); if (e < -0.6 || !open(x, z, 2.4) || !(e < 1.2 || q() < 0.12) || rocks.some(b => Math.hypot(b.x - x, b.z - z) < 3)) continue; rocks.push({ x, z, s: 0.5 + q() * 0.6, ry: q() * 6.3, wet: false }); }
  }
  // Rootback's clearing: open grass inside, and nothing tall between it and the camera
  const glade = (p, m) => { const x = p.x - GLADE.x, z = p.z - GLADE.z; return Math.hypot(x, z) < 9 + m || Math.abs(x) < 8.5 + m && z > 0 && z < 10 + m; };
  for (const l of [trees, bushes, rocks]) for (let i = l.length; i--;) if (glade(l[i], l === trees ? 1.6 : -1)) l.splice(i, 1);
  for (const l of [trees, bushes, rocks]) for (let i = l.length; i--;) if (l[i].x < -33 && gorge(l[i].x, l[i].z) > (l === trees ? -1.4 : -0.8)) l.splice(i, 1);
  for (const l of [trees, bushes, rocks]) for (let i = l.length; i--;) if (spots.beacons.some(b => Math.hypot(b.x - l[i].x, (b.z - l[i].z) * (l === trees && l[i].z > b.z ? 0.6 : 1)) < (l === trees ? 4.6 : 2))) l.splice(i, 1);
  for (const l of [trees, bushes, rocks]) for (let i = l.length; i--;) if (isNear('east', l[i].x, l[i].z, l === trees ? 1.6 : .8)) l.splice(i, 1); fires.push({ x: PLACES.east.fire[0], z: PLACES.east.fire[1], y: .3, size: .95, r: 9, k: 1.4, kind: 'none' }); solids.push(...solidsOf('east')); // the door with the moon on it: game/riddles.js
  const C = (x, z, r) => solids.push({ x, z, r }), B = (x, z, hx, hz, ry = 0) => solids.push({ x, z, hx, hz, ry });
  for (const t of trees) C(t.x, t.z, t.dy ? 1.7 * t.s : 0.42 * t.s); for (const b of bushes) C(b.x, b.z, 0.55 * b.s); for (const b of rocks) C(b.x, b.z, 0.75 * b.s);
  for (const w of walls) B(w.x, w.z, w.l / 2, w.d / 2, w.ry); for (const c of columns) C(c.x, c.z, 0.5);
  for (const f of fires) if (f.kind !== 'none' && f.kind !== 'bracket' && f.kind !== 'column') C(f.x, f.z, f.kind === 'post' ? 0.16 : 0.55);
  for (const c of spots.chests) B(c.x, c.z, 0.5, 0.34); for (const b of spots.beacons) C(b.x, b.z, 0.95); C(spots.well.x, spots.well.z, 1.05);
  for (let a = -2.35; a < 2.36; a += 0.24) if (Math.abs(a) < 2.3) C(TOWER.x - Math.sin(a) * TOWER.r, TOWER.z - Math.cos(a) * TOWER.r, 0.42); // shell of the tower, open to the south
  for (const f of spots.fish) C(f.x - 1.15, f.z + 0.05, 0.3);
  spots.chests.push(...WAY_CHESTS); fires.push(...WAY_FIRES); for (const o of OAKS) trees.push({ ...o, kind: 'oak', alt: 0 }); // after everything that is laid out by chance
  B(LP.tent.x, LP.tent.z + 0.36, 1.1, 1); C(LP.menhir.x, LP.menhir.z, 0.42); B(LP.bench.x, LP.bench.z, 0.85, 0.25); B(LP.box.x, LP.box.z, 0.3, 0.28); C(LP.shrine.x, LP.shrine.z, 0.55); C(LP.crag.x, LP.crag.z, 1.5); C(LP.pack.x, LP.pack.z, 0.4); B(props.cart.x, props.cart.z, 1.2, 0.8);
}

// ---- grids --------------------------------------------------------------
const boxD = (s, x, z) => { if (s.r) return Math.hypot(x - s.x, z - s.z) - s.r; const c = Math.cos(s.ry), n = Math.sin(s.ry), dx = x - s.x, dz = z - s.z, a = Math.abs(dx * c - dz * n) - s.hx, b = Math.abs(dx * n + dz * c) - s.hz; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
export function edt(mask, w, h, cell) { // distance in metres to the nearest set cell
  const INF = 1e12, f = new Float64Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  for (let i = 0; i < w * h; i++) f[i] = mask[i] ? 0 : INF;
  const line = (o, st, len) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 0; q < len; q++) g[q] = f[o + q * st];
    const cut = q => ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    for (let q = 1; q < len; q++) { let s = cut(q); while (k > 0 && s <= z[k]) { k--; s = cut(q); } if (s <= z[k]) { v[k] = q; z[k + 1] = INF; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF; } }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[o + q * st] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w);
  const out = new Float32Array(w * h); for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(f[i]) * cell; return out;
}
export function buildMap() {
  const n = GW * GH, F = () => new Float32Array(n), G = F(), E = F(), Y = F(), water = F(), path = F(), pave = F(), solidD = F().fill(9), blocked = new Uint8Array(n), deck = new Uint8Array(n);
  for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) {
    const x = X0 + k / N, z = Z0 + j / N, pd = pathD(x, z), e = E[i] = edgeD(x, z), raw = waterD(x, z, true); G[i] = Y[i] = groundY(x, z, pd, e, raw); water[i] = raw; if (z > LZ) water[i] = lakeD(x, z);
    const rag = (fbm(x * 0.5 + 30, z * 0.5) - 0.5) * 1.5; path[i] = z > LZ ? Math.max(smooth(2.35, 1.1, pd + rag), x > -1 && x < 8 && z > -5 && z < 3 ? smooth(0.2, -0.2, campDirt(x, z) + rag * 0.3) : 0) : smooth(1.75, 0.55, pd + rag);
    const crack = fbm(x * 0.35, z * 0.35), zone = (cx, cz, rx, rz) => smooth(1, 0.72, Math.hypot((x - cx) / rx, (z - cz) / rz) + (crack - 0.5) * 1.1);
    pave[i] = x > YARD.x0 && x < YARD.x1 + 0.4 && z > YARD.z0 && z < YARD.z1 ? 1 - smooth(0.6, 0, Math.abs(crack - 0.36) * 9) * 0.6 : Math.max(zone(-5.5, -64.9, 2, 1.7), zone(-7.7, -75.6, 1.9, 1.6), 0.9 * smooth(3.4, 2.6, Math.hypot(x - TOWER.x, z - TOWER.z)));
  }
  const put = (x0, x1, z0, z1, fn) => { for (let j = Math.max(0, Math.floor((z0 - Z0) * N)); j <= Math.min(GH - 1, Math.ceil((z1 - Z0) * N)); j++) for (let k = Math.max(0, Math.floor((x0 - X0) * N)); k <= Math.min(GW - 1, Math.ceil((x1 - X0) * N)); k++) fn(j * GW + k, X0 + k / N, Z0 + j / N); };
  for (const L of LINKS) for (let a = 0; a < L.length; a++) { const p = L[a], q = L[a + 1] || p; put(Math.min(p.x, q.x) - 1, Math.max(p.x, q.x) + 1, Math.min(p.z, q.z) - 1, Math.max(p.z, q.z) + 1, (i, x, z) => { if (segD(x, z, [p.x, p.z], [q.x, q.z]) < 0.78) { Y[i] = Math.max(Y[i], -0.02); deck[i] = 1; } }); }
  for (const s of STONES) put(s.x - 1.3, s.x + 1.3, s.z - 1.3, s.z + 1.3, (i, x, z) => { const d = stoneD(s, x, z); if (d > 0) { deck[i] = 1; Y[i] = Math.max(Y[i], 0.46 * Math.sqrt(1 - (1 - Math.min(1, d / s.r)) ** 2)); } });
  for (const d of DECKS) put(d.x0, d.x1, d.z0, d.z1, i => { Y[i] = Math.max(Y[i], d.y); deck[i] = 1; });
  put(13, 21, -136, -131, (i, x, z) => { if (ledge(x, z) < .8) { Y[i] = x > 19 ? Math.max(Y[i], ledgeY(x)) : ledgeY(x); deck[i] = 1; E[i] = Math.max(E[i], 1); solidD[i] = 9; } }); // wet stones under the second falls
  for (const b of RAISED) put(b.x0, b.x1, b.z0, b.z1, i => { Y[i] = b.y; });
  for (const s of solids) { const R = (s.r || Math.hypot(s.hx, s.hz)) + 1.6; put(s.x - R, s.x + R, s.z - R, s.z + R, (i, x, z) => { const d = boxD(s, x, z); if (d < solidD[i]) solidD[i] = d; }); }
  for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) {
    const a = Y[i], s = Math.max(k ? Math.abs(a - Y[i - 1]) : 9, k < GW - 1 ? Math.abs(a - Y[i + 1]) : 9, j ? Math.abs(a - Y[i - GW]) : 9, j < GH - 1 ? Math.abs(a - Y[i + GW]) : 9);
    blocked[i] = solidD[i] < 0.02 || (!deck[i] && (water[i] < 0.05 || s > 0.34)) || E[i] < 0.35 || shut(X0 + k / N, Z0 + j / N) ? 1 : 0;
  }
  const inn = edt(blocked, GW, GH, 1 / N), out = edt(blocked.map(v => 1 - v), GW, GH, 1 / N), D = F();
  for (let i = 0; i < n; i++) D[i] = inn[i] - out[i] + (blocked[i] ? 0.12 : -0.12);
  const sample = (A, x, z) => { const u = clamp((x - X0) * N, 0, GW - 1.001), v = clamp((z - Z0) * N, 0, GH - 1.001), k = u | 0, j = v | 0, a = u - k, b = v - j, i = j * GW + k; return (A[i] * (1 - a) + A[i + 1] * a) * (1 - b) + (A[i + GW] * (1 - a) + A[i + GW + 1] * a) * b; };
  const inside = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
  const heightAt = (x, z) => { let y = -9; for (const b of RAISED) if (inside(b, x, z)) y = Math.max(y, b.y); if (y > -9) return y; for (const d of DECKS) if (inside(d, x, z)) return Math.max(d.y, sample(G, x, z)); return sample(Y, x, z); };
  const onDeck = (x, z) => deck[Math.round((clamp(z, Z0, Z0 + H) - Z0) * N) * GW + Math.round((clamp(x, X0, X0 + W) - X0) * N)] === 1;
  const waterAt = (x, z) => sample(water, x, z) < 0 && !onDeck(x, z);
  const gate = { open: true };
  const collide = (pos, r = 0.35) => {
    for (let q = 0; q < 6; q++) {
      const d = sample(D, pos.x, pos.z), h = 0.3; if (d >= r) break;
      let gx = sample(D, pos.x + h, pos.z) - sample(D, pos.x - h, pos.z), gz = sample(D, pos.x, pos.z + h) - sample(D, pos.x, pos.z - h), l = Math.hypot(gx, gz);
      if (l < 1e-3) { gx = -pos.x || 1; gz = 0.3; l = Math.hypot(gx, gz); } const m = Math.min(r - d, 0.6); pos.x += gx / l * m; pos.z += gz / l * m;
    }
    return pos;
  };
  const areaAt = (x, z) => z < -170 && Math.abs(x - 15) > 17 ? null : z > -44 ? { id: 'emere', name: 'Millrace Water' } : z > -77 && x < -4 ? { id: 'wood', name: 'The Rootwood' } : z > -80 ? { id: 'yard', name: 'The Bellwright Yard' } : z > -114 ? { id: 'falls', name: 'Truss Falls' } : { id: 'tower', name: 'The Hollow Tower' };
  return { G, Y, D, water, path, pave, solidD, sample, heightAt, waterAt, collide, areaAt, gate, ground: (x, z) => sample(G, x, z) };
}
