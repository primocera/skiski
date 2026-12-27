// A second heroine: long dark wavy hair parted in the middle, green eyes, a dark teal dress with gold flowers. Moves are Wren's.
import { V, frame, at, dirOf, ik, along, ident } from './raster.js';
import { HERO, HERO_MATS, rig, headOf, legPts, COAT, weapon, bowDraw, drawLantern } from './hero.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
export const MATS2 = { ...HERO_MATS,
  skin: { soft: 1, c: ['#6e3a30', '#cf8d70', '#ecb896', '#fbd5b4', '#ffe6cd', '#fff3e4'] },
  blush: { soft: 1, c: ['#cf735c', '#d8785f', '#e58c72', '#ee9a80', '#ee9a80', '#ee9a80'] },
  hair: ['#120b10', '#22151a', '#36222a', '#50343a', '#75504e', '#a47a68'],
  tips: ['#160d10', '#2e1c1e', '#4a2f2c', '#6b463b', '#93654c', '#bd8d68'],
  coat: ['#0a1620', '#13283a', '#1d3c50', '#2b5468', '#417285', '#6a9aa6'],
  gold: ['#3a2410', '#7a5220', '#ab7a2c', '#d3a342', '#f0cd72', '#fff0b4'],
  lips: { soft: 1, c: ['#a84a48', '#b85450', '#cc6660', '#dc7c72', '#dc7c72', '#dc7c72'] },
  brow: ['#1c1114', '#1c1114', '#24161a', '#2e1c20', '#2e1c20', '#2e1c20'],
  teeth: { soft: 1, c: ['#f4ece4', '#f4ece4', '#fffaf2', '#ffffff', '#ffffff', '#ffffff'] },
  iris: ['#1c3a2c', '#2c5c42', '#3f7f58', '#5da474', '#8fd09a', '#c4f0c0'],
};
// gold flowers scattered over the cloth, always in the same places
const bloom = [[-.5, .15], [.55, -.2], [.12, -.55], [-.2, .62], [.7, .5], [-.75, -.45]];
const flowers = (M, k) => (x, y, z) => { if (z < -.2) return 0; for (let i = 0; i < bloom.length; i++) { const dx = x - bloom[i][0], dy = (y - bloom[i][1]) * k, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d < .07) return [M.gold, 2]; if (d < .13 + .09 * Math.abs(C(a * 2.5 + i))) return [M.gold, 0]; } return 0; };
function head2(R, H, p, M) {
  const e = (c, r, m, o, pat, b) => R.ell(H, c, r, m, o, pat, b), lock = (pts, r, o = 0, m = M.hair) => R.chain(pts.map(q => p.hood ? at(H, q[0] * .74, q[1] > 9 ? q[1] - (q[1] - 9) * .3 : q[1], q[1] > 9 ? q[2] - 1.5 : q[2]) : at(H, ...q)), r, m, o, .2); // under the hood her locks lie closer to the face
  e([0, 7.3, .3], [6.7, 7.1, 6.8], M.skin, 0, (x, y) => y < -.68 ? [M.skin, -1] : 0);
  // crown, parted in the middle, open at the forehead
  e([0, 9, -1.1], [7.9, 7.5, 7.5], M.hair, 0, (x, y, z) => { if (z > .1 && y < .52 + Math.abs(x) * -.75) return null; if (z > .02 && y < .1) return null; if (y > .5 && Math.abs(x) < .035 && z > -.35) return [M.hair, -2]; const g = S(Math.atan2(x, z + .3) * 9 + y * 3); return y > .22 && y < .46 && z > -.6 && g > -.2 ? [0, 1] : g > .86 ? [0, -1] : 0; });
  e([0, 4.6, -3.7], [7, 6.4, 4.4], M.hair, 0, (x, y) => S(x * 9 + y * 2) > .8 ? [0, -1] : 0);
  for (const s of [-1, 1]) { // two long curtains that frame the face
    lock([[s * .5, 15.7, 2.6], [s * 3.6, 14.6, 5.2], [s * 6.2, 11, 5], [s * 7.3, 6.6, 3.8], [s * 6.7, 2, 4]], [1.5, 2, 2, 2, 2]);
    lock([[s * 2, 16, 0], [s * 6.2, 13.4, 2], [s * 7.8, 8, 1.2], [s * 7.8, 2, .8], [s * 7, -2, 1.8]], [1.6, 2.2, 2.4, 2.4, 2.1], -1);
  }
  for (const s of [-1, 1]) {
    const vis = R.dir(V.norm(dirOf(H, s * .5, 0, .87)))[2]; if (vis < .16) continue;
    R.chain([at(H, s * 1.9, 9.1, 6.7), at(H, s * 3.3, 9.7, 6.4), at(H, s * 4.8, 9.1, 5.4)], [.4, .5, .35], M.brow, 0, .8);
    if (p.blink > .5) { for (let i = -1; i <= 1; i++) R.ball(at(H, s * 3 + i, 6.1, 6.4), .5, M.eye, 0, .9); }
    else { R.look(at(H, s * 3, 6.6, 7)); R.ell(H, [s * 3, 6.7, 5.9], [1.35, 1.75, 1.1], M.eye, 0, (x, y) => y < .3 ? [M.iris, y < -.3 ? 1 : 0] : 0, .6); R.chain([at(H, s * 1.7, 7.9, 6.8), at(H, s * 3.2, 8.5, 6.6), at(H, s * 4.8, 7.6, 5.6)], [.35, .45, .4], M.eye, 0, .9); if (vis > .42) R.ball(at(H, s * 3 - .5, 7.3, 7), .5, M.white, 1, 1); }
    if (vis > .42) R.ball(at(H, s * 4.4, 4.2, 5.4), .95, M.blush, 0, .3);
  }
  if (R.dir(H.Z)[2] > .2) {
    if (!p.smile) { R.chain([at(H, -1.1, 3.1, 6.3), at(H, 0, 2.7, 6.7), at(H, 1.1, 3.1, 6.3)], [.38, .5, .38], M.lips, 0, .7); R.ball(at(H, 0, 4.8, 7.1), .4, M.blush, 0, .3); }
    else if (R.s < 1.6) { R.chain([at(H, -1.4, 2.6, 6.2), at(H, 1.4, 2.6, 6.2)], [.5], M.lips, 0, .9); R.chain([at(H, -1, 3.7, 6.6), at(H, 1, 3.7, 6.6)], [.5], M.teeth, 0, 1.1); }
    else { R.chain([at(H, -1.9, 3.7, 6), at(H, -1, 2.7, 6.5), at(H, 0, 2.4, 6.7), at(H, 1, 2.7, 6.5), at(H, 1.9, 3.7, 6)], [.35, .5, .55, .5, .35], M.lips, 0, .7); R.chain([at(H, -1.1, 3.5, 6.5), at(H, 0, 3.25, 6.8), at(H, 1.1, 3.5, 6.5)], [.42, .5, .42], M.teeth, 0, .9); R.ball(at(H, 0, 5, 7.1), .45, M.blush, 0, .3); }
  }
}
function sim2(cl, p) { HERO.sword.sim(cl, p); }
// now and then she smiles: chin up, head to the side, a happy blink at the end
const smile = { n: 8, fps: 5, W: 1, fn: t => { const k = Math.sin(Math.min(1, Math.min(t, 1 - t) * 5) * Math.PI / 2); return { ...HERO.sword.anims.idle.fn(t * .8), head: [.14 * (1 - k), .1 * k, -.13 * k], smile: t > .1 && t < .95 ? 1 : 0, blink: t > .5 && t < .7 ? 1 : 0, hl: [7.8 - 1.5 * k, 3.6 + 2.6 * k, 2.4 + 2 * k] }; } };
const ANIMS = { ...HERO.sword.anims, smile };
function make(kind) {
  return function draw(R, p, cl, M, t, name) {
    const { hipF, chest } = rig(p), H = headOf(p, chest), an = ANIMS[name] || ANIMS.idle;
    for (const L of legPts(p, hipF)) { R.chain([L.a, L.mid, L.end], [2.5, 2.05, 1.7], M.pants); const e = L.end, f = frame(e, p.yaw * .2 + L.s * .12, p.tuck ? p.lean : L.tip, 0); R.chain([V.mix(L.mid, e, .1), e], [2.1, 2]  , M.boot); R.chain([V.mix(L.mid, e, .08), V.mix(L.mid, e, .16)], [2.3], M.gold, 0, .1); R.ell(f, [0, -.9, 1], [2, 1.5, 3.2], M.boot, 0); }
    // skirt: the cloth of the coat, sewn from the dress, with flowers along it
    const rows = [[], [], []]; for (let i = 0; i < COAT; i++) { const c = cl['c' + i]; if (c) for (let k = 0; k < 3; k++) rows[k].push(c[k]); }
    if (rows[0].length) { R.sheet(rows, M.coat); const hem = rows[2]; for (let i = 0; i < hem.length - 1; i++) R.chain([hem[i], hem[i + 1]], [.5], M.gold, 0, .5); R.part++; for (let i = 0; i < COAT - 1; i++) { const q = V.mix(V.mix(rows[1][i], rows[1][i + 1], .5), V.mix(rows[2][i], rows[2][i + 1], .5), i & 1 ? .15 : .55); for (const [a, b] of [[0, .8], [.75, -.2], [-.75, -.2]]) R.ball([q[0] + a, q[1] + b, q[2]], .5, M.gold, 0, .9); R.ball(q, .4, M.gold, 2, 1.2); } }
    R.ell(hipF, [0, .6, 0], [4.8, 3, 3.8], M.coat, -1);
    // halter dress: bare shoulders, straps to the neck, a small neckline
    R.ell(chest, [0, 9.2, -.3], [5, 3.6, 3.3], M.skin); R.ell(chest, [0, 5.8, 0], [4.9, 5.9, 4], M.coat, 0, (x, y, z) => { if (y > .42 && z > 0 && Math.abs(x) < (y - .42) * .55) return null; if (y > .4 && Math.abs(x) > 1.05 - y * .55) return null; return flowers(M, 1.2)(x, y, z); }, .35);
    for (const s of [-1, 1]) R.chain([at(chest, s * 3, 8.8, 3), at(chest, s * 2.3, 12, 1.6)], [1.25, .9], M.coat, 0, .5);
    R.ell(hipF, [0, 1.7, 0], [5, .95, 4.1], M.boot, 0, (x, y, z) => z > .8 && Math.abs(x) < .3 ? [M.gold, 1] : 0, .25);
    if (!p.lamp && cl.lamp && !p.wide) drawLantern(R, cl.lamp[0], M, .92, V.norm(V.sub(cl.lamp[1], cl.lamp[0])));
    const hands = {}; for (const [k, s] of [['hr', -1], ['hl', 1]]) {
      const sh = at(chest, s * 5, 9.8, 0); let hd = p[k]; if (p.tuck) hd = V.mix(hd, [s * 4, 2, 7], Math.min(1, p.tuck)); const a = ik(sh, at(chest, ...hd), 5.6, 5.4, dirOf(chest, s * .8, -.6, -.7)); hands[k] = a.end;
      R.chain([sh, V.mix(sh, a.mid, .75)], [1.95, 1.65], M.skin); R.chain([V.mix(sh, a.mid, .75), a.mid, a.end], [1.8, 1.75, 1.6], M.coat, 0, .1); R.chain([V.mix(sh, a.mid, .7), V.mix(sh, a.mid, .8)], [1.95], M.gold, 0, .2); R.ball(a.end, 1.6, M.skin, 0, .3);
    }
    const wd = V.norm(dirOf(chest, ...p.w)), isBow = name === 'bow' || (kind === 'bow' && an.W);
    if (an.rod) { const g = hands.hr, tip = V.add(g, V.mul(wd, 21)); R.chain([V.add(g, V.mul(wd, -5)), g, V.add(g, V.mul(wd, 12)), V.add(tip, [0, -1.4, 1])], [1, .8, .55, .35], M.wood, 1, .3); R.ell(ident(V.add(g, V.mul(wd, 2.2))), [0, -1.2, 0], [1.2, 1.2, 1.2], M.brass, 0); }
    else if (an.ladle) { const g = hands.hr, e = V.add(g, V.mul(wd, 7)); R.chain([V.add(g, V.mul(wd, -4)), e], [.6], M.wood, 1); R.ell(ident(e), [0, 0, 0], [1.5, 1.2, 1.5], M.wood, 0); }
    else if (isBow) { if (name === 'bow') bowDraw(R, hands.hl, [0, 0, 1], p.bowD, M, V.norm([.18, 1, 0]), hands.hr); else bowDraw(R, hands.hr, V.norm(dirOf(chest, .5, -.3, .8)), 0, M, V.norm(dirOf(chest, -.35, .75, .55)), hands.hr); }
    else if (an.W) weapon(R, kind, hands.hr, wd, M, chest.X); else if (name === 'cast' && p.lamp) drawLantern(R, V.add(hands.hl, [0, -.3, 0]), M, 1.15);
    R.chain([at(chest, 0, 11, -.2), at(H, 0, 2, -.4)], [2, 1.9], M.skin, -1);
    // long hair in waves, down the back and over one shoulder
    R.part++; for (const i of [0, 4, 1, 3, 2]) { const h = cl['h' + i]; if (!h) continue; const X = H.X, w = h.map((q, j) => V.add(q, V.mul(X, S(j * 1.9 + i) * .75))); R.chain(w.slice(0, 5), [3.2, 3.3, 3.2, 2.8, 2.2], M.hair, i % 2 ? -1 : 0, .15); R.chain(w.slice(4), [2.2, .8], M.tips, 0, .15); }
    if (!p.tuck) for (const s of [-1, 1]) { const y = s < 0 ? 5.5 : 2.2, q = [at(H, s * (p.hood ? 4.8 : 6.7), 2, 3.6), at(chest, s * 5.4, 10.4, 3), at(chest, s * 4.6, 7.6, 4.4), at(chest, s * 5.2, y + 1.6, 4.6), at(chest, s * 4.4, y - .6, 4.4)]; R.chain(q, [2.1, 2.1, 1.9, 1.6, .6], M.hair, 0, .3); }
    head2(R, H, p, M);
  };
}
export const HERO2 = Object.fromEntries(['sword', 'spear', 'bow'].map(k => [k, { ...HERO[k], anims: { ...HERO[k].anims, smile }, mats: MATS2, sim: sim2, draw: make(k) }]));
