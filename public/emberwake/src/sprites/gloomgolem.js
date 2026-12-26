// The stone golems: bent forward under a back like a cliff, a small head low between two huge arms, signs of light cut deep into the stone.
import { V, at, sub, abs, hash, add, O, prism, blade, stone, DARK, TEAL, light, def, joint, stride } from './gloom.js';
const mats = { rock: ['#04100f', '#0d2827', '#1a4644', '#2e6a64', '#529488', '#98ccb8'], rock2: ['#050d12', '#0f222a', '#1d3c46', '#325c66', '#548890', '#94c0c0'], old: ['#04090a', '#0b1617', '#142628', '#20393b', '#345354', '#5c7e7a'], moss: ['#04140e', '#0c3020', '#185034', '#2a764a', '#4ca064', '#8cd08c'], dark: DARK, eye: TEAL, lit: ['#063834', '#0c625c', '#149488', '#28c4b4', '#6ceede', '#ccfff6'], rim: ['#1a2c50', '#30508c', '#5080c4', '#7cb0ec', '#b4dcff', '#f0fbff'] };
// signs: strokes on the front of a stone, F its frame, k size
const sign = (R, M, F, z, k, S0) => { for (const s of S0) { const P = s.map(([x, y]) => at(F, x * k, y * k, z - (x * x + y * y) * k * k / 90)); prism(R, P, [[2.9, 2.9]], M.dark, { N: 4, bias: 3, hint: F.Z }); prism(R, P, [[1.7, 1.9]], M.eye, { N: 4, bias: 6, o: 3, hint: F.Z }); } };
const EYE = [[[-1, 0], [0, .75], [1, 0], [0, -.75], [-1, 0]], [[0, 1.35], [0, .3]], [[0, -.3], [0, -1.35]]], FORK = [[[-1, .2], [0, 1.1], [1, .2]], [[-1, -.5], [0, .4], [1, -.5]], [[0, -.4], [0, -1.2]]], TOOTH = [[[-.9, .8], [.9, .8], [0, -1], [-.9, .8]], [[0, .3], [0, -.2]]];
const body = (big, sd) => (R, p, cl, M) => {
  const T = big ? [0, 40, 0] : [0, 28, 0], BD = [T, p.tw, p.lean, p.roll, [0, p.y, p.z]], sq = p.sq; R.moss = M.moss; let id = 0; joint(R, sq, BD); const st = (c, r, rot = [0, 0, 0], o = {}) => stone(R, sub(O, c, ...rot), r, ++id * 5 + sd, o.m || (id % 2 ? M.rock : M.rock2), { cuts: 8, chip: 1.5, crack: M.eye, open: big ? .10 : .07, ...o });
  const lava = { open: .30, wide: 2.1 };
  if (big) {
    prism(R, [[0, 22, -4], [0, 70, -2], [0, 104, 2]], [[17, 14], [30, 20], [46, 22]], M.dark, { N: 8 });
    for (const s of [-1, 1]) { joint(R, sq, [O.o, 0, 0, 0, stride(p, s > 0 ? 0 : .5, 13, 11)]); st([s * 30, 40, -2 - s * 4], [17, 19, 17], [s * .2, 0, s * .15]); st([s * 33, 12, 4 - s * 4], [21, 13, 23], [s * .25, 0, 0]); for (let i = 0; i < 3; i++) st([s * 33 + (i - 1) * 13, 6, 25 - s * 4], [7, 7, 8], [(i - 1) * .2, .15, 0], { cuts: 5 }); }
    joint(R, sq, BD);
    // the back: one slab with a broken edge, smaller ones leaning on it
    st([0, 118, -22], [66, 34, 30], [0, .30, .03], { cuts: 10, moss: .62 }); st([-30, 146, -28], [23, 20, 17], [.3, .1, .25], { moss: .5 }); st([26, 150, -30], [28, 23, 17], [-.2, .1, -.22], { moss: .5 }); st([0, 158, -34], [17, 23, 14], [.2, -.1, 0]);
    st([-23, 90, 16], [28, 25, 17], [.28, .1, .12], { m: M.rock }); st([24, 88, 16], [27, 25, 17], [-.28, .1, -.14], { m: M.rock2 }); st([0, 58, 6], [28, 14, 18], [0, .1, 0], { m: M.old });
    // the light in the breast: a split from the throat to the belly
    { const c = [[-3, 96], [5, 84], [-5, 72], [4, 58], [0, 46]].map(([x, y], i) => [x, y, 35 - abs(i - 1) * 2.4]); prism(R, c, [[6, 5], [10, 5], [9, 5], [7, 5], [1, 1]], M.eye, { N: 6, bias: 5, o: 1, hint: [1, 0, 0] }); for (const [i, x, y] of [[2, 25, 4], [2, -24, -8], [3, 18, -10]]) prism(R, [c[i], add(c[i], [x * .5, y * .2, 1]), add(c[i], [x, y, -5])], [[3.4, 3], [2.2, 2], [.4, .4]], M.eye, { N: 4, bias: 6, o: 2 }); }
    // slabs that hang from the breast like an apron
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 13, l = 26 - abs(i - 2) * 5 + hash(i) * 6; prism(R, [[x, 54, 17 - abs(i - 2) * 2], [x * 1.05, 54 - l * .6, 21 - abs(i - 2) * 2], [x * 1.1, 54 - l, 20 - abs(i - 2) * 2]], [[7, 3.4], [7.4, 3.4], [4.6, 2.4]], M.old, { N: 4, vary: .3, seed: i, turn: .5 }); }
    for (const s of [-1, 1]) { const g = s < 0 ? 0 : 1; joint(R, sq, [[s * 62, 112, 0], 0, g ? p.al : p.ar, g ? p.wl : -p.wr], BD);
      prism(R, [[s * 62, 112, 0], [s * 84, 76, 10], [s * 86, 34, 26]], [14, 14, 14], M.dark, { N: 7 }); prism(R, [[s * 80, 86, 7], [s * 83, 78, 9]], [[17, 17]], M.eye, { N: 9, o: 1 });
      st([s * 70, 118, 2], [32, 29, 29], [s * .35, .05, -s * .2], { cuts: 9, moss: .4, m: g ? M.rock2 : M.rock }); sign(R, M, sub(O, [s * 74, 114, 29], s * .35, -.05, -s * .12), 1, 11.5, g ? FORK : EYE);
      st([s * 85, 58, 17], [25, 23, 24], [s * .2, .2, s * .1], { m: g ? M.rock : M.rock2 }); st([s * 86, 32, 27], [29, 20, 27], [-s * .2, .1, -s * .05], { cuts: 9, m: g ? M.rock2 : M.rock }); sign(R, M, sub(O, [s * 90, 44, 48], s * .3, .1, 0), 0, 9.5, g ? TOOTH : FORK);
      for (let i = 0; i < 4; i++) { const x = s * 86 + (i - 1.5) * 13; st([x, 15, 49 - abs(i - 1.5) * 2], [7, 10, 9], [0, .3, 0], { cuts: 5, m: M.rock }); st([x, 5.5, 53 - abs(i - 1.5) * 2], [6.4, 6, 9], [0, -.1, 0], { cuts: 5, m: M.old, o: 1 }); } }
    joint(R, sq, [[0, 104, 30], p.tw * -.5, p.nod, 0], BD); head(R, M, sub(O, [0, 104, 40], 0, .05), 1.16, st, p.jaw);
  } else {
    prism(R, [[0, 14, -2], [0, 46, 0], [0, 66, 2]], [[10, 9], [18, 13], [25, 14]], M.dark, { N: 8 }); for (const s of [-1, 1]) { joint(R, sq, [O.o, 0, 0, 0, stride(p, s > 0 ? 0 : .5, 9, 8)]); st([s * 17, 22, -s * 3], [11, 14, 12], [s * .2, 0, s * .1]); st([s * 19, 7, 5 - s * 3], [13.6, 7.6, 15], [s * .3, 0, 0]); }
    joint(R, sq, BD); st([0, 72, -12], [38, 22, 19], [0, .28, -.05], { cuts: 9, moss: .6 }); st([14, 91, -17], [14, 14, 10], [.2, .1, -.3], { moss: .5 }); st([-13, 57, 11], [16, 15, 10], [.3, .1, .1]); st([14, 56, 11], [15, 15, 10], [-.3, .1, -.1]); { const c = [[0, 60, 22], [3, 50, 23], [-2, 40, 21], [0, 31, 18]]; prism(R, c, [[4, 4], [6, 4], [5, 4], [.6, .6]], M.eye, { N: 6, bias: 4, o: 1 }); for (const [x, y] of [[-15, 4], [14, 3]]) prism(R, [c[1], add(c[1], [x, y, -3])], [[2.4, 2], [.4, .4]], M.eye, { N: 4, bias: 5, o: 2 }); }
    for (const s of [-1, 1]) { const k = s < 0 ? 1.28 : .92; joint(R, sq, [[s * 36, 70, 2], 0, s > 0 ? p.al : p.ar, s > 0 ? p.wl : -p.wr], BD); prism(R, [[s * 34, 70, 2], [s * 48, 46, 9], [s * 50, 20, 19]], [8, 8, 8], M.dark, { N: 6 }); st([s * 40, 73, 2], [18 * k, 17 * k, 17 * k], [s * .3, 0, -s * .2], { moss: .4 }); st([s * 50, 24 * k + 4, 16], [16 * k, 20 * k, 17 * k], [s * .2, .15, 0], { cuts: 9 }); sign(R, M, sub(O, [s * 52, 25 * k + 6, 16 + 16 * k], s * .3, .1, 0), 0, 7.4 * k, s < 0 ? EYE : TOOTH); for (let i = 0; i < 3; i++) st([s * 50 + (i - 1) * 9.6 * k, 6, 28 + k * 4], [5.4 * k, 6, 7], [0, 0, 0], { cuts: 5, m: M.old, o: 1 }); }
    joint(R, sq, [[0, 68, 18], p.tw * -.5, p.nod, 0], BD); head(R, M, sub(O, [1, 68, 25], -.06, .04), .86, st, p.jaw);
  }
  joint(R, 1); light(R, { glows: [M.eye], lit: M.lit, r: 12, rim: M.rim });
};
// head: a blunt wedge, a brow like a lintel, two burning slots, a jaw that never quite shuts
function head(R, M, H0, k, st, jaw) {
  let H = H0;
  const s0 = (c, r, rot, m, o = {}) => stone(R, sub(H, V.mul(c, k), ...rot), V.mul(r, k), 200 + c[1] * 3 | 0, m, { cuts: 7, chip: 1.5, crack: 0, ...o }), Q = (a, b, c) => at(H, a * k, b * k, c * k);
  s0([0, 2, -4], [19, 19, 17], [0, 0, 0], M.rock2); s0([0, 13, 6], [21, 8, 14], [0, .22, 0], M.rock, { o: 1 }); s0([0, -6, 10], [10, 11, 11], [0, .1, 0], M.rock, { cuts: 6 }); s0([0, -20 - jaw * 8, 6], [16, 6, 14], [0, -.05, 0], M.rock2, { cuts: 6 });
  R.ell(H, V.mul([0, 2, 12], k), V.mul([17, 5.6, 6], k), M.dark, 0, null, 2); for (const s of [-1, 1]) { const E = sub(H, V.mul([s * 9.4, 2.4, 17], k), 0, 0, s * .40); R.ell(E, [0, 0, 0], V.mul([7.4, 3.3, 3], k), M.eye, 2, (x, y) => Math.hypot(x, y) < .4 ? [M.eye, 5] : 0, 5); s0([s * 17, 6, 1], [6, 15, 12], [0, 0, -s * .12], M.rock2, { cuts: 6 }); }
  // the mouth: a wide gash full of light, split teeth above and below that do not meet
  const d = 5 + jaw * 9; prism(R, [Q(-15, -9, 15), Q(-8, -13, 19), Q(0, -14, 21), Q(8, -13, 19), Q(15, -9, 15)], [[.8 * k, 1 * k], [2 * k, d * .8 * k], [2.4 * k, d * k], [2 * k, d * .8 * k], [.8 * k, 1 * k]], M.eye, { N: 6, bias: 3, o: 1, hint: [0, 0, 1] });
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 5, z = 21.5 - abs(x) * .3, o = abs(x) * .22; blade(R, Q(x, -14 + o + d, z), Q(x * .96, -14 + o + d - 7.5 - hash(i) * 2, z + 1), 2.7 * k, M.rock, 2, { N: 4, th: .8, bias: 8 }); if (i < 5) blade(R, Q(x + 2.5, -15 + o - d, z), Q(x + 2.6, -15 + o - d + 6.5 + hash(i, 2) * 2, z + 1), 2.7 * k, M.rock, 1, { N: 4, th: .8, bias: 8 }); } for (const s of [-1, 1]) blade(R, Q(s * 13, -24, 15), Q(s * 14, -3, 20), 4.2 * k, M.rock, 2, { N: 5, th: .8, bias: 8 });
}
const moves = big => ({ bob: 1.6, breath: { lean: .02 }, fps: big ? 5 : 7, flat: .34, run: (s, c) => ({ y: abs(s) * 2 - 1, tw: s * .12, roll: s * .03, ar: s * .32, al: -s * .32 }),
  tell: [{ ar: -.7, al: -.7, wr: .15, wl: .15, lean: -.05, jaw: .4 }, { ar: -2.35, al: -2.35, wr: -.12, wl: -.12, lean: -.16, y: 2, jaw: 1 }], atk: [{ ar: -1.1, al: -1.1, lean: .30, y: -4, jaw: 1 }, { ar: -.75, al: -.75, lean: .42, y: -8, jaw: .6, nod: -.2 }],
  hurt: { lean: -.14, tw: .20, jaw: .8, wr: .3, wl: .2 }, stagger: { y: big ? -12 : -7, lean: .26, nod: .2, jaw: .4, ar: -.35, al: -.3 } });
export const stonebig = def(mats, [440, 400, 220, 310], 1, moves(true), body(true, 3));
export const stone1 = def(mats, [290, 270, 145, 210], 1, moves(false), body(false, 41));
