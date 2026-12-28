// Ulf, who keeps winter rabbits before the frozen lake: tall and thin in a long sheepskin coat, a collar of thick fur, a round felt cap, and a pale beard so long that he has tucked its plaits into his belt. And his rabbits: the wild one of the meadow in a white coat.
import { V, frame, at, sub } from './raster.js';
import { S, C, PI, TAU, abs, hash } from './sweep.js';
import { coat, sleeve, grip, ramp, FRONT } from './sellers.js';
import { rabbit } from './warren.js';
export const snowrabbit = { ...rabbit, mats: { ...rabbit.mats, fur: ['#3c465c', '#7c8aa6', '#aebcd2', '#d4deec', '#eef4fb', '#ffffff'], pale: ['#5a6884', '#9caac4', '#cad6e8', '#e8f0fa', '#fbfdff', '#ffffff'] } };
const breath = t => { const b = S(t * TAU); return { t, y: b * .6, lean: b * .006, nod: b * .02, look: b * .06 }; };
export const viking = { scale: .7, view: .4, line: 2.1, atlas: 2048, cell: [150, 190, 75, 160], base: { t: 0, y: 0, lean: 0, nod: 0, look: 0 },
  anims: { idle: { n: 4, fps: 4, loop: true, dirs: FRONT, fn: breath }, talk: { n: 4, fps: 5, loop: true, dirs: FRONT, fn: t => { const b = S(t * TAU); return { t, y: b, lean: .03 + b * .02, nod: b * .08, look: C(t * TAU) * .12 }; } } },
  mats: { coat: ramp('#141d2a', '#3f5a70', '#94b2c2'), wool: ramp('#2a1812', '#7c4a34', '#cc9670'), fur: ramp('#3a3029', '#a8937a', '#f2e6d0'), skin: ramp('#4a2418', '#c48462', '#f8cfae'), hair: ramp('#5a3c1a', '#cfa75c', '#fff0c0'), belt: ramp('#120a08', '#4c2f1f', '#9a6d45'), brass: ramp('#2c1808', '#b98a40', '#fbe9b0'), boot: ramp('#0e0a0a', '#3a2a24', '#7c6250'), dark: ramp('#040406', '#13121a', '#282732'), wood: ramp('#120c0a', '#59402b', '#a88660') },
  draw(R, p, cl, M) {
    const F = frame([0, p.y, 0], 0, .03 + p.lean), Q = (x, y, z) => at(F, x, y, z);
    for (const s of [-1, 1]) { R.chain([[s * 7, 42, 0], [s * 7.5, 22, 1], [s * 8, 7, 0]], [6, 5.4, 4.8], M.boot); R.ell(frame([s * 8, 3.6, 4]), [0, 0, 0], [4.8, 3.6, 8.4], M.boot, 1); for (const y of [13, 18, 23]) R.chain([[s * 8 - 5, y, 2], [s * 8, y - 1, 6.4], [s * 8 + 5, y, 2]], [.8], M.fur, 0, .6); }
    coat(R, F, [[92, 9, 8], [82, 16, 11], [58, 12.5, 10.5], [40, 16, 14], [24, 20, 17]], M.wool, { rag: 1, seed: 3, fold: .07, folds: 7 });
    coat(R, F, [[93, 9, 9], [82, 17.5, 12.5], [58, 14.5, 12.6], [36, 19, 17, -1], [17, 24, 21, -3]], M.coat, { a0: .5, a1: TAU - .5, rag: 3, seed: 5, fold: .09, folds: 7 });
    for (let i = 0; i < 26; i++) { const a = .5 + (TAU - 1) * i / 25, e = Q(S(a) * 24, 18 + hash(i) * 2, C(a) * 21 - 3); R.chain([V.add(e, [0, 2, 0]), V.add(e, [S(a) * 1.5, -3.5, C(a)])], [2.6, 1.4], M.fur, i % 3 - 1, .5); } // sheepskin shows at the hem
    R.chain(Array.from({ length: 25 }, (_, i) => Q(S(i / 24 * TAU) * 15.2, 59, C(i / 24 * TAU) * 13.4)), [2.2], M.belt, 1, .8); R.ell(F, [0, 59, 14], [3.6, 3.6, 1.6], M.brass, 1, (x, y) => Math.hypot(x, y) < .5 ? [M.belt, 0] : 0, 1);
    const hr = Q(-25, 66, 17), hl = Q(17, 60, 16); sleeve(R, Q(-15, 82, 0), Q(-25, 66, 1), hr, 5.6, M.coat, { cuff: M.fur, flare: 1 }); sleeve(R, Q(15, 82, 0), Q(25, 64, 1), hl, 5.6, M.coat, { cuff: M.fur, flare: 1 });
    { const B = [-28, 0, 20], T = [-25, 122, 14], D = V.norm(V.sub(T, B)); R.chain([B, V.mix(B, T, .5), T], [2, 1.8, 1.5], M.wood, 0, .3); R.chain([V.add(T, [-5, 2, 0]), T, V.add(T, [5, 3, 0])], [.8, 1.6, .8], M.wood, 1, .3); grip(R, hr, 3.6, D, M.skin); } grip(R, hl, 3.6, [1, 0, 0], M.skin); // a long ski pole, the other hand on the belt
    for (let k = 0; k < 3; k++) for (let i = 0; i < 24; i++) { const g = i / 24 * TAU + k * .13, b = Q(S(g) * 9, 95 - k * 3, C(g) * 8), e = Q(S(g) * (19 + hash(i, k) * 4), 90 - k * 5 + hash(i, k + 3) * 4, C(g) * (15 + k * 1.5)); R.chain([b, V.mix(b, e, .6), e], [3.4, 3.2, .7], M.fur, i % 3 - 1, .8); }
    const H = sub(F, [0, 105, 3], p.look, .04 + p.nod), h = (x, y, z) => at(H, x, y, z), front = R.dir(H.Z)[2] > .05;
    R.ell(H, [0, 0, 0], [8, 10.5, 8.6], M.skin); R.ell(H, [0, 1, -2.4], [8.8, 10.4, 7.6], M.hair, -1); R.chain([h(0, 1.5, 8), h(0, -1.6, 10.6)], [1.3, 1.9], M.skin, 1, 1);
    if (front) for (const s of [-1, 1]) { R.ell(H, [s * 3.3, 1.5, 7.6], [1.3, 1.3, .8], M.dark, 0, null, 1.4); R.chain([h(s * 1.4, 4, 8.6), h(s * 6, 3.6, 7)], [1.2, .8], M.hair, 0, 1.6); }
    R.ell(H, [0, 7, -.4], [9.6, 8, 10], M.wool, 0, (x, y, z) => y < -.1 ? null : abs(x) < .1 ? -1 : 0); R.chain(Array.from({ length: 21 }, (_, i) => h(S(i / 20 * TAU) * 9.4, 6.8, C(i / 20 * TAU) * 9.6 - .4)), [2.5], M.fur, 0, .9);
    R.ell(H, [0, -7, 5.4], [7.4, 6.6, 5], M.hair, 0, (x, y, z) => S(x * 14 + y * 3) > .5 ? -1 : 0); for (const s of [-1, 1]) R.chain([h(0, -3.4, 9.6), h(s * 4, -4, 9), h(s * 7, -7, 7.4)], [1.8, 1.6, .6], M.hair, 1, 1.2);
    for (const s of [-1, 0, 1]) { const a = h(s * 3.6, -10, 8.5), b = Q(s * 2.6, 61, 14.5); for (let i = 0; i <= 9; i++) { const u = i / 9; R.ball(V.add(V.mix(a, b, u), [S(i * PI) + (i % 2 ? .8 : -.8), 0, S(u * PI) * 5]), 2.5 - u * .5, M.hair, i % 2, 1); } R.ball(V.add(V.mix(a, b, .8), [0, 0, 4]), 2.3, M.brass, 1, 1.4); }
  } };
