// The Frozen Peaks to both sides: from the ridge an arm of snow runs far out to the east, to an old watch over the clouds; a saddle leads from it up onto the Blue Glacier, and the glacier back to the climb.
// In the west the first shelf goes on to a quiet snowfield, and a slope leads from there up to the frozen beacon. Shapes first (peaks.js makes the mountain out of them), then what stands there.
import { noise, lerp, clamp, smooth, mulberry, road } from './engine.js';
import { L } from '../world/tex.js';
import { ice } from './peaks-ice.js';
import { things, ST, PALE, WOOD, IRON } from './winter-kit.js';
const { sin, cos, abs, hypot, max, PI } = Math;
export const WAYS = [
  [1.8, [[-1, 11.2, 0], [4, 12.6, .1], [10, 11.4, .2], [17, 8, .5], [24, 5.6, .8], [32, 4.2, 1], [39, 3.4, 1.1]]],
  [1.7, [[39, 3, 1.1], [47, 4.8, 1], [55, 6.4, .8], [63, 5, .6], [70, 3.6, .6]]],
  [1.5, [[41, 1, 1.1], [46, -6, 1.5], [49, -13, 2.1], [48, -20, 3], [45, -27, 4], [44, -33, 4.5]]], // the saddle
  [2.4, [[58, -41, 5], [66, -38, 5.1], [72, -36.5, 5.3], [80, -39, 5.6], [86, -42, 5.8]]],
  [1.5, [[11, -55.5, 11.4], [18, -55.6, 11.3], [25, -54.4, 10.6], [33, -52.2, 9.2], [41.5, -49.8, 7.2], [47.6, -47, 5.6], [51, -42.6, 4.9]]], // from the glacier to the shelf half way up
  [1.6, [[-9, -38, 4.2], [-14.6, -41.2, 4.4], [-21, -42.2, 4.7], [-29, -41, 5], [-37, -41, 5.2]]],
  [1.4, [[-44, -43, 5.4], [-47.6, -49.5, 7.2], [-43, -56, 10.8], [-35, -59.6, 14.2], [-26.5, -61.6, 16.9], [-19, -63.2, 18.3], [-13, -62.8, 18.6]]], // up to the beacon
  [1.5, [[-37, -41, 5.2], [-45, -38, 5], [-52, -36, 4.8]]],
].map(([w, p]) => { const r = road(w, p); r.bb = [r.bb[0] - 8, r.bb[1] + 8, r.bb[2] - 8, r.bb[3] + 8]; return r; });
export const FLATS = [[39, 3.4, 6.6, 1.1], [70, 3.6, 6.4, .6], [44, -36, 9.5, 4.5], [58, -41, 10.5, 5], [72, -36.5, 8.5, 5.3], [86.4, -42, 6.8, 5.8], [-37.5, -41.5, 8.6, 5.2], [-53, -35.4, 6.6, 4.8]];
export const FALL = { x: 60, z: -51.6 };
export const lift = (x, z) => 5.2 * smooth(12, 6, abs(x - FALL.x)) * smooth(-44, -50, z); // the wall behind the frozen fall is higher
export const chests = [{ x: 89.6, z: -44.6 }, { x: -55.6, z: -37.6 }];
export const camps = [[40, 2.6, 1], [46, -35, 1], [62, -40, 2], [84, -41, 2], [-37, -41, 2], [-52, -35, 1]].map(([x, z, n]) => ({ x, z, r: 3.4, kinds: Array(n).fill('rimehorn') }));
export const areaAt = (x, z) => x > 30 && z < -24 && z > -56 ? { id: 'glacier', name: 'The Blue Glacier' } : x < -24 && z < -24 && z > -56 ? { id: 'quiet', name: 'The Quiet Snowfield' } : null;
export function* build(ctx, { roomD, near }) {
  const r = mulberry(808), { kit, map, fires, y, solid, rock, lantern, cold, wall, arch, spires, fir, ridge, frozenFall, tone } = things(ctx, r, roomD, -99);
  const torch = (x, z) => { const g = y(x, z), k = kit(z, x); k.rod([x, g - .4, z], [x, g + 1.9, z], .07, WOOD, L.bark).cyl(x, g + 1.75, z, .1, .22, .3, IRON, L.metal, 7); fires.push({ x, y: g + 2.05, z, size: 1.0, r: 9, k: .72 }); solid(x, z, .2); };
  yield;
  // ---- the arm to the east: torches along the edge, firs that hold on, stones
  for (const [x, z] of [[6.4, 10.4], [20.8, 8.6], [31, 6.6], [51.4, 7.2], [44.2, -8.4], [46.6, -18.6]]) torch(x, z);
  for (const [x, z, s] of [[13, 12.8, .8], [27, 2.8, .95], [35, -1.6, 1.05], [38, -2.6, .85], [44.4, 6.6, .8], [59, 8.4, .85], [51.8, -11, .8]]) fir(x, z, s, r() < .6); for (const [x, z, h, w] of [[34, 7.8, 1.7, .4], [58.4, 3.2, 1.6, .38], [51, -17.4, 2.2, .5], [43, -24, 2.6, .55]]) spires(x, z, h, w); arch(47.4, -22, .1, 3.1, 4.0, .56, 5); for (const [x, z, q] of [[42.6, .2, .7], [35.2, 6, .5], [40.4, -36.6, .55], [59.4, -36, .8], [70.6, -40.6, .6], [84, -45.8, .6], [-34, -45.4, .7], [-50.6, -32.6, .5]]) { ice.block(kit(z, x), x, y(x, z), z, q, r); solid(x, z, q * .95); }
  yield;
  // ---- the old watch at its end: half a round of wall towards the clouds, a hearth that went out long ago
  { const [X, Z] = FLATS[1]; for (let i = 0; i < 9; i++) { const a = -1.75 + i * .4375, R = 4.6; if (i === 0) continue; wall(X + sin(a) * R, Z - cos(a) * R, 2.05, -a, u => 1.0 + 2.2 * max(0, cos(a * .9 + .5)) + u * .3); } const g = y(X, Z), k = kit(Z, X); k.cyl(X, g - .25, Z, 1.15, 1.1, .4, PALE, L.flag, 12); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; k.rock(X + cos(a) * .72, g + .2, Z + sin(a) * .7, .2, .85, i + 2, ST); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; k.rod([X + cos(a) * .5, g + .18, Z + sin(a) * .5], [X - cos(a) * .1, g + .5, Z - sin(a) * .1], .07, '#3a2f2a', L.bark); } map.stamp(X, Z, .95);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 1.6 + (i % 13) * .22, x = X + sin(a) * d, z = Z + cos(a) * d; kit(z, x).at(x, y(x, z) - .11, z, a).box(0, 0, 0, .9, .16, .8, i % 3 ? ST : PALE, L.flag).end(); } lantern(X + 2.4, Z - 2.7, -1); fir(X - 4.4, Z + 3.4, .7, 1); }
  yield;
  // ---- the glacier: slabs pushed up into ridges, splinters, arches at the wall, and the frozen fall in the middle of it
  frozenFall(FALL.x, FALL.z, 9.6); for (const [o, h, s] of [[-2.5, 3, 9], [2, 4.6, 11], [0, 1.4, 8]]) cold(FALL.x + o, FALL.z + 3.2, h, s, 1.2); yield;
  ridge(38.6, -40.4, 43.6, -43.2, 7, .8); ridge(54, -47.6, 55.4, -43.8, 5, .7); ridge(64.6, -33.8, 69.6, -31.6, 7, .75); ridge(76.6, -42.4, 73.4, -43.8, 5, .7); yield;
  for (const [x, z, h, w] of [[36.4, -37, 3.2, .7], [51.4, -33.4, 1.9, .45], [67.2, -45, 3.0, .65], [79.4, -33.6, 2.3, .55], [53, -49.4, 3.4, .7], [55.6, -36.4, 1.3, .36], [40.6, -29.4, 1.8, .42]]) spires(x, z, h, w); arch(73.6, -43.4, .15, 3.4, 4.6, .62, 17); arch(80, -39.2, PI / 2 - .2, 3.3, 4.3, .58, 23); yield;
  for (const [x, z, s] of [[38, -43.4, 1.05], [48, -29.4, .8], [66, -48.6, 1.0], [78.4, -42.8, .95], [36.4, -32, .9], [82, -47, 1.0], [70, -44.2, .8]]) fir(x, z, s, 1); for (const [x, z, s] of [[42, -30.4, 1], [62, -34.2, 1], [47, -43.8, -1], [77, -36, -1]]) lantern(x, z, s);
  // the end of it: a round of tall splinters with a cold light in them
  { const [X, Z, R] = FLATS[5]; for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI, d = R + .8 + (i % 2) * .8, x = X + sin(a) * d, z = Z + cos(a) * d; if (cos(a) > .35 || roomD(x, z) < .35) continue; const g = y(x, z); ice.spire(kit(z, x), x, g - 1.4, z, 3.6 + 3.2 * max(0, -cos(a)) + r() * 1.4, .6 + r() * .3, i + 140, r); } cold(X, Z - 3, 2, 12, 1.2); cold(X + 3, Z, 1.4, 7); lantern(X - .6, Z - 4.6, 1); }
  yield;
  // ---- the way half up: torches on the side of the wall
  for (const [x, z] of [[20.6, -57], [30, -55], [38.4, -52.6], [-18, -43.8], [-27.4, -43], [-48.8, -51.6], [-39.4, -59.6], [-28, -63]]) torch(x, z);
  // ---- the quiet snowfield in the west: a round of stones, firs, and the wall of a hut
  { const [X, Z] = FLATS[6]; for (let i = 0; i < 9; i++) { if (i === 3 || i === 6) continue; const a = i / 9 * 2 * PI + .2, x = X + sin(a) * 5.6, z = Z + cos(a) * 5.6, h = cos(a) > .3 ? .6 + r() * .4 : 1.7 + r() * 1.6; if (WAYS.some(w => w.p.some(p => hypot(p[0] - x, p[1] - z) < 1.8))) continue; kit(z, x).at(x, y(x, z) - .4, z, a, (r() - .5) * .22, (r() - .5) * .22).box(0, 0, 0, .95, h + .4, .52, i % 2 ? ST : PALE, L.rock, { shade: .4 }).end(); map.stamp(x, z, .5); } const k = kit(Z, X); k.cyl(X, y(X, Z) - .3, Z, 1.25, 1.2, .42, PALE, L.flag, 14); spires(X, Z - .1, 1.8, .32); cold(X, Z, 1.2, 6); }
  { const [X, Z] = FLATS[7]; wall(X - 1.4, Z - 3.8, 4.6, 0, u => 1.6 + u * 1.2); wall(X - 3.7, Z - 2.2, 3.2, PI / 2, u => .5 + 1.5 * u); lantern(X + 1.6, Z - 3.4, 1); for (const [a, b, s] of [[3.4, -5.4, 1.0], [-5.6, .6, .95], [-4.8, 3.6, .7], [4.8, 3, .65]]) fir(X + a, Z + b, s, 1); }
  for (const [x, z, s] of [[-30, -46.6, 1.1], [-43.8, -47.4, 1.0], [-45.6, -33.6, .8], [-24, -44.6, 1.0], [-33, -49, .95], [-50.6, -47, .9], [-31.4, -63, .9], [-22, -65.2, 1.0]]) fir(x, z, s, r() < .7); for (const [x, z, h, w] of [[-31.6, -37.4, 1.7, .42], [-47, -42, 2.0, .45], [-20.6, -45.6, 2.6, .6]]) spires(x, z, h, w);
  yield;
  // ---- splinters along the walls and stones along the edges
  const low = (x, z, q) => Math.min(y(x + q, z), y(x - q, z), y(x, z + q), y(x, z - q), y(x, z)), old = (x, z) => x > -19 && x < 21;
  for (let i = 0, n = 0; i < 5000 && n < 150; i++) { if (i % 30 === 29) yield; const x = -62 + r() * 158, z = -23 - r() * 46, d = roomD(x, z); if (d < .5 || d > 4.2 || old(x, z) || abs(x - FALL.x) < 6 && z < -48 || roomD(x, z - 2.2) < -.1 || y(x, z) < near(x, z)[1] + .2 || y(x, z) - low(x, z, .6) > 2.2) continue; n++; const h = 1.4 + r() * r() * 5, w = .28 + r() * .42, e = Math.min(y(x, z) - low(x, z, w * 1.5) + .3, 7); ice.spire(kit(z, x), x, y(x, z) - e, z, h + e, w * (1 + e * .07), i, r); }
  yield;
  for (let i = 0, n = 0; i < 5000 && n < 190; i++) { if (i % 30 === 29) yield; const x = -62 + r() * 158, z = 14 - r() * 82, d = roomD(x, z), s = .25 + r() * r() * 1.0; if (d < .2 || d > 2.2 || old(x, z) || y(x, z) - low(x, z, s) > s * .8) continue; n++; rock(x, z, s, i); }
}
