// The creatures of the highlands, the bridges and the lake, chapter 2: griffin, orc and frost ogre. Drawn in a worker when their land is entered, never before. Pixels as units, facing +z.
import { V, Raster, frame, at, sub, dirOf } from './raster.js';
import { S, C, PI, TAU, abs, fl, hash, loft, curve, fur, claws } from './sweep.js';
const SHARE = [1, 1, 1, 3, 3], FRONT = [0, 1, 1, 3, 3]; // drawn from the front and from the back, like the other great ones; FRONT: also straight on
// everything drawn after this is turned about a point: [pivot, yaw, pitch, roll, shift]. Nothing to turn: drawn as it stands
const turn = (R, ...L) => { delete R.dir; delete R.pt; const T = L.filter(l => l[1] || l[2] || l[3] || l[4]).map(l => [l[0], frame([0, 0, 0], l[1], l[2], l[3] || 0), l[4] || [0, 0, 0]]); if (!T.length) return; const dir = Raster.prototype.dir;
  R.dir = v => { for (const t of T) v = dirOf(t[1], v[0], v[1], v[2]); return dir.call(R, v); }; R.pt = v => { for (const [o, f, a] of T) v = V.add(V.add(o, a), dirOf(f, v[0] - o[0], v[1] - o[1], v[2] - o[2])); const d = dir.call(R, v); return [R.cx + d[0] * R.s, R.cy - d[1] * R.s, d[2] * R.s]; }; };
const to = (a, ...L) => { for (const [b, k] of L) if (k) a = V.mix(a, b, k); return a; }, num = (a, ...L) => { for (const [b, k] of L) a += (b - a) * k; return a; };
const DARK = ['#050509', '#08080e', '#0c0c14', '#12121c', '#1a1a26', '#242432'], TOOTH = ['#33261a', '#8f7a58', '#c0ab82', '#e3d2ac', '#f7eed4', '#ffffff'], IRON = ['#0c0e14', '#20242e', '#3a414e', '#5a6474', '#8a96a6', '#d0dae4'], LEATHER = ['#160e0e', '#33211c', '#54382a', '#7a543c', '#a07854', '#c8a078'], WOOD = ['#140d0b', '#2c1e18', '#4a3426', '#6c4e38', '#90704e', '#b8966c'], ICE = { e: .4, c: ['#1c4a86', '#3272b4', '#56a0d8', '#8ccaf0', '#c4ebfc', '#ffffff'] }, MAW = ['#1a070a', '#3a0f14', '#5e1a1c', '#842a24', '#ac4430', '#d06a44'];
const eye = (R, M, F, x, y, z, r, k = 1) => { for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(F, s * .6, .1, .75)))[2] > -.02) { R.ell(F, [s * x, y, z], [r * 1.5, r * 1.35, r * 1.3], M.dark, 0, null, .6); R.ell(sub(F, [s * x, y, z], 0, 0, s * .3), [0, 0, 0], [r * 1.25, r * .85 * k, r], M.eye, -2, null, 3.4); } };
const lobe = (R, m, a, b, w, o = 0, bias = .4, hint = null) => { const d = V.sub(b, a), L = V.len(d); loft(R, [a, V.add(a, V.mul(d, .45)), V.add(a, V.mul(d, .85)), b], [[w * .7, 1], [w, 1.1], [w * .8, .9], [.8, .5]], m, { o, bias, N: 10, step: L / 5, caps: 0, hint: hint || V.norm([d[2] + .01, 0, -d[0]]), pat: (s, q) => abs(abs(q) - PI) < .22 || abs(q) < .22 ? 1 : s > L * .82 ? -1 : fl(s / 3) % 3 ? 0 : -1 }); };
// ---------------------------------------------------------------- Griffin
export const griffin = {
  mats: { fur: ['#1c100c', '#3c2417', '#664023', '#946234', '#c08c4c', '#ecc684'], feather: ['#160f12', '#33221f', '#583c2c', '#83603e', '#b28a58', '#e2c48c'], head: ['#2c2830', '#6a6266', '#a49a94', '#d0c8ba', '#eee8d8', '#ffffff'], wing: ['#0c0d16', '#1d2130', '#343c50', '#56617a', '#8792a4', '#ccd2d6'], beak: ['#2a1608', '#6a3c0c', '#aa6a14', '#dc9a28', '#f8c854', '#fff0a8'], claw: ['#0c0b10', '#1c1a22', '#34323c', '#54525c', '#807e86', '#b4b2b4'], maw: MAW, dark: DARK, eye: { e: 1, c: ['#ff9d2e', '#ffb03a', '#ffc64f', '#ffd96b', '#fff0b0', '#ffffff'] } },
  base: { y: 0, up: 0, jaw: 0, t: 0, paw: 0, cut: 0, sweep: 0, down: 0, low: 0, air: 0, nod: 0, lean: 0, roll: 0, tw: 0, walk: 0, step: 0 }, cell: [340, 300, 170, 190], view: .42, line: 2.3, atlas: 2048,
  anims: {
    idle: { n: 4, fps: 4, loop: 1, fn: t => ({ t, y: S(t * TAU) * 1 }) },
    run: { n: 6, fps: 9, loop: 1, fn: t => ({ t, y: S(t * TAU * 2) * 1.4, walk: 1, step: t, low: .12 + S(t * TAU * 2) * .05 }) },
    tell: { n: 3, fps: 6, keys: [[0, { up: .35, paw: .3, y: -3 }], [.5, { up: 1, paw: 1, jaw: .5, y: 3 }], [1, { up: 1, paw: 1, jaw: .5, y: 3 }]] },
    atk: { n: 3, fps: 9, hit: .3, keys: [[0, { up: .5, sweep: .5, air: .5, low: .4, jaw: .5, y: 6 }], [.5, { sweep: 1, air: 1, low: .75, jaw: .6, y: 12, lean: .1 }], [1, { sweep: 1, down: .35, air: 1, low: .75, jaw: .6, y: 10, lean: .1 }]] },
    tell2: { n: 2, fps: 4, dirs: SHARE, keys: [[0, { paw: .6, up: .1 }], [1, { paw: 1, up: .25, jaw: .4, y: 2, tw: .12 }]] },
    atk2: { n: 3, fps: 10, hit: .3, dirs: SHARE, keys: [[0, { paw: .6, cut: .3, jaw: .5, up: .2 }], [.5, { cut: 1, jaw: .6, low: .35, tw: -.12, up: .1 }], [1, { cut: .6, jaw: .2, low: .2 }]] },
    leap: { n: 4, fps: 6, dirs: SHARE, keys: [[0, { up: .5, y: -10, low: .2 }], [.45, { up: 1, y: -13, low: .3, jaw: .3 }], [.75, { down: 1, air: .6, y: 6, low: .1, jaw: .5 }], [1, { up: .7, air: 1, y: 8, jaw: .5 }]] },
    dive: { n: 1, fps: 4, loop: 1, dirs: SHARE, fn: () => ({ up: 1, air: 1, low: .5, jaw: .7, y: 6 }) },
    hurt: { n: 2, fps: 8, dirs: SHARE, keys: [[0, { up: .4, nod: -.4, jaw: .5, y: -2, lean: -.12 }], [1, { up: .15, nod: -.15, jaw: .2 }]] },
    stagger: { n: 3, fps: 4, loop: 1, dirs: SHARE, fn: t => ({ t, y: -13 + S(t * TAU) * 1.4, low: .8 + S(t * TAU) * .06, sweep: .5, down: .5, jaw: .35 + S(t * TAU) * .15, nod: .15 }) },
    die: { n: 5, fps: 6, dirs: SHARE, keys: [[0, { up: .6, nod: -.4, jaw: .7, lean: -.15 }], [.4, { up: .3, down: .5, y: -12, low: .4, jaw: .5 }], [.75, { sweep: .7, down: .6, y: -22, low: .9, roll: .12, jaw: .3 }], [1, { sweep: .8, down: .5, y: -26, low: 1, roll: .2, nod: .3, jaw: .1 }]] },
  },
  draw(R, p, cl, M) {
    turn(R, [[0, 20, 0], p.tw, p.lean, p.roll]); const y = p.y, u = p.up, lo = p.low, N = (a, b) => to(a, [b, lo]), f = fur({ L: 7, W: 1.7 }), plume = (s, a, r) => { const L = 6.4, W = 6, row = fl(s / L), x = a * r / W + (row & 1) * .5, w = x - fl(x) - .5, v = s / L - row; return v > 1 - w * w * 2.4 - .2 ? -2 : abs(w) < .07 ? 1 : 0; };
    loft(R, [[0, 40 + y, -30], [0, 42 + y, -18], [0, 41 + y, 0], [0, 45 + y + u * 3, 17]], [[10, 12], [13, 14], [12, 13], [14, 17]], M.fur, { pat: f, N: 30 });
    loft(R, [[0, 44 + y + u * 3, 12], N([0, 55 + y + u * 4, 25], [0, 47 + y, 34]), N([0, 68 + y + u * 5, 29], [0, 46 + y, 49]), N([0, 75 + y + u * 5, 33], [0, 45 + y, 57])], [[15, 17], [13, 14], [10, 10.4], [8.6, 9]], M.feather, { pat: plume, N: 30 });
    { const t = S(p.t * TAU) * 5, c = curve([[0, 44 + y, -40], [t * .4, 40, -56], [t, 32, -68], [t * 1.5, 38, -80]], 3); R.chain(c, c.map(() => 3), M.fur, 0); const e = c.at(-1); for (let i = 0; i < 9; i++) R.chain([e, V.add(e, [(hash(i) - .5) * 9, (hash(i, 2) - .3) * 9, -8 - hash(i, 3) * 6])], [3.6, .5], M.feather, i % 3 - 1, .4); }
    for (const s of [-1, 1]) { const g1 = (p.step + (s > 0 ? 0 : .5)) * TAU, hz = p.walk * S(g1) * 10, hl = p.walk * Math.max(0, C(g1)) * 7, fz = p.walk * S(g1 + PI) * 11, fl_ = p.walk * Math.max(0, C(g1 + PI)) * 8, A = p.air, foot = to([s * 12, 4 + hl, -26 + hz], [[s * 12, 22 + y, -62], A]); loft(R, [[s * 8, 40 + y, -22], to([s * 13, 25 + hl * .6, -14 + hz * .5], [[s * 13, 32 + y, -38], A]), to([s * 12, 14 + hl, -30 + hz], [[s * 12, 28 + y, -52], A]), foot], [[9, 13], 7, 4.2, 4], M.fur, { pat: f }); R.ell(frame(V.add(foot, [0, -1, 5])), [0, 0, 0], [5.4, 3.4, 7.4], M.fur, 0); claws(R, M.claw, V.add(foot, [0, -2.4, 7]), 4, 3, 6, 3, 3);
      const P = s > 0 ? p.paw : 0, K = s > 0 ? p.cut : 0, g = num(P, [.6, K], [.8, A]), a = [s * 11, 44 + y, 16], e = to([s * 14, 26 + fl_ * .7, 18 + fz * .5], [[s * 17, 38, 34], P], [[s * 13, 40 + y, 38], K], [[s * 14, 32 + y, 32], A]), h = to([s * 13.6, 5 + fl_, 23 + fz], [[s * 15, 40, 50], P], [[-4, 20, 60], K], [[s * 13, 18 + y, 50], A]), G = (a, b) => b + (a - b) * g; loft(R, [a, V.mix(a, e, .7), e], [[8, 12], 7, 4.6], M.feather, { pat: plume }); loft(R, [e, h], [4, 3.2], M.beak, { pat: q => q % 3.4 > 2.5 ? -2 : 0 }); for (const q of [-1, 0, 1]) R.chain([h, V.add(h, [q * 5, G(3, -2), 6]), V.add(h, [q * 7, G(-1, -3.4), 12]), V.add(h, [q * 7.6, G(-6, -4.8), 15])], [2.8, 2.2, 1.8, .4], M.beak, 0, .5); for (const q of [-1, 0, 1]) R.chain([V.add(h, [q * 7, G(-1, -3.2), 12]), V.add(h, [q * 7.8, G(-9, -4.8), 17])], [2, .4], M.claw, 1, 1.5);
      // wings: folded along the flanks, raised, laid back for the swoop, or beaten down
      const sh = [s * 10, 53 + y, 8], w = p.sweep, dn = p.down, el = to([s * 19, 63 + y, -12], [[s * 32, 82 + y, -4], u], [[s * 37, 64 + y, 2], w], [[s * 35, 52 + y, 0], dn]), wr = to([s * 20, 60 + y, 15], [[s * 62, 100 + y, 4], u], [[s * 74, 70 + y, -8], w], [[s * 68, 38 + y, 6], dn]);
      const n = 11; for (const [row, len, wid, mat, bi] of [[0, 1, 6.6, M.wing, .2], [1, .66, 6.4, M.wing, 1.6], [2, .40, 6, M.feather, 3]]) for (let i = 0; i < n; i++) { const k = i / (n - 1), o = k < .45 ? V.mix(sh, el, k / .45) : V.mix(el, wr, (k - .45) / .55), d = V.norm(to(V.norm([s * .10, -.46 + k * .16, -1]), [V.norm([s * (.10 + k * 1.05), -1 + k * 1.15, -.35]), u], [V.norm([s * (.15 + k * .85), -.16, -1 + k * .4]), w], [V.norm([s * (.25 + k * .8), -.7 + k * .3, -.7]), dn])), L = num(30 + k * 24, [34 + 22 * S(k * 2.2), Math.max(u, w, dn)]) * len, e = V.add(o, V.mul(d, L)); if (y < -4) { o[1] = Math.max(4, o[1]); e[1] = Math.max(2, e[1]); } lobe(R, mat, o, e, wid, (row === 1 ? 1 : 0) - (i % 2 ? 1 : 0), bi + i * .05, w > .5 ? V.norm([-d[2], .25, d[0]]) : u > .5 || dn > .5 ? V.norm([-d[1], d[0], 0]) : V.norm([0, d[2], -d[1]])); }
      loft(R, [sh, el, wr], [[7, 7], 5.6, 4.2], M.feather, { pat: plume, hint: [0, 0, 1], bias: 3.4 }); }
    // ruff of long feathers, then the pale head
    for (let i = 0; i < 40; i++) { const a = i / 20 * TAU, k = i >= 20 ? 1 : 0, x = S(a), z = C(a), o = to([x * (10 + k), 72 + y + u * 5 - k * 7, 31 + z * 9 - k * 2], [[x * (10 + k), 50 + y - k * 3 + z * 3, 50 - k * 7 + z * 3], lo]), L = 13 + hash(i) * 6; lobe(R, k ? M.feather : M.head, o, V.add(o, [x * 8, -L, z * 8]), 3.2, i % 2 ? 0 : -1, .6 - k * .4); }
    const H = sub(frame([0, 0, 0]), N([0, 80 + y + u * 5, 36], [0, 48 + y, 67]), S(p.t * TAU) * .10, .10 - u * .12 + p.nod), Q = (a, b, c) => at(H, a, b, c); R.ell(H, [0, 0, 0], [10.4, 10.6, 12], M.head, 0, (x, b, z) => hash(fl(Math.atan2(x, b) * 6), fl(z * 5)) > .78 ? -1 : 0);
    loft(R, [Q(0, 1, 7), Q(0, 1.6, 14), Q(0, -.6, 20), Q(0, -6, 23.4), Q(0, -10, 22.4)], [[5.2, 5.6], [4.2, 4.8], [3.4, 3.9], [2.1, 2.3], [.5, .5]], M.beak, { pat: (q, a) => q < 3 ? 1 : abs(a) < .3 ? 1 : 0, N: 18 }); const J = sub(H, [0, -3, 7], 0, p.jaw + .04); loft(R, [at(J, 0, -1.4, 0), at(J, 0, -1.6, 8), at(J, 0, -1, 12.6)], [[4.8, 2.4], [3.2, 1.8], [.8, .7]], M.beak, { o: -1, N: 14 }); if (p.jaw > .2) loft(R, [at(J, 0, 1, 0), at(J, 0, .8, 9)], [3.4, 1.4], M.maw, { bias: .8, N: 10 });
    for (const s of [-1, 1]) { loft(R, [Q(s * 5.4, 5, 11), Q(s * 8.8, 6.4, 6), Q(s * 10.6, 7.4, -1)], [1, 2.6, 1], M.feather, { bias: 1.6, N: 10 }); lobe(R, M.feather, Q(s * 6, 8, -1), Q(s * 11, 18, -8), 3.2, 0, .8); lobe(R, M.head, Q(s * 5, 8, 1), Q(s * 7.4, 14, -5), 2.2, 0, 1.4); R.ball(Q(s * 3.4, 3.4, 15.4), .9, M.dark, 0, 1.6); } eye(R, M, H, 7.4, 3, 8, 2.1, .9);
  }
};
// two-legged ones share this: legs, trunk, arms
const limb = (R, m, a, e, h, r, pat, o = 0) => loft(R, [a, V.mix(a, e, .45), e, V.mix(e, h, .4), h], [r[0], r[0] * 1.02, r[1], r[1] * 1.12, r[2]], m, { pat, hint: [0, 0, 1], o });
const fist = (R, m, h, r) => { R.ell(frame(h), [0, 0, 0], [r, r * .95, r], m, 0); for (let i = 0; i < 4; i++) R.ell(frame(V.add(h, [(i - 1.5) * r * .48, r * .1, r * .72])), [0, 0, 0], [r * .30, r * .52, r * .40], m, i % 2 ? 0 : 1, null, .4); };
const skinPat = (s, a, r) => { const h = hash(fl(a * r / 5), fl(s / 5)); return h > .9 ? -1 : h < .06 ? 1 : 0; };
// ---------------------------------------------------------------- Frost ogre: a mountain of a man, a pine trunk for a club
export const ogre = {
  mats: { skin: ['#141c2c', '#2e4058', '#506a86', '#7894aa', '#a6c0cc', '#dceaec'], belly: ['#1e2434', '#465468', '#6e8092', '#98aab4', '#c4d2d4', '#eef4f0'], hide: ['#17110f', '#372a22', '#5c4836', '#836a4e', '#ac9270', '#d8c4a0'], beard: ['#2a3040', '#5c667a', '#8e9aaa', '#bcc6d0', '#e0e8ec', '#ffffff'], horn: ['#120f16', '#302a34', '#554c54', '#827670', '#b0a490', '#dccfb2'], wood: WOOD, iron: IRON, ice: ICE, tooth: TOOTH, leather: LEATHER, dark: DARK, maw: MAW, eye: { e: 1, c: ['#6fe0ff', '#8ae8ff', '#a8f0ff', '#c8f8ff', '#e8fdff', '#ffffff'] } },
  base: { y: 0, up: 0, jaw: .05, t: 0, down: 0, side: 0, ang: 0, open: 0, lean: 0, tw: 0, nod: 0, fall: 0, walk: 0, step: 0, blow: 0 }, cell: [460, 440, 230, 270], view: .42, scale: 1.25, line: 2.5, atlas: 2048,
  anims: {
    idle: { n: 3, fps: 3, loop: 1, fn: t => ({ t, y: S(t * TAU) * 1.4 }) },
    run: { n: 6, fps: 7, loop: 1, dirs: [0, 1, 1, 3, 4], fn: t => ({ t, y: abs(S(t * TAU)) * 2.4 - 1, tw: S(t * TAU) * .12, lean: .08, walk: 1, step: t }) },
    tell: { n: 3, fps: 6, dirs: FRONT, keys: [[0, { up: .4, y: -2, lean: .06 }], [.5, { up: 1, jaw: .4, y: 1 }], [1, { up: 1, jaw: .5, y: 1 }]] },
    atk: { n: 3, fps: 9, hit: .3, dirs: FRONT, keys: [[0, { up: .7, jaw: .6, lean: .1 }], [.5, { down: 1, jaw: .7, y: -8, lean: .5 }], [1, { down: 1, jaw: .3, y: -7, lean: .46 }]] },
    tell2: { n: 2, fps: 4, dirs: SHARE, keys: [[0, { side: .6, ang: -1.2, tw: -.25 }], [1, { side: 1, ang: -1.7, tw: -.55, jaw: .3, y: -3 }]] },
    atk2: { n: 3, fps: 10, hit: .3, dirs: SHARE, keys: [[0, { side: 1, ang: -1, tw: -.3, jaw: .5, y: -3 }], [.5, { side: 1, ang: .1, tw: .15, jaw: .6, y: -5, lean: .15 }], [1, { side: 1, ang: .9, tw: .5, jaw: .3, y: -3, lean: .1 }]] },
    breath_w: { n: 3, fps: 3, dirs: FRONT, keys: [[0, { open: .3, lean: -.06 }], [.5, { open: .8, lean: -.2, nod: -.2, jaw: .35, y: 3 }], [1, { open: 1, lean: -.26, nod: -.3, jaw: .5, y: 4 }]] },
    breath: { n: 2, fps: 8, loop: 1, dirs: FRONT, fn: t => ({ open: .8, lean: .34 + t * .04, nod: -.22, jaw: 1.1, y: -5, blow: 1 }) },
    hurt: { n: 1, fps: 4, dirs: SHARE, fn: () => ({ lean: -.2, nod: -.25, jaw: .5, tw: .15 }) },
    stagger: { n: 2, fps: 3, loop: 1, dirs: SHARE, fn: t => ({ t, y: -12 + S(t * TAU + 1) * 1.4, lean: .4 + S(t * TAU + 1) * .05, nod: .3, jaw: .4, tw: S(t * TAU + 1) * .1 }) },
    die: { n: 4, fps: 5, dirs: SHARE, keys: [[0, { lean: -.2, nod: -.3, jaw: .8 }], [.4, { y: -8, fall: .3, lean: -.12, jaw: .7, open: .4 }], [.75, { y: -4, fall: .8, open: .8, jaw: .5 }], [1, { fall: 1, open: 1, jaw: .3 }]] },
  },
  draw(R, p, cl, M) {
    const y = p.y, u = p.up, f = fur({ L: 9, W: 2.2 }), w = p.fall, lie = [[0, 0, -10], 0, -1.42 * w, 0, w ? [0, 12 * w, 24 * w] : null], stand = () => turn(R, lie); stand();
    for (const s of [-1, 1]) { const g = (p.step + (s > 0 ? 0 : .5)) * TAU, z = p.walk * S(g) * 12, l = p.walk * Math.max(0, C(g)) * 8; limb(R, M.skin, [s * 15, 44 + y, 0], [s * 21, 25 + l * .6, 6 + z * .7], [s * 20, 7 + l, 1 + z], [15, 11, 9.6], skinPat); R.ell(frame([s * 21, 5 + l, 6 + z]), [0, 0, 0], [10.6, 5.6, 15], M.skin, 0); for (let i = 0; i < 4; i++) R.ell(frame([s * 21 + (i - 1.5) * 5, 4 + l, 19 + z]), [0, 0, 0], [2.8, 3, 3.6], M.belly, 1); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; R.chain([[s * 20.4 + S(a) * 10, 21 + l, 3 + z + C(a) * 10], [s * 20.6 + S(a) * 13, 9 + l + hash(i, s) * 3, 3 + z + C(a) * 13]], [3.6, .8], M.hide, i % 3 - 1, .5); } }
    // belly and chest, and everything above the hips, turn together
    turn(R, [[0, 42 + y, 0], p.tw, p.lean], lie);
    loft(R, [[0, 36 + y, 0], [0, 52 + y, 6], [0, 70 + y, 5], [0, 88 + y, 0], [0, 100 + y, -1]], [[22, 18], [32, 29], [31, 27], [33, 21], [20, 15]], M.skin, { N: 40, pat: (q, a, r) => abs(a) > 2.15 + S(q * .1) * .1 && q < 44 ? [M.belly, hash(fl(a * 9), fl(q / 6)) > .9 ? -1 : 0] : skinPat(q, a, r) }); R.ell(frame([0, 50 + y, 34]), [0, 0, 0], [2.2, 2.8, 1.4], M.dark, 1, null, 1.4);
    // a loincloth of hides, a belt with an iron plate
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = S(a), z = C(a), o = [x * 28, 42 + y, 3 + z * 24]; R.chain([o, V.add(o, [x * 4, -9, z * 4]), V.add(o, [x * 4, -17 - hash(i) * 6 - (abs(x) < .4 ? 6 : 0), z * 4])], [4.8, 4, 1], M.hide, i % 3 - 1, .4); } { const c = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU; c.push([S(a) * 30, 43 + y, 3 + C(a) * 26.5]); } R.chain(c, c.map(() => 3.2), M.leather, 0, 1); R.ell(frame([0, 43 + y, 30.6]), [0, 0, 0], [8, 7, 2.6], M.iron, 0, (x, b) => { const d = Math.hypot(x, b); return d > .74 ? 1 : d > .62 ? -2 : 0; }, 2.4); }
    // scars, a strap over the chest, fur over one shoulder
    for (const [x, b, l] of [[12, 74, 9], [16, 72, 7]]) R.chain([[x, b + y, 30 - abs(x) * .16], [x + 4, b - l + y, 31 - abs(x) * .2]], [1, .8], M.maw, 0, 2.4); { const c = []; for (let i = 0; i <= 14; i++) { const k = i / 14, X = 25 - k * 51; c.push([X, 95 + y - k * 42, 7 + 27 * Math.sqrt(Math.max(0, 1 - (X / 33) ** 2)) - (1 - k) * 5]); } R.chain(c, c.map(() => 3), M.leather, 0, 3); }
    for (let i = 0; i < 46; i++) { const a = i / 23 * TAU, k = i >= 23 ? 1 : 0, x = S(a), z = C(a), o = [-25 + x * (12 + k * 5), 101 - k * 7 + y, z * (13 + k * 4)], L = 12 + hash(i) * 7; R.chain([o, V.add(o, [x * 6, -L * .5, z * 5]), V.add(o, [x * 7, -L, z * 5])], [4.4, 3.6, .8], i % 7 === 3 ? M.ice : M.hide, hash(i, 2) > .6 ? 1 : hash(i, 2) < .25 ? -1 : 0, 1.6); } R.ell(frame([-25, 100 + y, 0]), [0, 0, 0], [15, 8, 15], M.hide, 0, null, 1);
    // left hand hangs, right hand has the club
    const o_ = p.open, sd = p.side, dw = p.down, lh = to([45, 40 + y, 12], [[44, 62 + y, 28], u], [[52, 62 + y, -6], sd], [[4, 62 + y, 42], dw], [[60, 58 + y, -8], o_]), le = to([44, 64 + y, 0], [[48, 74 + y, 10], u], [[48, 72 + y, -8], sd], [[34, 68 + y, 22], dw], [[50, 76 + y, -8], o_]); limb(R, M.skin, [31, 88 + y, 0], le, lh, [14, 11, 9], skinPat); fist(R, M.skin, lh, 10.5); for (const k of [.30, .42]) { const o = V.mix(le, lh, k + .28); R.ell(frame(o), [0, 0, 0], [12, 2.6, 12], M.iron, 0, null, .8); }
    const sa = S(p.ang), ca = C(p.ang), re = to([-46, 66 + y, 4], [[-54, 102 + y, 6], u], [[-42 + sa * 8, 72 + y, 8 + ca * 14], sd], [[-32, 70 + y, 26], dw], [[-50, 72 + y, -8], o_]), rh = to([-45, 44 + y, 24], [[-46, 128 + y, 14], u], [[-16 + sa * 40, 60 + y, 8 + ca * 40], sd], [[-8, 64 + y, 46], dw], [[-60, 54 + y, 0], o_]); limb(R, M.skin, [-31, 88 + y, 0], re, rh, [14, 11, 9], skinPat); const d = V.norm(to(V.norm([-.18, .92, .30]), [V.norm([.62, .52, -.30]), u], [V.norm([sa, -.10, ca]), sd], [V.norm([.12, .02, 1]), dw], [V.norm([-.5, .8, -.1]), o_])), A = V.add(rh, V.mul(d, -16)), T = V.add(rh, V.mul(d, 66 + 4 * u)); loft(R, [A, rh, V.mix(rh, T, .5), T], [3.8, 4.6, 8.6, 12.4], M.wood, { hint: [1, 0, 0], pat: (q, a, r) => hash(fl(a * r / 2.6), fl(q / 16)) > .7 ? -1 : hash(fl(a * r / 2.6), fl(q / 11)) < .12 ? 1 : 0 }); fist(R, M.skin, rh, 10.5);
    for (const k of [.58, .86]) { const o = V.add(rh, V.mul(d, 66 * k)), F = frame(o); const c = []; const X = V.norm(V.cross(d, [0, 0, 1])), Y = V.cross(d, X); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 5.4 + k * 8; c.push(V.add(o, V.add(V.mul(X, S(a) * r), V.mul(Y, C(a) * r)))); } R.chain(c, c.map(() => 2.1), M.iron, 0, .8); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + k, n = V.add(V.mul(X, S(a)), V.mul(Y, C(a))), b = V.add(V.add(o, V.mul(d, 5)), V.mul(n, 6 + k * 6)); R.chain([b, V.add(b, V.mul(n, 11))], [3, .4], M.ice, i % 2, .6); } }
    // a small head sunk between the shoulders
    const H = sub(frame([0, 0, 0]), [0, 106 + y, 14], S(p.t * TAU) * .05, .14 - u * .1 + p.nod), Q = (a, b, c) => at(H, a, b, c); R.ell(H, [0, 3, -2], [14.4, 14, 14], M.skin, 0, (x, b, z) => hash(fl(x * 5), fl(b * 5)) > .9 ? -1 : 0); R.ell(H, [0, -5, 3], [14.6, 9, 12.6], M.skin, 0); 
    R.ell(H, [0, 0, 14], [4.6, 4.2, 4.4], M.skin, 1, null, .6); for (const s of [-1, 1]) { R.ball(Q(s * 2, -2, 17.4), 1, M.dark, 0, 1.6); loft(R, [Q(s * 1.6, 6.4, 12.6), Q(s * 7, 8.4, 11), Q(s * 13, 8, 5)], [2.4, 3.4, 1.4], M.skin, { o: 1, bias: 1.2, N: 12 }); loft(R, [Q(s * 12, 1, 0), Q(s * 20, 4, -2), Q(s * 25, 6, -5)], [[3.4, 5], [3, 4], [.6, .8]], M.skin, { hint: [0, 0, 1], N: 12 }); loft(R, [Q(s * 9, 12, 0), Q(s * 17, 17, 1), Q(s * 21, 25, 4), Q(s * 19, 32, 8)], [4.8, 4, 2.8, .5], M.horn, { N: 14, hint: [0, 0, 1], pat: q => q % 4.4 > 3.3 ? -2 : 0 }); }
    R.ell(H, [0, -6.4, 12], [9.4, 2.4 + p.jaw * 7, 4], M.maw, 0, null, .6); if (p.blow) R.ell(H, [0, -7, 13], [6.4, 5.4, 4], M.ice, 1, null, 1.4); for (const s of [-1, 1]) { R.chain([Q(s * 6.4, -8, 14.6), Q(s * 7.6, -1.6, 17), Q(s * 7.4, 3.4, 16.6)], [2.5, 1.9, .4], M.tooth, 0, 2.6); for (const x of [1.6, 4]) R.chain([Q(s * x, -8 - p.jaw * 4, 16), Q(s * x, -5.4 - p.jaw * 4, 16.4)], [1.1, .5], M.tooth, 0, 2); }
    for (let i = 0; i < 24; i++) { const a = (i % 12 - 5.5) / 5.5 * 1.35, k = i >= 12 ? 1 : 0, o = Q(S(a) * (12.6 - k * 2), -9 - k * 1.4 - p.jaw * 5, 3 + C(a) * 10), L = 15 + (1 - abs(a) / 1.35) * 15 + hash(i) * 4; R.chain([o, V.add(o, [S(a) * 3, -L * .5, 5]), V.add(o, [S(a) * 1, -L, 4])], [3.2, 2.6, .5], i % 8 === 3 ? M.ice : M.beard, hash(i, 1) > .6 ? 1 : hash(i, 1) < .3 ? -1 : 0, .8); } eye(R, M, H, 6.4, 4, 11.6, 1.9, .9);
  }
};
// ---------------------------------------------------------------- Orc of the ice clans: broad, quick, axe and round shield
export const orc = {
  mats: { skin: ['#10180f', '#24361f', '#405632', '#637a47', '#8fa268', '#c6d09a'], fur: ['#191c26', '#3a4050', '#646c7c', '#949ca6', '#c4cacc', '#f2f4f0'], hair: ['#0a0809', '#1a1516', '#2c2425', '#443838', '#645452', '#8e7c74'], paint: ['#3a0c0a', '#741a14', '#a82c1e', '#cc4a30', '#e47850', '#f8b48c'], wood: WOOD, iron: IRON, tooth: TOOTH, leather: LEATHER, dark: DARK, maw: MAW, eye: { e: 1, c: ['#ff5a2a', '#ff7434', '#ff9448', '#ffb868', '#ffe0a0', '#ffffff'] } },
  base: { y: 0, up: 0, jaw: .05, t: 0, down: 0, cry: 0, guard: 0, lean: 0, tw: 0, nod: 0, fall: 0, walk: 0, step: 0 }, cell: [340, 330, 170, 210], view: .42, scale: 1.2, line: 2.3, atlas: 2048,
  anims: {
    idle: { n: 4, fps: 5, loop: 1, fn: t => ({ t, y: S(t * TAU) * 1 }) },
    run: { n: 6, fps: 10, loop: 1, fn: t => ({ t, y: abs(S(t * TAU)) * 2.4 - 2, tw: S(t * TAU) * .12, lean: .12, walk: 1, step: t, guard: 1 }) },
    tell: { n: 3, fps: 6, keys: [[0, { up: .4, y: -1 }], [.5, { up: 1, jaw: .5, y: -2 }], [1, { up: 1, jaw: .5, y: -2 }]] },
    atk: { n: 4, fps: 11, hit: .3, keys: [[0, { up: .7, jaw: .6, tw: -.2 }], [.34, { down: .6, up: .3, jaw: .7, tw: .1, lean: .25, y: -3 }], [.7, { down: 1, jaw: .6, tw: .5, lean: .38, y: -5 }], [1, { down: 1, jaw: .3, tw: .5, lean: .34, y: -4 }]] },
    cry: { n: 3, fps: 4, dirs: SHARE, keys: [[0, { cry: .5, jaw: .3, y: -3 }], [.5, { cry: 1, jaw: 1.1, nod: -.4, lean: -.14, y: 1 }], [1, { cry: 1, jaw: 1.3, nod: -.46, lean: -.18, y: 2 }]] },
    hurt: { n: 2, fps: 8, dirs: SHARE, keys: [[0, { lean: -.3, tw: .2, nod: -.3, jaw: .6 }], [1, { lean: -.12, nod: -.1, jaw: .2 }]] },
    stagger: { n: 3, fps: 4, loop: 1, dirs: SHARE, fn: t => ({ t, y: -8 + S(t * TAU) * 1.2, lean: .42 + S(t * TAU) * .05, nod: .3, jaw: .4, tw: S(t * TAU) * .1, down: .4 }) },
    die: { n: 5, fps: 6, dirs: SHARE, keys: [[0, { lean: -.3, nod: -.3, jaw: .8 }], [.4, { y: -6, fall: .35, lean: -.15, cry: .3, jaw: .7 }], [.75, { y: -3, fall: .85, cry: .5, jaw: .5 }], [1, { fall: 1, cry: .55, jaw: .3 }]] },
  },
  draw(R, p, cl, M) {
    const y = p.y, u = p.up, w = p.fall, dw = p.down, cy = p.cry, gd = p.guard, lie = [[0, 0, -8], 0, -1.42 * w, 0, w ? [0, 8 * w, 16 * w] : null]; turn(R, lie);
    for (const s of [-1, 1]) { const g = (p.step + (s > 0 ? 0 : .5)) * TAU, z = p.walk ? S(g) * 12 : s > 0 ? 6 : -6, l = p.walk * Math.max(0, C(g)) * 8; limb(R, M.leather, [s * 8, 32 + y, 0], [s * 12, 19 + l * .7, 4 + z * .8], [s * 12, 6 + l, z - 2], [8.6, 6.4, 5.4], (q, a, r) => hash(fl(a * r / 3), fl(q / 7)) > .85 ? -1 : 0); R.ell(frame([s * 12.4, 4 + l, z + 3], s * .2), [0, 0, 0], [6, 4.4, 9.4], M.leather, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; R.chain([[s * 12 + S(a) * 6, 17 + l, z + C(a) * 6], [s * 12 + S(a) * 8, 9 + l + hash(i, s) * 2, z + C(a) * 8]], [2.6, .6], M.fur, i % 3 - 1, .5); } R.ell(frame([s * 12.2, 20 + l * .7, 10 + z * .8]), [0, 0, 0], [5, 5.4, 3], M.iron, 0, null, 1); }
    turn(R, [[0, 30 + y, 0], p.tw, p.lean], lie);
    loft(R, [[0, 28 + y, 0], [0, 40 + y, 1], [0, 54 + y, 3], [0, 64 + y, 2]], [[13, 10.4], [14.6, 11.4], [21, 14.4], [13, 10]], M.skin, { N: 32, pat: (q, a, r) => { const w = PI - abs(a); return q > 12 && q < 34 && (abs(w - .75) < .10 || abs(w - 1.05) < .08) ? [M.paint, 0] : w < .07 ? -1 : skinPat(q, a, r); } });
    { const c = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; c.push([S(a) * 14.6, 32 + y, C(a) * 12]); } R.chain(c, c.map(() => 2.6), M.leather, -1, .8); R.ell(frame([0, 32 + y, 13]), [0, 0, 0], [4.6, 4.2, 2], M.iron, 1, null, 1.6); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = S(a), z = C(a), o = [x * 14, 31 + y, z * 11.6]; R.chain([o, V.add(o, [x * 4, -10 - hash(i) * 3 - (abs(x) < .45 ? 6 : 0), z * 4])], [3.4, 1.4], i % 2 ? M.leather : M.fur, i % 3 - 1, .5); } }
    const strap = []; for (let i = 0; i <= 12; i++) { const k = i / 12, X = -15 + k * 28; strap.push([X, 61 + y - k * 27, 3 + 14 * Math.sqrt(Math.max(0, 1 - (X / 22) ** 2)) - k * 1.6]); } R.chain(strap, strap.map(() => 2.2), M.leather, 0, 2.4);
    for (let i = 0; i < 52; i++) { const a = i / 26 * TAU, k = i >= 26 ? 1 : 0, x = S(a), z = C(a), o = [x * (14 + k * 6), 67 - k * 5 + y, z * (9 + k * 4)], L = 8 + hash(i) * 6; R.chain([o, V.add(o, [x * 5, -L * .5, z * 4]), V.add(o, [x * 6, -L, z * 4])], [3.6, 3, .6], M.fur, hash(i, 2) > .6 ? 1 : hash(i, 2) < .25 ? -1 : 0, 1); }
    // shield arm
    const le = to([28, 42 + y, 4], [[30, 47 + y, 11], gd], [[30, 50 + y, 10], u], [[31, 50 + y, -4], dw], [[36, 54 + y, 0], cy]), lh = to([27, 34 + y, 18], [[19, 45 + y, 26], gd], [[22, 48 + y, 25], u], [[38, 44 + y, 6], dw], [[48, 50 + y, 8], cy]); limb(R, M.skin, [19, 58 + y, 1], le, lh, [8, 6.4, 5.4], skinPat); { const K = sub(frame([0, 0, 0]), V.add(lh, [2, 0, 5]), num(.42, [.12, gd], [.1, u], [.95, dw], [.9, cy]), .05); R.ell(K, [0, 0, 0], [19, 19, 3.4], M.wood, 0, (x, b) => { const d = Math.hypot(x, b); if (d > .86) return [M.iron, S(Math.atan2(x, b) * 12) > .8 ? 2 : 0]; if (d < .26) return [M.iron, 1]; const g = x * 4.2 - fl(x * 4.2); if (abs(abs(x) - abs(b) * .9) < .10 && d < .8) return [M.paint, 0]; return g < .10 ? -2 : hash(fl(x * 14), fl(b * 3)) > .8 ? -1 : 0; }); R.ell(K, [0, 0, 3], [5.4, 5.4, 3.6], M.iron, 1, null, .6); }
    // axe arm
    const re = to([-29, 43 + y, 4], [[-33, 68 + y, 2], u], [[-24, 54 + y, 20], dw], [[-33, 78 + y, 3], cy]), rh = to([-28, 31 + y, 18], [[-27, 87 + y, 8], u], [[-4, 46 + y, 34], dw], [[-27, 101 + y, 8], cy]); limb(R, M.skin, [-19, 58 + y, 1], re, rh, [8, 6.4, 5.4], skinPat); R.ell(frame(V.mix(re, rh, .6)), [0, 0, 0], [7.2, 4, 7.2], M.iron, 0, null, .6);
    const d = V.norm(to(V.norm([-.24, .90, .34]), [V.norm([.30, .74, -.42]), u], [V.norm([.35, -.12, .9]), dw], [V.norm([.02, 1, -.05]), cy])), T = V.add(rh, V.mul(d, 42)); R.chain([V.add(rh, V.mul(d, -18)), T], [2.3, 2.3], M.wood, 0); fist(R, M.skin, rh, 6.4);
    { const o = V.add(rh, V.mul(d, 33)), X = V.norm(to(V.norm([-.85, -.15, .45]), [V.norm([-.7, .4, .55]), u], [V.norm([.8, -.55, -.35]), dw], [V.norm([-.95, 0, .3]), cy])), N = V.norm(V.cross(X, d)); for (const e of [1, -1]) { const w = e > 0 ? 1 : .62, P = (a, b, c) => V.add(o, V.add(V.add(V.mul(X, a * e * w), V.mul(d, b * w)), V.mul(N, c))); for (let i = 0; i < 13; i++) { const k = (i / 12 - .5) * 2, a = 17 - k * k * 3.4; R.chain([P(1, k * 4, 0), P(a * .62, k * 10.4, 0), P(a, k * 15, 0)], [2.6, 1.9, .7], M.iron, i % 4 ? 0 : -1, .4); R.ball(P(a, k * 15, 0), 1.5, M.iron, 2, 1); } } R.chain([V.add(o, V.mul(d, -6)), V.add(o, V.mul(d, 6))], [3.6, 3.6], M.leather, 0, 1.4); }
    const H = sub(frame([0, 0, 0]), [0, 72 + y, 10], S(p.t * TAU) * .07, .12 - u * .12 + p.nod), Q = (a, b, c) => at(H, a, b, c); R.ell(H, [0, 2, -1], [9.8, 10.4, 10.4], M.skin, 0, (x, b, z) => b > -.35 && b < .15 && z > 0 && abs(b + .1) < .16 ? [M.paint, abs(x) < .1 ? -1 : 0] : 0); R.ell(H, [0, -5.4, 3], [9.6, 6.4, 8.6], M.skin, 0); R.ell(H, [0, -1, 10.2], [3.2, 2.7, 2.6], M.skin, 1, null, .6);
    R.ell(H, [0, -6, 10], [5.8, 1.5 + p.jaw * 6, 2.6], M.maw, 0, null, .6); for (const s of [-1, 1]) { R.chain([Q(s * 4.6, -7.4, 11), Q(s * 5.6, -2.6, 12.8), Q(s * 5.4, .8, 12.4)], [1.9, 1.4, .3], M.tooth, 0, 2.4); loft(R, [Q(s * 1.2, 4.6, 9.4), Q(s * 5, 6.2, 8.6), Q(s * 9.4, 6.4, 3.4)], [1.6, 2.3, 1], M.skin, { o: 1, bias: 1.2, N: 10 }); loft(R, [Q(s * 8, 2, -1), Q(s * 15, 5, -4), Q(s * 21, 9, -8)], [[2, 3.6], [1.8, 2.8], [.4, .5]], M.skin, { hint: [0, 0, 1], N: 10 }); R.ball(Q(s * 14, 2.4, -3), 1.5, M.iron, 2, 2); }
    // a crest of black hair tied back
    for (let i = 0; i < 30; i++) { const k = (i % 10) / 9, s = fl(i / 10) - 1, o = Q(s * 2.6, 11 - k * 4, 5 - k * 13); R.chain([o, V.add(o, dirOf(H, s * 2, 6 - k * 5, -5)), V.add(o, dirOf(H, s * 3, 3 - k * 14, -12 - k * 5))], [2.7, 2.2, .5], M.hair, i % 4 ? 0 : 1, .6); } eye(R, M, H, 4.4, 2.2, 8, 1.5, .9);
  }
};
export { mage } from './mage.js';
export { firegolem } from './firegolem.js';
export { shaman } from './shaman.js';
export { stonebig, stone1 as stone } from './gloomgolem.js';
export { wolfbig, wolf } from './gloomwolf.js';
export { ghostbig, ghost } from './gloomghost.js';
export { cairn, cairnB, cairnC, dog, dogB } from './tallow.js'; export { pups } from './ghostdog.js';
export { lockefolk, runner as tock } from './lockefolk.js';
export { vat } from './vat.js';
export { masked, maskman } from './masked.js';
export { stump, stag, hand } from './thicket.js';
export { wreck, wreckB } from './wreck.js';
export { knell } from './knell.js';
export { moon, rot } from './mages.js';
export { briar, candlew, raven, bride, gaoler } from './witches.js';
export { roller, mantis, worm } from './ashfolk.js';
export { burner, grave } from './dragonkin.js';
export { widow, caller, binder, dancer, astronomer } from './wanted.js';
export { orsevar, nythera } from './greats.js';
export { bearer, long } from './plainfolk.js';
export { frog, frogB } from './frog.js';
export { pale, debt, rime } from './sellers.js';
export { robe, gate, gargoyle } from './sky.js';
export { thorn } from './thorn.js';
export { basilisk } from './basilisk.js';
export { rabbit, perkin } from './warren.js';
export { wayfolk, impG } from './wayfolk.js';
export { viking, snowrabbit } from './viking.js';
