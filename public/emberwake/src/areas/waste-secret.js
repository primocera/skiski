// What nobody shows her on the Storm Plain: the ridge behind the rocks in the east where the lightning falls, the big rock in the west that is hollow, and a stand of grass higher than she is.
import { hidden } from './hidden.js'; import { road, segD } from './engine.js';
import { Kit, noise, mulberry, smooth, L } from './wood-kit.js';
import { lid, knight, blade, storm } from './secret-kit.js';
const { min, max, hypot, sin, cos, sqrt } = Math;
const RIDGE = [[63.4, -31, 3.1], [67, -35, 3.7], [70.6, -40.5, 4.9], [73.2, -48, 6.1], [75, -57, 7], [75.4, -68, 7.4], [74.8, -80, 7.2], [72.8, -91, 6.4], [69.4, -100.5, 5.6], [64.6, -106.4, 5.2]], NOOK = [78.9, -69.4, 2.4, 7.4];
const HOLE = [-39.4, -65.6, 3.3, 3.5], STAND = [21, -101, 7.4];
const S = hidden([{ ways: [[2.1, RIDGE]], glades: [NOOK] }, { ways: [[1, [[-39.4, -65.6, 3.5], [-38.8, -70, 3.6], [-38, -74, 3.85], [-37.8, -78, 3.85]]]], glades: [HOLE] }]), LINE = road(1, RIDGE).p;
export const d = S.d;
// a ridge, not a gorge: the broken rock on both sides of it is gone, in the east it falls away
export function ground(x, z, old, room) { if (x > 61 && room > 0) { const e = S.d(x, z); if (e > 0 && e < 22) { const east = LINE.some((p, i) => i && (z - LINE[i - 1][1]) * (z - p[1]) <= 0 && x > p[0] + 1); old = min(old, (east ? 2 : 4.6) + 7 * smooth(9, 22, e) + noise(x * .5, z * .5) * 1.2); } } return S.ground(x, z, old, room); }
export const skip = (x, z, was, now, m = .4) => S.d(x, z) < m || was - now > .7, roof = (x, z) => x > -52 && x < -27 && z > -76 && z < -53, inside = p => hypot(p.x - HOLE[0], p.z - HOLE[1]) < HOLE[2] + .4 || p.z < -66 && p.z > -73.4 && Math.abs(p.x + 38.7) < 1.7;
export const chests = [{ x: 80, z: -70.4, secret: 1 }, { x: -40.6, z: -67.2, secret: 1 }, { x: 22.3, z: -102.2, secret: 1 }];
export function* build(ctx, { was, kit, top, camps }) { // was: the ground before, kit: the stones of the land, top: what lies over the hollow rock
  const { map, grass } = ctx, y = map.ground, q = mulberry(9041); let id = 700; yield;
  lid(top, was, y, [-52, -27, -76, -53], '#8f8d7e');
  // the ridge: burnt stones where one goes up and comes down, and all along its edge
  const burnt = (x, z, s) => { kit(x, z).rock(x, y(x, z) + s * .1, z, s, .9, ++id, ['#3a3734', '#4a4540', '#55504a'][id % 3]); if (s > .32) map.solids.push({ x, z, r: s * .8 }); };
  for (const [x, z, s] of [[60.6, -29, .45], [61.4, -34.6, .7], [66, -31, .6], [62.4, -109.6, .7], [66.8, -104.6, .5], [61.6, -104, .4]]) burnt(x, z, s);
  for (let i = 0; i < LINE.length; i += 3) { yield; const a = LINE[max(0, i - 1)], b = LINE[min(LINE.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (const e of [-1, 1]) { const o = 2.5 + q() * .9, X = LINE[i][0] + nx * e * o, Z = LINE[i][1] + nz * e * o; if (S.d(X, Z) > .25 && q() < .7) burnt(X, Z, .3 + q() * .5); } }
  knight(ctx, kit(79.6, -67.8), 79.8, -67.9, 2.6, .62, { sd: 4, cape: 2 });
  yield; // the hollow rock: a few steps, and stubs of candles beside what is kept there
  for (const [x, z] of [[-37.7, -78.6], [-37.9, -76.6], [-38.2, -74.8]]) kit(x, z).at(x, y(x, z) - .05, z, q()).box(0, 0, 0, 1.1, .12, .8, '#9fa79f', L.stone).end();
  for (const [x, z, h] of [[-41.7, -66.4, .3], [-41.4, -65.6, .2], [-38.9, -67.9, .26], [-37.4, -64.2, .16]]) { const k = kit(x, z); k.cyl(x, y(x, z) - .02, z, .06, .05, h, '#cbbfa6', L.soft, 6).cyl(x, y(x, z) + h - .02, z, .03, .005, .12, '#ffca7a', L.soft, 5, { e: 2.6, shade: 0 }); } blade(ctx, kit(-37.6, -66.8), -37.3, -66.9, -.5, { sd: 8 });
  yield; // the high grass, and in its middle a sword and whose it was
  const [X, Z, R] = STAND, C = [[104, 126, 92], [128, 144, 100], [88, 110, 84], [150, 152, 108]]; for (let i = 0; i < 3400; i++) { if (i % 500 === 499) yield; const a = q() * 6.283, o = sqrt(q()) * R, x = X + sin(a) * o, z = Z + cos(a) * o, m = hypot(x - X, z - Z); if (m < 1.7 || m > R - 1.2 * noise(x * .7, z * .7) || camps.some(c => hypot(c.x - x, c.z - z) < c.r)) continue; const v = .75 + q() * .4; grass.push({ x, y: y(x, z) - .03, z, w: q(), a: q() * 6.28, h: 1.45 + q() * .75 - (m > R - 1.5 ? .5 : 0), c: C[i % 4].map(a => a * v).concat(255) }); }
  { const k = kit(X, Z); knight(ctx, k, X - .3, Z + .5, 3.0, .64, { sd: 9, open: 1, cape: 2 }); blade(ctx, k, X - .5, Z - .55, .2, { len: 1.9, sd: 21, tone: 3 }); }
}
// the places on the ridge that the lightning goes along
export const after = ctx => { const spots = [], at = n => { let l = 0; for (let i = 1; i < LINE.length; i++) { const a = LINE[i - 1], b = LINE[i], s = hypot(b[0] - a[0], b[1] - a[1]); if (l + s >= n) { const t = (n - l) / s, X = (b[0] - a[0]) / s, C = (b[1] - a[1]) / s, o = (spots.length % 2 ? 1 : -1) * .8; return [a[0] + X * s * t - C * o, a[1] + C * s * t + X * o]; } l += s; } return null; }; for (let n = 3; ; n += 2.3) { const p = at(n); if (!p) break; spots.push(p); }
  const s = storm(ctx, spots, { on: p => p.x > 62 && hypot(p.x - NOOK[0], p.z - NOOK[1]) > NOOK[2] + .2 && spots.some(([x, z]) => hypot(x - p.x, z - p.z) < 2.6) }); return { storm: s, spots }; };
