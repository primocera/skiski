// The Glowing Wood made wider (28 Dec 2026). The wood of before is cut in three along two lines from south to north and pulled apart: the west goes 24 steps to the west, the east 24 to the east, the middle stays. Nothing in the three parts is moved against anything else in it.
// Here is all that lies in the two gaps and round the edge: jungle and camps, the lower way under the roots (LOW) with its wrong branch (WRONG), the way behind the webs (WEB), the ring of trees that opens after three rounds (RING3), and the wood at the south end, behind her when she comes in.
// None of the secret ways is on the small map: roomMap leaves them out.
import * as THREE from 'three';
import { Kit, noise, fbm, lerp, clamp, smooth, mulberry, road, roadAt, segD } from './engine.js';
import { tree, tube, TREES, TREE_H, TREE_R, FACES, BARK, CAP } from './grove-kit.js';
const { sin, cos, abs, hypot, max, min, PI } = Math, CW = -10.5, CE = 12, SH = 24, NONE = 99;
export const side = x => x < CW ? -1 : x > CE ? 1 : 0; // x in the old measure
export const nx = x => x + side(x) * SH; // from the old wood into the new one
export const ox = x => x < CW - SH ? x + SH : x < CW ? CW : x <= CE ? x : x < CE + SH ? CE : x - SH; // and back; a gap is the line of the cut, drawn out wide
export const OX = `float ox = vW.x < ${(CW - SH).toFixed(1)} ? vW.x + ${SH}. : vW.x < ${CW.toFixed(1)} ? ${CW.toFixed(1)} : vW.x <= ${CE.toFixed(1)} ? vW.x : vW.x < ${(CE + SH).toFixed(1)} ? ${CE.toFixed(1)} : vW.x - ${SH}.; vec2 oW = vec2(ox, vW.z); `; // the same for the shader of the ground
const gap = x => smooth(0, 4, x < 0 ? min(x - CW + SH, CW - x) : min(x - CE, CE + SH - x));

export const oz = (x, z) => { const g = abs(x) > 37 ? 0 : gap(x); return g ? z + g * (noise(x * .13 + 5, 7.3) - .5) * 6 : z; }; // in the gaps the ways and walls of the old wood do not run on dead straight

// ---- the plan, all in the new measure, [x, z] or [x, z, y]
const LOW = road(2.2, [[-45, -71.5, .5], [-40, -70.5, .2], [-34, -69, -1.5], [-28, -68.5, -2.8], [-20, -68, -3.3], [-12, -66.2, -3.0], [-4, -64.7, -2.0], [3, -65, -1.3], [8, -66.5, -1.7], [14, -69, -2.9], [20, -72, -3.2], [26, -75.3, -2.2], [31, -77.2, -.8], [36, -77.5, .3], [41, -77.4, .5]]);
const WRONG = road(2.4, [[17.5, -71, -3.1], [20, -77, -3.1], [21.5, -84, -2.8], [20.5, -91, -2.9], [23, -97, -3.0], [24.5, -102, -3.0]]), END = { x: 24.5, z: -103, r: 4.5 };
const WEB = road(1.9, [[-71.4, -100.6, 1.0], [-73, -106, .9], [-80, -111, .8], [-87, -118, .9], [-88.6, -127, .8], [-84, -136, .7], [-77, -142, .7], [-68.5, -144, .7]]), NOOK = { x: -89.6, z: -121.6, r: 2.9 };
const RINGWAY = road(2.1, [[68, -145, .7], [74, -150.5, .7], [79, -156, .7], [84, -163, .7], [77.5, -170, .7], [67, -176, .6], [55, -174.5, .5]]);
export const RING3 = { x: 84, z: -163, r: 4.2, out: 8.6 };
const CLUMPS = [ // jungle in the gaps one walks round: a line and how thick it is
  [[[-30, -79], [-30, -90], [-25, -96]], 2.3], [[[-17, -77.5], [-19, -83]], 2.0], [[[-16.5, -98], [-22, -106]], 2.2], [[[-33.5, -103], [-31.5, -110]], 1.9], [[[-29, -45], [-30, -50]], 1.7], [[[-15, -43.5], [-13.6, -47]], 1.6], [[[-28, -133], [-21, -130.5]], 1.9],
  [[[19, -44.5], [26, -47], [27.5, -51.5]], 2.0], [[[32, -60.5], [25.5, -61.5]], 1.9], [[[30, -113.5], [34, -119]], 2.0], [[[17, -132], [23.5, -134.5]], 2.0], [[[30, -88], [30.5, -94]], 1.4],
  [[[-26, -16], [-19, -19]], 2.2], [[[20, -20], [27, -17]], 2.2], [[[-28, -157], [-20, -160]], 2.0], [[[19, -158.5], [27, -160.5]], 2.0], [[[-25, -181], [-18, -182]], 1.8], [[[18, -182], [25, -180]], 1.8]]; // and on the wide ground round the two floors
const DOOR = [[[[-7.6, 15], [-8.4, 8], [-13, 4.6]], 1.7], [[[7.8, 15], [8.8, 8.4], [14, 5.4]], 1.7]]; // where she comes in the wood stands close on both sides
export const CAMPS = [{ x: -18.5, z: -90.5, r: 3.6, kinds: ['stone', 'stone'], want: 'wide1' }, { x: -22, z: -48.5, r: 3.4, kinds: ['stump', 'stump'], want: 'wide2' }, { x: 19, z: -54.5, r: 3.4, kinds: ['masked', 'masked'], want: 'wide3' }, { x: 20.5, z: -121.5, r: 3.8, kinds: ['stag'], want: 'wide4' }, { x: -20, z: -123.6, r: 2.6, kinds: ['moon'], want: 'wide5' }, { x: 30, z: -130, r: 3, kinds: ['stump', 'stump'], want: 'wide6' }, { x: END.x, z: END.z + .6, r: 1.6, kinds: ['hand'], want: 'wide7' }];
export const CHESTS = [{ x: END.x, z: END.z - 2.9 }, { x: NOOK.x - .9, z: NOOK.z - 1 }, { x: RING3.x, z: RING3.z - .6 }];

const line = (P, x, z) => { let d = NONE; for (let i = 0; i < P.length - 1; i++) d = min(d, segD(x, z, P[i], P[i + 1])[0]); return d; }, circ = (c, x, z, r = c.r) => hypot(x - c.x, z - c.z) - r;
// the same place is asked for several times in a row: the last answer is kept
const once = f => { let X, Z, v; return (x, z) => x === X && z === Z ? v : (X = x, Z = z, v = f(x, z)); }, FAR = [NONE, 0], low = once((x, z) => x < -54 || x > 50 || z > -55 || z < -87 ? FAR : roadAt([LOW], x, z)), wrong = once((x, z) => x < 8 || x > 38 || z > -61 || z < -117 ? FAR : roadAt([WRONG], x, z)), lowD = (x, z) => low(x, z)[0], wrongD = (x, z) => { const d = wrong(x, z)[0]; return d === NONE ? d : min(d, circ(END, x, z)); };
const webD = once((x, z) => x > -58 || z > -90 || z < -156 ? NONE : min(roadAt([WEB], x, z)[0], circ(NOOK, x, z))), ringD = once((x, z) => x < 46 || z > -134 || z < -188 ? NONE : min(roadAt([RINGWAY], x, z)[0], circ(RING3, x, z, RING3.out)));
// how far it is to the edge of the nearest secret way, below 0 = in it
export const wayD = (x, z) => { const d = min(lowD(x, z), wrongD(x, z), webD(x, z), ringD(x, z)); return d > 20 ? NONE : d + (noise(x * .6 + 31, z * .6) - .5) * .7; };
// the banks of the lower way are shut, but for its two mouths and the place in the middle where the old trail goes through it
const bank = (x, z) => { const a = lowD(x, z), b = wrongD(x, z); if (a > 9 && b > 9) return -9; return max(min(2.9 - a, x < 4 ? min(x + 39, -.5 - x) : min(x - 9.5, 30 - x)), 2.9 - b) + (noise(x * .5, z * .5 + 21) - .5) * .8; };
const jungle = (x, z, L = CLUMPS) => { let d = -NONE; for (const [P, r] of L) d = max(d, r - line(P, x, z)); return d; };
function solid(d, x, z) { const g = abs(x) > 40 ? 0 : gap(x); if (g) d = max(d, jungle(x, z)) + g * ((noise(x * .23 + 60, z * .23) - .5) * 2.4 + (noise(x * .7 + 14, z * .7) - .5) * .8); if (z > 0 && abs(x) < 20) d = max(d, jungle(x, z, DOOR) + (noise(x * .7 + 8, z * .7) - .5) * .8); return max(d, bank(x, z)); }
// d: what the old wood says for the same place. Below 0: where she may go
export const roomWide = (d, x, z) => min(solid(d, x, z), wayD(x, z)), roomMap = solid;

const dip = (y, d, Y, a = 3.3, b = -.4) => d > a ? y : lerp(y, Y, smooth(a, b, d));
// the ground: y of the old wood, d0 its room, D the room of now
export function heightWide(y, x, z, d0, D) {
  if (abs(x) < 40) { const g = gap(x); if (g) y += g * (fbm(x * .06 + 70, z * .06) - .5) * 2.2; } if (D > 0 && d0 < 0) y += min(D, 3) * .3;
  for (const c of CAMPS.slice(0, 6)) { const d = circ(c, x, z); if (d < 5) y = lerp(y, .7, smooth(5, -2, d) * .8); }
  { const d = webD(x, z); if (d < 4) y = dip(y, d, .85, 4); } { const d = ringD(x, z); if (d < 4) y = dip(y, d, .7, 4); }
  if (lowD(x, z) < 4 || wrongD(x, z) < 4) { const [a, A] = low(x, z), [b, B] = wrong(x, z); y = min(dip(y, a, A), dip(y, b, B), dip(y, circ(END, x, z), -3)); }
  return y;
}
// how dark it is under the roots, 0..1
export const dimAt = (x, z) => { const a = lowD(x, z), b = wrongD(x, z); if (a > 4 && b > 4) return 0; const y = low(x, z)[1]; return smooth(3.2, .5, min(a, b)) * smooth(-.9, -2.6, b < a ? -3 : y) * (b < a ? .55 : 1); };

// ---- old map and new map: the wood of before is strewn again in its own old measure with its own random numbers, so everything in it stands where it stood. This is the map it sees
export function oldMap(ctx) { const { map } = ctx, solids = [], m = { ...map, solids, ground: (x, z) => map.ground(nx(x), z), heightAt: (x, z) => map.heightAt(nx(x), z), sample: (g, x, z) => map.sample(g, nx(x), z), stamp(x, z, r, ...a) { solids.push({ x, z, r }); map.stamp(nx(x), z, r, ...a); map.solids.pop(); } }, c = Object.create(ctx); c.map = m; return c; }
export const webShift = S => S.filter(w => new Set(w.p.map(p => side(p[0]))).size === 1).map(w => ({ ...w, p: w.p.map(p => [nx(p[0]), p[1], p[2]]) }));

// ---- everything is brought to its new place, what stands in a new way goes, and the new ground is planted
export function* widen(ctx, old, { roomD, tint, keep }) {
  const { map, grass, lamps, mobile } = ctx, y = map.ground, g = mulberry(2812), G = mulberry(2813), kits = ctx.rocks, trunks = ctx.trunks, caps = ctx.caps, lights = ctx.lights, tall = ctx.tall;
  const kit = (x, z) => { const k = 'n' + Math.floor(x / 30) + ',' + Math.floor(z / 30); return kits.get(k) || kits.set(k, new Kit()).get(k); }, head = (x, z) => { for (let k = .6; k < 11; k += .7) if (roomD(x, z - k) < -.4) return k * .98 + 1.7; return 99; };
  const clean = (l, f) => { let n = 0; for (const t of l) { t.x = nx(t.x); if (f(t)) l[n++] = t; } l.length = n; }, gone = new Set(), id = t => t.x.toFixed(4) + ',' + t.z.toFixed(4); yield;
  for (const f of ctx.fires) f.x = nx(f.x); clean(trunks, t => { const d = wayD(t.x, t.z), ok = !(d < .7 * t.s + .3 || d < 9 && TREE_H[t.v] * t.s > head(t.x, t.z)); if (!ok) gone.add(id(t)); return ok; }); yield;
  clean(caps, t => { const ok = wayD(t.x, t.z) > .5; if (!ok) gone.add(id(t)); return ok; }); clean(lamps, t => wayD(t.x, t.z) > .5); clean(lights, t => wayD(t.x, t.z) > .5); yield; clean(grass, t => wayD(t.x, t.z) > .2); yield; clean(tall, t => wayD(t.x, t.z) > .6); clean(ctx.patches, () => true); yield;
  for (const o of old) { o.x = nx(o.x); if (!gone.has(id(o)) && wayD(o.x, o.z) > o.r + .1) map.solids.push(o); } yield;
  // ---- worn ground: the lower way, round the ring, and the road that goes on to the south
  { const { path } = map, [X0, Z0, W] = ctx.box, GW = W * 4 + 1, paint = function* (x0, x1, z0, z1, f) { for (let z = z0; z <= z1; z += .25) { yield; for (let x = x0; x <= x1; x += .25) { const v = f(x, z, (noise(x * .5 + 30, z * .5) - .5) * 2.4); if (v > 0) { const i = Math.round((z - Z0) * 4) * GW + Math.round((x - X0) * 4); path[i] = max(path[i], v); } } } };
    yield* paint(-48, 44, -80, -60, (x, z, n) => smooth(-.5, -1.6, lowD(x, z) + n * .5) * .9); yield* paint(14, 30, -109, -70, (x, z, n) => smooth(-.4, -1.6, wrongD(x, z) + n * .5));
    yield* paint(74, 94, -173, -153, (x, z, n) => smooth(1.0, .2, abs(hypot(x - RING3.x, z - RING3.z) - 6.6) + n * .35) * .9); yield* paint(-3, 3, 10, 34, (x, z, n) => smooth(1.9, 1.0, abs(x) + n * .4)); }
  // ---- the great roots over the lower way, and thin ones that hang from them
  const over = function* (R, from, to, step, seed) { let s = 0, j = 0; for (let i = 1; i < R.p.length; i++) { const a = R.p[i - 1], b = R.p[i], l = hypot(b[0] - a[0], b[1] - a[1]); s += l; if (s < step) continue; s = 0; const [x, z, Y] = b, v = R === LOW ? x : -z; if (v < from || v > to || R === LOW && x > -1.5 && x < 10) continue; yield; j++;
    let px = -(b[1] - a[1]) / l, pz = (b[0] - a[0]) / l; if (pz < 0 || !pz && px < 0) { px = -px; pz = -pz; } const w = 5.4 + g() * .8, sl = (g() - .5) * 3.4, h = Y + 4.5 + g() * .9, r = .36 + g() * .24, C = BARK[(j + seed) % 6], q = (k, up, rr, e = 0) => [x + px * w * k + (pz) * sl * k + e, up, z + pz * w * k - px * sl * k, rr], end = k => { const p = q(k, 0, 0); return y(p[0], p[2]) - .7; };
    tube(kit(x, z), [q(1, end(1), r * 1.5), q(.72, max(end(.72) + 1.5, h - 1.5), r * 1.15), q(.2, h, r), q(-.35, h - .1, r * .9, g() - .5), q(-.78, max(end(-.78) + 1.4, h - 1.9), r * .9), q(-1.08, end(-1.08), r * 1.3)], C, { ribs: 3, seg: 6, fine: 3, seed: j + seed, deep: .2 });
    for (let k = 0; k < 2; k++) { const u = (g() - .5) * 1.0, p = q(u, h - .2, .10), n = .9 + g() * 1.2; tube(kit(x, z), [p, [p[0] + .2, p[1] - n * .5, p[2] + .1, .07], [p[0] - .1, p[1] - n, p[2], .01]], C, { ribs: 2, seg: 3, fine: 2, seed: k, deep: .05 }); } } };
  yield* over(LOW, -37, 30, 2.7, 0); yield* over(WRONG, 75, 99, 3.4, 3);
  // ---- its light: few mushrooms on the right way, many on the wrong one
  const near = (x, z, d) => map.solids.some(o => hypot(o.x - x, o.z - z) < o.r + d), cap = (x, z, s, v, solidToo = 1) => { const Y = y(x, z); caps.push({ v, fine: .64, x, y: Y - .05, z, s, sy: .9 + g() * .25, ry: g() * 6.28 }); if (s > .8 && solidToo) map.solids.push({ x, z, r: .27 * s }); lamps.push({ x, y: Y + .75 * s, z, size: 3.8 * s, c: CAP[v][1].map(k => k * .55) }); if (s > 1.2) lights.push({ x, y: Y + 1, z, r: 6.5, k: .8, c: new THREE.Color(CAP[v][2]) }); };
  const along = (R, a, b, step, size, V, off) => { let s = 0, k = 0; for (let i = 1; i < R.p.length; i++) { const p = R.p[i - 1], q = R.p[i], l = hypot(q[0] - p[0], q[1] - p[1]); s += l; const v = R === LOW ? q[0] : -q[1]; if (s < step || v < a || v > b) continue; s = 0; k++; const e = k % 2 ? 1 : -1, d = off + g() * .4; cap(q[0] - (q[1] - p[1]) / l * d * e, q[1] + (q[0] - p[0]) / l * d * e, size + g() * size * .8, V[k % V.length]); } };
  along(LOW, -36, 0, 3.4, .62, [2, 3, 3], 2.0); along(LOW, 9, 32, 4.2, .5, [3, 2], 2.0); along(WRONG, 73, 99, 1.9, .85, [2, 0, 3, 2, 1], 2.15); for (const [a, s, v] of [[-2.2, 1.7, 2], [2.4, 1.4, 1], [1.5, .8, 3], [-1.3, .7, 0]]) cap(END.x + sin(a) * 3.7, END.z + cos(a) * 3.7, s, v); yield;
  cap(-75.6, -108.6, .55, 3); cap(-84.4, -118.4, .9, 3); cap(NOOK.x + 1.2, NOOK.z - 2.4, 1.3, 1); cap(-83.6, -133, .6, 2); cap(72.2, -152.2, .6, 2); cap(76, -168.6, .7, 1);
  // ---- the ring of trees; three of them, in the south, are pieces of their own and draw back (createRing)
  { const R = RING3, V = [1, 0, 6, 4, 2, 5, 2, 4, 6, 0, 1]; V.forEach((v, i) => { const a = .92 + i * (2 * PI - 1.84) / 10, s = .86 + g() * .1, x = R.x + sin(a) * R.r, z = R.z + cos(a) * R.r; trunks.push({ v, fine: .64, c: BARK[(i * 2 + 1) % 6], x, y: y(x, z) - .05, z, s, sy: 1, ry: a + PI }); map.solids.push({ x, z, r: TREE_R[v] * s }); }); ctx.ringLight = { x: R.x, y: 1.6, z: R.z, r: 9, k: 0, c: new THREE.Color('#ffb45a') }; lights.push(ctx.ringLight); }
  yield;
  // ---- trees, by the same rules as before
  const cells = new Map(), key = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5), put = t => { const k = key(t.x, t.z); (cells.get(k) || cells.set(k, []).get(k)).push(t); }, crowded = (x, z, d) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of cells.get(key(x + a * 5, z + b * 5)) || []) if (hypot(t.x - x, t.z - z) < d + t.s * .4) return true; return false; }; for (const t of [...trunks, ...ctx.trees]) put(t);
  const ground = (x, z) => gap(x) > 0 && abs(x) < 37 || wayD(x, z) < 9 || z > 3, tone = (x, z) => { const n = noise(x * .09 + 3, z * .09), k = g(); return k < .22 ? BARK[3] : k < .38 ? BARK[4] : n < .44 ? BARK[1] : n < .60 ? BARK[k < .7 ? 0 : 5] : BARK[k < .62 ? 2 : 1]; };
  const AREAS = [[-36, -9, -212, 9, 210], [11, 37, -212, 9, 210], [-105, -62, -154, -98, 90], [54, 101, -187, -136, 110], [-34, 34, 3, 38, 170]];
  for (const [x0, x1, z0, z1, most] of AREAS) for (let i = 0, n = 0; i < most * 36 && n < most; i++) { if (i % 24 === 23) yield; const x = x0 + g() * (x1 - x0), z = z0 + g() * (z1 - z0), D = roomD(x, z), S = z > 9; let s = .8 + g() * .5; if (D < .75 || D > 13 && !S || !ground(x, z) || abs(x) < (z > 29 ? 0 : 4.2) && z > 8 || keep(x, z)) continue; if (D < TREE_R[0] * s + .1 && D < 1.1) s = .72; if (crowded(x, z, D < 3 ? 1.75 : D < 6 || S ? 2.6 : 3.6) || near(x, z, .9)) continue;
    const h = head(x, z), e = .8, gx = roomD(x - e, z) - roomD(x + e, z), gz = roomD(x, z - e) - roomD(x, z + e), seen = D < 3.2 && gz > .1; let v = g() * TREES | 0; if (seen && g() < .72) v = FACES[g() * 4 | 0]; if (D > 5 && g() < .5) v = 3 + (g() * 4 | 0); for (let k = 0; k < 5 && TREE_H[v] * s > h; k++) v = [2, 0, 1, 1, 1][k]; if (TREE_H[v] * s > h) s = max(.6, h / TREE_H[v]);
    const t = { v, fine: .64, c: tone(x, z), x, y: y(x, z) - .05, z, s, sy: .94 + g() * .14, ry: seen || FACES.includes(v) ? clamp(Math.atan2(gx, gz), -.7, .7) * .7 + (g() - .5) * .5 : g() * 6.28 }; trunks.push(t); put(t); map.solids.push({ x, z, r: TREE_R[v] * s }); n++; }
  yield;
  // ---- rock and mushrooms along the edges
  const ROCK = ['#3763d8', '#2c50b8', '#4a55cc', '#2f7ab8', '#6a4cc4'], open = (x, z) => CAMPS.every(c => circ(c, x, z) > .4) && CHESTS.every(c => hypot(c.x - x, c.z - z) > 1.7); let rid = 9000;
  for (const [x0, x1, z0, z1, most] of AREAS) { for (let i = 0, n = 0; i < most * 14 && n < most * .5; i++) { if (i % 24 === 23) yield; const x = x0 + g() * (x1 - x0), z = z0 + g() * (z1 - z0), D = roomD(x, z), big = D > .45 && D < 3 && noise(x * .12 + 20, z * .12) > .52; if (D > 5 && z < 9 || D < -.9 || !ground(x, z) || !open(x, z) || keep(x, z)) continue; const s = big ? .8 + g() * .9 : .16 + g() * g() * .5; if (near(x, z, big ? s * .55 : s) || D < 0 && map.sample(map.path, x, z) > .3 || z > 2 && abs(x) < 3.4 || big && s * 1.8 > head(x, z)) continue; kit(x, z).rock(x, y(x, z) + s * .15, z, s, big ? 1.1 + g() * .7 : .8, ++rid, ROCK[(noise(x * .08, z * .08 + 5) * 3 | 0) + rid % 3]); if (big || s > .34 && D < .5) map.solids.push({ x, z, r: s * .85 }); n++; }
    for (let i = 0, n = 0; i < most * 40 && n < most * .75; i++) { if (i % 40 === 39) yield; const x = x0 + g() * (x1 - x0), z = z0 + g() * (z1 - z0), D = roomD(x, z), S = z > 9; if (D < -1.5 || D > 5 && !S || wayD(x, z) < .3 || !ground(x, z) || keep(x, z) || noise(x * .15 + 7, z * .15) < (S ? .30 : .45)) continue; let s = g() < .30 ? 1.3 + g() * .9 : .35 + g() * .65; if (D < s * .35) s = min(s, .35 + g() * .4); if (s * 1.6 > head(x, z) || !open(x, z) || map.sample(map.path, x, z) > .3 || abs(x) < 3 && z > 0 || near(x, z, .1 + s * .5) || caps.some(t => hypot(t.x - x, t.z - z) < (t.s + s) * .48)) continue; const k = g(); cap(x, z, s, k < .40 ? 0 : k < .74 ? 1 : k < .87 ? 2 : 3); n++; } }
  yield;
  // ---- grass, short and tall
  for (const [x0, x1, z0, z1] of AREAS) { const M = (x1 - x0) * (z1 - z0) * (mobile ? 5.5 : 10); for (let i = 0; i < M; i++) { if (i % 400 === 399) yield; const x = x0 + G() * (x1 - x0), z = z0 + G() * (z1 - z0), n = noise(x * .16 + 5, z * .16); if (n < .47 + G() * .14) continue; const D = roomD(x, z); if (D > 4 && z < 9 || !(gap(x) > 0 && abs(x) < 37 || wayD(x, z) < 1.5 || z > 19) || lowD(x, z) < 1 || wrongD(x, z) < 1 || map.sample(map.path, x, z) > .25 || keep(x, z)) continue; grass.push({ x, y: y(x, z) - .03, z, w: G(), a: G() * 6.28, h: .3 + n * .5, c: tint(x, z, i, .8 + G() * .5) }); } }
  const patch = ctx.patches; for (let i = 0, n = 0; i < 5000 && n < 20; i++) { if (i % 60 === 59) yield; const e = i % 2, x = (e ? -34 : 13) + g() * 22, z = -30 - g() * 118, D = roomD(x, z), R = 1.5 + g() * .9; if (D < -2.6 || D > .2 || keep(x, z) || lowD(x, z) < 3 + R || wrongD(x, z) < 3 + R || CAMPS.some(c => circ(c, x, z) < R) || patch.some(p => hypot(p.x - x, p.z - z) < 7)) continue; n++; patch.push({ x, z, R });
    for (let j = 0; j < R * R * 20; j++) { const a = G() * 6.283, u = Math.sqrt(G()), X = x + cos(a) * u * R * 1.35, Z = z + sin(a) * u * R; if (near(X, Z, .05)) continue; tall.push({ x: X, y: y(X, Z) - .05, z: Z, w: G(), a: G() * 6.28, h: (1.0 + G() * .7) * (1.08 - .35 * u), c: tint(X, Z, j % 2, .88 + G() * .42) }); } }
  // ---- a thin veil over the way behind the lair, beside the ones that hang there
  ctx.veil = [[-74.6, 5.2, -103.4], [-69.4, 5.6, -103.2], [-69.8, .7, -102.2], [-74.2, .7, -102.4]];
}

// ---- the ring in the game: walk round it three times, always the same way, and it lets her in. Each round the light inside grows
export function createRing(ctx, shapes, add) {
  const R = RING3, parts = [-.52, 0, .52].map((a, i) => { const v = [1, 0, 1][i], x = R.x + sin(a) * R.r, z = R.z + cos(a) * R.r, geo = shapes[v].clone(), c = geo.attributes.color, k = new THREE.Color(BARK[[2, 4, 1][i]]); for (let j = 0; j < c.count; j++) c.setXYZ(j, c.getX(j) * k.r, c.getY(j) * k.g, c.getZ(j) * k.b); const m = add(geo); m.position.set(x, ctx.map.ground(x, z) - .05, z); m.scale.setScalar(.88); m.rotation.y = a; return { m, y: m.position.y, d: i * .5 }; });
  let turn = 0, last = null, goal = 0, t = 0; const pose = () => { for (const p of parts) { const e = smooth(0, 1, t * 2 - p.d); p.m.position.y = p.y - e * 4.6; p.m.visible = e < 1; } }, near = p => hypot(p.x - R.x, p.z - R.z);
  return { get open() { return goal > 0; }, get rounds() { return abs(turn) / (2 * PI); }, let(now) { goal = 1; if (now) { t = 1; pose(); } },
    collide(p) { if (goal) return; const d = near(p); if (d > 5.15 || d < 1e-3) return; p.x = R.x + (p.x - R.x) / d * 5.15; p.z = R.z + (p.z - R.z) / d * 5.15; },
    update(dt, p) { const d = near(p); if (!goal) { if (d > 16) { turn = 0; last = null; } else if (d < 9.6) { const a = Math.atan2(p.x - R.x, p.z - R.z); if (last !== null) { let s = a - last; s -= Math.round(s / (2 * PI)) * 2 * PI; if (abs(s) < 1) turn += s; } last = a; if (abs(turn) >= 6 * PI - .2) goal = 1; } else last = null; }
      if (t < goal) { t = min(1, t + min(dt, .1) / 2.6); pose(); } for (const q of parts) q.m.visible = q.m.visible && d < 60 || !t && d < 60; ctx.ringLight.k = goal ? 1.5 : min(3, abs(turn) / (2 * PI)) * .34; } };
}
