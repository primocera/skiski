// The people of the new regions: Maren the lake keeper, Bram the smith, Pip, and Orsel the stargazer.
import { sph, lathe, cone, torus, taper, rock } from './rig.js';
import { humanoid, tuft, SKIN } from './people.js';

const T = Math.PI * 2;
export const folk = {
  maren() {
    const H = 0xcfd3dc, CO = 0x2a8f9a, G = 0xe7b64c, ST = 0xe4b95c;
    const b = humanoid({ hair: H, iris: 0x2a8fb8, top: 0xefe6d2, topDark: 0xcdbd9c, pants: 0x4b4a5e, belt: 0x5b3522, trim: G, sleeve: CO, glove: 0x6b4a35, hand: SKIN, boots: 0x3f5a52 });
    b.add('hips', lathe([[.36, -.34], [.375, -.32], [.32, -.16], [.25, 0], [.215, .14]], 22), CO, { s: [1, 1, .9], grad: [0x1c6470, 0, -.34] }); b.add('chest', lathe([[.235, -.14], [.25, 0], [.25, .14], [.17, .27], [.11, .3]], 20), CO, { s: [1, 1, .87] });
    for (const x of [-.05, .05]) b.add('chest', taper([[x, .2, .2], [x * 1.4, 0, .225], [x * 2, -.14, .22]], () => .022, 6, 5), G); b.add('chest', torus(.15, .055, 8, 20), 0xf2f0e6, { p: [0, .26, 0], s: [1.12, 1, 1.02] });
    b.add('head', sph(.375, 20, 14), H, { p: [0, .37, -.045], s: [1.03, .95, .95] }); for (const x of [-.2, -.07, .08, .21]) tuft(b, [[x * .8, .6, .27], [x, .53, .35 - Math.abs(x) * .3], [x * 1.4, .42, .34 - Math.abs(x) * .4]], .07, H);
    for (let i = 0; i < 6; i++) b.add('head', sph(.085 - i * .007, 10, 8), H, { p: [.24 + i * .02, .12 - i * .095, -.16 + i * .035] }); b.add('head', torus(.045, .016, 6, 12), 0xe0574f, { p: [.35, -.42, .02] }); for (const x of [-1, 1]) tuft(b, [[x * .3, .42, .1], [x * .38, .26, .1], [x * .35, .1, .13]], .065, H);
    b.add('head', lathe([[.0, .33], [.16, .32], [.245, .22], [.27, .06], [.42, .02], [.62, -.06], [.64, -.085], [.4, -.03], [.26, .02]], 26), ST, { p: [0, .54, -.02], r: [-.1, 0, .05], col: (c, x, y, z) => c.multiplyScalar(.86 + .2 * Math.abs(Math.sin(Math.hypot(x, z) * 40))) }); b.add('head', torus(.268, .035, 6, 24), 0xe0574f, { p: [0, .62, -.02], r: [-.1, 0, .05] });
    for (const q of [0, 1]) b.add('head', taper([[.24, .62, .1], [.34, .8 + q * .1, .08], [.42 + q * .06, .92 + q * .12, .02]], t => .03 * (1 - t * .5), 6, 5), q ? 0x7a4526 : 0x6fae4a);
    // fishing pole with a glass float lantern
    b.add('swordR', taper([[0, -.62, 0], [0, .3, 0], [.03, .95, .04], [.12, 1.42, .16]], t => .03 * (1 - t * .55), 12, 7), 0x7a4d2c); b.add('swordR', taper([[.12, 1.42, .16], [.13, 1.2, .2], [.13, 1.05, .2]], () => .008, 4, 4), 0xf2f0e6); b.add('swordR', sph(.1, 14, 12), 0x9ff0ff, { p: [.13, .97, .2], emit: 1.3 }); b.add('swordR', torus(.1, .012, 5, 16), G, { p: [.13, .97, .2] });
    return b.bake();
  },
  bram() {
    const R = 0xb8482a, L = 0x6b4329, G = 0xc9ced8;
    const b = humanoid({ hair: R, iris: 0x7a5a2a, top: 0x5a5f78, topDark: 0x3f4358, pants: 0x3c3a48, belt: 0x4a2c1c, trim: G, sleeve: SKIN, glove: L, hand: L, boots: 0x3a2a24 });
    b.add('chest', lathe([[.24, -.14], [.275, 0], [.285, .12], [.22, .24], [.13, .29]], 20), 0x5a5f78, { s: [1.06, 1, .88] }); b.add('chest', lathe([[.0, -.17], [.2, -.16], [.235, -.02], [.2, .14], [.12, .2], [0, .2]], 16), L, { p: [0, 0, .09], s: [1, 1, .72] }); b.add('hips', lathe([[.27, -.26], [.29, -.24], [.25, -.05], [.21, .12]], 18), L, { p: [0, 0, .035], s: [.95, 1, .85], grad: [0x4a2c1c, 0, -.26] });
    for (const x of [-1, 1]) { b.add(x < 0 ? 'armR' : 'armL', sph(.135, 14, 10), 0x5a5f78, { p: [x * .01, .02, 0], s: [1, .95, 1] }); b.add(x < 0 ? 'armR' : 'armL', sph(.095, 12, 8), SKIN, { p: [0, -.12, .015], s: [1, 1.2, 1] }); b.add('chest', taper([[x * .13, .27, -.08], [x * .14, .27, .08], [x * .11, .16, .2]], () => .024, 8, 5), 0x4a2c1c); }
    for (let i = 0; i < 3; i++) b.add('hips', taper([[(i - 1) * .1, -.02, .245], [(i - 1) * .1, -.16, .26]], () => .018, 4, 5), i === 1 ? 0xe7b64c : G);
    // a proper beard, tied with a ring
    for (let q = 0; q < 2; q++) for (let i = -3; i <= 3; i++) tuft(b, [[i * .075, .2 - q * .03, .29 - Math.abs(i) * .025], [i * .085, .02 - q * .05, .35 - Math.abs(i) * .035 + q * .02], [i * .05, -.2 - q * .08 + Math.abs(i) * .045, .28]], .1, R, { grad: [0xe07a40, .1, -.25] }); b.add('head', torus(.045, .018, 6, 14), 0xe7b64c, { p: [0, -.2, .3] });
    for (const x of [-1, 1]) { tuft(b, [[x * .01, .235, .35], [x * .12, .22, .355], [x * .25, .16, .29]], .05, R); tuft(b, [[x * .33, .42, .06], [x * .375, .28, .1], [x * .28, .1, .2]], .09, R); tuft(b, [[x * .05, .425, .335], [x * .13, .455, .33], [x * .22, .41, .29]], .032, R); }
    b.add('head', sph(.366, 20, 12), 0x7a4a34, { p: [0, .37, -.03], s: [1.02, .96, .98], col: (c, x, y) => { if (y > .52) c.set(0x3f4358); } }); b.add('head', torus(.36, .035, 6, 26), 0xe0574f, { p: [0, .52, -.02], r: [.12, 0, 0], s: [1.0, 1, .97] }); for (const x of [-1, 1]) { b.add('head', torus(.075, .02, 6, 16), G, { p: [x * .1, .58, .3], r: [Math.PI / 2 - .4, 0, 0] }); b.add('head', sph(.062, 10, 6), 0x9fe8ff, { p: [x * .1, .58, .305], s: [1, 1, .3], emit: .5 }); }
    // the hammer
    b.add('swordR', taper([[0, -.16, 0], [0, .5, 0]], () => .028, 4, 7), 0x7a4d2c); b.add('swordR', lathe([[0, -.19], [.11, -.18], [.115, -.06], [.09, 0], [.115, .06], [.11, .18], [0, .19]], 8), 0x7f8aa0, { p: [0, .54, 0], r: [Math.PI / 2, 0, 0], flat: true }); b.add('swordR', torus(.1, .016, 5, 8), 0xffa03c, { p: [0, .54, 0], r: [Math.PI / 2, 0, 0], emit: .9 });
    return b.bake();
  },
  pip() {
    const H = 0xe88a2e, Y = 0xffce3a, F = 0x58a83c;
    const b = humanoid({ hair: H, iris: 0x3f9a4a, top: 0xf6ead2, topDark: 0xdcc8a2, pants: 0x4f79b8, belt: 0x7a4a2c, trim: 0xe7b64c, sleeve: 0xf6ead2, glove: 0xf6ead2, hand: SKIN, boots: 0xe0574f });
    b.add('chest', torus(.17, .075, 10, 22), Y, { p: [0, .235, .0], s: [1.15, 1.05, 1.05], r: [.1, 0, 0] }); b.add('chest', taper([[-.1, .2, -.16], [-.18, .1, -.34], [-.12, -.12, -.46], [-.2, -.3, -.5]], t => .075 - t * .02, 10, 7), Y, { s: [1, 1, 1], grad: [0xff9a3c, -.18, -.3] });
    for (const x of [-1, 1]) b.add('chest', taper([[x * .13, .24, -.1], [x * .13, .24, .1], [x * .12, 0, .2]], () => .024, 8, 5), 0x4f79b8); b.add('hips', lathe([[.24, -.12], [.245, -.04], [.215, .14]], 16), 0x4f79b8, { s: [1, 1, .9] });
    b.add('head', sph(.38, 20, 14), H, { p: [0, .375, -.045], s: [1.03, .95, .95] }); for (const [x, l, k] of [[-.27, .15, -.1], [-.15, .2, -.05], [-.02, .15, .06], [.11, .21, .05], [.24, .15, .09]]) tuft(b, [[x * .85, .62, .27], [x, .55, .37 - Math.abs(x) * .3], [x + k, .57 - l, .38 - Math.abs(x) * .42]], .085, H); for (let i = 0; i < 6; i++) { const a = i / 6 * T; tuft(b, [[Math.sin(a) * .3, .35, Math.cos(a) * .26 - .12], [Math.sin(a) * .42, .26, Math.cos(a) * .34 - .16], [Math.sin(a) * .5, .12, Math.cos(a) * .38 - .18]], .09, Math.cos(a) < .3 ? H : H); }
    // a frog hood pushed back on the head
    b.add('head', sph(.41, 22, 12), F, { p: [0, .46, -.085], s: [1.0, .82, .92], r: [-.25, 0, 0], col: (c, x, y, z) => { if (y < .34 && z > -.1) c.set(0xfff0b8); } }); for (const x of [-1, 1]) { b.add('head', sph(.115, 14, 10), F, { p: [x * .2, .79, .02] }); b.add('head', sph(.085, 12, 10), 0xffffff, { p: [x * .21, .8, .07] }); b.add('head', sph(.045, 8, 6), 0x1a1220, { p: [x * .215, .8, .14], s: [1.2, .8, .5] }); b.add('head', sph(.03, 8, 6), 0xf0a070, { p: [x * .17, .27, .3], s: [1, .5, .4] }); }
    // wooden sword on the back
    b.add('chest', taper([[-.28, .42, -.24], [.0, .08, -.26], [.3, -.3, -.24]], () => .035, 6, 5), 0xb87a45, { s: [1, 1, 1] }); b.add('chest', taper([[-.26, .2, -.25], [-.08, .36, -.25]], () => .03, 3, 5), 0x7a4a2c);
    return b.bake();
  },
  orsel() {
    const K = 0x9a6242, H = 0x3a2f4a, N = 0x34429a, G = 0xf0c052;
    const b = humanoid({ hair: H, iris: 0xb58cff, skin: K, skin2: 0x84503a, blush: 0xc86a5a, brow: 0x2a2036, top: N, topDark: 0x232c70, pants: 0x232c70, belt: G, trim: G, sleeve: N, glove: N, hand: K, boots: 0x5a3b58 });
    const stars = (c, x, y, z) => { if (Math.sin(x * 31 + 1) * Math.sin(y * 29) * Math.sin(z * 31 + 2) > .56) c.set(0xffe9a0); };
    b.add('hips', lathe([[.35, -.43], [.37, -.41], [.32, -.25], [.25, -.05], [.215, .13]], 40), N, { s: [1, 1, .92], grad: [0x6a4ac8, -.1, -.43] }); b.add('hips', torus(.36, .022, 6, 28), G, { p: [0, -.41, 0], s: [1, 1, .92], emit: .15 }); for (let i = 0; i < 18; i++) { const a = i * 2.4, y = -.12 - (i % 5) * .06, r = .27 - y * .16 + .008 - .02; b.add('hips', rock(.022, i, .1, 0), 0xffe9a0, { p: [Math.sin(a) * r, y, Math.cos(a) * r * .92], flat: true, emit: 1 }); }
    b.add('chest', lathe([[.31, -.1], [.315, -.05], [.29, .08], [.23, .2], [.13, .3], [.1, .31]], 40), 0x5a4ac8, { s: [1.02, 1, .9], col: stars }); b.add('chest', torus(.31, .02, 6, 26), G, { p: [0, -.09, 0], s: [1.02, 1, .9], emit: .15 }); for (let i = 0; i < 7; i++) { const a = .5 + i / 6 * 2.14; b.add('chest', sph(.026, 6, 5), G, { p: [Math.cos(a) * .075, .15 - Math.sin(a) * .075, .245], emit: .8 }); }
    for (const [s, x] of [['R', -1], ['L', 1]]) b.add('fore' + s, lathe([[.15, -.2], [.155, -.18], [.1, -.02], [.075, .03]], 14), 0x5a4ac8, { grad: [G, -.17, -.2] });
    b.add('head', sph(.378, 20, 14), H, { p: [0, .375, -.045], s: [1.03, .95, .95] }); for (const x of [-.22, -.08, .08, .22]) tuft(b, [[x * .4, .69, .16], [x, .58, .32 - Math.abs(x) * .3], [x * 1.6, .42, .3 - Math.abs(x) * .4]], .085, H, { grad: [0xe9e2ff, .62, .72] }); b.add('head', sph(.17, 14, 10), H, { p: [0, .76, -.18], grad: [0xe9e2ff, .8, .95] }); b.add('head', taper([[-.26, .86, -.16], [0, .78, -.18], [.26, .7, -.2]], () => .016, 6, 5), G); b.add('head', rock(.05, 3, .1, 0), 0xffe27a, { p: [-.28, .87, -.16], flat: true, emit: 1.4 });
    for (const x of [-1, 1]) { b.add('head', torus(.098, .013, 6, 22), G, { p: [x * .132, .3, .345], r: [Math.PI / 2, 0, -x * .3], emit: .3 }); b.add('head', sph(.03, 8, 6), G, { p: [x * .375, .19, .03], emit: .6 }); } b.add('head', taper([[-.04, .31, .365], [.04, .31, .365]], () => .01, 3, 4), G);
    // a folded star chart in both hands
    b.add('handL', lathe([[0, -.02], [.05, -.02], [.05, .02], [0, .02]], 8), 0xf6ead2, { p: [-.09, -.05, .08], s: [3.6, 10, 1], r: [.2, 0, 1.45] });
    return b.bake();
  },
};
