// Shared ground truth: every module reads the world from here so nothing floats, clips or disagrees.
import * as THREE from 'three';

const coarse = matchMedia('(pointer: coarse)').matches;
const forced = new URLSearchParams(location.search).get('q');
export const MOBILE = coarse;
export const QUALITY = forced === null ? (coarse ? 0 : 1) : +forced; // 0 phone, 1 desktop

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Mirrormere and Silverpine Heights are parked: their files stay in regions/, but they have no place in the connected world yet, so nothing loads them.
export const MORE_LANDS = false;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function angleDelta(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

// Metres. +Y up, north is -Z. All lands lie in ONE world, one north of the other: the Fields, the Toadstool Wood, the
// Hanging Castle. Each land is written round its own middle; OFFSET says where that middle is in the world.
//  - the game speaks world coordinates only: heightAt, walkable, LAYOUT (moved to world places), W('toad')
//  - the builders (paint, trees, props, grass) speak the land's own ones; world.js runs them inside inLand(), which moves heightAt & co along
// REGION, WORLD_R, LAYOUT and PATHS are live bindings for the land the hero stands in, so read them when you use them.
export let REGION = null, WORLD_R = 118, LAYOUT = null, PATHS = null; let OX = 0, OZ = 0;
export const LANDS = [], BORDER = [-122, -325]; // south to north, and the lines between them
const REGIONS = {}, OFFSET = { meadow: [0, 0], toad: [0, -225], hang: [0, -425] }, ORDER = Object.keys(OFFSET);
/** the two wooded passes, in world coordinates; the lands' own paths run through them */
export const PASS = [[[-3, -46], [-19, -62], [-28, -84], [-22, -104], [-8, -122], [0, -140], [2, -155]], [[0, -297], [7, -311], [4, -326], [-2, -342], [0, -359]]];
const moved = (o, dx, dz) => { if (Array.isArray(o)) return o.map(v => moved(v, dx, dz)); if (!o || typeof o !== 'object') return o; const c = {}; for (const k in o) c[k] = typeof o[k] === 'object' ? moved(o[k], dx, dz) : o[k]; if (typeof o.x === 'number' && typeof o.z === 'number') { c.x = o.x + dx; c.z = o.z + dz; } return c; };
/** def: { id, name, R, layout, paths, shape(x, z), low (deepest ground one can stand on), ...what world.js needs to draw it } */
export function defineRegion(def) {
  REGIONS[def.id] = def; const i = ORDER.indexOf(def.id); if (i < 0) return; LANDS[i] = def; [def.ox, def.oz] = OFFSET[def.id]; def.i = i;
  def.W = moved(def.layout, def.ox, def.oz); def.WP = def.paths.map(p => p.map(([x, z]) => [x + def.ox, z + def.oz]));
}
export const regionOf = id => REGIONS[id];
/** a land's places in world coordinates */
export const W = id => REGIONS[id].W;
export function setRegion(id) { const d = REGION = REGIONS[id] || REGIONS.meadow; WORLD_R = d.R; LAYOUT = d.W; PATHS = d.WP; OX = OZ = 0; return d; }
/** runs f in a land's own coordinates */
export function inLand(d, f) {
  const o = [REGION, WORLD_R, LAYOUT, PATHS, OX, OZ]; REGION = d; WORLD_R = d.R; LAYOUT = d.layout; PATHS = d.paths; OX = d.ox; OZ = d.oz;
  try { return f(); } finally { [REGION, WORLD_R, LAYOUT, PATHS, OX, OZ] = o; }
}
/** runs f as if the hero stood in that land: world coordinates, but its places and paths */
export function asLand(d, f) { const o = [REGION, WORLD_R, LAYOUT, PATHS, OX, OZ]; setRegion(d.id); try { return f(); } finally { [REGION, WORLD_R, LAYOUT, PATHS, OX, OZ] = o; } }
/** metres from a place to a land, along the way north */
export const landDist = (i, z) => Math.max(i ? z - BORDER[i - 1] : 0, i < BORDER.length ? BORDER[i] - z : 0, 0);
export const landAt = z => z > BORDER[0] ? 0 : z > BORDER[1] ? 1 : 2;
/** how much a world place belongs to each land, for light, fog and colours: 1 inside, soft over the pass */
export function landMix(z, out) { const a = smooth(-94, -152, z), b = smooth(-296, -352, z); out[0] = 1 - a; out[1] = a - b; out[2] = b; return out; }
/** the nearest point on a line of points: { d, x, z } */
const NP = { d: 0, x: 0, z: 0 };
export function nearLine(p, x, z) {
  NP.d = 1e9; for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < NP.d) { NP.d = d; NP.x = px; NP.z = pz; } } return NP;
}
// The ground of the whole world: each land's own shape, melted together over the border, with a calm valley where the pass runs.
const shapeOf = (i, x, z) => { const d = LANDS[i]; return d.shape(x - d.ox, z - d.oz); };
function rawHeight(x, z) {
  let h; for (let b = 0; b < BORDER.length; b++) { const q = z - BORDER[b]; if (q > -15 && q < 15) h = lerp(shapeOf(b, x, z), shapeOf(b + 1, x, z), smooth(15, -15, q)); } if (h === undefined) h = shapeOf(landAt(z), x, z);
  for (let b = 0; b < BORDER.length; b++) { const q = Math.abs(z - BORDER[b]); if (q < 60 && x > -90 && x < 70) { const k = (1 - smooth(4, 23, nearLine(PASS[b], x, z).d)) * smooth(60, 38, q); if (k > 0) h = lerp(h, 1.3 + Math.sin(x * 0.11 + z * 0.07) * 0.25, k); } } return h;
}
// The wood and the castle bake their terrain into the very grid the ground mesh is built from, so feet, props and decals sit exactly on it.
export const GRID_N = 144, GRID_STEP = 1.6, GRID_HALF = GRID_N * GRID_STEP / 2;
function bakeGrid(d) { const n = GRID_N + 1, g = d.grid = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = rawHeight(i * GRID_STEP - GRID_HALF + d.ox, j * GRID_STEP - GRID_HALF + d.oz); }
export function bakeLands() { for (const d of LANDS) if (!d.analytic && !d.grid) bakeGrid(d); }
function gridHeight(d, x, z) {
  const u = (x - d.ox + GRID_HALF) / GRID_STEP, v = (z - d.oz + GRID_HALF) / GRID_STEP, i = Math.floor(u), j = Math.floor(v); if (!(i >= 0 && j >= 0 && i < GRID_N && j < GRID_N)) return rawHeight(x, z);
  const n = GRID_N + 1, g = d.grid, k = j * n + i, fx = u - i, fz = v - j, b = g[k + 1], c = g[k + n]; // same diagonal as the mesh triangles
  return fx + fz < 1 ? g[k] + (b - g[k]) * fx + (c - g[k]) * fz : g[k + n + 1] + (c - g[k + n + 1]) * (1 - fx) + (b - g[k + n + 1]) * (1 - fz);
}
// The floating steps to the castle are a second floor over the same ground. Only while the hero is on them (on) do they count as the floor.
// line: world points { x, z, y, half (width to each side), s (metres from the start) }; rocks: what the camera must not enter up there
export const CLIMB = { on: false, line: null, rocks: [], posts: [], len: 0, uS: { value: 0 }, uOn: { value: 0 } }; // uS, uOn: where the hero is on it, for the light under his feet
export function setClimb(pts, rocks, posts = [], isle = [58.5, 1e3]) { let s = 0; CLIMB.isle = isle; CLIMB.line = pts.map(([x, z, y, half], i) => { if (i) s += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); return { x, z, y, half, s }; }); CLIMB.len = s; CLIMB.rocks = rocks; CLIMB.posts = posts; }
/** how far the castle has turned over: 0 it hangs head down, 1 it stands. `lift` raises it while it turns. pose is set by the land that draws it (hang.js) */
export const TURN = { k: 0, lift: 0, pose: null, table: null, set(k, lift = 0, chain = 1) { if (k > .5 !== TURN.k > .5) TURN.table?.(k > .5); TURN.k = k; TURN.lift = lift; TURN.pose?.(k, lift, chain); } };
/** the great hall of the castle, see inside.js: on while the hero is in it or in one of its towers; room: where he is, with its middle x, z */
export const IN = { on: false, room: null, h: null, confine: null, rock: null, eye: null, lead: null };
const CP = { d: 0, x: 0, z: 0, y: 0, half: 0, s: 0, tx: 0, tz: 0, before: false };
/** the nearest place on the steps; before: it lies in front of the first one */
export function climbAt(x, z) {
  const l = CLIMB.line; CP.d = 1e9; for (let i = 0; i < l.length - 1; i++) {
    const a = l[i], b = l[i + 1], dx = b.x - a.x, dz = b.z - a.z, q = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), t = clamp(q), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz); if (d >= CP.d) continue;
    const n = Math.hypot(dx, dz); CP.d = d; CP.x = px; CP.z = pz; CP.y = lerp(a.y, b.y, t); CP.half = lerp(a.half, b.half, t); CP.s = lerp(a.s, b.s, t); CP.tx = dx / n; CP.tz = dz / n; CP.before = !i && q < 0; } return CP;
}
export function heightAt(x, z) { if (IN.on) return IN.h(x, z); x += OX; z += OZ; if (CLIMB.on) { const p = climbAt(x, z); if (p.d < p.half + 1.2) return p.y; } const d = LANDS[landAt(z)]; return d.grid ? gridHeight(d, x, z) : rawHeight(x, z); }
export function walkable(x, z) { const l = LANDS[landAt(z + OZ)].low; return l === undefined || heightAt(x, z) > l; }
/** the edge of the world: three round lands and the passes between them. Gives back the nearest place inside, in world coordinates */
const EDGE = { x: 0, z: 0 };
export function insideWorld(x, z) {
  EDGE.x = x; EDGE.z = z; for (const d of LANDS) if (Math.hypot(x - d.ox, z - d.oz) <= d.R) return EDGE; let best = 1e9;
  for (const d of LANDS) { const l = Math.hypot(x - d.ox, z - d.oz), q = l - d.R; if (q < best) { best = q; EDGE.x = d.ox + (x - d.ox) * d.R / l; EDGE.z = d.oz + (z - d.oz) * d.R / l; } }
  for (let b = 0; b < BORDER.length; b++) { if (Math.abs(z - BORDER[b]) > 45) continue; const p = nearLine(PASS[b], x, z), q = p.d - 9; if (q <= 0) { EDGE.x = x; EDGE.z = z; return EDGE; } if (q < best) { best = q; EDGE.x = p.x + (x - p.x) * 9 / p.d; EDGE.z = p.z + (z - p.z) * 9 / p.d; } } return EDGE;
}
// The way through the world, village to courtyard. A goal in another land is shown by the next of these points.
const WAY = [[0, 30], [1, 14], [-2, -4], [3, -24], [-3, -46], [-19, -62], [-28, -84], [-22, -104], [-8, -122], [2, -155], [-2, -181], [3, -201], [0, -219], [-4, -239], [-10, -259], [-10, -273], [-3, -285], [0, -297], [7, -311], [4, -326], [0, -359], [-3, -385], [2, -407], [0, -429]], ALONG = []; { let l = 0; WAY.forEach((p, i) => { if (i) l += Math.hypot(p[0] - WAY[i - 1][0], p[1] - WAY[i - 1][1]); ALONG.push(l); }); }
const HOP = { x: 0, z: 0 };
const along = (x, z) => { let bd = 1e9, bl = 0; for (let i = 0; i < WAY.length - 1; i++) { const [ax, az] = WAY[i], dx = WAY[i + 1][0] - ax, dz = WAY[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < bd) { bd = d; bl = ALONG[i] + (ALONG[i + 1] - ALONG[i]) * t; } } return bl; };
/** from a to b: b itself in the same land, else the next bend of the road on the way there */
export function nextStep(ax, az, bx, bz) {
  if (landAt(az) === landAt(bz)) { HOP.x = bx; HOP.z = bz; return HOP; } const a = along(ax, az), b = along(bx, bz), n = WAY.length;
  let i; if (b > a) { for (i = 0; i < n - 1 && ALONG[i] < a + 13; i++); } else for (i = n - 1; i > 0 && ALONG[i] > a - 13; i--); HOP.x = WAY[i][0]; HOP.z = WAY[i][1]; return HOP;
}

const MEADOW = {
  spawn:    { x: 0, z: 32 },
  rowan:    { x: 5.5, z: 15, r: 1 },     // quest giver, on the path
  tilda:    { x: -13, z: 9, r: 1 },      // merchant, next to her stall
  cart:     { x: -6.5, z: 25, r: 1.6 },  // fruit cart by the path
  windmill: { x: -40, z: -20, r: 4.2 },
  cottages: [{ x: -21, z: 3, r: 3.6, ry: 0.9 }, { x: -24, z: 18, r: 3.6, ry: 1.6 }, { x: 19, z: 5, r: 3.6, ry: -1.0 }],
  orchard:  { x: 36, z: 22, r: 14 },     // fruit trees
  pond:     { x: 50, z: -28, r: 13 },    // water at pond.y
  hollow:   { x: -62, z: 42, r: 18 },    // shroomling hollow, giant mushrooms
  boarfield:{ x: 58, z: 66, r: 20 },     // tall golden grass
  slimes:   { x: 14, z: -24, r: 18 },
  arena:    { x: 0, z: -84, r: 17 },     // standing stones, boss Mosshorn
  signs:    [{ x: -3.4, z: 17.5, ry: 0.3, dir: 1 }, { x: -6.2, z: -54, ry: 0.35, dir: -1 }], // the way to the wood and the castle: in the village, and where the road forks
  cairn:    { x: 18, z: 81, r: 8 },      // the Great Cairnling, asleep beside the south road
  bristle:  { x: 76, z: 40, r: 7 },      // Old Bristle's wallow
};
const MEADOW_PATHS = [
  [[4, 122], [2, 70], [-3, 46], [0, 30], [1, 14], [-2, -4], [3, -24], [-3, -46], [0, -68], [0, -84]],
  [[1, 12], [-12, 5], [-24, -6], [-37, -14]],
  [[0, 29], [16, 24], [34, 18], [44, 2], [46, -12]],
  PASS[0],
  [[-3, 46], [-24, 46], [-46, 44], [-60, 42]],
  [[2, 60], [24, 64], [48, 66]],
];
export function pathDist(x, z) {
  let best = 1e9;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) best = d;
  }
  return best + Math.sin(x * 0.35) * 0.35 + Math.cos(z * 0.41) * 0.35;
}
export const PATH_HALF = 1.9; // pathDist below this is bare dirt; grass fades in by PATH_HALF + 1.2

const hills = (x, z) =>
  Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) * 3.1 + Math.sin(x * 0.021 - z * 0.027) * 3.7 +
  Math.sin(x * 0.09 + z * 0.07) * 0.5;
const flats = [[0, 14, 20, 16, 0.4], [MEADOW.arena.x, MEADOW.arena.z, 18, 14, 1.5], [MEADOW.windmill.x, MEADOW.windmill.z, 6, 14, 3.4], [19, 5, 5, 10, 0.4], [-22, 10, 12, 10, 0.4]];
export const POND_Y = -1.1;
function meadowHeight(x, z) {
  let h = hills(x, z);
  for (const [fx, fz, r, fade, y] of flats) h = lerp(y, h, smooth(r, r + fade, Math.hypot(x - fx, z - fz)));
  const pd = Math.hypot(x - MEADOW.pond.x, z - MEADOW.pond.z);
  h = lerp(POND_Y - 1.6 + smooth(0, 13, pd) * 1.7, h, smooth(MEADOW.pond.r - 1, MEADOW.pond.r + 10, pd));
  const r = Math.hypot(x, z);
  h += smooth(112, 178, r) * 9; // low rim hides the edge but leaves the sky open
  return h;
}
defineRegion({ id: 'meadow', name: 'Larkmoon Fields', R: 118, layout: MEADOW, paths: MEADOW_PATHS, shape: meadowHeight, analytic: true });
setRegion('meadow');
export function normalAt(x, z, out = new THREE.Vector3()) {
  const e = 0.6;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

// One set of uniform objects, shared by reference between every custom shader.
export const U = {
  uTime:   { value: 0 },
  uNight:  { value: 0 },  // 0 day, 1 deep moonlit night
  uDusk:   { value: 0 },  // peaks at sunrise and sunset
  uEclipse:{ value: 0 },  // 1 while the Eclipse ultimate is up
  uWind:   { value: 1 },
  uPlayer: { value: new THREE.Vector3(0, 0, 32) }, // grass bends away from this
  uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) }, // set by world.js
};
// Clock: 0.25 sunrise, 0.5 noon, 0.75 sunset, 0 midnight. game.js advances it and sets U.uNight/uDusk.
export const env = { clock: 0.42, night: 0, dusk: 0 };
export function applyClock() {
  const c = env.clock = ((env.clock % 1) + 1) % 1;
  env.night = Math.max(1 - smooth(0.2, 0.28, c) * (1 - smooth(0.74, 0.82, c)), 0);
  env.dusk = Math.max(0, 1 - Math.min(Math.abs(c - 0.25), Math.abs(c - 0.76)) / 0.07);
  U.uNight.value = Math.max(env.night, U.uEclipse.value);
  U.uDusk.value = env.dusk * (1 - U.uEclipse.value);
}
