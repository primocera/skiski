// Five more creatures. Units are pixels, facing +z, right hand at -x, like foes.js.
import { V, frame, at, sub, dirOf, ik, along, ident } from './raster.js';
import { biped } from './foes.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
const eyes = (R, F, x, y, z, r, m, o = 0) => { for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(F, s * .45, 0, .9)))[2] > .1) R.ell(F, [s * x, y, z], r, m, o, null, .7); };

// ---------------------------------------------------------------- gourd hopper: a lit gourd on one springy root
export const hopper = {
  mats: { rind: ['#12261f', '#1f4a37', '#33704a', '#569a58', '#8fc46e', '#cfe89a'], stripe: ['#5a4a22', '#96803a', '#c6ac54', '#e8d27c', '#f9ecac', '#fffbdc'], root: ['#24150f', '#4a2d1e', '#734a2f', '#9e6c45', '#c69360', '#e8bd8a'], leaf: ['#3a1420', '#6e2434', '#a43c42', '#d3604c', '#f2906a', '#ffc49c'], glow: { e: 1, c: ['#ff8a22', '#ffa534', '#ffc04e', '#ffd975', '#ffeeb0', '#ffffff'] }, dark: ['#100c0c', '#1a1312', '#241a18', '#2f221f', '#3a2b27', '#463530'] },
  base: { y: 21, tip: 0, sq: 1, coil: 1, t: 0, glow: 1, jaw: 0, turn: 0, foot: 0 }, cell: [90, 96, 45, 74], view: .42, line: 1.9,
  anims: {
    idle: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, y: 21 + b * 2, sq: 1 - b * .05, tip: b * .05, turn: S(t * TAU + 1) * .14 }; } },
    atk: { n: 6, fps: 13, hit: .5, keys: [[0, { y: 13, sq: .78, jaw: .4, glow: 1.2 }], [.3, { y: 34, sq: 1.14, tip: .1, jaw: 1, glow: 1.5, foot: 8 }, 'out'], [.55, { y: 40, sq: 1.06, tip: .24, jaw: 1, glow: 1.5, foot: 17 }, 'out'], [.8, { y: 34, sq: 1.1, tip: .34, jaw: 1, glow: 1.5, foot: 10 }], [1, { y: 13, sq: .76, jaw: .6 }, 'in']] },
  },
  draw(R, p, cl, M) {
    const F = frame([0, p.y + 9, 0], p.turn, p.tip), hot = p.glow > .2, y0 = p.foot;
    { const pts = [], n = 26, top = p.y + 1; for (let i = 0; i <= n; i++) { const u = i / n, a = u * TAU * 2.6; pts.push([S(a) * (3.4 + u * 1.4), y0 + 2.4 + u * (top - y0 - 2), C(a) * (3.4 + u * 1.4)]); } R.chain(pts, [2.2, 2.1, 2], M.root, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; R.chain([[0, y0 + 2.6, 0], [S(a) * 5, y0 + 2, C(a) * 5], [S(a) * 9.4, y0 + .6, C(a) * 9]], [2.2, 1.6, .6], M.root, i % 2); } }
    const w = 1 / Math.sqrt(p.sq); R.ell(F, [0, 0, 0], [13.6 * w, 12 * p.sq, 13 * w], M.rind, 0, (x, y, z) => { const a = Math.atan2(x, z), l = Math.abs(S(a * 5));
      if (z > .1) { const ex = Math.abs(Math.abs(x) - .36), ey = y - .16 - Math.abs(x) * .18; if (ex < .25 && Math.abs(ey) < .25 - ex * .4) return hot ? [M.glow, ex < .1 ? 2 : 1] : [M.dark, 0]; const mo = y + .3 - x * x * .4, h = .09 + p.jaw * .16; if (Math.abs(x) < .6 && Math.abs(mo) < h + S(x * 17) * .05) return hot ? [M.glow, Math.abs(mo) < h * .5 ? 1 : -1] : [M.dark, 0]; }
      return l < .16 ? [0, -1] : l > .9 && y > -.7 ? [M.stripe, 0] : y > .8 ? [0, 1] : 0; });
    const T = sub(F, [0, 11.4 * p.sq, 0], 0, -.1); R.chain([at(T, 0, -1, 0), at(T, .4, 4, -.6), at(T, 3, 7.4, -1), at(T, 5.4, 6, 0)], [2.7, 2, 1.4, .9], M.root, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4, d = 1 + (i % 2) * .18; R.flat([at(T, 0, 1.4, 0), at(T, S(a - .34) * 7 * d, .8, C(a - .34) * 7 * d), at(T, S(a) * 12.4 * d, -2.6, C(a) * 12.4 * d), at(T, S(a + .34) * 7 * d, .8, C(a + .34) * 7 * d)], M.leaf, i % 2, .8); }
    for (const s of [-1, 1]) { const q = S(p.t * TAU) * 1.4, a = at(F, s * 12, 0, 1); R.chain([a, V.add(a, [s * 5, 3 + q + p.jaw * 4, 1]), V.add(a, [s * 8, -1 + q + p.jaw * 9, 3]), V.add(a, [s * 6.4, -3 + q + p.jaw * 11, 4])], [1.5, 1.2, .9, .5], M.root, 1); }
  }
};

// ---------------------------------------------------------------- clod mole: digs with spades for hands, comes up under your feet
export const mole = {
  mats: { fur: ['#161320', '#2b2538', '#443a52', '#62546c', '#887890', '#b7a6b6'], pink: ['#5c2030', '#963a4c', '#cc6070', '#f08c90', '#ffbab2', '#ffe4da'], claw: ['#3e3524', '#7c6c48', '#b3a070', '#dcca98', '#f6eac2', '#ffffff'], mud: ['#17100c', '#33241a', '#523b29', '#745739', '#977651', '#bf9d72'], grass: ['#12301c', '#1f4f24', '#34742e', '#569c3a', '#88c24c', '#c4e47c'], tin: ['#14171f', '#2f3642', '#515b69', '#7b8794', '#acb7bf', '#e2e9e8'], lamp: { e: 1, c: ['#ffa534', '#ffbe50', '#ffd57a', '#ffe9ac', '#fffbe0', '#ffffff'] }, dark: ['#0b0a10', '#0b0a10', '#15131c', '#1f1c28', '#1f1c28', '#1f1c28'] },
  base: { up: 1, lean: .1, hands: 0, t: 0, glow: 1, jaw: 0, turn: 0 }, cell: [100, 90, 50, 66], view: .42, line: 1.9,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, up: .9 + b * .03, hands: b * .04, turn: S(t * TAU + 1) * .22 }; } },
    atk: { n: 6, fps: 13, hit: .3, keys: [[0, { up: .3, lean: -.1, hands: .2 }], [.3, { up: 1.42, lean: -.3, hands: 1, jaw: 1 }, 'out'], [.55, { up: 1.46, lean: -.24, hands: 1.1, jaw: 1 }], [1, { up: .95, lean: .2, hands: .1 }, 'in']] },
  },
  draw(R, p, cl, M) {
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, k = 1 + (i * 7 % 5) * .07; R.ell(frame([S(a) * 17 * k, 2, C(a) * 14.4 * k], a), [0, 0, 0], [5.4, 4 + (i * 3 % 4) * 1.1, 4.4], M.mud, (i * 5 % 3) - 1); if (i % 5 === 1) for (const q of [-1, 0, 1]) R.chain([[S(a) * 19 * k + q, 5, C(a) * 16 * k], [S(a) * 21 * k + q * 2.6, 10 + (q ? 0 : 2), C(a) * 16 * k + 1]], [1, .4], M.grass, q ? 0 : 1); }
    if (p.jaw > .5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3; R.ball([S(a) * (19 + i % 3 * 3), 14 + (i * 5 % 4) * 5, C(a) * 14], 1.3 + (i % 3) * .7, M.mud, i % 3); }
    const F = frame([0, 14 * p.up - 1, -1], p.turn, p.lean); R.ell(F, [0, -2, 0], [12.6, 14, 11.4], M.fur, 0, (x, y, z) => S(x * 13 + y * 9) * S(y * 17 - z * 5) > .72 ? [0, 1] : 0);
    const H = sub(F, [0, 9.6, 4], p.turn * .4, .08); R.ell(H, [0, 0, 0], [10.4, 9, 9.6], M.fur, 0); R.chain([at(H, 0, -.6, 7), at(H, 0, -.4, 14)], [6, 4], M.fur, 0); if (p.jaw > .5) R.ell(H, [0, -5.4, 9], [4, 3.6, 4], M.dark, 0, null, .6);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + p.t * .6; R.chain([at(H, 0, 0, 16.4), at(H, S(a) * 5.2, C(a) * 5.2, 17)], [1.9, 1], M.pink, i % 2, .8); } R.ball(at(H, 0, 0, 18), 2.2, M.pink, 1, .8); for (const s of [-1, 1]) R.chain([at(H, s * 1.4, -4, 13), at(H, s * 1.4, -7, 13.4)], [1.1, .9], M.claw, 1, .5);
    eyes(R, H, 5.4, 2.4, 8.4, [1.1, 1.1, 1], M.claw, 1);
    { const c = sub(H, [0, 6.4, -1.4], 0, -.16); R.ell(c, [0, 0, 0], [9.6, 6, 9.4], M.tin, 0, (x, y, z) => y < -.3 ? null : y < -.1 ? [0, -1] : Math.abs(x) < .09 ? [0, 1] : S(x * 9 + z * 7) > .9 ? [0, -1] : 0); R.ell(c, [0, -1.4, 1.4], [10.6, 1.4, 11.4], M.tin, 0); R.ell(c, [0, 2, 8.4], [3.4, 3.4, 2.2], M.tin, -1); R.ell(c, [0, 2, 9.8], [2.5, 2.5, 1.8], p.glow > .2 ? M.lamp : M.dark, 1, null, .7); }
    for (const s of [-1, 1]) { const a = at(F, s * 9.6, 4, 3), e = V.add(a, [s * (7 + p.hands * 4), -6 + p.hands * 17, 6.4 - p.hands * 4]); R.chain([a, V.mix(a, e, .55), e], [4.4, 4, 3.6], M.fur, 0); const f = along(a, e, [0, 0, 1]); f.o = e; const g = sub(f, [0, 2.4, 1], 0, .35, 0); R.ell(g, [0, 0, 0], [6.4, 4.6, 2.8], M.pink, 0); for (let i = 0; i < 5; i++) { const k = i - 2; R.chain([at(g, k * 2.6, 2.4, .8), at(g, k * 3.4, 8.6 - Math.abs(k), 1.8), at(g, k * 3.6, 12.6 - Math.abs(k) * 1.4, 4)], [1.7, 1.4, .5], M.claw, 0, .4); } }
  }
};

// ---------------------------------------------------------------- rag kite: a torn festival kite with a bird's skull, dives in a straight line
export const kite = {
  mats: { cloth: ['#3a1420', '#74232f', '#ad3a3a', '#d9624a', '#f29468', '#ffcb9c'], cream: ['#4a3d38', '#8c7a68', '#bfac8c', '#e4d5b2', '#f8efd2', '#ffffff'], teal: ['#0f2a34', '#1d4c58', '#2f7278', '#4f9c94', '#86c8b0', '#c8f0d2'], spar: ['#1c120e', '#3e281c', '#66452e', '#8f6644', '#b88c60', '#dcb88a'], bone: ['#4e4436', '#94866a', '#c8bb96', '#ebe1c0', '#fffaE4', '#ffffff'], eye: { e: 1, c: ['#3f9df0', '#5cb8f8', '#86d6fd', '#b8eeff', '#e4fbff', '#ffffff'] }, dark: ['#0c0910', '#140f18', '#1c1622', '#241d2c', '#2c2436', '#342b40'] },
  base: { y: 44, pitch: .5, roll: 0, bend: .1, t: 0, glow: 1, tail: 0, jaw: 0 }, cell: [130, 120, 65, 92], view: .42, line: 1.9,
  anims: {
    idle: { n: 8, fps: 8, loop: 1, fn: t => { const a = t * TAU; return { t, y: 43 + S(a) * 3.4, roll: S(a + 1) * .12, pitch: .42 + C(a) * .08, bend: .12 + S(a * 2) * .08 }; } },
    tell: { n: 5, fps: 9, keys: [[0, {}], [.7, { y: 54, pitch: -.3, bend: .4, jaw: 1, glow: 1.4 }, 'out'], [1, { y: 57, pitch: -.42, bend: .48, jaw: 1, glow: 1.5 }]] },
    atk: { n: 4, fps: 14, loop: 1, hit: .2, fn: t => ({ t, y: 27 + S(t * TAU) * 1, pitch: 1.12, bend: -.16, tail: 1, jaw: 1, glow: 1.5, roll: S(t * TAU) * .1 }) },
  },
  draw(R, p, cl, M) {
    const F = frame([0, p.y, 0], 0, p.pitch, p.roll), hot = p.glow > .2; // the kite lies in the X (span) and Z (length) plane, nose at +z
    const N = [0, 0, 20], L = s => [s * 27, 4 + p.bend * 18, 2], B = [0, -1, -24], O = [0, 3, 2], w = (a, b) => V.mix(a, b, .5), P = v => at(F, ...v);
    for (const s of [-1, 1]) { const l = L(s), cells = [[N, O, l, M.cloth, 0], [O, B, l, M.cream, 0]]; for (const [a, b, c, m, o] of cells) { R.flat([P(a), P(b), P(c)], m, o); } const a = w(N, l), b = w(O, l); R.flat([P([a[0], a[1] + .4, a[2]]), P([b[0], b[1] + .4, b[2]]), P([l[0], l[1] + .4, l[2]])], M.teal, 0, .5); const q = V.mix(O, B, .45), r = V.mix(l, B, .45); R.flat([P([q[0], q[1] + .4, q[2]]), P([r[0], r[1] + .4, r[2]]), P([0, -.4, -24])], M.cloth, -1, .5);
      for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, e = V.mix(l, B, u), f = S(p.t * TAU * 2 + i * 1.3) * 1.6; R.flat([P([e[0] - 2.2 * s, e[1], e[2] + 2]), P([e[0] + 2.2 * s, e[1], e[2] - 2]), P([e[0] + s * 3, e[1] + f - 2, e[2] - 9 - (i * 5 % 3) * 2])], i % 2 ? M.cloth : M.teal, 0); }
      R.chain([P(l), P([l[0] + s * 1, l[1] - 5, l[2] - 3]), P([l[0] + s * 2, l[1] - 9 + S(p.t * TAU) * 2, l[2] - 8])], [1.1, .9, .5], M.cream, 1); R.chain([P(O), P(l)], [1], M.spar, 1, .8); R.chain([P(N), P(l)], [.8], M.spar, 0, .6); R.chain([P(l), P(B)], [.7], M.spar, 0, .5); }
    R.chain([P([0, 1, 21]), P(O), P(B)], [1.3, 1.4, 1], M.spar, 1, 1); { const e = at(F, 0, .8, -6); R.flat([V.add(e, dirOf(F, -5, 1.6, 2)), V.add(e, dirOf(F, 5, 1.6, 2)), V.add(e, dirOf(F, 4.4, 1.2, -5)), V.add(e, dirOf(F, -5, 1.2, -4))], M.teal, 1, 1.4); for (const s of [-1, 1]) R.chain([V.add(e, dirOf(F, s * 5, 1.8, 2)), V.add(e, dirOf(F, s * 3.4, 1.8, .4))], [.6], M.cream, 1, 2); }
    // tail with bows
    { const b = P(B), pts = [b]; for (let i = 1; i < 8; i++) { const u = i / 7, sw = S(p.t * TAU - i * .9) * (2 + i * .7); pts.push(V.add(b, [sw, -u * 26 * (1 - p.tail * .75), -u * (9 + p.tail * 26)])); } R.chain(pts, [.9], M.spar, 1); for (const i of [2, 4, 6]) { const c = pts[i], m = i % 4 ? M.cloth : M.teal; for (const s of [-1, 1]) R.flat([c, V.add(c, [s * 6, 3, 1]), V.add(c, [s * 6.4, -2.6, 0])], m, s > 0 ? 0 : 1, .8); R.ball(c, 1.3, M.cream, 0, 1); } }
    // the skull at the nose
    const H = sub(F, [0, 1, 20], 0, -.3 - p.pitch * .35); R.ell(H, [0, 1.4, 1], [6.4, 6, 6.6], M.bone, 0); R.chain([at(H, 0, 1.6, 6), at(H, 0, .4, 13), at(H, 0, -3.4, 18.4)], [3.9, 2.7, .7], M.bone, 1); { const j = sub(H, [0, -2.4, 4], 0, p.jaw * .5); R.chain([at(j, 0, -.6, 0), at(j, 0, -.8, 10)], [2.7, .9], M.bone, -1); } for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(H, s * .8, .3, .4)))[2] > -.1) { R.ell(H, [s * 4.2, 2.4, 4], [2.5, 2.6, 2.7], M.dark, 0, null, .5); if (hot) R.ell(H, [s * 4.6, 2.4, 4.8], [1.4, 1.5, 1.6], M.eye, 1, null, 1.3); }
    for (let i = -1; i <= 1; i++) R.flat([at(H, i * 2 - 1.4, 6, 0), at(H, i * 2 + 1.4, 6, 0), at(H, i * 5, 13 - Math.abs(i) * 2, -6)], i ? M.teal : M.cloth, 1);
  }
};

// ---------------------------------------------------------------- kiln beetle: a walking stove, lights its own fuse
export const beetle = {
  mats: { clay: ['#2a120e', '#55261a', '#863f28', '#b7613a', '#dd8d56', '#f8c08a'], tile: ['#101a26', '#20344a', '#355673', '#54809c', '#83afc0', '#c2e0e0'], leg: ['#0e0d14', '#1c1b26', '#2e2d3b', '#454554', '#646676', '#8f929e'], brass: ['#331c0c', '#653a14', '#9a5f20', '#cc8d34', '#efbd5a', '#ffe79e'], fire: { e: 1, c: ['#d8380f', '#f4601a', '#ff8c2c', '#ffb546', '#ffde82', '#fffbe0'] }, crack: { e: .95, c: ['#b83010', '#e05018', '#ff7c26', '#ffac42', '#ffd670', '#fff2b8'] }, soot: ['#0c0a0e', '#17141a', '#242027', '#332e36', '#453f48', '#5a535c'] },
  base: { y: 11, t: 0, glow: 1, heat: 0, legs: 0, tip: 0, puff: 1 }, cell: [100, 92, 50, 66], view: .42, line: 1.9,
  anims: {
    idle: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, y: 11 + b * .6, tip: b * .03 }; } },
    tell: { n: 6, fps: 10, loop: 1, fn: t => { const b = S(t * TAU * 2); return { t, y: 14 + b * 1.2, heat: 1, puff: 1.12 + b * .06, glow: 1.6, tip: -.16 + b * .04 }; } },
  },
  draw(R, p, cl, M) {
    const F = frame([0, p.y, 0], 0, p.tip), k = p.puff, heat = p.heat;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 8 - i * 8.4, w = S(p.t * TAU + i * 2 + (s > 0 ? PI : 0)) * p.legs * 3, a = at(F, s * 9, 0, z), e = [s * (20 + (i === 1 ? 2 : 0)), 1 + Math.max(0, w), z * 1.35 + w]; const kn = V.add(V.mix(a, e, .5), [s * 2, 8, 0]); R.chain([a, kn, e], [2.3, 2, .9], M.leg, 0); R.ball(kn, 2.2, M.brass, 0, .3); }
    R.ell(F, [0, 0, 0], [12, 5, 14], M.leg, 0);
    // the kiln: a clay dome with a band of blue tiles, a grate on each flank, a flue
    R.ell(F, [0, 5, -1], [14.6 * k, 14 * k, 15.4 * k], M.clay, 0, (x, y, z) => { if (y < -.34) return [M.leg, 0]; const a = Math.atan2(x, z); if (Math.abs(y + .05) < .13) return [M.tile, Math.abs(S(a * 8)) < .22 ? -2 : S(a * 16) > .4 ? 1 : 0]; if (heat > .3 && Math.abs(S(x * 5 + y * 3 + z) + S(y * 6 - z * 4) * .8) < .17 * heat) return [M.crack, 0]; if (Math.abs(x) < .05 && y > .1) return [0, -2]; return S(a * 5 + y * 9) > .9 ? [0, 1] : 0; });
    for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(F, s * .9, .4, .2)))[2] > .05) { const g = sub(F, [s * 11.6 * k, 12, 2], s * 1.25, -.5); R.ell(g, [0, 0, 0], [5, 4.4, 2], M.fire, 0, (x, y) => Math.abs(S(x * 5.4)) < .3 || Math.hypot(x, y) > .84 ? [M.brass, 0] : [0, y < 0 ? 1 : 0], .9); }
    const T = sub(F, [0, 17.4 * k, -4]); R.chain([at(T, 0, -1, 0), at(T, 0, 7, -1)], [4.3, 3.7], M.clay, 0); const c = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; c.push(at(T, S(a) * 4.2, 8, C(a) * 4.2 - 1)); } R.chain(c, [1.3], M.tile, 1); R.ell(T, [0, 8, -1], [3.4, 1.2, 3.4], p.glow > .2 ? M.fire : M.soot, 1); R.part++;
    if (p.glow > .2) for (let i = 0; i < 6; i++) { const u = i / 5, ph = p.t * TAU + i * 1.2, q = 1 + heat * .8; R.ball(at(T, S(ph) * u * 2, 9 + u * 8 * q, -1), (2.9 - 2.5 * u) * q, M.fire, u < .4 ? 2 : 0); }
    if (heat < .3) for (let i = 0; i < 3; i++) { const u = (i / 3 + p.t) % 1; R.ball(at(T, S(u * 7) * 2.4, 16 + u * 11, -2), 1.3 + u * 1.9, M.soot, 2); }
    // head: a scoop of iron jaws, two hot eyes, copper feelers
    const H = sub(F, [0, 1.4, 14.4], 0, .1); R.ell(H, [0, 1, 0], [8, 5.8, 5.4], M.leg, 1); R.ell(H, [0, 3.4, 1.4], [6.6, 3.4, 4.6], M.clay, 0); eyes(R, H, 4.2, 2, 4.6, [1.7, 1.5, 1.2], p.glow > .2 ? M.fire : M.soot, 1); for (const s of [-1, 1]) { R.chain([at(H, s * 5.4, -1, 3), at(H, s * 8.4, -1.4, 8), at(H, s * 3.4, -1.8, 11.6)], [2.2, 1.8, .7], M.brass, 0); R.chain([at(H, s * 3, 6, 2), at(H, s * 8, 11, 5), at(H, s * 13, 10, 8)], [.9, .8, .5], M.brass, 1); R.ball(at(H, s * 13, 10, 8), 1.5, heat > .3 ? M.fire : M.brass, 1); }
  }
};

// ---------------------------------------------------------------- sack weasel: takes your embers and runs
const WEA = { hipW: 3, leg: [5, 5.4], ank: 1.4, shW: 4.4, shY: 14, arm: [6.4, 6.4], neck: 16.4, neckZ: 1, bow: .5, waist: 1 };
const weaBase = { hip: [0, 10.4, 0], yaw: 0, lean: .2, roll: 0, head: [0, -.1, 0], hr: [-6, -2, 6], hl: [7, 4, -5], fr: [-3.4, 0, 1.4], fl: [3.4, 0, -1], tr: 0, tl: 0, t: 0, glow: 1, full: 1, w: [0, 1, 0] };
export const weasel = {
  mats: { fur: ['#2a130e', '#592a19', '#8c4826', '#bd6d38', '#e19b5c', '#f9cd94'], cream: ['#5a463a', '#a58a70', '#d2ba98', '#efddbe', '#fff6e0', '#ffffff'], hood: ['#0f2430', '#1a4050', '#2b6470', '#438c90', '#72b6ac', '#b4e2ca'], sack: ['#2e2418', '#5c4a30', '#8b724a', '#b89a68', '#dcc492', '#f6e8c0'], patch: ['#4a1a24', '#7e2e38', '#b14c4c', '#d87864', '#f2a988', '#ffd6b8'], rope: ['#33200f', '#6b4720', '#9e7034', '#cb9c54', '#ecc684', '#fff0bf'], ember: { e: .7, c: ['#ff7a1c', '#ff962e', '#ffb347', '#ffd16e', '#ffeaa8', '#ffffff'] }, eye: ['#0b0a10', '#0b0a10', '#15121a', '#1f1b25', '#1f1b25', '#1f1b25'], shine: { e: .7, c: ['#ffe9a8', '#ffe9a8', '#fff3cc', '#ffffff', '#ffffff', '#ffffff'] } },
  base: weaBase, cell: [100, 96, 50, 74], view: .42, line: 1.9,
  anims: {
    idle: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 10.2 + b * .4, 0], head: [S(t * TAU) * .4, -.08, 0], hr: [-5, -1 + b, 7] }; } },
    atk: { n: 5, fps: 13, hit: .35, keys: [[0, { hip: [0, 8.6, -4], lean: .5, hr: [-7, 4, -4] }], [.4, { hip: [0, 9.4, 7], lean: 1.05, hr: [-1, 3, 15], head: [0, -.7, 0], fr: [-3.4, 0, 13], fl: [3.6, 1, -9], tl: .9 }, 'in'], [.7, { hip: [0, 9.6, 8], lean: 1, hr: [-1, 2, 14], head: [0, -.7, 0], fr: [-3.4, 0, 13], fl: [3.6, 1, -9], tl: .9 }], [1, { hip: [0, 10, 3], lean: .4 }]] },
  },
  draw(R, p, cl, M) {
    const b = biped(WEA, p), ch = b.chest, H = b.neck;
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [3.1, 2.3, 1.8], M.fur); R.ell(frame(L.end, L.s * .3, L.tip), [0, -.4, 2], [2.1, 1.3, 4], M.eye, 2); }
    { const a = at(b.hipF, 0, 0, -3), sw = S(p.t * TAU) * 2; R.chain([a, V.add(a, [sw * .5 - 3, -2, -7]), V.add(a, [sw - 8, 1, -12]), V.add(a, [sw - 12, 7, -13])], [2.4, 3, 3.2, 1], M.fur, 0); R.ball(V.add(a, [sw - 12, 8, -13]), 1.9, M.eye, 2); }
    // the sack over the left shoulder, patched and glowing at the mouth
    { const c = at(ch, 5.4, 7, -11.4), f = sub({ ...ch, o: c }, [0, 0, 0], .2, -.2 - p.lean * .5, .1), w = p.full; R.ell(f, [0, 0, 0], [12.4 * w, 13 * w, 11 * w], M.sack, 0, (x, y, z) => { if (x > .1 && x < .62 && y > -.4 && y < .16 && z < .1) return (Math.abs(x - .13) < .05 || Math.abs(x - .59) < .05 || Math.abs(y + .37) < .05 || Math.abs(y - .13) < .05) && S(x * 40 + y * 40) > 0 ? [M.rope, 1] : [M.patch, 0]; if (x < -.3 && y < .2 && y > -.24 && z < .4 && x > -.76) return [M.hood, 0]; return S(Math.atan2(x, z) * 6 + y * 2) > .86 && y > .1 ? [0, -1] : 0; }); R.ell(f, [0, -9 * w, 1], [9, 5, 8], M.sack, -1); const n = at(f, -1, 13 * w, 3); R.ell({ ...f, o: n }, [0, 0, 0], [4.4, 3, 4.4], M.rope, 0); R.ell({ ...f, o: n }, [0, 3.4, 0], [6, 3.4, 6], M.sack, 1); if (p.glow > .2) { for (const [x, y, z] of [[-2, 5, 1], [2, 6, 0], [0, 7.4, 2], [3.6, 4.6, 3]]) R.ball(at({ ...f, o: n }, x, y, z), 1.9, M.ember, x > 0 ? 1 : 0, .3); } R.chain([n, V.mix(n, b.hl.end, .5), b.hl.end], [1.2], M.rope, 0); }
    R.ell(b.hipF, [0, 1, 0], [4.8, 5, 4.4], M.fur); R.chain([at(b.hipF, 0, 2, 0), at(ch, 0, 6, 0), at(ch, 0, 13, .4)], [4.8, 4.7, 4.2], M.fur, 0); R.ell(ch, [0, 7, 2.3], [3, 7.6, 3], M.cream, 0); R.ell(ch, [0, 0, 0], [5.6, 1.4, 5.2], M.rope, 0);
    for (const L of [b.hr, b.hl]) { R.chain([L.a, L.mid, L.end], [2.1, 1.8, 1.6], M.fur, L.s < 0 ? 0 : 1); R.ball(L.end, 2, M.eye, 2, .2); if (L.s < 0) for (const q of [-1, 0, 1]) R.chain([L.end, V.add(L.end, V.add(V.mul(V.norm(V.sub(L.end, L.mid)), 3.4), V.mul(ch.X, q * 1.3)))], [.7, .4], M.cream, 1, .4); }
    // hood with holes for the ears, long snout, black mask
    R.ell(H, [0, 3.4, 0], [5.8, 5.4, 5.8], M.fur, 0); R.chain([at(H, 0, 2.4, 4), at(H, 0, 1.4, 11)], [4, 2.1], M.fur, 1); R.chain([at(H, 0, .6, 4.4), at(H, 0, .2, 10)], [3.2, 1.6], M.cream, 0); R.ball(at(H, 0, 2.1, 12.4), 1.5, M.eye, 1, .3); R.ell(H, [0, 4.2, .8], [6, 1.9, 6.2], M.eye, 1, (x, y, z) => z > .05 ? 0 : null, .3);
    for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(H, s * .6, .1, .75)))[2] > .05) R.ell(H, [s * 3.2, 4.6, 5.4], [1.2, 1.3, 1], M.shine, 1, null, .9);
    R.ell(H, [0, 4.4, -1.2], [6.8, 6.8, 6.4], M.hood, 0, (x, y, z) => z > .2 && y < .42 ? null : z > .1 && y < .6 ? [0, 1] : 0); R.chain([at(H, 0, 9, -4), at(H, 0, 9, -8.4), at(H, 1, 5.4, -11)], [3, 2, .7], M.hood, 0); for (const s of [-1, 1]) { R.ell(sub(H, [s * 5, 8.6, 0], 0, 0, -s * .5), [0, 2, 0], [2.4, 3.2, 1.5], M.fur, 0, (x, y, z) => z > .2 && Math.hypot(x, y) < .6 ? [M.patch, 1] : 0, .5); } R.ell(ch, [0, 14.4, .4], [5.8, 2.5, 5.2], M.hood, 0); R.flat([at(ch, -2, 13, 5), at(ch, 2, 13, 5), at(ch, 3.4, 7, 5.8), at(ch, 0, 8.4, 6)], M.hood, 1, .4);
  }
};
