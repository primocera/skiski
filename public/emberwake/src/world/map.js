// The whole valley as plain data: no three.js here, so it can be tested in node.
import * as CAVE from './lakecave.js'; // the ways nobody shows her
import { OLD_W, shape, wayD, plant, PEN, TRAPS, MFIRES } from './meadow.js';
export const X0 = -36, Z0 = -206, W = 96, H = 236, N = 4, GW = W * N + 1, GH = H * N + 1; // 4 samples a metre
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
const STREAM = [[-10, 3], [-24, 5], [-30, 8], [-42, 10]], RIVER = [[-17, -106], [-12, -96], [-2, -87.5], [8, -83], [20, -84], [42, -79]];
export const PATHS = [
  [[0, 21], [0, 14.5], [-8, 13], [-16, 12.5], [-20.5, 11], [-20.5, -1], [-18, -10], [-12, -17], [-5, -21], [-2, -30], [0, -45], [3, -60], [6, -72], [6, -94], [2, -101], [1, -116], [0, -135], [0, -160]],
  [[0, 14.5], [9, 13], [16, 11], [22, 4], [20.5, -10], [8, -18.5], [-5, -21]],
  [[8.6, 13], [8.6, 9]], [[-8, 13], [-8, 9]],
  [[3, -62], [-8, -69], [-16, -71]], [[3, -97], [13, -92.6]], [[1, -108], [10, -111], [23, -112]], [[2, -101], [-6, -103]],
];
export const STONES = [[8.5, 8.4], [8.2, 7], [7.6, 5.6], [6.8, 4.3], [5.9, 3], [5.2, 1.8], [-3.6, -4.1], [-5, -4.5], [-6.4, -5], [-7.6, -5.3]].map(([x, z], i) => ({ x, z, r: 0.8 + (i * 7 % 3) * 0.05 }));
const LINKS = [STONES.slice(0, 6), STONES.slice(6)];
export const DECKS = [ // flat walkways over water, all running north-south
  { x0: -9.1, x1: -6.9, z0: 2.6, z1: 10.6, y: 0.12, kind: 'dock' },
  { x0: -21.9, x1: -19.1, z0: 0.6, z1: 9.6, y: 0.2, kind: 'bridge' },
  { x0: 4.4, x1: 7.6, z0: -89.6, z1: -76.8, y: 0.25, kind: 'iron' },
];
export const RAISED = [ // masonry blocks one can stand on
  { x0: 9.5, x1: 18.5, z0: -104, z1: -95, y: 3.2 }, { x0: 12, x1: 18.5, z0: -104, z1: -99.4, y: 6.2 }, { x0: -24, x1: -19, z0: -81.5, z1: -77.5, y: 2.5 },
];
const EDGE = [[34, 25], [12, 27], [-12, 26], [-24, 17], [-33, 7.5], [-52, 7.5], [-60, 17], [-72, 27], [-112, 28], [-122, 14], [-131, 7.5], [-155, 7.5], [-158, 16], [-206, 16]];
function halfWidth(z) { for (let i = 0; i < EDGE.length - 1; i++) { const a = EDGE[i], b = EDGE[i + 1]; if (z <= a[0] && z >= b[0]) return lerp(a[1], b[1], smooth(a[0], b[0], z)); } return EDGE[0][1]; }
const edge0 = (x, z) => Math.min(halfWidth(z) - Math.abs(x) + (z < -150 ? 0 : (fbm(x * 0.13 + 3, z * 0.16) - 0.5) * 5), z + 191.4, 24.5 - z);

export function waterD(x, z, raw) { // below 0 = in water
  let d = (Math.hypot((x - 2) / 17, (z + 2) / 11.5) - 1) * 12 + (fbm(x * 0.22, z * 0.22) - 0.5) * 3.4;
  d = Math.min(d, polyD(x, z, STREAM) - 2.3 - (noise(x * 0.4, z * 0.4) - 0.5) * 1.2);
  d = Math.min(d, Math.min(polyD(x, z, RIVER) - 3.5, Math.hypot(x + 17, (z + 106.5) * 1.12) - 7) + (fbm(x * 0.3, z * 0.3) - 0.5) * 2.2);
  const wob = (noise(x * 0.8, z * 0.8) - 0.5) * 0.9;
  d = Math.max(d, 5.2 - Math.hypot((x - 3) / 1.28, z + 3) + wob, 2.1 - Math.hypot(x + 9.6, z + 5.6) + wob * 0.6);
  if (!raw) for (const s of STONES) if (Math.abs(x - s.x) < 5 && Math.abs(z - s.z) < 5) d = Math.max(d, s.r - 0.1 - Math.hypot(x - s.x, z - s.z));
  return d;
}
const cliffNW = (x, z) => smooth(0, 1.5, Math.min(-113.2 - z, -5.5 - x + (z + 113) * 0.1 + (noise(x, z * 0.5) - 0.5) * 2));
const path0 = (x, z) => { let d = 1e9; for (const p of PATHS) d = Math.min(d, polyD(x, z, p)); return d; };
const GORGE = [[21.6, 4.4], [25, 4.2], [29, 4.6], [36, 4.6]], gorge = (x, z) => x < 20 ? -9 : 2.9 + (noise(x * 0.6, z * 0.6) - 0.5) * 1.2 - Math.abs(z - 4.5); // the way into the east
const tools = { fbm, polyD }, fresh = (x, z) => shape(x, z, tools); // the meadow on the right
export const edgeD = (x, z) => Math.max(edge0(x, z), Math.min(gorge(x, z), 36.5 - x), fresh(x, z)), pathD = (x, z) => Math.min(path0(x, z), polyD(x, z, GORGE), x > 10 && z < -10 && z > -76 ? wayD(x, z, tools) + 0.8 + 7 * smooth(-1, 2.5, edge0(x, z)) : 99);
const low = (x, z) => { let v = -9; if (x > 13 && z < -14 && z > -70) for (let d = 1.5; d < 9; d += 1.5) v = Math.max(v, fresh(x, z - d)); return smooth(-1.5, 0.8, v); }; // south of the new ground the rim stays low, or it would stand before her
export function groundY(x, z, pd = pathD(x, z), e = edgeD(x, z), wd = waterD(x, z, true)) {
  const south = smooth(16, 24, z), c = cliffNW(x, z);
  let h = (fbm(x * 0.11, z * 0.11) - 0.5) * 1.1 * smooth(0.5, 6, pd) + 0.02;
  h += 0.9 * smooth(6.5, 2.5, Math.hypot(x + 5, z + 24.5)) + 0.4 * smooth(5, 1, Math.hypot(x - 3, z + 4)) + 2.6 * smooth(-146, -156, z);
  if (z < -157) h = 2.6;
  h += ((4.6 + fbm(x * 0.2, z * 0.2) * 1.8) * smooth(-0.1, -1.5, e) + Math.max(0, -e - 3) * 0.12) * (1 - south) * (e < 0 ? 1 - 0.8 * low(x, z) : 1); // no cliff between camera and hero
  if (c > 0.02) h = Math.max(h, 7.2 * c);
  const bed = WL - 0.35 - Math.min(1.1, Math.max(0, -wd) * 0.45);
  return z < -112.6 ? h : lerp(h, bed, smooth(0.18, -0.4, wd));
}

// ---- things that stand in the world ----------------------------------------
export const spots = {
  spawn: { x: 0, z: 19 }, hobb: { x: 15, z: 12.6 }, dock: { x: -8, z: 3.5, dx: 0, dz: -1 }, fish: [{ x: -13.5, z: -90.9, dx: 0, dz: -1 }], campfire: { x: 3, z: -2 },
  chests: [{ x: -9.8, z: -6 }, { x: 22, z: -13.5 }, { x: -25, z: -103 }, { x: 17, z: -97.2 }, { x: -21.5, z: -80 }, { x: 5.5, z: -127 }],
  beacons: [{ x: -5, z: -25 }, { x: 15.6, z: -102 }, { x: 0, z: -187.6 }],
  climbs: [{ from: { x: 11, z: -94.4 }, to: { x: 11, z: -95.9 } }, { from: { x: 14, z: -98.7 }, to: { x: 14, z: -100.2 } }, { from: { x: -21.5, z: -76.8 }, to: { x: -21.5, z: -78.4 } }],
  spear: { x: -16.5, z: -73.5 }, mount: { x: 23, z: -112 }, bossGate: { x: 0, z: -159.7 }, bossCentre: { x: 0, z: -175 }, well: { x: -6.5, z: -103.6 },
};
export const camps = [
  { x: 14, z: -16, r: 4.5, kinds: ['imp', 'imp'] }, { x: -15, z: -13, r: 4, kinds: ['imp', 'imp', 'imp'] }, { x: 0, z: -40, r: 4, kinds: ['imp', 'husk'] },
  { x: 6, z: -66, r: 5, kinds: ['husk', 'husk', 'imp'] }, { x: -14, z: -71, r: 4.5, kinds: ['husk', 'archer'] }, { x: 0, z: -110, r: 5, kinds: ['husk', 'archer', 'husk'] },
  { x: 20, z: -90.5, r: 4.5, kinds: ['archer', 'husk'] }, { x: 18, z: -113, r: 4, kinds: ['imp', 'imp', 'husk'] }, { x: 0, z: -138, r: 4.5, kinds: ['brute'] }, { x: -24, z: -96, r: 3.5, kinds: ['brute'] },
];
export const walls = [ // centre, length, thickness, height, turn, how broken
  [-16.5, -75.4, 8, 0.8, 3.4, 0, 0.45], [-20.8, -72, 6.4, 0.8, 2.6, Math.PI / 2, 0.7], [-12.4, -73.8, 2.6, 0.8, 2.6, Math.PI / 2, 0.6], [-19.6, -68.4, 2.6, 0.8, 1, 0, 0.8], [-12.6, -68.2, 2, 0.8, 0.9, 0, 0.8],
  [14, -103.7, 8.8, 0.7, 9.4, 0, 0.5], [18.2, -100.4, 6.4, 0.7, 8.6, Math.PI / 2, 0.55], [9.8, -101, 5.4, 0.6, 4.6, Math.PI / 2, 0.6],
  [-3.4, -112.6, 4.5, 0.8, 2.4, 0.1, 0.7], [7, -103.6, 3.4, 0.8, 1.9, Math.PI / 2, 0.8], [-10.4, -100.2, 3, 0.7, 1.4, 0.4, 0.8], [23.4, -98.5, 6, 0.8, 2.8, 0.12, 0.6], [25.4, -95.4, 4.4, 0.8, 2.2, Math.PI / 2, 0.7],
  [11.4, -71.6, 5, 0.8, 1.8, 0.1, 0.8], [-3.4, -75.4, 3.4, 0.8, 1.5, -0.15, 0.8], [8.6, -118.6, 4, 0.8, 2.3, 0.3, 0.7], [-7.2, -118.2, 3, 0.8, 1.6, -0.2, 0.8], [15.6, -66.2, 3, 0.8, 1.2, 1.1, 0.8],
  [-14.4, -175, 30.6, 0.9, 3.6, Math.PI / 2, 0.16], [14.4, -175, 30.6, 0.9, 3.6, Math.PI / 2, 0.16], [0, -190.4, 29.6, 1, 4.8, 0, 0.1], [-8.6, -159.7, 11.8, 0.9, 1.1, 0, 0.2], [8.6, -159.7, 11.8, 0.9, 1.1, 0, 0.2],
].map(([x, z, l, d, h, ry, broken]) => ({ x, z, l, d, h, ry, broken }));
export const columns = [[-10.5, -164, 4], [10.5, -164, 2.2], [-12.4, -170, 1.5], [12.4, -170, 4], [-12.4, -180, 4], [12.4, -180, 3], [-10.5, -187, 4], [10.5, -187, 4], [-14.4, -71, 1.2], [-18, -71, 2.9], [3.4, -116.5, 3.2], [-2.4, -116.5, 1.4], [3.2, -122, 2.8], [-3.2, -122, 3], [20, -105, 1.1], [2.4, -92.6, 2.2], [9.6, -92.4, 1], [-2.8, -148, 2.4], [2.8, -148, 2.4], [-2.8, -153, 2.4], [2.8, -153, 2.4]].map(([x, z, h]) => ({ x, z, h }));
// flames: camp fire, own post, bracket on a wall, bowl on a stand, bowl on a column. y is above the ground there
export const fires = [
  { x: 3, z: -2, y: 0.25, size: 1.5, r: 10, k: 1.5, kind: 'camp' },
  ...[[-10.2, 10.6], [-6, 11.2], [-22.7, 10.2], [-18.4, -0.4], [13, 13.8], [23.6, -11.5], [-8.4, -22.6], [1.8, -34], [-2.2, -46], [1, -57], [3.4, -75.6], [8.6, -75.8], [3.6, -91], [8.7, -91], [-10.4, -70.4], [8.6, -94.6], [15.4, -93.4], [-3.4, -101.4], [4.2, -106.6], [12, -112.8], [25.5, -110], [-22.6, -100.8], [-2.9, -128], [3.2, -134], [-3.4, -142]].map(([x, z]) => ({ x, z, y: 1.75, size: 0.55, r: 7.5, k: 1.05, kind: 'post' })),
  ...[[-18, -74.7, 2.1], [-14.8, -74.7, 2.1], [10.4, -103.1, 4.9], [17.3, -103.1, 1.7], [-13.7, -164, 2.5], [-13.7, -175, 2.5], [-13.7, -184, 2.5], [13.7, -164, 2.5], [13.7, -175, 2.5], [13.7, -184, 2.5], [-8, -189.6, 2.9], [8, -189.6, 2.9]].map(([x, z, y]) => ({ x, z, y, size: 0.6, r: 8, k: 1.1, kind: 'bracket' })),
  ...[[-4.6, -187], [4.6, -187], [-3.4, -162.2], [3.4, -162.2]].map(([x, z]) => ({ x, z, y: 1.05, size: 0.85, r: 8.5, k: 1.2, kind: 'bowl' })),
  ...[[-2.8, -148], [2.8, -148], [-2.8, -153], [2.8, -153]].map(([x, z]) => ({ x, z, y: 2.75, size: 0.75, r: 8, k: 1.1, kind: 'column' })),
  ...MFIRES, CAVE.FIRE,
];
export const props = { hobbHut: { x: 18.6, z: 14.4 }, boat: { x: 13.2, z: 8.6 }, wreck: { x: -12.4, z: -4.2 }, tent: { x: 0.2, z: -4.6 }, menhir: { x: 6.6, z: -5.4 }, willow: { x: 8.4, z: -4.2 }, cart: { x: -13.6, z: 16 }, waterfall: { x: -17, z: -113.1, w: 6.4 } };
export const trees = [], bushes = [], rocks = [], newRocks = [], solids = [];
{
  const r = mulberry(7), far = (x, z, m) => { for (const t of trees) if (Math.hypot(t.x - x, t.z - z) < m) return false; return true; };
  const put = (x, z, s, kind = 'oak') => trees.push({ x, z, s, kind, ry: r() * 6.283, tone: r() });
  put(props.willow.x, props.willow.z, 1, 'willow'); put(-14.2, -9.2, 0.9, 'willow'); put(-25, -86, 1, 'willow');
  for (const [x, z, s] of [[-12.5, 19, 1], [6.5, 20.5, 0.95], [22.5, 18, 1.1], [-23, 17, 1.1], [24, -4, 1], [-24.5, -5, 1.05], [13.6, -21, 1], [2.6, -15.8, 0.8], [-13, -23, 1.05], [5, -26, 0.9], [-9, -62.5, 1], [13, -60.5, 1], [22, -70, 1.05], [-25, -68, 1], [-24, -90, 0.9], [27, -104, 1], [21.6, -117, 0.95], [-6, -96.4, 0.75], [12.5, -115.6, 0.85], [22, -76.5, 0.9]]) put(x, z, s);
  const okSpot = (x, z) => waterD(x, z) > 1.2 && z > -156;
  for (let i = 0; i < 5200; i++) { const x = X0 + 2 + r() * (OLD_W - 4), z = 28 - r() * 186, e = edge0(x, z); if (e < -2.1 && e > -9 && okSpot(x, z) && cliffNW(x, z) < 0.01 && far(x, z, 3.5)) put(x, z, 0.8 + r() * 0.45, r() < 0.22 ? 'pine' : 'oak'); }
  for (let i = 0; i < 240; i++) { const x = -27 + r() * 21, z = -117 - r() * 8; if (Math.abs(x + 17) > 4.8 && far(x, z, 3.2)) put(x, z, 0.8 + r() * 0.3, r() < 0.5 ? 'pine' : 'oak'); }
  for (let x = -33; x < 34; x += 3.3) put(x + r(), 26.6 + r() * 1.4, 0.75 + r() * 0.2);
  const key = [...spots.chests, ...spots.beacons, ...spots.climbs.map(c => c.from), spots.spawn, spots.hobb, spots.dock, spots.campfire, spots.spear, spots.mount, spots.well, ...fires, ...camps];
  const free = (x, z, m) => {
    for (const k of key) if (Math.hypot(k.x - x, k.z - z) < m) return false;
    for (const b of RAISED) if (x > b.x0 - 1.4 && x < b.x1 + 1.4 && z > b.z0 - 1 && z < b.z1 + 2) return false;
    for (const b of walls) { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; if (Math.abs(dx * c - dz * s) < b.l / 2 + 0.9 && Math.abs(dx * s + dz * c) < b.d / 2 + 0.9) return false; }
    return true;
  };
  for (let i = 0; i < 1500; i++) {
    const x = X0 + 4 + r() * (OLD_W - 8), z = 25 - r() * 170, e = edge0(x, z);
    if (e < 0.3 || waterD(x, z) < 1 || path0(x, z) < 2.6 || !free(x, z, 2.4) || !far(x, z, 2.2) || bushes.some(b => Math.hypot(b.x - x, b.z - z) < 2.3)) continue;
    if (e < 2.4 || r() < 0.16) bushes.push({ x, z, s: 0.7 + r() * 0.5, ry: r() * 6.3, tone: r() });
  }
  for (let i = 0; i < 900; i++) {
    const x = X0 + 4 + r() * (OLD_W - 8), z = 24 - r() * 172, e = edge0(x, z), w = waterD(x, z), wet = w < -0.9 && w > -4 && r() < 0.5;
    if (!wet && (w < 0.8 || path0(x, z) < 2.4 || e < -0.6 || !(e < 1.2 || r() < 0.12))) continue;
    if (!free(x, z, 2.4) || rocks.some(b => Math.hypot(b.x - x, b.z - z) < (wet ? 4.5 : 3)) || STONES.some(b => Math.hypot(b.x - x, b.z - z) < 2.2) || DECKS.some(b => x > b.x0 - 1.8 && x < b.x1 + 1.8 && z > b.z0 - 3 && z < b.z1 + 1.5)) continue;
    rocks.push({ x, z, s: 0.5 + r() * 0.6, ry: r() * 6.3, wet });
  }
  for (const l of [trees, bushes, rocks]) for (let i = l.length; i--;) if (l[i].x > 21 && gorge(l[i].x, l[i].z) > (l === trees ? -1.6 : -0.9)) l.splice(i, 1);
  plant({ trees, bushes, rocks, mulberry, edge0, edgeD, waterD, cut: fresh, extra: newRocks });
  const C = (x, z, r) => solids.push({ x, z, r }), B = (x, z, hx, hz, ry = 0) => solids.push({ x, z, hx, hz, ry });
  for (const t of trees) C(t.x, t.z, 0.42 * t.s); for (const b of bushes) C(b.x, b.z, 0.55 * b.s); for (const b of [...rocks, ...newRocks]) C(b.x, b.z, 0.75 * b.s);
  for (const w of walls) B(w.x, w.z, w.l / 2, w.d / 2, w.ry); for (const c of columns) C(c.x, c.z, 0.5);
  for (const f of fires) if (f.kind !== 'bracket' && f.kind !== 'column') C(f.x, f.z, f.kind.startsWith('post') ? 0.16 : 0.55); C(PEN.x, PEN.z, PEN.r); for (const [x, z, ry] of TRAPS) B(x, z, 0.5, 0.32, ry);
  for (const c of spots.chests) B(c.x, c.z, 0.5, 0.34); for (const b of spots.beacons) C(b.x, b.z, 0.95); C(spots.well.x, spots.well.z, 1.05);
  for (const f of spots.fish) C(f.x - 1.15, f.z + 0.05, 0.3);
  B(props.hobbHut.x, props.hobbHut.z, 2.1, 1.7); B(props.tent.x, props.tent.z, 1.15, 1.3); C(props.menhir.x, props.menhir.z, 0.6); B(props.cart.x, props.cart.z, 1.2, 0.8); spots.chests.push(CAVE.CHEST);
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
    const x = X0 + k / N, z = Z0 + j / N, pd = pathD(x, z), e = E[i] = edgeD(x, z), raw = waterD(x, z, true); G[i] = Y[i] = groundY(x, z, pd, e, raw); water[i] = z < -112.9 ? 4 : raw; if (z > -12 && z < 12) water[i] = waterD(x, z);
    const rag = (fbm(x * 0.5 + 30, z * 0.5) - 0.5) * 1.5; path[i] = Math.max(smooth(1.75, 0.55, pd + rag), smooth(3.3, 2, Math.hypot((x - 2.6) / 1.2, z + 2.6) + rag * 0.6));
    const crack = fbm(x * 0.35, z * 0.35), zone = (cx, cz, rx, rz) => smooth(1, 0.72, Math.hypot((x - cx) / rx, (z - cz) / rz) + (crack - 0.5) * 1.1);
    pave[i] = z < -156.5 && Math.abs(x) < 15.2 ? 1 : Math.max(zone(0, -111, 9, 9), zone(-16.5, -72, 5.5, 4.4), zone(12, -96, 9, 6), smooth(-143, -147, z) * smooth(4.6, 3.9, Math.abs(x)), zone(-5, -25, 4, 3.4), zone(-6.5, -103, 4, 3.2), zone(22, -95, 5, 4));
  }
  const put = (x0, x1, z0, z1, fn) => { for (let j = Math.max(0, Math.floor((z0 - Z0) * N)); j <= Math.min(GH - 1, Math.ceil((z1 - Z0) * N)); j++) for (let k = Math.max(0, Math.floor((x0 - X0) * N)); k <= Math.min(GW - 1, Math.ceil((x1 - X0) * N)); k++) fn(j * GW + k, X0 + k / N, Z0 + j / N); };
  for (const L of LINKS) for (let a = 0; a < L.length; a++) { const p = L[a], q = L[a + 1] || p; put(Math.min(p.x, q.x) - 1, Math.max(p.x, q.x) + 1, Math.min(p.z, q.z) - 1, Math.max(p.z, q.z) + 1, (i, x, z) => { if (segD(x, z, [p.x, p.z], [q.x, q.z]) < 0.78) { Y[i] = Math.max(Y[i], -0.12); deck[i] = 1; } }); }
  put(-12, -6, -12.5, -5, (i, x, z) => { if (CAVE.stepD(x, z) < 0.8 && water[i] < 0.3) { Y[i] = Math.max(Y[i], -0.42); deck[i] = 1; } }); // over to the cave
  for (const d of DECKS) put(d.x0, d.x1, d.z0, d.z1, i => { Y[i] = Math.max(Y[i], d.y); deck[i] = 1; });
  for (const b of RAISED) put(b.x0, b.x1, b.z0, b.z1, i => { Y[i] = b.y; });
  for (const s of solids) { const R = (s.r || Math.hypot(s.hx, s.hz)) + 1.6; put(s.x - R, s.x + R, s.z - R, s.z + R, (i, x, z) => { const d = boxD(s, x, z); if (d < solidD[i]) solidD[i] = d; }); }
  for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) {
    const a = Y[i], s = Math.max(k ? Math.abs(a - Y[i - 1]) : 9, k < GW - 1 ? Math.abs(a - Y[i + 1]) : 9, j ? Math.abs(a - Y[i - GW]) : 9, j < GH - 1 ? Math.abs(a - Y[i + GW]) : 9);
    blocked[i] = solidD[i] < 0.02 || (!deck[i] && (water[i] < 0.05 || s > 0.34)) || E[i] < 0.35 || CAVE.shut(X0 + k / N, Z0 + j / N) ? 1 : 0;
  }
  const inn = edt(blocked, GW, GH, 1 / N), out = edt(blocked.map(v => 1 - v), GW, GH, 1 / N), D = F();
  for (let i = 0; i < n; i++) D[i] = inn[i] - out[i] + (blocked[i] ? 0.12 : -0.12);
  const sample = (A, x, z) => { const u = clamp((x - X0) * N, 0, GW - 1.001), v = clamp((z - Z0) * N, 0, GH - 1.001), k = u | 0, j = v | 0, a = u - k, b = v - j, i = j * GW + k; return (A[i] * (1 - a) + A[i + 1] * a) * (1 - b) + (A[i + GW] * (1 - a) + A[i + GW + 1] * a) * b; };
  const inside = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
  const heightAt = (x, z) => { let y = -9; for (const b of RAISED) if (inside(b, x, z)) y = Math.max(y, b.y); if (y > -9) return y; for (const d of DECKS) if (inside(d, x, z)) return Math.max(d.y, sample(G, x, z)); return sample(Y, x, z); };
  const onDeck = (x, z) => deck[Math.round((clamp(z, Z0, Z0 + H) - Z0) * N) * GW + Math.round((clamp(x, X0, X0 + W) - X0) * N)] === 1;
  const waterAt = (x, z) => sample(water, x, z) < 0 && !onDeck(x, z);
  const gate = { open: false };
  const collide = (pos, r = 0.35) => {
    for (let q = 0; q < 6; q++) {
      const d = sample(D, pos.x, pos.z), h = 0.3; if (d >= r) break;
      let gx = sample(D, pos.x + h, pos.z) - sample(D, pos.x - h, pos.z), gz = sample(D, pos.x, pos.z + h) - sample(D, pos.x, pos.z - h), l = Math.hypot(gx, gz);
      if (l < 1e-3) { gx = -pos.x || 1; gz = 0.3; l = Math.hypot(gx, gz); } const m = Math.min(r - d, 0.6); pos.x += gx / l * m; pos.z += gz / l * m;
    }
    if (!gate.open && Math.abs(pos.x) < 2.6) { const dz = pos.z + 159.7; if (Math.abs(dz) < 0.35 + r) pos.z = -159.7 + (dz >= 0 ? 1 : -1) * (0.35 + r); }
    return pos;
  };
  const added = (x, z) => fresh(x, z) > -1 && edge0(x, z) < 0.5, areaAt = (x, z) => z > -44 || z < -230 || x > 20 && z > -60 && added(x, z) ? { id: 'mere', name: 'Lanternmere' } : z > -144 ? { id: 'ruins', name: 'Hollow Ruins' } : { id: 'court', name: 'The Kiln Court' };
  return { G, Y, D, water, path, pave, solidD, sample, heightAt, waterAt, collide, areaAt, added, gate, ground: (x, z) => sample(G, x, z) };
}
