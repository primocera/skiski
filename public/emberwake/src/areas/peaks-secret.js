// What nobody shows her in the Frozen Peaks: a crack behind the end of the frozen fall and the quiet hollow it leads to, a ledge over the abyss behind the ruined hut, and steps under the old watch to a hole in the rock.
import { hidden } from './hidden.js';
import { lerp, smooth } from './engine.js';
import { things } from './winter-kit.js';
import { fallen, mouth } from './fallen.js';
import { FALL } from './peaks-wide.js';
const HOLLOW = [61.5, -78, 6.4, 4.2], CAMP = [-47.4, -73.6, 4.3, 10.6];
export const MOUTH = { x: 69.3, z: 12.1, y: -3.6 };
const S = hidden([
  { ways: [[.95, [[63.4, -45.4, 5], [66.9, -47.2, 5], [67.6, -49.5, 5], [66.7, -52.4, 4.9], [65.5, -56.4, 4.7], [64.3, -61, 4.5], [63.2, -66, 4.3], [62.2, -72, 4.2]]]], glades: [HOLLOW], reach: 4.5, rise: (x, z) => smooth(-48.6, -52, z) * (6.5 + 2 * smooth(-73, -78, z)) },
  { ways: [[.95, [[-56.4, -34.8, 4.8], [-58.7, -37.1, 4.9], [-60.3, -41, 5.2], [-60.4, -46, 5.8], [-61, -51, 6.8], [-60, -56.6, 8]]], [.85, [[-60, -56.6, 8], [-57.6, -61, 8.8], [-54.4, -65.4, 9.6], [-50.6, -69.8, 10.2], [-48, -73, 10.6]]]], glades: [CAMP, [-55.7, -62.9, 1.5, 9.2]], reach: 3.4, rise: (x, z, side) => z > -57 || side < 0 || side === 0 && z > CAMP[1] ? null : 6 },
  { ways: [[.95, [[73.4, 7, .6], [76.5, 9.3, .2], [78.1, 12.1, -1], [75.8, 14.7, -2.3], [72, 15.3, -3.2], [69.5, 14.4, -3.5], [69.3, 12.2, -3.6]]]], reach: 2.2, rise: (x, z) => z < 14.6 && x < 76.5 ? .5 : null },
]);
export const { d, before } = S;
export const ground = (x, z, old, room) => { const y = S.ground(x, z, old, room); return x > 56 && z > 17 ? lerp(y, -15, smooth(17, 18.5, z)) : y; }; // out there the rock used to come up again, nobody could see it before
export const keep = (x, z) => Math.abs(x - FALL.x) < 5.2 && z > -51.3 && z < -48; // the columns of the fall hang where they always hung
export const chests = [{ x: 58.4, z: -80.4, secret: 1 }, { x: -50, z: -75.4, secret: 1 }];
export function* build(ctx) {
  const T = things(ctx, r0(), S.d, -99), F = ctx.fallen = fallen(ctx, T, 5), { arch, spires, fir, cold, rock } = T;
  yield;
  // ---- behind the fall: a young fir and pillars of ice hide the crack; arches keep it dim
  for (const [x, z, h, w] of [[69.4, -48.4, 6.4, .62], [68.9, -50, 7.4, .7], [70.4, -49.2, 5, .55]]) F.spire(x, z, h, w); for (const [x, z, s] of [[69.2, -46.9, .8]]) fir(x, z, s, 1);
  for (let i = 0; i < 6; i++) F.column(64.5 + i * .42, -50.5 + (i % 2) * .4, 10.5 - i * .3 + (i % 3) * .7, i % 2 ? .3 : .44); for (let i = 0; i < 7; i++) F.column(66.7 + i * .36, -50.2 + (i % 3) * .3, 10 - (i % 3) * .6, i % 2 ? .28 : .42, 2.5 + (i * 5 % 3) * .5); // the fall goes on over the crack, one goes in under it
  yield; arch(65.4, -56.7, -.1, 1.9, 2.7, .4, 32); arch(64.4, -60.6, .15, 1.9, 2.9, .4, 33); arch(63.3, -65.2, 0, 2, 3, .4, 34); F.steps([[66.2, -46.9], [67.3, -48.6], [66.9, -51], [66.2, -53.6]]);
  for (const [x, z, h, s] of [[64.2, -61.4, 1, 4], [62.4, -70, 1.2, 6]]) cold(x, z, h, s, .8);
  yield;
  // ---- the hollow: whoever came furthest stands there in the ice, and those who came to look for them stayed
  { const [X, Z, R] = HOLLOW; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, c = Math.cos(a); if (c > .5) continue; const o = R + .5 + i % 2 * .8; F.spire(X + Math.sin(a) * o, Z + c * o, 3 + 3.4 * Math.max(0, -c) + i % 3 * .5, .55 + i % 2 * .22); }
    F.inIce(X + .4, Z - 3.2, .1); cold(X + .4, Z - 2.6, 2, 11, 1.3); F.kneeling(X - 2.4, Z - .6, 2.3, .62, { sd: 4, cape: 2 }); F.kneeling(X + 3.3, Z - 1.4, -2.2, .6, { sd: 9, open: 1 }); F.sword(X + 1.9, Z + 1.3, .5, { rx: -.16, scarf: 1, sd: 21 }); F.shield(X - 3.6, Z + 1.7, .8, { lean: 1.25 }); F.candles(X + .4, Z - 1.7, 6); }
  yield;
  // ---- the ledge: a sword driven into the edge with a rope still on it, then the camp of somebody who waited for help and counted the days
  F.rope(-54.9, -62.5, .9); F.steps([[-58.6, -37], [-60, -39.6], [-60.4, -42.4]]);
  { const [X, Z] = CAMP; F.camp(X + .6, Z - 1.6, { days: 23 }); F.sitting(X + 1.9, Z + 1.0, -.5, { cloak: '#5b3b3a' }); F.signal(X - 2.9, Z + 2.2); T.fir(X + 3.9, Z - 2.6, .75, 1); }
  yield;
  // ---- the glacier's far end: two who fell back to back
  F.sword(88.7, -39.6, .7, { rx: -.35, sd: 31 }); F.sword(89.3, -40.0, -.6, { rx: -.3, sd: 32, scarf: 1 }); F.shield(87.7, -38.9, .3, { split: 1 }); F.helmet(89.5, -38.9, .6);
  // ---- under the watch: a lamp that went out, and the hole in the rock
  F.deadLantern(76.2, 7.9, -1); mouth(ctx, MOUTH, 6); F.clearIce(); F.steps([[75.4, 8.7], [76.9, 9.9], [77.9, 11.6]]); rock(72.4, 12.5, .5, 7); rock(66.6, 13.4, .6, 8);
}
const r0 = () => { let i = 90210; return () => (i = i * 16807 % 2147483647) / 2147483647; };
