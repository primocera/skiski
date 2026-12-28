// What nobody shows her in the Graveyard of Swords: a pit in the west with a giant sword across it, under which old knights still kneel, and a way round the east that comes to the king of the swords from behind.
import { hidden } from './hidden.js';
import { THREE, noise, mulberry, smooth, L, sword, axe, banner } from './swords-kit.js';
import { knight, blade } from './secret-kit.js';
const { sin, cos, hypot, abs, max } = Math;
const PIT = [[-35.2, -25.4, 1.5], [-39, -26, 1], [-43.6, -28.6, -.6], [-47, -33.6, -2.2], [-48.6, -40, -3], [-48, -47, -2.6], [-45.4, -52, -1.3], [-41.4, -56, .5], [-39.6, -57.3, 1.4], [-37.6, -58.4, 1.8]], DEN = [-50, -44.6, 3, -3];
const EAST = [[35, -67, 3.1], [38.6, -69.6, 3.4], [42.4, -75, 3.7], [44.4, -83, 3.7], [43.4, -92, 3.5], [38.4, -100, 3.1], [30, -105.4, 2.8], [22, -108, 2.5], [17.4, -109.6, 2.3]], BACK = [[11, -113.6, 2.5], [7, -115, 3.5], [2, -115, 4.7], [-2.6, -113, 6], [-5, -111.4, 6.8]], SEAT = [-5.8, -110.8, 1.9, 7];
const S = hidden([{ ways: [[1.7, PIT]], glades: [DEN] }, { ways: [[1.25, EAST]] }, { ways: [[1.2, BACK]], glades: [SEAT] }]);
export const d = S.d, ground = S.ground, skip = (x, z, was, now, m = .5) => S.d(x, z) < m || was - now > .8;
export const chests = [{ x: -51.6, z: -45.4, secret: 1 }, { x: -7, z: -111.5, secret: 1 }];
export function* build(ctx, { kit }) {
  const { map } = ctx, y = map.ground, q = mulberry(9043), K = o => knight(ctx, kit(o[0], o[1]), ...o); let id = 1200; yield;
  // the great one over the pit, from edge to edge
  sword(kit(-48, -40), -41.6, max(y(-41.4, -39.6), 1.6) + .5, -39.6, Math.PI / 2, -Math.PI / 2 + .02, .06, { len: 11.6, w: 1.0, t: .26, sd: 405, tone: 0, kind: 0, deep: 1.4, dull: .75 }); yield;
  for (const o of [[-46.1, -36, -.4, 1.05, { sd: 41, big: 1, cape: 2 }], [-50.9, -39.6, .7, 1, { sd: 42, open: 1, cape: 3 }], [-46.2, -43.6, -1.2, 1, { sd: 44, tone: 2 }], [-47.4, -50.6, .2, .95, { sd: 45, tone: 1, open: 1, cape: 1 }]]) { K(o); yield; }
  blade(ctx, kit(-52.2, -43.2), -52.3, -43.3, .4, { len: 2.6, sd: 46, tone: 3 }); blade(ctx, kit(-37, -23.8), -37.4, -23.6, -.6, { len: 1.6, sd: 47, rz: .3 });
  // those who tried before her: fewer and fewer of them, all of them look to the king
  for (const o of [[45.2, -79, 2.6, 1, { sd: 51, tone: 3 }], [40.8, -99, 2.2, 1, { sd: 52, open: 1, cape: 2 }], [5.4, -116.6, -1.2, 1, { sd: 53, cape: 1 }], [-1.4, -115, -.9, 1.05, { sd: 54, big: 1, tone: 2 }], [-4, -109.3, -.7, 1.05, { sd: 55, open: 1, cape: 3 }]]) { K(o); yield; }
  for (const [x, z, a, l] of [[36.6, -71.6, .5, 1.7], [42.6, -88, -.4, 2.2], [27, -107.6, .2, 1.8], [3, -113.2, .6, 1.5]]) blade(ctx, kit(x, z), x, z, a, { len: l, sd: ++id, tone: id % 4, rz: (q() - .5) * .5 });
}
