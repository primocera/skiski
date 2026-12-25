// Chapter 2 and 3 creatures: croaker, wisp, pincer, dusk fox, sentinel, mothling, Tolla and Vesper. Same rig kit, one skinned mesh each.
import * as THREE from 'three';
import { clamp } from '../shared.js';
import { RigBuilder, sph, lathe, cone, torus, taper, limb, rock, hash3 } from './rig.js';

const T = Math.PI * 2, LR = [['R', -1], ['L', 1]], REST = [0, 0, 0], ONE = [1, 1, 1], mirror = v => [v[0], -v[1], -v[2]];
function eyes(b, bone, x, y, z, r, o = {}) {
  for (const s of [-1, 1]) {
    b.add(bone, sph(r, 12, 10), o.dark ?? 0x1d1420, { p: [s * x, y, z], s: [.8, 1.25, .5], r: [0, s * (o.turn ?? .3), 0], emit: o.emit ?? 0 });
    if (!o.emit) b.add(bone, sph(r * .34, 8, 6), 0xffffff, { p: [s * x + r * .22, y + r * .5, z + r * .42], emit: .8 });
  }
}
const leaf = (b, bone, pts, r, c, o) => b.add(bone, taper(pts, t => r * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) + .004, 8, 7), c, o);
/** Thin wing or fin as a fan around its hinge. edge = outline radii from angle a0 to a1; curl bends the tips back. */
function fan(edge, a0, a1, rings = 9, curl = .1) {
  const n = edge.length, S = (n - 1) * 4, p = [], ix = [];
  for (let j = 0; j <= S; j++) { const u = j / 4, i = Math.min(n - 2, Math.floor(u)), f = u - i, k = f * f * (3 - 2 * f), R = edge[i] + (edge[i + 1] - edge[i]) * k, a = a0 + (a1 - a0) * j / S; for (let r = 0; r <= rings; r++) { const q = R * r / rings; p.push(Math.cos(a) * q, Math.sin(a) * q, -curl * q * q + Math.sin(j * 1.57) * .012 * q); if (j < S && r < rings) { const c = j * (rings + 1) + r; ix.push(c, c + 1, c + rings + 1, c + 1, c + rings + 2, c + rings + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const C1 = new THREE.Color(), C2 = new THREE.Color(), blend = (c, hex, k) => c.lerp(C2.set(hex), clamp(k));
const rise = (y = -1.4) => ({ dur: .8, keys: [[.01, 'l', { 'root.p': [0, y, 0], 'root.s': [.6, .6, .6] }], [.65, 'o', { 'root.p': [0, .18, 0], 'root.s': [1.08, 1.08, 1.08] }], [1, 'b', { 'root.p': REST, 'root.s': ONE }]] });

// ---------- croaker: leaps where you stood ----------
const legs = v => ({ legR: v, legL: mirror(v) }), arms = v => ({ armR: v, armL: mirror(v) });
const croakActs = {
  spawn: rise(-1.3),
  windup: { dur: .7, keys: [[.5, 'o', { 'body.s': [1.18, .72, 1.12], body: [-.16, 0, 0], 'root.p': [0, -.05, -.1], 'throat.s': [1.9, 1.7, 1.9], ...arms([.3, 0, -.4]) }], [1, 'l', { 'body.s': [1.24, .64, 1.16], body: [-.2, 0, 0], 'root.p': [0, -.07, -.14], 'throat.s': [2.1, 1.9, 2.1] }]] },
  leap: { dur: .75, keys: [[.2, 'o', { 'body.s': [.86, 1.18, 1.05], body: [-.5, 0, 0], 'throat.s': ONE, ...legs([1.5, 0, -.2]), ...arms([-.9, 0, -.5]) }], [.7, 'io', { body: [.35, 0, 0], ...legs([.6, 0, -.5]), ...arms([-1.5, 0, -.7]) }], [1, 'l', { body: [.2, 0, 0], ...legs([-.2, 0, -.3]), ...arms([-.6, 0, -.6]) }]] },
  attack: { dur: .5, keys: [[.2, 'o', { 'body.s': [1.4, .5, 1.35], 'jaw': [.35, 0, 0], ...legs([0, 0, -.35]), ...arms([-.2, 0, -.8]) }], [.55, 'io', { 'body.s': [.92, 1.12, .95], jaw: [.1, 0, 0] }], [1, 'io', { 'body.s': ONE, jaw: REST, body: REST, ...legs(REST), ...arms(REST) }]] },
  spit: { dur: .5, keys: [[.3, 'o', { body: [-.3, 0, 0], 'throat.s': [1.6, 1.4, 1.6] }], [.5, 'i', { body: [.25, 0, 0], jaw: [.9, 0, 0], 'throat.s': [.7, .7, .7] }], [1, 'io', { body: REST, jaw: REST, 'throat.s': ONE }]] },
  hit: { dur: .32, keys: [[.25, 'o', { 'body.s': [1.2, .75, .85], body: [-.35, .15, 0], 'eyes.s': [1, .25, 1] }], [1, 'io', { 'body.s': ONE, body: REST, 'eyes.s': ONE }]] },
  die: { dur: .95, hold: true, keys: [[.2, 'o', { body: [-.4, 0, 0], 'eyes.s': [1, .12, 1] }], [.6, 'i', { root: [-2.9, 0, 0], 'root.p': [0, .75, 0], ...legs([-.6, 0, -.5]), ...arms([-.5, 0, -.9]) }], [1, 'l', { root: [-3, 0, 0], 'root.p': [0, .72, 0] }]] },
};
function bakeCroaker(king) {
  const G = king ? 0x3f8f78 : 0x58a83c, D = king ? 0x235c66 : 0x2f7a3c, B = 0xfff0b8;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, .3, 0).bone('jaw', 'body', 0, .16, .1).bone('throat', 'body', 0, .1, .3).bone('eyes', 'body', 0, .52, .2);
  for (const [s, x] of LR) b.bone('leg' + s, 'body', x * .36, -.02, -.22).bone('arm' + s, 'body', x * .3, .02, .28);
  const spots = (c, x, y, z, nx, ny) => { if (ny < -.15) blend(c, B, 1); else { const v = Math.sin(x * 9 + 1) * Math.sin(z * 8) * Math.sin(y * 6 + x * 3); if (v > .3) blend(c, D, .85); } };
  b.add('body', sph(.5, 24, 16), G, { p: [0, .14, -.04], s: [1.02, .78, 1.06], r: [-.18, 0, 0], col: spots });
  b.add('jaw', sph(.42, 20, 10), B, { p: [0, -.1, .12], s: [1.08, .42, .9], grad: [G, .0, .12] });
  b.add('body', taper([[-.42, .2, .22], [-.24, .13, .46], [0, .1, .53], [.24, .13, .46], [.42, .2, .22]], () => .018, 12, 5), 0x1f4a2c);
  b.add('throat', sph(.2, 16, 10), 0xffd98a, { p: [0, -.08, .02], s: [1.15, .8, .8] });
  for (const [s, x] of LR) {
    b.add('eyes', sph(.155, 16, 12), G, { p: [x * .23, -.02, .02], col: spots }); b.add('eyes', sph(.125, 14, 12), king ? 0xffb52e : 0xffc83a, { p: [x * .25, .02, .08], emit: .35 }); b.add('eyes', sph(.075, 12, 8), 0x1a1220, { p: [x * .265, .025, .165], s: [1.25, .62, .5], r: [0, x * .25, 0] }); b.add('eyes', sph(.024, 8, 6), 0xffffff, { p: [x * .265 + .03, .06, .2], emit: .9 });
    b.add('body', sph(.012, 6, 5), 0x1f4a2c, { p: [x * .06, .3, .455] }); b.add('body', sph(.06, 8, 6), 0xff9a86, { p: [x * .36, .17, .34], s: [.6, .6, .8] });
    b.add('leg' + s, sph(.24, 14, 10), G, { p: [x * .1, .02, 0], s: [.72, .92, 1.25], r: [-.5, 0, 0], col: spots }); b.add('leg' + s, taper([[x * .14, -.08, -.2], [x * .2, -.2, 0], [x * .22, -.27, .2]], t => .085 - t * .02, 7, 7), D);
    b.add('arm' + s, taper([[0, .04, 0], [x * .1, -.12, .05], [x * .08, -.28, .1]], t => .085 - t * .02, 7, 7), G);
    for (let i = -1; i < 2; i++) { b.add('leg' + s, taper([[x * .22, -.285, .16], [x * .22 + i * .13, -.29, .34 - Math.abs(i) * .05]], t => .035 + t * .016, 3, 6), D); b.add('arm' + s, taper([[x * .08, -.29, .1], [x * .08 + i * .1, -.295, .23 - Math.abs(i) * .04]], t => .03 + t * .015, 3, 6), D); }
  }
  if (king) { // a crown of reeds, a cloak of moss and one gold ring
    for (let i = 0; i < 9; i++) { const a = i / 9 * T; b.add('body', taper([[Math.cos(a) * .2, .5, Math.sin(a) * .2 - .1], [Math.cos(a) * .27, .72 + (i % 2) * .1, Math.sin(a) * .27 - .12]], t => .028 * (1 - t * .7), 5, 5), i % 2 ? 0xffd24a : 0xf0b030, { emit: .4 }); if (i % 3 === 0) b.add('body', lathe([[0, -.09], [.035, -.08], [.035, .08], [0, .09]], 8), 0x7a4526, { p: [Math.cos(a) * .29, .84, Math.sin(a) * .29 - .12] }); }
    b.add('body', torus(.235, .035, 6, 22), 0xffc83a, { p: [0, .52, -.1], emit: .35 }); for (let i = 0; i < 16; i++) { const a = i / 15 * 3.4 + 2.99; leaf(b, 'body', [[Math.cos(a) * .4, .34, Math.sin(a) * .4 - .06], [Math.cos(a) * .58, .18, Math.sin(a) * .56 - .1], [Math.cos(a) * .66, -.08, Math.sin(a) * .62 - .14]], .1, i & 1 ? 0x7fb23e : 0x4f8f3a); }
  } else { b.add('body', new THREE.CylinderGeometry(.3, .28, .035, 14, 1, false, .3, 5.6), 0x7cc84a, { p: [.05, .55, -.14], r: [-.22, .4, .12] }); for (let i = 0; i < 6; i++) b.add('body', cone(.04, .15, 4), 0xff9ccf, { p: [.12 + Math.cos(i * 1.05) * .05, .57, -.16 + Math.sin(i * 1.05) * .05], r: [Math.sin(i * 1.05) * .6, 0, -Math.cos(i * 1.05) * .6], emit: .25 }); b.add('body', sph(.035, 8, 6), 0xffd84d, { p: [.12, .61, -.16], emit: .6 }); }
  return b.bake();
}
const croakBase = (an, t, run, ph) => { const s = Math.sin(ph), hop = Math.max(0, s), br = Math.sin(t * 2.4); an.pos('root', 0, hop * .42 * run, 0); an.rot('body', -Math.cos(ph) * .22 * run, 0, 0); an.scl('body', 1 - s * .05 * run, 1 + s * .09 * run + br * .012, 1); an.scl('throat', 1 + Math.max(0, br) * .22, 1 + Math.max(0, br) * .25, 1 + Math.max(0, br) * .22); an.rot('legR', hop * 1.1 * run); an.rot('legL', hop * 1.1 * run); an.rot('armR', -hop * .8 * run); an.rot('armL', -hop * .8 * run); if (Math.sin(t * 1.7) > .985) an.scl('eyes', 1, .15, 1); };

// ---------- wisp: drifts, throws a slow homing light, blinks away ----------
const wispActs = {
  spawn: { dur: .7, keys: [[.01, 'l', { 'body.s': [.05, .05, .05] }], [.7, 'o', { 'body.s': [1.25, 1.25, 1.25] }], [1, 'io', { 'body.s': ONE }]] },
  windup: { dur: 1, keys: [[.6, 'o', { body: [-.3, 0, 0], 'flame.s': [1.5, 1.7, 1.5], armR: [-2.2, 0, -.6], armL: [-2.2, 0, .6], 'petals.s': [1.2, .8, 1.2] }], [1, 'l', { 'flame.s': [1.8, 2.1, 1.8], armR: [-2.6, 0, -.3], armL: [-2.6, 0, .3] }]] },
  attack: { dur: .45, keys: [[.3, 'o', { body: [.45, 0, 0], 'flame.s': [.7, .6, .7], armR: [-1.3, 0, .1], armL: [-1.3, 0, -.1] }], [1, 'io', { body: REST, 'flame.s': ONE, armR: REST, armL: REST, 'petals.s': ONE }]] },
  blink: { dur: .3, keys: [[1, 'i', { 'body.s': [.05, 1.6, .05] }]] }, appear: { dur: .3, keys: [[.01, 'l', { 'body.s': [1.7, .05, 1.7] }], [1, 'b', { 'body.s': ONE }]] },
  hit: { dur: .3, keys: [[.25, 'o', { body: [-.5, .4, .2], 'flame.s': [.6, .7, .6], 'eyes.s': [1, .3, 1] }], [1, 'io', { body: REST, 'flame.s': ONE, 'eyes.s': ONE }]] },
  die: { dur: .9, hold: true, keys: [[.3, 'o', { 'body.s': [1.4, 1.4, 1.4], body: [-.3, 0, 0] }], [1, 'i', { 'body.s': [.1, 2.2, .1], 'root.p': [0, 1.4, 0], body: [0, 5, 0] }]] },
};
function bakeWisp() {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, 1.15, 0).bone('flame', 'body', 0, .24, -.02).bone('petals', 'body', 0, -.2, 0).bone('eyes', 'body', 0, .03, .24).bone('armR', 'body', -.3, -.02, .06).bone('armL', 'body', .3, -.02, .06);
  b.add('body', sph(.31, 22, 16), 0xbfe9ff, { s: [1, .95, .95], grad: [0x7f8cff, .05, -.3], emit: .95 });
  for (let q = 0; q < 2; q++) for (let i = 0; i < 7; i++) { const a = i / 7 * T + q * .45, r = q ? .5 : .36; leaf(b, 'petals', [[Math.cos(a) * .1, -.06 - q * .08, Math.sin(a) * .1], [Math.cos(a) * r * .8, -.08 - q * .1, Math.sin(a) * r * .8], [Math.cos(a) * r, .12 - q * .1, Math.sin(a) * r]], .12, q ? 0x6a5ae8 : 0xb58cff, { grad: [0xffb0e8, 0, .12], emit: .35 }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * T; b.add('petals', taper([[Math.cos(a) * .1, -.1, Math.sin(a) * .1], [Math.cos(a + .5) * .2, -.42, Math.sin(a + .5) * .2], [Math.cos(a + 1.1) * .1, -.74 - (i % 2) * .16, Math.sin(a + 1.1) * .1]], t => .045 * (1 - t * .9), 8, 5), 0x7f8cff, { emit: .7 }); }
  b.add('flame', lathe([[0, -.1], [.13, -.04], [.15, .08], [.09, .24], [.03, .4], [0, .5]], 14), 0xf3fbff, { emit: 1.5 }); for (let i = 0; i < 3; i++) b.add('flame', taper([[Math.cos(i * 2.1) * .1, 0, Math.sin(i * 2.1) * .1], [Math.cos(i * 2.1) * .2, .16, Math.sin(i * 2.1) * .2], [Math.cos(i * 2.1 + .5) * .16, .34, Math.sin(i * 2.1 + .5) * .16]], t => .05 * (1 - t * .9), 6, 5), 0x9fd8ff, { emit: 1.3 });
  eyes(b, 'eyes', .115, 0, .035, .055, { dark: 0x24205a }); b.add('eyes', taper([[-.05, -.09, .06], [0, -.115, .07], [.05, -.09, .06]], () => .011, 6, 5), 0x24205a); for (const s of [-1, 1]) b.add('eyes', sph(.035, 8, 6), 0xff9ad0, { p: [s * .19, -.07, .0], s: [1, .6, .5], emit: .5 });
  for (const [s, x] of LR) b.add('arm' + s, taper([[0, 0, 0], [x * .1, -.08, .06], [x * .14, -.02, .16]], t => .045 + t * .022, 6, 7), 0xd8ecff, { emit: .7 });
  return b.bake();
}
const wispBase = (an, t, run, ph) => { const s = Math.sin(t * 2.1); an.pos('root', 0, s * .13, 0); an.rot('body', .12 + run * .2, 0, Math.sin(t * 1.3) * .12); an.scl('flame', 1 + Math.sin(t * 11) * .07, 1 + Math.sin(t * 8.3) * .13, 1 + Math.cos(t * 9) * .07); an.rot('flame', -.3 * run, 0, Math.sin(t * 4) * .1); an.rot('petals', .25 * run, Math.sin(t * .6) * .3, 0); an.scl('petals', 1 + s * .05, 1, 1 + s * .05); an.rot('armR', Math.sin(t * 2.6) * .3, 0, 0); an.rot('armL', Math.cos(t * 2.4) * .3, 0, 0); if (Math.sin(t * 1.1) > .99) an.scl('eyes', 1, .15, 1); };

// ---------- pincer: hides behind the big claw, wide open after the slam ----------
const pincerActs = {
  spawn: rise(-1.5),
  windup: { dur: .9, keys: [[.5, 'o', { body: [-.32, -.3, 0], big: [-1.7, .3, .1], bigTip: [-.7, 0, 0], small: [-.3, .4, 0], 'root.p': [0, .05, -.2] }], [1, 'l', { body: [-.4, -.35, 0], big: [-1.95, .35, .1], bigTip: [-.8, 0, 0], 'root.p': [0, .06, -.26] }]] },
  attack: { dur: 2.2, keys: [[.07, 'i', { body: [.3, .15, 0], big: [.75, .1, 0], bigTip: [0, 0, 0], 'root.p': [0, -.1, .35] }], [.15, 'o', { body: [.26, .1, 0], big: [.7, .1, 0] }], ...[.3, .42, .54, .66].map((t, i) => [t, 'io', { body: [.2, i & 1 ? .14 : -.1, i & 1 ? .08 : -.08], big: [.72, .1, 0], 'eyes.s': [1, 1.2, 1] }]), [.82, 'o', { body: [-.2, 0, 0], big: [-.3, .1, 0], 'root.p': [0, .1, -.1] }], [1, 'io', { body: REST, big: REST, bigTip: REST, small: REST, 'eyes.s': ONE, 'root.p': REST }]] },
  block: { dur: .28, keys: [[.3, 'o', { big: [-.18, 0, 0], body: [-.1, 0, 0], 'root.p': [0, 0, -.1] }], [1, 'io', { big: REST, body: REST, 'root.p': REST }]] },
  hit: { dur: .32, keys: [[.25, 'o', { body: [-.2, .3, .15], 'eyes.s': [1, .5, 1], small: [-.8, .3, 0] }], [1, 'io', { body: REST, 'eyes.s': ONE, small: REST }]] },
  die: { dur: 1, hold: true, keys: [[.25, 'o', { body: [-.5, 0, .2], big: [-1.2, .6, 0], small: [-1.2, -.6, 0] }], [.65, 'i', { root: [0, 0, 2.7], 'root.p': [0, 1.15, 0], big: [.4, .5, 0] }], [1, 'l', { root: [0, 0, 2.8], 'root.p': [0, 1.1, 0] }]] },
};
function claw(b, bone, tip, x, r, c, d) {
  b.add(bone, taper([[x * -.12, .06, -.34], [x * .06, .1, -.16], [0, .06, .05]], t => r * (.24 + t * .16), 6, 8), c);
  b.add(bone, sph(r, 18, 14), c, { p: [0, .06, .2], s: [.52, 1.0, 1.05], r: [.1, 0, 0], grad: [d, .1, -r], emit: .02 }); b.add(bone, taper([[0, -.12, .32], [0, -.2, .55], [0, .02, .8]], t => r * .4 * (1 - t * .85), 8, 7), c, { s: [.8, 1, 1] });
  b.add(tip, taper([[0, 0, 0], [0, .12, .22], [0, -.02, .48]], t => r * .44 * (1 - t * .85), 8, 7), d, { s: [.8, 1, 1] }); for (let i = 0; i < 4; i++) b.add(bone, sph(r * .12, 7, 5), 0xfff0dc, { p: [x * -r * .46, .02 + i * .1 - .1, .1 + (i % 2) * .16] });
}
function bakePincer() {
  const R = 0xe8683c, D = 0xb83a3a;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, .5, 0).bone('shell', 'body', 0, .16, -.22).bone('eyes', 'body', 0, .22, .3).bone('big', 'body', -.4, .0, .42).bone('bigTip', 'big', 0, .3, .3).bone('small', 'body', .42, -.02, .36).bone('smallTip', 'small', 0, .14, .16);
  for (let i = 0; i < 3; i++) for (const [s, x] of LR) b.bone('l' + s + i, 'body', x * .34, -.08, .18 - i * .22);
  b.add('body', sph(.42, 20, 14), R, { s: [1.12, .72, .95], grad: [0xffd9a8, 0, -.28] });
  // a turban shell, spiralled and mossy
  const S = [0xffe2c8, 0xf2a58f, 0xffd2b0]; for (let i = 0; i < 15; i++) { const k = 1 - i / 15, a = i * .74, r = .5 * k ** .85; b.add('shell', sph(r, 16, 11), S[i % 3], { p: [Math.sin(a) * r * .32, .2 + (1 - k) * 1.02, -.12 + Math.cos(a) * r * .32 - (1 - k) * .16], s: [1, .62, 1], grad: [0xc9705f, .1, -.25] }); }
  for (const [x, y, z, r] of [[.22, .52, .05, .1], [-.28, .42, -.1, .12], [.1, .3, .33, .07]]) b.add('shell', sph(r, 8, 6), 0x6fae4a, { p: [x, y, z], s: [1, .6, 1] }); b.add('shell', sph(.05, 8, 6), 0x8ff3ff, { p: [0, 1.25, -.28], emit: 1.4 });
  for (const x of [-1, 1]) { b.add('eyes', taper([[x * .11, -.1, 0], [x * .15, .12, .05], [x * .15, .24, .08]], () => .03, 6, 6), D); b.add('eyes', sph(.085, 12, 10), 0xfff6e4, { p: [x * .15, .3, .09] }); b.add('eyes', sph(.05, 10, 8), 0x1d1420, { p: [x * .15, .3, .15], s: [.9, 1.2, .6] }); b.add('eyes', sph(.018, 6, 5), 0xffffff, { p: [x * .15 + .02, .335, .18], emit: .9 }); }
  b.add('body', taper([[-.09, -.02, .4], [0, -.05, .42], [.09, -.02, .4]], () => .016, 6, 5), 0x7a2432);
  claw(b, 'big', 'bigTip', -1, .46, R, D); claw(b, 'small', 'smallTip', 1, .2, R, D);
  for (let i = 0; i < 3; i++) for (const [s, x] of LR) b.add('l' + s + i, taper([[0, .02, 0], [x * .3, .16, .03 - i * .05], [x * .48, -.08, .05 - i * .08], [x * .56, -.42, .06 - i * .1]], t => .075 * (1 - t * .75), 9, 6), D, { grad: [R, -.1, .15] });
  return b.bake();
}
const pincerBase = (an, t, run, ph) => { const br = Math.sin(t * 2); an.pos('root', 0, Math.abs(Math.sin(ph)) * .05 * run, 0); an.rot('body', br * .015, 0, Math.sin(ph) * .06 * run); an.rot('shell', -Math.sin(ph * 2) * .03 * run, 0, Math.sin(ph) * .05 * run); an.rot('big', -.25, .55, 0); an.rot('small', .1 + Math.max(0, Math.sin(t * 3)) * .12, -.4, 0); an.rot('bigTip', -.12 - Math.max(0, br) * .1); an.rot('smallTip', -.2 - Math.max(0, Math.sin(t * 5)) * .35); an.rot('eyes', 0, 0, Math.sin(t * 1.3) * .08); for (let i = 0; i < 3; i++) for (const [s, x] of LR) { const q = ph * 1.4 + i * 2.1 + (x > 0 ? 3.14 : 0); an.rot('l' + s + i, 0, Math.sin(q) * .3 * run, x * Math.max(0, Math.cos(q)) * .35 * run); } };

// ---------- dusk fox: circles in a pack, one pounces at a time ----------
const paws = (f, h) => ({ fr: f, fl: f, br: h, bl: h });
const foxActs = {
  spawn: { dur: .6, keys: [[.01, 'l', { 'root.s': [.3, .3, .3], 'root.p': [0, 0, -1] }], [.7, 'o', { 'root.s': [1.05, 1.05, 1.05], 'root.p': [0, .3, 0] }], [1, 'i', { 'root.s': ONE, 'root.p': REST }]] },
  windup: { dur: .7, keys: [[.45, 'o', { body: [.24, 0, 0], 'root.p': [0, -.16, -.16], neck: [-.35, 0, 0], ...paws([-.7, 0, 0], [.5, 0, 0]), tail: [.7, 0, 0] }], [.7, 'l', { hips: [0, .12, 0] }], [.85, 'l', { hips: [0, -.12, 0] }], [1, 'l', { body: [.3, 0, 0], 'root.p': [0, -.2, -.24], neck: [-.45, 0, 0], tail: [.8, 0, 0], hips: REST }]] },
  leap: { dur: .5, keys: [[.25, 'o', { body: [-.35, 0, 0], 'root.p': [0, .75, .1], neck: [.1, 0, 0], ...paws([-1.4, 0, 0], [1.3, 0, 0]), tail: [-.5, 0, 0], jaw: [.5, 0, 0] }], [.75, 'io', { body: [.35, 0, 0], 'root.p': [0, .35, .1], ...paws([-1.1, 0, 0], [.7, 0, 0]) }], [1, 'i', { body: [.1, 0, 0], 'root.p': REST, ...paws([-.4, 0, 0], [-.4, 0, 0]), jaw: REST }]] },
  attack: { dur: .5, keys: [[.4, 'o', { neck: [-.4, .5, 0], body: [0, .3, 0], tail: [.2, -.6, 0] }], [1, 'io', { neck: REST, body: REST, tail: REST, ...paws(REST, REST) }]] },
  howl: { dur: 1.1, keys: [[.35, 'o', { neck: [-1.0, 0, 0], body: [-.14, 0, 0], jaw: [.45, 0, 0], tail: [.5, 0, 0] }], [.8, 'l', { neck: [-1.05, .06, 0], jaw: [.5, 0, 0] }], [1, 'io', { neck: REST, body: REST, jaw: REST, tail: REST }]] },
  hit: { dur: .3, keys: [[.25, 'o', { body: [-.1, .35, .2], neck: [-.5, .4, 0], 'eyes.s': [1, .25, 1] }], [1, 'io', { body: REST, neck: REST, 'eyes.s': ONE }]] },
  die: { dur: .9, hold: true, keys: [[.2, 'o', { body: [-.3, 0, 0], neck: [-.6, 0, 0], 'eyes.s': [1, .1, 1] }], [.6, 'i', { root: [0, 0, 1.45], 'root.p': [.1, .2, 0], ...paws([-.4, 0, 0], [.4, 0, 0]), neck: [.1, 0, 0] }], [1, 'l', { root: [0, 0, 1.5], 'root.p': [.1, .18, 0] }]] },
};
function bakeFox() {
  const F = 0x6a5ad0, D = 0x2f2a72, W = 0xf3ecff, G = 0x9ff0ff;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, .66, 0).bone('hips', 'body', 0, 0, -.3).bone('neck', 'body', 0, .1, .34).bone('head', 'neck', 0, .26, .16).bone('jaw', 'head', 0, -.05, .14).bone('eyes', 'head', 0, .06, .16).bone('tail', 'hips', 0, .08, -.2).bone('tail2', 'tail', 0, .1, -.38);
  for (const [n, x, z, p] of [['fr', -.13, .24, 'body'], ['fl', .13, .24, 'body'], ['br', -.13, -.06, 'hips'], ['bl', .13, -.06, 'hips']]) { b.bone(n, p, x, -.06, z); b.add(n, limb(.46, .085, .05, .042, 10), F, { grad: [D, -.16, -.4] }); b.add(n, sph(.062, 10, 7), D, { p: [0, -.53, .04], s: [1, .75, 1.4] }); }
  b.add('body', sph(.26, 20, 14), F, { p: [0, .01, .14], s: [.86, .98, 1.2], grad: [W, -.04, -.2] }); b.add('hips', sph(.235, 18, 12), F, { p: [0, .02, .0], s: [.88, .95, 1.25], grad: [W, -.08, -.2] }); b.add('neck', taper([[0, -.06, -.06], [0, .1, .04], [0, .26, .14]], t => .19 - t * .045, 7, 10), F); b.add('neck', sph(.17, 14, 10), W, { p: [0, .02, .13], s: [.85, 1.2, .8] });
  for (let i = 0; i < 6; i++) b.add('neck', cone(.05, .2, 4), W, { p: [(i - 2.5) * .05, .0, .22 - Math.abs(i - 2.5) * .02], r: [2.6, 0, (i - 2.5) * .15], flat: true });
  b.add('head', sph(.2, 18, 14), F, { p: [0, .05, .02], s: [1.08, .9, .98], grad: [W, .02, -.08] }); b.add('head', lathe([[.13, 0], [.085, .13], [.045, .23], [0, .26]], 12), W, { p: [0, -.0, .13], r: [Math.PI / 2 + .08, 0, 0], s: [1.05, 1, .85], grad: [F, .0, .09] }); b.add('head', sph(.032, 8, 6), 0x1d1430, { p: [0, .0, .385] }); b.add('jaw', taper([[0, 0, 0], [0, -.02, .12], [0, 0, .2]], t => .05 * (1 - t * .7), 5, 6), W, { s: [1.2, .7, 1] });
  for (const x of [-1, 1]) { b.add('head', cone(.1, .3, 4), F, { p: [x * .13, .17, -.02], r: [-.12, x * .4, -x * .22], s: [1, 1, .55], grad: [D, .34, .46] }); b.add('head', cone(.06, .2, 3), 0xffa8d8, { p: [x * .13, .19, .03], r: [-.05, x * .3, -x * .22], s: [1, 1, .4], emit: .3 }); b.add('eyes', sph(.034, 10, 8), 0xffd45a, { p: [x * .1, .02, .02], s: [1.25, .8, .5], r: [0, x * .5, x * .35], emit: 1.3 }); b.add('eyes', sph(.015, 6, 5), 0x1d1420, { p: [x * .103, .02, .038], s: [.7, 1.4, .5] }); }
  b.add('tail', taper([[0, 0, .04], [0, .05, -.18], [0, .12, -.42]], t => .06 + t * .13, 8, 10), F); b.add('tail2', taper([[0, -.02, .06], [0, .1, -.16], [0, .32, -.32], [0, .5, -.34]], t => .19 * Math.sin((t * .82 + .18) * 3.1416) + .012, 12, 10), F, { grad: [W, .14, .34] });
  for (let i = 0; i < 5; i++) b.add(i < 3 ? 'body' : 'hips', rock(.035, i, .1, 0), G, { p: [0, .25 - Math.abs(i - 2) * .012, i < 3 ? .3 - i * .16 : -.02 - (i - 3) * .13], s: [.7, .7, 1.5], flat: true, emit: 1.5 });
  return b.bake();
}
const foxBase = (an, t, run, ph) => { const s = Math.sin(ph), c = Math.cos(ph), i = 1 - run; an.pos('root', 0, Math.max(0, s) * .16 * run, 0); an.rot('body', -c * .16 * run, 0, 0); an.rot('hips', c * .2 * run, 0, 0); an.rot('neck', c * .12 * run + Math.sin(t * 1.5) * .04 * i, Math.sin(t * .7) * .35 * i, 0); an.rot('tail', .25 * run - .1 + Math.sin(t * 2) * .08, Math.sin(t * 2.4) * .35 * i + Math.sin(ph * .5) * .2 * run, 0); an.rot('tail2', -.3 * run + Math.sin(t * 2 - .8) * .1, Math.sin(t * 2.4 - .8) * .35, 0); an.rot('fr', Math.sin(ph) * run); an.rot('fl', Math.sin(ph + .45) * run); an.rot('br', Math.sin(ph + 2.8) * run); an.rot('bl', Math.sin(ph + 3.2) * run); an.rot('jaw', .05); };

// ---------- sentinel: a slow stone guard, cannot be staggered ----------
const sentActs = {
  spawn: { dur: 1.2, keys: [[.01, 'l', { 'root.p': [0, -2.4, 0], chest: [.6, 0, 0], head: [.5, 0, 0] }], [.75, 'io', { 'root.p': REST, chest: [.4, 0, 0], head: [.4, 0, 0] }], [1, 'b', { chest: REST, head: REST }]] },
  windup: { dur: 1.1, keys: [[.6, 'io', { chest: [-.35, 0, 0], armR: [-2.7, 0, .16], armL: [-2.7, 0, -.16], foreR: [-.5, 0, 0], foreL: [-.5, 0, 0], head: [.2, 0, 0], 'root.p': [0, .1, -.12] }], [1, 'l', { chest: [-.42, 0, 0], armR: [-2.85, 0, .16], armL: [-2.85, 0, -.16], 'root.p': [0, .12, -.15] }]] },
  attack: { dur: .9, keys: [[.16, 'i', { chest: [.75, 0, 0], armR: [-.95, 0, .14], armL: [-.95, 0, -.14], foreR: REST, foreL: REST, head: [-.4, 0, 0], legR: [-.4, 0, 0], legL: [-.4, 0, 0], shinR: [.7, 0, 0], shinL: [.7, 0, 0], 'root.p': [0, -.2, .2] }], [.6, 'l', { chest: [.76, 0, 0], armR: [-.92, 0, .14], armL: [-.92, 0, -.14] }], [1, 'io', { chest: REST, armR: REST, armL: REST, head: REST, legR: REST, legL: REST, shinR: REST, shinL: REST, 'root.p': REST }]] },
  sweep: { dur: 1.3, keys: [[.45, 'io', { chest: [0, -1.0, 0], armR: [-.3, -.7, -1.5], foreR: [-.3, 0, 0], head: [0, .8, 0] }], [.62, 'i', { chest: [.1, 1.0, 0], armR: [.2, 1.0, -1.45], foreR: REST, head: [0, -.6, 0] }], [1, 'io', { chest: REST, armR: REST, foreR: REST, head: REST }]] },
  hit: { dur: .25, keys: [[.3, 'o', { chest: [-.06, .07, 0], head: [-.12, .1, 0] }], [1, 'io', { chest: REST, head: REST }]] },
  die: { dur: 1.4, hold: true, keys: [[.25, 'o', { chest: [-.3, .2, .1], head: [-.4, 0, .3], armR: [-.4, 0, -.8], armL: [-.4, 0, .8] }], [.55, 'i', { chest: [.5, 0, 0], legR: [.3, 0, 0], legL: [.3, 0, 0], shinR: [1.5, 0, 0], shinL: [1.5, 0, 0], 'root.p': [0, -.5, 0], 'head.p': [0, -.1, .1] }], [.75, 'i', { root: [.9, 0, .1], 'root.p': [0, -.55, .1], 'head.p': [0, -.5, .6], head: [1.2, .4, .4] }]] },
};
function bakeSentinel() {
  const S = 0x9aa2bd, D = 0x6a7294, G = 0xc7a2ff, B = 0xd9a441, st = (c, x, y, z, nx, ny, nz, i) => c.multiplyScalar(.86 + hash3(Math.floor(i / 3), 4, 4) * .28);
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('hips', 'root', 0, .98, 0).bone('chest', 'hips', 0, .24, 0).bone('head', 'chest', 0, .92, .06);
  for (const [s, x] of LR) b.bone('arm' + s, 'chest', x * .74, .66, 0).bone('fore' + s, 'arm' + s, x * .04, -.56, 0).bone('leg' + s, 'hips', x * .28, -.1, 0).bone('shin' + s, 'leg' + s, 0, -.4, 0);
  const box = (bone, w, h, d, c, o = {}) => b.add(bone, new THREE.BoxGeometry(w, h, d, 2, 2, 2), c, { flat: true, col: st, ...o });
  box('hips', .74, .34, .52, D); box('chest', 1.12, .84, .7, S, { p: [0, .42, 0], s: ONE }); box('chest', 1.28, .24, .78, D, { p: [0, .82, 0] }); box('chest', .84, .16, .6, B, { p: [0, .03, 0] });
  b.add('chest', torus(.22, .045, 5, 20), B, { p: [0, .46, .36], r: [Math.PI / 2, 0, 0], emit: .15 }); b.add('chest', sph(.15, 14, 10), G, { p: [0, .46, .35], s: [1, 1, .4], emit: 1.5 });
  for (let i = 0; i < 4; i++) b.add('chest', new THREE.BoxGeometry(.05, .18, .03), G, { p: [(i < 2 ? -1 : 1) * (.36 + (i % 2) * .1), .44 + (i % 2) * .08, .355], emit: 1 });
  box('head', .5, .5, .46, S, { p: [0, .2, 0] }); box('head', .58, .14, .52, D, { p: [0, .38, 0] }); box('head', .34, .05, .05, 0x2a2850, { p: [0, .2, .225] }); for (const x of [-1, 1]) b.add('head', sph(.05, 10, 8), G, { p: [x * .1, .2, .24], s: [1.3, .7, .5], emit: 2 });
  for (let i = 0; i < 11; i++) { const a = .35 + i / 10 * 2.44 + Math.PI * 0, w = .05 + .09 * Math.sin(i / 10 * Math.PI); b.add('head', new THREE.BoxGeometry(.13, w, .08), B, { p: [Math.cos(a) * .34, .86 - Math.sin(a) * .34, 0], r: [0, 0, -a + Math.PI / 2], emit: .3 }); }
  for (const [s, x] of LR) {
    b.add('arm' + s, rock(.33, 3 + x, .1, 1), D, { p: [x * .06, .06, 0], s: [1.05, .9, 1.05], flat: true, col: st }); box('arm' + s, .3, .5, .32, S, { p: [x * .04, -.3, 0] }); box('fore' + s, .42, .52, .44, S, { p: [0, -.28, 0] }); box('fore' + s, .5, .32, .52, D, { p: [0, -.64, .02] }); b.add('fore' + s, torus(.29, .035, 4, 4), B, { p: [0, -.12, 0], r: [0, .785, 0], s: [1.05, 1, 1.05] }); box('fore' + s, .08, .28, .03, G, { p: [0, -.3, .225], emit: 1.1, col: null });
    box('leg' + s, .32, .42, .36, S, { p: [0, -.18, 0] }); box('shin' + s, .36, .36, .4, S, { p: [0, -.16, 0] }); box('shin' + s, .42, .16, .58, D, { p: [0, -.4, .08] });
  }
  for (const [x, y, z] of [[-.4, .95, -.1], [.45, .94, .1], [.1, .95, -.28]]) b.add('chest', sph(.16, 9, 6), 0x7f8f4a, { p: [x, y, z], s: [1.3, .45, 1] });
  return b.bake();
}
const sentBase = (an, t, run, ph) => { const s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 1.2); an.pos('root', 0, Math.abs(c) * .07 * run, 0); an.rot('root', 0, 0, s * .07 * run); an.rot('chest', .05 + br * .02, -s * .18 * run, 0); an.rot('head', 0, Math.sin(t * .5) * .25 * (1 - run), 0); an.rot('armR', -s * .5 * run, 0, -.1 - br * .02); an.rot('foreR', -.25); an.rot('armL', s * .5 * run, 0, .1 + br * .02); an.rot('foreL', -.25); an.rot('legR', s * .5 * run); an.rot('shinR', Math.max(0, -c) * .6 * run); an.rot('legL', -s * .5 * run); an.rot('shinL', Math.max(0, c) * .6 * run); };

// ---------- moths ----------
const flap = v => ({ wR: v, wL: mirror(v), hR: [v[0], v[1] * .8, v[2] * .8], hL: mirror([v[0], v[1] * .8, v[2] * .8]) });
const mothActs = {
  spawn: { dur: .7, keys: [[.01, 'l', { 'root.p': [0, 3, 0], 'root.s': [.2, .2, .2] }], [1, 'o', { 'root.p': REST, 'root.s': ONE }]] },
  windup: { dur: .8, keys: [[.6, 'o', { body: [-.7, 0, 0], 'root.p': [0, .7, -.3], ...flap([0, .9, -.5]) }], [1, 'l', { body: [-.85, 0, 0], 'root.p': [0, .85, -.4], ...flap([0, 1.0, -.6]) }]] },
  charge: { dur: .7, keys: [[.12, 'i', { body: [.75, 0, 0], 'root.p': [0, -.75, 0], ...flap([0, -1.15, .2]) }], [.75, 'l', { body: [.6, 0, 0], 'root.p': [0, -.8, 0], ...flap([0, -1.2, .2]) }], [1, 'o', { body: REST, 'root.p': REST, ...flap(REST) }]] },
  attack: { dur: .5, keys: [[.4, 'o', { body: [-.3, 0, 0], ...flap([0, .8, 0]) }], [1, 'io', { body: REST, ...flap(REST) }]] },
  hit: { dur: .3, keys: [[.25, 'o', { body: [-.5, .4, .3], 'root.p': [0, .1, -.1], ...flap([0, .7, .4]) }], [1, 'io', { body: REST, 'root.p': REST, ...flap(REST) }]] },
  die: { dur: .9, hold: true, keys: [[.25, 'o', { body: [-.6, 0, 0], ...flap([0, .9, .3]) }], [1, 'i', { root: [0, 7, 0], 'root.p': [0, -1.25, 0], body: [1.2, 0, 0], ...flap([0, -1.2, .3]) }]] },
};
function moth(b, o) {
  const { W, W2, F, G, s: k, eye } = o, dot = (cx, cy, r) => (c, x, y) => { const d = Math.hypot((x - cx * Math.sign(x || 1)) / r, (y - cy) / r); if (d < 1) c.set(d < .32 ? 0xfff6d8 : d < .62 ? G : 0x2a1f5a); };
  const paint = (R, cx, cy, r) => (c, x, y, z) => { const q = Math.hypot(x, y) / R; c.set(W); blend(c, W2, (q - .35) * 1.6); if (Math.sin(Math.atan2(y, Math.abs(x)) * 26) > .82) c.multiplyScalar(.8); if (q > .8) blend(c, F, (q - .78) * 5); if (!eye) dot(cx, cy, r)(c, x, y); };
  for (const [s, x] of LR) { const a = x > 0 ? [-.35, 1.25] : [Math.PI + .35, Math.PI - 1.25], h = x > 0 ? [-1.35, .1] : [Math.PI + 1.35, Math.PI - .1], fore = [.72, .92, 1.0, 1.16, 1.3, 1.22, .72].map(v => v * k), hind = [.5, .86, .92, .8, .74, .6].map(v => v * k);
    b.add('w' + s, fan(fore, a[0], a[1], 12, .07 / k), W, { emit: .22, col: paint(1.3 * k, .72 * k, .5 * k, .24 * k) }); b.add('h' + s, fan(hind, h[0], h[1], 10, .1 / k), W, { emit: .22, col: paint(.95 * k, .5 * k, -.36 * k, .17 * k) });
    if (eye) for (const [n, ex, ey, r, cu] of [['w', .72, .5, .25, .07 / k], ['h', .5, -.36, .17, .1 / k]]) { const z = -cu * (ex * ex + ey * ey) * k * k; [[1, 0x2a1f6a, .1], [.74, G, .7], [.5, 0x5a3fc0, .4], [.36, n === 'w' ? 0xfff3c4 : 0xbfe9ff, 1.7]].forEach(([q, c, em], i) => b.add(n + s, sph(r * q * k, 22, 8), c, { p: [x * ex * k, ey * k, z], s: [1, 1.12, .05 + i * .035], emit: em })); } }
}
function bakeMothling() {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, 1.45, 0).bone('head', 'body', 0, .16, .2).bone('eyes', 'head', 0, .02, .14); for (const [s, x] of LR) b.bone('w' + s, 'body', x * .09, .1, -.02).bone('h' + s, 'body', x * .08, -.02, -.06).bone('ant' + s, 'head', x * .06, .14, .06);
  moth(b, { W: 0xf5dcae, W2: 0xc88ae0, F: 0x6a4ab8, G: 0xff9ad0, s: .78, eye: false });
  b.add('body', taper([[0, .14, .12], [0, 0, 0], [0, -.2, -.16], [0, -.42, -.24]], t => .14 * (1 - t * .65), 9, 10), 0xe9c8f0, { col: (c, x, y) => { if (Math.sin(y * 34) > .3 && y < 0) c.set(0x8a62c4); } }); b.add('body', torus(.12, .08, 8, 16), 0xfff4e0, { p: [0, .12, .1], r: [.9, 0, 0] });
  b.add('head', sph(.15, 14, 12), 0xfff0dc, { p: [0, .02, .02] }); eyes(b, 'eyes', .085, 0, -.01, .055, { dark: 0x3a1a5a, turn: .5 }); for (const [s, x] of LR) { b.add('ant' + s, taper([[0, 0, 0], [x * .08, .16, .02], [x * .2, .26, .06]], t => .018 * (1 - t * .5), 7, 5), 0x6a4ab8); for (let i = 0; i < 4; i++) b.add('ant' + s, cone(.02, .09, 3), 0xffd8a0, { p: [x * (.06 + i * .04), .12 + i * .04, .02], r: [0, 0, -x * 1.5], emit: .3 }); b.add('body', taper([[x * .05, -.04, .14], [x * .1, -.2, .16], [x * .07, -.3, .22]], t => .022, 5, 5), 0x8a62c4); }
  return b.bake();
}
const mothBase = (an, t, run, ph) => { const f = Math.sin(t * 15), lift = Math.sin(t * 2.2); an.pos('root', 0, lift * .14 - f * .04, 0); an.rot('body', .1 + run * .35, 0, Math.sin(t * 1.4) * .12); for (const [s, x] of LR) { an.rot('w' + s, 0, x * (-.15 + f * .85) * -1, 0); an.rot('h' + s, 0, x * (-.1 + Math.sin(t * 15 - .5) * .7) * -1, 0); an.rot('ant' + s, Math.sin(t * 3 + x) * .12, 0, 0); } an.rot('head', -.1 - run * .2, Math.sin(t * .8) * .2, 0); };

// ---------- Tolla, the Bell Tortoise ----------
const tollaLegs = (f, h) => ({ fr: f, fl: mirror(f), br: h, bl: mirror(h) });
const tuck = { 'neck.s': [.25, .25, .25], neck: [.4, 0, 0], 'neck.p': [0, .1, -1.1], 'fr.s': [.3, .3, .3], 'fl.s': [.3, .3, .3], 'br.s': [.3, .3, .3], 'bl.s': [.3, .3, .3], 'root.p': [0, -.82, 0] };
const untuck = { 'neck.s': ONE, neck: REST, 'neck.p': REST, 'fr.s': ONE, 'fl.s': ONE, 'br.s': ONE, 'bl.s': ONE, 'root.p': REST };
const tollaActs = {
  spawn: { dur: 2.6, keys: [[.01, 'l', { ...tuck, 'root.p': [0, -4.6, 0] }], [.5, 'o', { 'root.p': [0, -.6, 0] }], [.72, 'b', { ...untuck, neck: [-.5, 0, 0], jaw: [.6, 0, 0] }], [.88, 'l', { neck: [-.55, .1, 0], jaw: [.65, 0, 0], bell: [.5, 0, 0] }], [1, 'io', { neck: REST, jaw: REST, bell: REST }]] },
  stomp: { dur: 1.9, keys: [[.42, 'io', { body: [-.5, 0, 0], 'root.p': [0, .55, -.5], ...tollaLegs([-1.0, 0, -.2], [.45, 0, 0]), neck: [-.3, 0, 0], jaw: [.3, 0, 0] }], [.5, 'l', { body: [-.55, 0, 0], 'root.p': [0, .6, -.5] }], [.57, 'i', { body: [.16, 0, 0], 'root.p': [0, -.2, .3], ...tollaLegs([.1, 0, -.15], REST), neck: [.2, 0, 0], jaw: REST, bell: [.7, 0, 0] }], [.75, 'o', { bell: [-.4, 0, 0] }], [1, 'io', { body: REST, 'root.p': REST, ...tollaLegs(REST, REST), neck: REST, bell: REST }]] },
  ring: { dur: 2.6, keys: [[.2, 'io', { body: [0, 0, .16], bell: [0, 0, -.7], neck: [.2, -.2, 0] }], [.4, 'io', { body: [0, 0, -.16], bell: [0, 0, .85] }], [.6, 'io', { body: [0, 0, .16], bell: [0, 0, -.85] }], [.8, 'io', { body: [0, 0, -.13], bell: [0, 0, .7] }], [1, 'io', { body: REST, bell: REST, neck: REST }]] },
  spout: { dur: 1.8, keys: [[.3, 'io', { neck: [-.8, 0, 0], 'neck.p': [0, .1, -.2], jaw: [.1, 0, 0] }], [.42, 'o', { neck: [-1.1, 0, 0], jaw: [.8, 0, 0] }], [.8, 'l', { neck: [-1.05, .1, 0], jaw: [.75, 0, 0] }], [1, 'io', { neck: REST, 'neck.p': REST, jaw: REST }]] },
  tuck: { dur: .8, hold: true, keys: [[.6, 'io', tuck], [1, 'l', tuck]] }, untuck: { dur: .7, keys: [[1, 'b', untuck]] },
  dizzy: { dur: 3, keys: [[.12, 'b', { ...untuck, 'root.p': [0, -.55, 0], ...tollaLegs([.2, 0, -.9], [.2, 0, -.9]) }], ...[.25, .4, .55, .7].map((t, i) => [t, 'io', { neck: [.35, i & 1 ? .4 : -.4, i & 1 ? .25 : -.25], 'eyes.s': [1, .5, 1], body: [0, 0, i & 1 ? .04 : -.04] }]), [.88, 'io', { neck: [.2, 0, 0], 'eyes.s': ONE }], [1, 'io', { neck: REST, body: REST, 'root.p': REST, ...tollaLegs(REST, REST) }]] },
  roar: { dur: 1.8, keys: [[.3, 'io', { neck: [.5, 0, 0], body: [.08, 0, 0] }], [.45, 'b', { neck: [-.6, 0, 0], jaw: [.8, 0, 0], body: [-.14, 0, 0], bell: [.6, 0, 0] }], ...[.55, .65, .75].map((t, i) => [t, 'l', { neck: [-.62, i & 1 ? .1 : -.1, 0], bell: [i & 1 ? .5 : -.5, 0, 0] }]), [1, 'io', { neck: REST, jaw: REST, body: REST, bell: REST }]] },
  windup: { dur: .7, keys: [[1, 'io', { neck: [-.35, 0, 0], 'neck.p': [0, .1, -.4], jaw: [.5, 0, 0] }]] },
  attack: { dur: .7, keys: [[.25, 'i', { neck: [.25, 0, 0], 'neck.p': [0, -.1, .7], jaw: [.1, 0, 0] }], [1, 'io', { neck: REST, 'neck.p': REST, jaw: REST }]] },
  hit: { dur: .3, keys: [[.3, 'o', { neck: [-.12, .1, 0] }], [1, 'io', { neck: REST }]] },
  die: { dur: 3.4, hold: true, keys: [[.12, 'o', { neck: [-.7, 0, 0], jaw: [.6, 0, 0], body: [-.1, 0, 0] }], [.4, 'io', { ...untuck, 'root.p': [0, -.75, 0], ...tollaLegs([-.7, 0, -.5], [.6, 0, -.5]), neck: [.5, 0, 0], jaw: REST, 'eyes.s': [1, .5, 1], body: REST }], [.6, 'io', { neck: [.62, .15, .1], 'eyes.s': [1, .1, 1], bell: [.3, 0, 0] }], [1, 'l', { neck: [.62, .15, .1], bell: REST }]] },
};
function bakeTolla() {
  const SK = 0x6fae9a, SD = 0x3f7f7c, SH = 0x3f8f8a, G = 0x8ff3ff, B = 0xe0ac44, M = 0x7cb548;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, 1.35, 0).bone('neck', 'body', 0, .25, 1.75).bone('jaw', 'neck', 0, .28, 1.0).bone('eyes', 'neck', 0, .72, 1.12).bone('bell', 'body', 0, 3.25, -.1);
  for (const [n, x, z] of [['fr', -1.35, 1.05], ['fl', 1.35, 1.05], ['br', -1.3, -1.15], ['bl', 1.3, -1.15]]) { b.bone(n, 'body', x, -.15, z); b.add(n, taper([[0, .3, 0], [Math.sign(x) * .22, -.4, 0], [Math.sign(x) * .25, -1.05, .05]], t => .58 - t * .1, 8, 12), SK, { grad: [SD, -.5, -1.2] }); for (let i = -1; i < 2; i++) b.add(n, sph(.17, 10, 8), 0xfff0cf, { p: [Math.sign(x) * .25 + i * .27, -1.1, .46 - Math.abs(i) * .06], s: [1, .8, 1.1] }); for (let i = 0; i < 5; i++) b.add(n, sph(.12, 8, 6), SD, { p: [Math.sign(x) * (.52 + (i % 2) * .08), .05 - i * .2, .25 - (i * .37) % .6], s: [.5, 1, 1] }); }
  b.add('body', sph(1.9, 28, 14), 0xf0dba0, { p: [0, -.08, 0], s: [1.02, .36, 1.12], grad: [0xcfa86a, .1, -.6] });
  // domed shell: hexagon plates with glowing seams, moss and a stone terrace that carries the bell
  b.add('body', new THREE.SphereGeometry(2.05, 34, 16, 0, T, 0, 1.62), SH, { p: [0, .12, 0], s: [1, .95, 1.12], col: (c, x, y, z) => { const a = Math.atan2(x, z), q = Math.hypot(x, z); const seam = Math.min(Math.abs(Math.sin(a * 4 + (q > 1.25 ? .4 : 0))), Math.abs(q - 1.28) * 1.9, Math.abs(q - .62) * 2.2); c.multiplyScalar(.75 + y * .18); if (seam < .13) blend(c, 0x1c4a58, .85); else if (hash3(Math.round(a * 1.3), Math.round(q * 1.2), 3) > .5) blend(c, 0x57a78a, .55); } });
  b.add('body', torus(1.98, .2, 8, 40), 0xc98f4a, { p: [0, .16, 0], s: [1.03, 1, 1.15], grad: [0x8a5a34, .1, -.1] }); for (let i = 0; i < 22; i++) { const a = i / 22 * T; b.add('body', rock(.27, i, .15, 1), i & 1 ? 0xd9a660 : 0xb87a45, { p: [Math.sin(a) * 2.06, .14, Math.cos(a) * 2.32], s: [1, .75, 1], flat: true }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * T + .39; b.add('body', rock(.13, i, .1, 0), G, { p: [Math.sin(a) * 1.5, 1.42, Math.cos(a) * 1.68], s: [1, .7, 1], flat: true, emit: 1.5 }); b.add('body', sph(.34, 10, 7), i & 1 ? M : 0x5f9a3c, { p: [Math.sin(a + .4) * 1.35, 1.55, Math.cos(a + .4) * 1.5], s: [1.2, .45, 1] }); }
  b.add('body', lathe([[1.0, 1.72], [.98, 2.1], [.86, 2.1], [.84, 2.22], [0, 2.22]], 12), 0xa9b2ba, { flat: true, vary: .15 }); for (const x of [-1, 1]) { b.add('body', new THREE.BoxGeometry(.24, 1.7, .26), 0xa9b2ba, { p: [x * .78, 2.95, -.1], flat: true, vary: .15 }); b.add('body', sph(.2, 8, 6), M, { p: [x * .8, 2.2, .1], s: [1.2, .5, 1] }); } b.add('body', new THREE.BoxGeometry(2.1, .26, .4), 0xa9b2ba, { p: [0, 3.86, -.1], flat: true, vary: .15 }); b.add('body', new THREE.CylinderGeometry(.42, 1.25, .5, 4, 1).rotateY(.785), 0x3f8f93, { p: [0, 4.2, -.1], s: [1.1, 1, .55], flat: true }); b.add('body', sph(.13, 8, 6), B, { p: [0, 4.55, -.1], emit: .4 });
  b.add('bell', lathe([[0, .36], [.1, .36], [.26, .26], [.34, 0], [.37, -.3], [.5, -.55], [.52, -.62], [.42, -.6], [0, -.3]], 22), B, { emit: .3, grad: [0xffdf8a, -.1, .3] }); b.add('bell', torus(.4, .035, 5, 24), G, { p: [0, -.36, 0], emit: 1.6 }); b.add('bell', sph(.12, 10, 8), 0x8a5a24, { p: [0, -.68, 0] });
  // neck and an old, kind face with reed whiskers
  b.add('neck', taper([[0, -.1, -.5], [0, .1, .2], [0, .45, .8]], t => .56 - t * .14, 10, 14), SK, { col: (c, x, y, z) => { if (Math.sin(z * 15) > .55) blend(c, SD, .6); if (y < .05 + z * .2) blend(c, 0xf0dba0, .5); } });
  b.add('neck', sph(.62, 22, 16), SK, { p: [0, .58, 1.05], s: [.95, .84, 1.08] }); b.add('neck', sph(.45, 18, 12), SK, { p: [0, .5, 1.52], s: [.92, .7, .9], grad: [0xe9dca0, .5, .3] }); b.add('neck', cone(.16, .3, 6), 0xd9a660, { p: [0, .5, 1.86], r: [1.9, 0, 0], s: [1.3, 1, .8] }); for (const x of [-1, 1]) { b.add('neck', sph(.035, 6, 5), SD, { p: [x * .12, .66, 1.9] }); b.add('neck', taper([[x * .2, .92, 1.3], [x * .42, .96, 1.2], [x * .56, .84, .98]], t => .085 * (1 - Math.abs(t - .4)), 7, 6), M, { flat: true }); for (let i = 0; i < 3; i++) b.add('neck', taper([[x * .22, .36 - i * .03, 1.7], [x * (.4 + i * .08), .1 - i * .1, 1.72], [x * (.36 + i * .1), -.3 - i * .12, 1.62]], t => .04 * (1 - t * .8), 8, 5), i % 2 ? 0x7fb23e : M); }
  b.add('jaw', sph(.4, 16, 10), 0xe9dca0, { p: [0, .0, .42], s: [.9, .38, .95] });
  for (const x of [-1, 1]) { b.add('eyes', sph(.15, 14, 12), 0xfff3c4, { p: [x * .44, .0, .12], s: [.7, 1, .9], emit: .5 }); b.add('eyes', sph(.1, 12, 10), 0x2aa7c8, { p: [x * .5, .0, .19], s: [.6, 1, .8], emit: .9 }); b.add('eyes', sph(.05, 8, 8), 0x10202a, { p: [x * .55, .0, .235], s: [.6, 1.1, .7] }); }
  return b.bake();
}
const tollaBase = (an, t, run, ph) => { const s = Math.sin(ph), br = Math.sin(t * 1.1), i = 1 - run; an.pos('root', 0, br * .03 * i + Math.abs(Math.cos(ph)) * .08 * run, 0); an.rot('body', 0, 0, s * .045 * run); an.scl('body', 1, 1 + br * .008, 1); an.rot('neck', br * .04, Math.sin(t * .5) * .2 * i, 0); an.rot('jaw', .06 + br * .04); an.rot('bell', Math.sin(ph * 1) * .2 * run + Math.sin(t * 1.3) * .05, 0, Math.sin(t * .9) * .05); an.rot('fr', Math.sin(ph) * .4 * run); an.rot('bl', Math.sin(ph + .4) * .4 * run); an.rot('fl', Math.sin(ph + 3.14) * .4 * run); an.rot('br', Math.sin(ph + 3.54) * .4 * run); if (Math.sin(t * .9) > .985) an.scl('eyes', 1, .12, 1); };

// ---------- Vesper, the moth that drank the moon ----------
const vesActs = {
  spawn: { dur: 3, keys: [[.01, 'l', { 'root.p': [0, 9, -4], ...flap([0, 1.3, 0]), 'root.s': [.6, .6, .6] }], [.6, 'io', { 'root.p': [0, .4, 0], 'root.s': ONE, ...flap([0, 1.2, 0]), body: [-.2, 0, 0] }], [.72, 'b', { 'root.p': REST, ...flap([0, -.35, .1]), body: [-.35, 0, 0], head: [-.3, 0, 0] }], [.9, 'l', { ...flap([0, -.3, .12]), body: [-.35, 0, 0] }], [1, 'io', { ...flap(REST), body: REST, head: REST }]] },
  gust: { dur: 1.6, keys: [[.45, 'io', { body: [-.45, 0, 0], ...flap([0, 1.15, -.2]), 'root.p': [0, .5, -.6] }], [.56, 'i', { body: [.35, 0, 0], ...flap([0, -1.0, .1]), 'root.p': [0, .1, .5] }], [.75, 'l', { ...flap([0, -.9, .1]) }], [1, 'io', { body: REST, ...flap(REST), 'root.p': REST }]] },
  windup: { dur: 1, keys: [[.6, 'io', { body: [-.6, 0, 0], 'root.p': [0, 1.8, -.6], ...flap([0, 1.05, -.4]) }], [1, 'l', { body: [-.7, 0, 0], 'root.p': [0, 2.1, -.8] }]] },
  charge: { dur: .9, keys: [[.12, 'i', { body: [.8, 0, 0], 'root.p': [0, -1.3, 0], ...flap([0, -.75, .5]) }], [.8, 'l', { body: [.7, 0, 0], 'root.p': [0, -1.3, 0], ...flap([0, -.8, .5]) }], [1, 'o', { body: REST, 'root.p': REST, ...flap(REST) }]] },
  rain: { dur: 2.6, keys: [[.2, 'io', { 'root.p': [0, 1.6, 0], body: [-.3, 0, 0], ...flap([0, .2, .5]) }], [.8, 'l', { root: [0, T * 2, 0], 'root.p': [0, 1.7, 0], ...flap([0, .2, .5]) }], [1, 'io', { root: [0, T * 2, 0], 'root.p': REST, body: REST, ...flap(REST) }]] },
  drink: { dur: 1.2, hold: true, keys: [[.6, 'io', { ...flap([0, 1.45, 0]), body: [.3, 0, 0], head: [.5, 0, 0], 'root.p': [0, 1.2, 0] }], [1, 'l', { ...flap([0, 1.5, 0]), 'root.p': [0, 1.3, 0] }]] },
  rays: { dur: 1, hold: true, keys: [[.5, 'b', { ...flap([0, -.3, .15]), body: [-.3, 0, 0], head: [-.4, 0, 0], 'root.p': [0, .8, 0] }], [1, 'l', { ...flap([0, -.32, .15]), 'root.p': [0, .9, 0] }]] },
  fall: { dur: 4, keys: [[.1, 'i', { 'root.p': [0, -1.75, 0], body: [.5, 0, 0], ...flap([0, -.9, .6]), head: [.4, 0, 0] }], ...[.3, .5, .7].map((t, i) => [t, 'io', { ...flap([0, i & 1 ? -.8 : -1.0, .6]), head: [.4, i & 1 ? .3 : -.3, 0] }]), [.86, 'l', { 'root.p': [0, -1.75, 0], body: [.45, 0, 0] }], [1, 'io', { 'root.p': REST, body: REST, head: REST, ...flap(REST) }]] },
  hit: { dur: .3, keys: [[.3, 'o', { body: [-.1, .08, 0], head: [-.2, .12, 0] }], [1, 'io', { body: REST, head: REST }]] },
  die: { dur: 4, hold: true, keys: [[.1, 'o', { body: [-.6, 0, 0], ...flap([0, .8, .2]) }], [.35, 'io', { 'root.p': [0, -1.5, 0], body: [.3, 0, 0], ...flap([0, -.95, .3]), head: [.3, 0, 0] }], [.55, 'l', { 'root.p': [0, -1.5, 0], 'eyes.s': [1, .15, 1], head: [.35, 0, 0] }], [1, 'io', { 'root.p': [0, 3, 0], body: [-.3, 0, 0], ...flap([0, -.3, .1]), head: [-.2, 0, 0] }]] },
};
function bakeVesper() {
  const W = 0xfff6ee, F = 0xd9ccff, G = 0xffe27a;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, 3.0, 0).bone('head', 'body', 0, .62, .55).bone('eyes', 'head', 0, .06, .38).bone('tail', 'body', 0, -.5, -.3); for (const [s, x] of LR) b.bone('w' + s, 'body', x * .3, .34, -.1).bone('h' + s, 'body', x * .26, -.1, -.2).bone('ant' + s, 'head', x * .16, .34, .12);
  moth(b, { W: 0xf4ecff, W2: 0x8f86ff, F: 0x3a2f9a, G: 0xffc85a, s: 3.1, eye: true });
  for (const [s, x] of LR) for (let i = 0; i < 3; i++) b.add('h' + s, taper([[x * (.7 + i * .25), -2.3 + i * .35, -.3], [x * (.8 + i * .4), -3.0 + i * .3, -.4], [x * (.65 + i * .5), -3.7 + i * .35, -.5]], t => .1 * (1 - t * .85), 8, 5), 0x8f86ff, { emit: .7 });
  b.add('body', sph(.55, 20, 16), W, { p: [0, .1, .05], s: [1, 1.15, 1] }); for (let q = 0; q < 3; q++) for (let i = 0; i < 13; i++) { const a = i / 13 * T + q * .24, r = .46 - q * .05; b.add('body', cone(.15, .5, 4), q & 1 ? F : W, { p: [Math.sin(a) * r, .42 - q * .2, Math.cos(a) * r + .1], r: [Math.cos(a) * 2.2, 0, -Math.sin(a) * 2.2], flat: true }); }
  b.add('body', sph(.2, 14, 12), G, { p: [0, .08, .62], s: [1, 1.2, .5], emit: 1.6 }); for (let i = 0; i < 6; i++) b.add('tail', sph(.46 - i * .06, 16, 11), i & 1 ? 0xa79cff : W, { p: [0, .1 - i * .3, -.1 - i * .12], s: [1, .62, 1] });
  b.add('head', sph(.46, 20, 16), W, { s: [1.05, .92, .95] }); b.add('head', sph(.3, 16, 10), 0xfffaf0, { p: [0, -.14, .2], s: [1.05, .75, .8] }); for (const x of [-1, 1]) { b.add('eyes', sph(.17, 14, 12), 0x2a1f6a, { p: [x * .22, 0, -.02], s: [.85, 1.2, .5], r: [0, x * .45, 0], emit: .15 }); b.add('eyes', sph(.1, 12, 10), 0x9fd8ff, { p: [x * .235, -.05, .055], s: [.8, 1, .4], r: [0, x * .45, 0], emit: 1.1 }); b.add('eyes', sph(.045, 8, 6), 0xffffff, { p: [x * .235 + .04, .08, .07], s: [1, 1, .4], emit: 1.2 }); b.add('head', sph(.08, 8, 6), 0xffa8c8, { p: [x * .32, -.14, .28], s: [1, .6, .5], emit: .2 }); }
  for (let i = 0; i < 9; i++) { const a = .5 + i / 8 * 2.14, w = .05 + .1 * Math.sin(i / 8 * Math.PI); b.add('head', new THREE.BoxGeometry(.15, w, .07), G, { p: [Math.cos(a) * .3, .8 - Math.sin(a) * .3, .12], r: [0, 0, -a + Math.PI / 2], emit: 1.3 }); }
  for (const [s, x] of LR) { b.add('ant' + s, taper([[0, 0, 0], [x * .3, .5, .05], [x * .85, .85, .15]], t => .045 * (1 - t * .6), 10, 6), 0x8f86ff); for (let i = 0; i < 9; i++) { const t = .2 + i * .09; for (const q of [-1, 1]) b.add('ant' + s, taper([[x * .85 * t, .1 + .82 * t, .02 + .12 * t], [x * (.85 * t + .1 * q), .1 + .82 * t + .2 * (1 - t * .5) * (q > 0 ? .6 : 1), .02 + .12 * t]], u => .022 * (1 - u * .7), 3, 4), 0xffe9b0, { emit: .5 }); } for (let i = 0; i < 2; i++) b.add('body', taper([[x * .25, -.1 - i * .2, .4], [x * .45, -.5 - i * .25, .5], [x * .3, -.95 - i * .25, .62]], t => .06 * (1 - t * .5), 7, 6), 0xa79cff); }
  return b.bake();
}
const vesBase = (an, t, run, ph) => { const f = Math.sin(t * 3.4), lift = Math.sin(t * 1.5); an.pos('root', 0, lift * .22 - f * .16, 0); an.rot('body', .06 + run * .22 + f * .03, 0, Math.sin(t * .8) * .05); an.rot('tail', .1 - f * .08 + run * .2); an.rot('head', -run * .15 + Math.sin(t * 1.1) * .05, Math.sin(t * .6) * .12, 0); for (const [s, x] of LR) { an.rot('w' + s, Math.sin(t * 3.4 - .4) * .1, -x * (.1 + f * .62), 0); an.rot('h' + s, 0, -x * (.12 + Math.sin(t * 3.4 - .7) * .5), 0); an.rot('ant' + s, Math.sin(t * 1.9 + x) * .1, 0, Math.sin(t * 1.4) * .05); } if (Math.sin(t * .8) > .985) an.scl('eyes', 1, .12, 1); };

const D2 = THREE.DoubleSide;
export const KIND2 = {
  croaker: { bake: () => bakeCroaker(false), acts: croakActs, radius: .6, height: 1.1, h: 1.1, rim: 0xdcffb0, ph: 7, base: croakBase }, king: { bake: () => bakeCroaker(true), acts: croakActs, radius: .6, height: 1.25, h: 1.2, rim: 0xffe6a0, ph: 6, base: croakBase, big: 1 },
  wisp: { bake: bakeWisp, acts: wispActs, radius: .5, height: 1.75, h: 1.8, rim: 0xc8b8ff, ph: 4, base: wispBase, burst: '#9fb4ff' }, pincer: { bake: bakePincer, acts: pincerActs, radius: .85, height: 1.6, h: 1.7, rim: 0xffd8b8, ph: 6, base: pincerBase },
  fox: { bake: bakeFox, acts: foxActs, radius: .55, height: 1.25, h: 1.2, rim: 0xb8d0ff, ph: 8, base: foxBase }, sentinel: { bake: bakeSentinel, acts: sentActs, radius: .8, height: 2.6, h: 2.6, rim: 0xd8c8ff, ph: 3.2, base: sentBase },
  mothling: { bake: bakeMothling, acts: mothActs, radius: .55, height: 1.95, h: 2, rim: 0xffd8f0, ph: 4, base: mothBase, side: D2 },
  tolla: { bake: bakeTolla, acts: tollaActs, radius: 2.3, height: 5, h: 5.6, rim: 0xb8fff0, ph: 2.2, base: tollaBase, big: 2, reach: 4.6 }, vesper: { bake: bakeVesper, acts: vesActs, radius: 1.2, height: 4.4, h: 5, rim: 0xe0d0ff, ph: 2, base: vesBase, big: 2, side: D2, reach: 7 },
};
