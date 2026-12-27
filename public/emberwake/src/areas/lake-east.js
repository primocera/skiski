// The far side of the Frozen Lake: through a strait in the east bank a second water opens, wider than one can see, with the top of a drowned bell tower standing out of the ice.
// Round it: a wood of frozen firs along the south shore, a pass in the north, a hollow with a frozen fall, and a grotto of ice far out in the east. Shapes first, then what stands there.
import * as THREE from 'three';
import { noise, lerp, clamp, smooth, mulberry, road } from './engine.js';
import { L } from '../world/tex.js';
import { ice } from './peaks-ice.js';
import { things, ST, PALE, WOOD, IRON, FROST } from './winter-kit.js';
const { sin, cos, abs, hypot, max, min, PI, sqrt } = Math;
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
// ---- the ice: three round bays that run into each other, and the strait. Above 0: out on the ice, in metres
const BAYS = [[66, -34, 21], [90, -45, 22], [92, -25, 17.5]];
export const reach = (x, z) => { if (x < 18 || z > 4 || x > 126) return -99; let d = 11 + (noise(x * .13, 77) - .5) * 5 - sqrt((x < 24 ? x - 24 : x > 56 ? x - 56 : 0) ** 2 + (z + 36) * (z + 36)); for (const [X, Z, R] of BAYS) { const u = x - X, v = z - Z; d = smax(d, R - sqrt(u * u + v * v), 7); } return d < -14 ? d : d + (noise(x * .17 + 5, z * .17) - .5) * 5.5 + (noise(x * .6, z * .6 + 8) - .5) * 2.3; };
// ---- the islets out there: x, z, how wide
export const ISLES = [[70, -31, 8.2], [95, -31, 4.6], [84, -54, 5.2], [57, -47, 3.2]];
// ---- what one walks on land: ways [half width, [x, z, height]...] and glades [x, z, radius, height]
const WAYS = [
  [1.7, [[4, 7.6, 1.2], [12, 8.4, 1.3], [20, 10.6, 1.6], [28, 8.6, 1.5], [36, 5.4, 1.2], [47, 7.5, 1.2]]], // out of the arrival shore into the wood
  [1.6, [[47, 7.5, 1.2], [56, 10.4, 1.5], [64, 6.4, 1.3], [74, 8, 1.2]]],
  [1.5, [[47, 7.5, 1.2], [50, 0, .9], [52, -7, .4], [57, -14, .1], [59, -19, .1]]],
  [1.6, [[74, 8, 1.2], [83, 5, .9], [88, -1, .5], [90, -7, .15], [91, -13, .1]]],
  [1.15, [[74, 8, 1.2], [81, 12.6, 1.4], [90, 14, 1.5]]],
  [2.0, [[26, -63, .1], [32, -66, .4], [39, -69, 1.0], [47, -66, 1.3], [54, -59, .5], [60, -50, .1]]], // the pass in the north
  [2.1, [[89, -60, .1], [87, -67, .4], [89, -73, .8], [89, -78, .9]]],
  [1.7, [[106, -46, .1], [112, -46, .2], [118, -48.5, .6], [122, -52, .7]]],
].flatMap(([w, p]) => { const r = road(w, p), o = []; for (let i = 0; i < r.p.length - 1; i += 6) { const q = r.p.slice(i, i + 7), X = q.map(a => a[0]), Z = q.map(a => a[1]); o.push({ w, p: q, bb: [min(...X) - 6, max(...X) + 6, min(...Z) - 6, max(...Z) + 6] }); } return o; });
const GLADES = [[47, 7.5, 5.8, 1.2], [74, 8, 6.6, 1.2], [90, 14, 3.5, 1.5], [89, -78.4, 7.2, .9], [122.6, -53, 5.2, .7], [42.5, -69, 3.8, 1.2]];
// how far from the edge of the nearest way or glade, its height, how far from a way alone
// asked for very often: squares of 4 metres know what is near them
const NONE = [99, 0, 99], SQ = Array.from({ length: 36 * 40 }, (_, n) => { const x = n % 36 * 4 - 4, z = (n / 36 | 0) * 4 - 116, W = WAYS.filter(({ bb }) => x + 4 > bb[0] && x < bb[1] && z + 4 > bb[2] && z < bb[3]), G = GLADES.filter(([X, Z, R]) => hypot(max(abs(X - x - 2) - 2, 0), max(abs(Z - z - 2) - 2, 0)) < R + 6); return W.length || G.length ? [W, G] : null; });
export const land = (x, z) => { const i = Math.floor(x / 4) + 1, sq = i < 0 || i > 35 ? null : SQ[(Math.floor(z / 4) + 29) * 36 + i]; if (!sq) return NONE; let d = 99, y = 0, W = 0, way = 99; const put = (e, h) => { const w = 1 / (max(0, e + .8) + .25) ** 4; y += h * w; W += w; if (e < d) d = e; };
  for (const { w, p, bb } of sq[0]) { if (x < bb[0] || x > bb[1] || z < bb[2] || z > bb[3]) continue; let a = 1e4, h = 0; for (let i = 0; i < p.length - 1; i++) { const A = p[i], B = p[i + 1], X = B[0] - A[0], Z = B[1] - A[1], u = x - A[0], v = z - A[1], t = clamp((u * X + v * Z) / (X * X + Z * Z)), m = u - X * t, n = v - Z * t, q = m * m + n * n; if (q < a) { a = q; h = A[2] + (B[2] - A[2]) * t; } } a = sqrt(a); put(a - w, h); way = min(way, a - w); }
  for (const [X, Z, R, h] of sq[1]) { const q = hypot(x - X, z - Z) - R; if (q < 6) put(q, h); } return [d, W ? y / W : 0, way]; };
// ---- the rock behind the frozen fall: how high it stands over the ground there
export const FALL = { x: 89, z: -86.2, w: 15, h: 8.6 };
export const cliff = (x, z) => { const o = abs(x - FALL.x); if (o > 24 || z > -80) return 0; const back = 3.2 * smooth(6, 17, o); return FALL.h * smooth(-85 + back, -87.6 + back, z + (noise(x * .5, 6) - .5) * 1.4) * smooth(23, 14, o) * (.8 + .4 * noise(x * .22 + 3, 9)); };
export const chests = [{ x: 93.4, z: -80.6 }, { x: 124.6, z: -54.4 }];
export const camps = [[60, -28, 'ogre'], [91, -47, 'ogre*'], [102, -36, 'ogre'], [92, -18, 'ogre'], [68, -46, 'ogre'], [73, 6.5, 'ogre'], [88, -73, 'ogre*']].map(([x, z, k]) => ({ x, z, r: 3.4, kinds: [k] }));
export const areaAt = (x, z) => x > 78 && z < -66 ? { id: 'lakefall', name: 'The Silent Fall' } : x > 46 && z < -6 ? { id: 'lakebell', name: 'The Bell Water' } : null;
// ---- things
const TOWER = { x: 85, z: -39.5, a: .32 };
export function* build(ctx, { roomD, shore }) {
  const r = mulberry(404), { kit, map, trees, fires, lamps, y, solid, rock, lantern, cold, wall, arch, spires, fir, ridge, frozenFall, tone } = things(ctx, r, roomD);
  yield;
  // ---- the strait: two great arches of ice, one on either side of the open way, and splinters under the banks
  arch(38.5, -47.4, .25, 4.2, 5.2, .72, 3); arch(41, -24.6, -.3, 3.6, 4.4, .62, 8);
  yield; for (const [x, z, h, w] of [[33, -45, 2.6, .6], [45.5, -46, 2.2, .55], [35, -26, 1.8, .5], [76, -22, 2.0, .5], [107, -33, 2.8, .7], [73, -52, 2.4, .6], [97, -61, 2.6, .65], [106, -22, 2.4, .6], [50, -24, 1.7, .45], [62, -40, 1.5, .42]]) spires(x, z, h, w);
  yield; ridge(48, -39, 55, -34.5, 9, .8); ridge(98, -52, 104, -41.5, 11, .9); ridge(76.5, -15.5, 82, -20, 8, .75); ridge(74, -61, 78.5, -58, 6, .8);
  yield;
  // ---- the top of the bell tower, all that is left over the ice, and the ridge of the church beside it
  { const { x, z, a } = TOWER, k = kit(z, x), H = 3.5; k.at(x, 0, z, a, .05, -.07).box(0, -1, 0, 3.1, 2.1, 3.1, ST, L.brick, { fix: 1, shade: .35 }).box(0, 1.1, 0, 3.5, .22, 3.5, PALE, L.soft); for (const u of [-1, 1]) for (const v of [-1, 1]) k.box(u * 1.22, 1.32, v * 1.22, .62, H - 1.3, .62, ST, L.brick, { fix: 1 }); k.box(0, H, 0, 3.6, .3, 3.6, PALE, L.soft);
    { const g = new THREE.ConeGeometry(.7072, 1, 4); g.rotateY(PI / 4); g.scale(3.7, 3.9, 3.7); g.translate(0, H + .3 + 1.95, 0); k.add(g, '#4d5f78', L.shingle, { shade: .2 }); } k.rod([-1.3, H - .25, 0], [1.3, H - .25, 0], .09, WOOD, L.bark).cyl(0, 1.75, 0, .72, .40, .95, '#8c7a4e', L.metal, 12).cyl(0, 2.68, 0, .40, .16, .30, '#8c7a4e', L.metal, 12).cyl(0, 1.66, 0, .78, .74, .12, '#a8925c', L.metal, 12).rod([0, 4.1, 0], [0, 8.6, 0], .04, IRON, L.metal); for (let i = 0; i < 12; i++) { const s = i >> 2, u = -1.5 + (i & 3) * 1.0, [X, Z] = [[u, 1.78], [1.78, u], [-1.78, u]][s]; ice.hang(k, X, H + .02, Z, .4 + r() * .9, i); } k.end(); map.stamp(x, z, 2.05); cold(x, z, 2.4, 7); lamps.push({ x, y: 2.2, z: z + .4, size: 3, c: [.10, .20, .22] });
    for (let i = 0; i < 11; i++) { const t = i * .571 + .2, d = 2.7 + r() * .7, X = x + sin(t) * d, Z = z + cos(t) * d, q = .5 + r() * .4; kit(Z, X).at(X, -.1, Z, t, -.5 - r() * .3, 0).box(0, -.12, 0, q * 1.7, .24, q * 1.3, tone[i & 3], L.soft, { shade: .3, e: .06 }).end(); solid(X, Z, q * .7); } }
  { const x = 74.5, z = -43.5, k = kit(z, x), g = new THREE.BufferGeometry(), P = [[-4, 0, 1.5], [4, -.5, 1.5], [4, .8, 0], [-4, 1.5, 0], [-4, 0, -1.5], [4, -.5, -1.5]]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 4, 0, 3, 1, 5, 2].flatMap(i => P[i]), 3)); g.computeVertexNormals(); k.at(x, -.12, z, .35).add(g, '#4d5f78', L.shingle, { shade: .1 }).end(); for (let i = -4; i < 5; i++) map.stamp(x + cos(.35) * i * .9, z - sin(.35) * i * .9, .95); }
  yield;
  // ---- the chapel on the great islet: three walls, stumps of columns, a window that still stands. Open to the south
  { const [X, Z] = ISLES[0], g = y(X, Z), z = Z - 3.9; wall(X - 2.85, z, 3.4, 0, u => 2.2 + u * 2.2); wall(X + 2.85, z, 3.4, 0, u => 4.2 - u * 1.1); wall(X - 4.6, Z - 1.2, 5.6, PI / 2, u => .5 + 2.2 * u * u); wall(X + 4.6, Z - 2.2, 3.6, PI / 2, u => .5 + 2.7 * u);
    const k = kit(z, X); k.box(X, g - .2, z, 2.4, 1.1, .6, ST, L.brick, { fix: 1 }); for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * PI; k.at(X + cos(a) * 1.35, g + 2.75 + sin(a) * 1.75, z, 0, 0, a - PI / 2).box(0, -.28, 0, .72, .56, .66, i % 2 ? PALE : ST, L.brick, { fix: 1 }).end(); } k.box(X, g + .9, z, .16, 3.4, .16, PALE, L.soft).box(X, g + 2.5, z, 2.4, .14, .14, PALE, L.soft); map.stamp(X, z, .8); for (let i = 0; i < 5; i++) ice.hang(k, X - .9 + i * .45, g + 4.05 - abs(i - 2) * .25, z + .3, .4 + r() * .6, i);
    for (const [u, v, h] of [[-2.7, -1.6, 2.4], [2.7, -1.6, 1.3], [-2.7, 1.2, .8], [2.7, 1.2, 2.1]]) { const x = X + u, w = Z + v, q = kit(w, x), G = y(x, w); q.box(x, G - .2, w, .95, .4, .95, PALE, L.soft).cyl(x, G + .2, w, .36, .33, h, ST, L.brick, 10); if (h > 2) q.box(x, G + .2 + h, w, .85, .22, .85, PALE, L.soft); map.stamp(x, w, .48); }
    for (let i = 0; i < 22; i++) { const u = (i % 6 - 2.5) * 1.12, v = (i / 6 | 0) * 1.15 - 2.3; if ((i * 7) % 9 === 2) continue; kit(Z + v, X + u).at(X + u, y(X + u, Z + v) - .10, Z + v, (r() - .5) * .08).box(0, 0, 0, 1.0, .15, 1.0, i % 3 ? ST : PALE, L.flag).end(); } lantern(X + 1.7, Z - 2.7, -1); for (const [a, b, s] of [[-6.6, -2, .9], [6.4, -4, 1.05], [-5.8, -5, 1.1], [6.9, 1.2, .7]]) fir(X + a, Z + b, s, 1); }
  yield;
  // ---- the other islets: firs, stones, a lantern
  for (const [x, z, s] of [[93.4, -33, .95], [96.6, -33.4, .8], [97.4, -30.4, .6], [82, -56.4, 1.05], [85.4, -57.4, .9], [87.2, -54.6, .7], [57.4, -48.6, .75]]) fir(x, z, s, 1); lantern(94.2, -29.6); lantern(83.2, -52.2, -1); { const [X, Z, R] = ISLES[2]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .5; rock(X + sin(a) * R * .86, Z + cos(a) * R * .86, .3 + r() * .45, i + 40, 1); } wall(X + 1.2, Z - .6, 2.8, .4, u => 1.4 - u); }
  yield;
  // ---- the wood on the south shore: lanterns along the way, a round of old stones in the first glade, a fallen fir in the second
  for (const [x, z, s] of [[11.4, 6, 1], [24.2, 12.6, -1], [37.8, 3.2, -1], [52.4, 1.4, -1], [60.2, 11.4, -1], [79.6, 4.4, -1], [90.6, 11.4, 1], [92.4, -4.6, -1]]) lantern(x, z, s);
  { const [X, Z] = GLADES[0]; for (let i = 0; i < 9; i++) { if (i === 2 || i === 7) continue; const a = i / 9 * 2 * PI + 2.5, x = X + sin(a) * 4.5, z = Z + cos(a) * 4.5, h = cos(a) > .3 ? .7 + r() * .4 : 1.7 + r() * 1.5; if (land(x, z)[2] < .5) continue; kit(z, x).at(x, y(x, z) - .4, z, a, (r() - .5) * .22, (r() - .5) * .22).box(0, 0, 0, .95, h + .4, .52, i % 2 ? ST : PALE, L.rock, { shade: .4 }).end(); map.stamp(x, z, .5); } const k = kit(Z, X); k.cyl(X, y(X, Z) - .3, Z, 1.25, 1.2, .42, PALE, L.flag, 14); spires(X, Z - .1, 1.9, .34); cold(X, Z, 1.2, 5); }
  yield;
  { const [X, Z] = GLADES[1], g = y(X - 2, Z - 3.6); const k = kit(Z - 3, X); k.rod([X - 5.2, g + .18, Z - 3.1], [X + 1.4, g + .5, Z - 4.4], .27, '#4b3a30', L.bark); for (let i = 0; i < 8; i++) { const t = .2 + i * .1, x = lerp(X - 5.2, X + 1.4, t), z = lerp(Z - 3.1, Z - 4.4, t); k.rod([x, g + .3, z], [x + .4, g + .7 + r() * .6, z + (i % 2 ? .7 : -.7)], .05, '#4b3a30', L.bark); } for (let i = 0; i < 9; i++) map.stamp(lerp(X - 5.2, X + 1.4, i / 8), lerp(Z - 3.1, Z - 4.4, i / 8), .36); for (const [a, b, s] of [[3.6, -3.6, .42], [4.6, 1.8, .36], [-4.4, 2.6, .5]]) { const x = X + a, z = Z + b, G = y(x, z); kit(z, x).cyl(x, G - .1, z, s * 1.15, s, .55, '#4b3a30', L.bark, 9).cyl(x, G + .45, z, s * 1.04, s, .08, '#c9d8ea', L.soft, 9); map.stamp(x, z, s); } }
  { const [X, Z] = GLADES[2]; for (let i = 0; i < 8; i++) { const a = i * .785 + .4, x = X + sin(a) * 4.5, z = Z + cos(a) * 4.5; if (land(x, z)[2] < .8 || cos(a) > .5) continue; fir(x, z, .7 + r() * .5, 1); } spires(X + .4, Z - 1.6, 2.4, .4); cold(X, Z - 1.6, 1.4, 6); }
  yield;
  // ---- the pass in the north: an arch over the way, a broken watch wall
  arch(39, -69, PI / 2 - .3, 3.7, 4.6, .66, 12); wall(45.6, -71.6, 5.2, .1, u => 2.6 - 1.7 * u); wall(48.4, -69.4, 2.4, PI / 2, u => 1.0 + .6 * u); lantern(43.8, -70.8); lantern(33, -63.6); for (const [x, z, s] of [[41, -72.6, 1.1], [50, -70.6, 1.0]]) fir(x, z, s, 1);
  yield;
  // ---- the frozen fall: columns of ice before the rock, thick ones and thin ones, standing in a frozen pool
  { const { x: X } = FALL; frozenFall(X, FALL.z, 12.6);
    for (const [o, h, s] of [[-3, 3, 10], [2.5, 4.4, 12], [0, 1.4, 9]]) cold(X + o, FALL.z + 3.4, h, s, 1.2); for (const [x, z, h, w] of [[82.6, -80.8, 2.4, .5], [95.6, -77.4, 1.9, .45]]) spires(x, z, h, w); lantern(84.8, -73.6, 1); }
  yield;
  // ---- the grotto in the far east: ribs of ice over the way in, then a ring of tall splinters with a cold light between them
  arch(114.2, -46.6, PI / 2 + .15, 3.1, 4.2, .55, 21); arch(117.8, -48.2, PI / 2 - .45, 3.0, 4.6, .6, 22);
  { const [X, Z, R] = GLADES[4]; for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI, x = X + sin(a) * (R + .9 + (i % 2) * .7), z = Z + cos(a) * (R + .9 + (i % 2) * .7); if (land(x, z)[2] < 1 || cos(a) > .55) continue; const h = 2.4 + 3.4 * max(0, -cos(a)) + r() * 1.4; ice.spire(kit(z, x), x, y(x, z) - 1.2, z, h + 1.2, .55 + r() * .3, i + 120, r); } cold(X, Z - 2, 2, 12, 1.2); cold(X - 3, Z, 1.4, 7); lantern(X - 2.6, Z - 3.4, 1); spires(X + 3.2, Z + .8, 1.6, .36); }
  yield;
  // ---- all round: stones, splinters and firs along the banks, so that one sees where the way ends
  for (let i = 0, n = 0; i < 9000 && n < 190; i++) { if (i % 40 === 39) yield; const x = 9 + r() * 125, z = 22 - r() * 110, d = roomD(x, z); if (d < .35 || d > 2.4 || x < 34 && z < -2 && reach(x, z) < -8 && land(x, z)[0] > 4) continue; n++; const s = .25 + r() * r() * .95, e = shore(x, z); if (r() < .24 && z < 0 && e > -6) ice.spire(kit(z, x), x, y(x, z) - .4, z, 1.2 + r() * 2.4, .3 + r() * .3, i, r); else rock(x, z, s, i); }
  yield;
  const cells = new Map(), near = (x, z, m) => { const a = Math.floor(x / 3), b = Math.floor(z / 3); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of cells.get((a + i) + ',' + (b + j)) || []) if (hypot(t.x - x, t.z - z) < m) return true; return false; }, keep = t => { const k = Math.floor(t.x / 3) + ',' + Math.floor(t.z / 3); (cells.get(k) || cells.set(k, []).get(k)).push(t); }; for (const t of trees) keep(t);
  for (let i = 0, n = 0; i < 26000 && n < 430; i++) { if (i % 40 === 39) yield; const x = 9 + r() * 124, z = 31 - r() * 120, wood = z > -6, d = roomD(x, z); if (d < 1 || (wood ? x > 110 : d > 8) || x < 34 && z < -2 && reach(x, z) < -8 && land(x, z)[0] > 5 || abs(x - FALL.x) < 9 && z < -82) continue; const s = wood ? .75 + r() * .6 : .7 + r() * .8, m = 1.5 + r() * 1.2; if (roomD(x, z - 2.2) < .2 || roomD(x, z - 4.4) < .2 && r() < .8 || y(x, z) < .3 || near(x, z, m)) continue; n++; const t = { k: 'pine', x, z, s, sy: 1.05, ry: r() * 6, tone: r(), lean: [.05, 0], ...(r() < .45 ? { tint: FROST[r() * 4 | 0] } : {}) }; trees.push(t); keep(t); }
}
// ---- the town goes on under the new ice: a street from the strait to the far bay
export function town(house, open, q) { const way = x => -38 + sin(x * .11) * 5; for (let x = 45; x < 108; x += 5.2) for (const s of [-1, 1]) for (const n of [0, 1, 2]) { const w = 2.4 + q() * 1.1, d = 2.8 + q() * 1.6, Z = way(x) + s * (3.4 + n * 5.4 + q() * 1.2), X = x + (q() - .5) * 1.6; if (!open(X, Z) || hypot(X - TOWER.x, Z - TOWER.z) < 4.5 || q() < .14 + n * .1) continue; house(X, Z, w, d, 3.6 + q() * 4.2, (q() < .5 ? 0 : PI / 2) + (q() - .5) * .3, q() < .22); } }
export { TOWER };
