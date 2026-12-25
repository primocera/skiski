// Slime, shroomling, thornboar and Mosshorn. One skinned mesh each; the slime adds a jelly shell.
import { looseBook, warden } from './books.js';
import { keeper } from './keeper.js';
import { createHero } from './people.js';
import * as THREE from 'three';
import { U, clamp, damp } from '../shared.js';
import { RigBuilder, spawnRig, creatureMat, compile, Animator, sph, lathe, cone, torus, taper, limb, rock, part, hash3 } from './rig.js';
import { KIND2 } from './foes2.js'; import { KIND3 } from './foes3.js'; import { KIND4 } from './dragon.js';

const T = Math.PI * 2;
function eyes(b, bone, x, y, z, r, o = {}) {
  for (const s of [-1, 1]) {
    b.add(bone, sph(r, 12, 10), o.dark ?? 0x1d1420, { p: [s * x, y, z], s: [.8, 1.25, .5], r: [0, s * (o.turn ?? .3), 0], emit: o.emit ?? 0 });
    if (!o.emit) b.add(bone, sph(r * .34, 8, 6), 0xffffff, { p: [s * x + r * .22, y + r * .5, z + r * .42], emit: .8 });
  }
}
const leaf = (b, bone, pts, r, c, o) => b.add(bone, taper(pts, t => r * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) + .004, 8, 7), c, o);

// ---------- slime ----------
const jellyGeo = part(lathe([[0, 0], [.42, .0], [.6, .06], [.68, .2], [.66, .38], [.55, .58], [.38, .75], [.18, .86], [0, .9]], 26), 0x2fc48c, { grad: [0x9af0b4, .3, .95] });
const slimeActs = {
  spawn: { dur: .7, keys: [[.01, 'l', { 'body.s': [1.5, .05, 1.5], 'root.p': [0, 0, 0] }], [.4, 'o', { 'body.s': [.75, 1.4, .75], 'root.p': [0, .5, 0] }], [.7, 'i', { 'body.s': [1.25, .7, 1.25], 'root.p': [0, 0, 0] }], [1, 'b', { 'body.s': [1, 1, 1], 'root.p': [0, 0, 0] }]] },
  windup: { dur: .5, keys: [[.6, 'o', { 'body.s': [1.32, .55, 1.32], body: [-.18, 0, 0], 'root.p': [0, 0, -.12], sprout: [.5, 0, 0] }], [1, 'l', { 'body.s': [1.36, .5, 1.36], body: [-.2, 0, 0], 'root.p': [0, 0, -.14] }]] },
  attack: { dur: .5, keys: [[.35, 'o', { 'body.s': [.78, 1.32, .95], body: [.45, 0, 0], 'root.p': [0, .55, .45], sprout: [-.9, 0, 0] }], [.6, 'i', { 'body.s': [1.4, .55, 1.4], body: [.1, 0, 0], 'root.p': [0, 0, .5], sprout: [.7, 0, 0] }], [1, 'io', { 'body.s': [1, 1, 1], body: [0, 0, 0], 'root.p': [0, 0, 0], sprout: [0, 0, 0] }]] },
  hit: { dur: .32, keys: [[.25, 'o', { 'body.s': [1.28, .68, .8], body: [-.35, 0, 0], sprout: [-1, 0, .3] }], [.6, 'io', { 'body.s': [.85, 1.18, 1.1], body: [.1, 0, 0], sprout: [.5, 0, 0] }], [1, 'io', { 'body.s': [1, 1, 1], body: [0, 0, 0] }]] },
  die: { dur: .8, hold: true, keys: [[.22, 'o', { 'body.s': [.75, 1.45, .75], 'eyes.s': [1.2, .2, 1] }], [.6, 'i', { 'body.s': [1.8, .16, 1.8], sprout: [1.3, 0, .5] }], [1, 'o', { 'body.s': [2.1, .05, 2.1] }]] },
};
function bakeSlime() {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, 0, 0).bone('eyes', 'body', 0, .4, .55).bone('sprout', 'body', 0, .85, 0);
  eyes(b, 'eyes', .17, 0, .02, .085, { turn: .3 });
  b.add('eyes', taper([[-.06, -.1, .07], [0, -.135, .085], [.06, -.1, .07]], () => .014, 6, 5), 0x12503c);
  for (const s of [-1, 1]) b.add('eyes', sph(.05, 8, 6), 0xff9db0, { p: [s * .3, -.09, -.03], s: [1, .55, .5], r: [0, s * .6, 0] });
  b.add('body', rock(.17, 7, .15, 1), 0x2f9f86, { p: [0, .3, -.08], flat: true, emit: .5 });
  b.add('sprout', taper([[0, -.06, 0], [.02, .1, 0], [0, .2, .02]], () => .022, 6, 6), 0x3f8a3a);
  for (const s of [-1, 1]) leaf(b, 'sprout', [[0, .14, 0], [s * .14, .24, .02], [s * .3, .2, .03]], .07, 0x6cc24a, { s: [1, 1, .7] });
  for (let i = 0; i < 5; i++) { const a = i / 5 * T; b.add('sprout', sph(.06, 8, 6), 0xffd1e6, { p: [Math.cos(a) * .075, .26, Math.sin(a) * .075 + .02], s: [1, .45, 1], emit: .12 }); }
  b.add('sprout', sph(.042, 8, 6), 0xffc83d, { p: [0, .28, .02], emit: .5 });
  return b.bake();
}
// ---------- shroom ----------
const shroomActs = {
  spawn: { dur: .8, keys: [[.01, 'l', { 'root.p': [0, -1.3, 0], 'cap.s': [.5, .5, .5] }], [.55, 'o', { 'root.p': [0, .12, 0], 'cap.s': [.7, 1.2, .7] }], [.8, 'b', { 'root.p': [0, 0, 0], 'cap.s': [1.15, .9, 1.15] }], [1, 'io', { 'cap.s': [1, 1, 1] }]] },
  windup: { dur: .6, keys: [[.6, 'o', { body: [-.32, 0, 0], 'body.s': [1.18, .85, 1.18], cap: [-.2, 0, 0], 'cap.s': [1.18, 1.15, 1.18], 'mouth.s': [.5, .5, 1] }], [1, 'l', { body: [-.38, 0, 0], 'body.s': [1.25, .82, 1.25], cap: [-.22, 0, 0], 'cap.s': [1.25, 1.2, 1.25], 'mouth.s': [.4, .4, 1] }]] },
  attack: { dur: .45, keys: [[.25, 'o', { body: [.38, 0, 0], 'body.s': [.86, 1.12, .95], cap: [.3, 0, 0], 'cap.s': [.85, .85, .85], 'mouth.s': [1.9, 2, 1.2], 'root.p': [0, 0, .1] }], [.5, 'l', { body: [.3, 0, 0], 'mouth.s': [1.7, 1.8, 1.2] }], [1, 'io', { body: [0, 0, 0], 'body.s': [1, 1, 1], cap: [0, 0, 0], 'cap.s': [1, 1, 1], 'mouth.s': [1, 1, 1], 'root.p': [0, 0, 0] }]] },
  hit: { dur: .35, keys: [[.25, 'o', { body: [-.45, .2, 0], cap: [-.35, 0, .2], 'cap.s': [1.15, .7, 1.15], 'eyes.s': [1.2, .25, 1] }], [1, 'b', { body: [0, 0, 0], cap: [0, 0, 0], 'cap.s': [1, 1, 1], 'eyes.s': [1, 1, 1] }]] },
  die: { dur: .95, hold: true, keys: [[.2, 'o', { body: [-.3, 0, 0], 'cap.s': [1.3, .6, 1.3], 'eyes.s': [1.2, .15, 1] }], [.6, 'i', { root: [-1.45, .4, 0], 'root.p': [0, .28, 0], 'cap.s': [1, 1, 1] }], [1, 'l', { root: [-1.5, .45, 0], 'root.p': [0, .24, 0] }]] },
};
function bakeShroom() {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, .14, 0).bone('cap', 'body', 0, .6, 0).bone('eyes', 'body', 0, .38, .27).bone('mouth', 'body', 0, .22, .3)
    .bone('footR', 'root', -.15, .14, 0).bone('footL', 'root', .15, .14, 0).bone('armR', 'body', -.29, .3, .05).bone('armL', 'body', .29, .3, .05);
  b.add('body', lathe([[0, -.06], [.22, -.05], [.31, .06], [.32, .2], [.27, .4], [.23, .56], [.24, .68]], 20), 0xfff0d6, { grad: [0xe0b98e, .15, -.06] });
  b.add('body', lathe([[.25, .5], [.36, .44], [.37, .47], [.26, .58]], 20), 0xffe0b5);
  eyes(b, 'eyes', .12, 0, .0, .06, { turn: .35 });
  b.add('mouth', sph(.04, 10, 8), 0x7a2f36, { s: [1.1, .8, .5] });
  for (const s of [-1, 1]) {
    b.add('body', sph(.045, 8, 6), 0xffa191, { p: [s * .2, .27, .225], s: [1, .6, .4], r: [0, s * .7, 0] });
    b.add(s < 0 ? 'footR' : 'footL', sph(.12, 12, 8), 0xd8a878, { p: [0, -.06, .05], s: [1, .65, 1.35] });
    b.add(s < 0 ? 'armR' : 'armL', limb(.16, .06, .055, .06, 8), 0xfff0d6, { r: [0, 0, s * .5] });
  }
  const capP = [[.2, -.02], [.42, -.06], [.6, -.05], [.66, .03], [.62, .17], [.5, .33], [.32, .45], [.14, .52], [0, .53]];
  b.add('cap', lathe(capP, 26), 0xe2503c, { col: (c, x, y, z, nx, ny) => { if (ny < -.3) c.set(0xffdfb8).multiplyScalar(.85 + .15 * Math.sin(Math.atan2(z, x) * 26)); else c.lerp(new THREE.Color(0xff9152), clamp((y - .1) * 1.3)); } });
  for (const [a, h, r] of [[.4, .3, .1], [1.7, .22, .085], [2.9, .32, .11], [4.1, .2, .075], [5.2, .3, .095], [.95, .1, .055], [3.5, .1, .06], [4.8, .08, .05], [0, .5, .1]]) {
    const R = h > .45 ? 0 : h > .25 ? .5 - (h - .3) * .9 : .6 - Math.max(0, h - .15) * .6;
    b.add('cap', sph(r, 10, 8), 0xfff3d2, { p: [Math.sin(a) * R, h + .015, Math.cos(a) * R], s: [1, .5, 1], r: [Math.cos(a) * (.6 - h) * 1.8, 0, -Math.sin(a) * (.6 - h) * 1.8], emit: .18 });
  }
  return b.bake();
}
// ---------- boar ----------
const boarActs = {
  spawn: { dur: .7, keys: [[.01, 'l', { 'root.p': [0, 1.2, -.6], 'root.s': [.4, .4, .4], root: [.4, 0, 0] }], [.6, 'i', { 'root.p': [0, -.05, 0], 'root.s': [1.1, .85, 1.1], root: [0, 0, 0] }], [1, 'b', { 'root.p': [0, 0, 0], 'root.s': [1, 1, 1] }]] },
  windup: { dur: .7, keys: [
    [.3, 'o', { body: [.12, 0, 0], head: [.35, 0, 0], 'root.p': [0, -.06, -.2], fr: [-.9, 0, 0] }], [.45, 'i', { fr: [.6, 0, 0] }], [.6, 'o', { fr: [-.9, 0, 0] }], [.75, 'i', { fr: [.6, 0, 0], head: [.45, .1, 0] }],
    [1, 'o', { body: [.18, 0, 0], head: [.5, 0, 0], 'root.p': [0, -.1, -.32], fr: [-.2, 0, 0] }]] },
  attack: { dur: .5, keys: [[.3, 'o', { body: [-.2, 0, 0], head: [.35, 0, 0], 'root.p': [0, .12, .3] }], [.5, 'o', { body: [-.28, 0, 0], head: [-.75, 0, .15], 'root.p': [0, .16, .4] }], [1, 'io', { body: [0, 0, 0], head: [0, 0, 0], 'root.p': [0, 0, 0] }]] },
  hit: { dur: .32, keys: [[.25, 'o', { body: [-.12, .15, .12], head: [-.4, .3, .2], 'root.p': [0, .04, -.12], 'eyes.s': [1, .25, 1] }], [1, 'io', { body: [0, 0, 0], head: [0, 0, 0], 'root.p': [0, 0, 0], 'eyes.s': [1, 1, 1] }]] },
  die: { dur: 1, hold: true, keys: [[.2, 'o', { body: [-.3, 0, 0], head: [-.6, 0, 0], 'eyes.s': [1, .15, 1] }], [.55, 'i', { root: [0, 0, 1.5], 'root.p': [.2, .36, 0], body: [0, 0, 0], head: [.2, 0, 0], fr: [-.6, 0, 0], fl: [-.3, 0, 0], br: [.5, 0, 0], bl: [.3, 0, 0] }], [.68, 'o', { 'root.p': [.2, .46, 0] }], [.8, 'i', { 'root.p': [.2, .36, 0] }]] },
};
function bakeBoar(old) {
  const F = 0x8a5a3c, D = 0x5c3a2a;
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('body', 'root', 0, .62, 0).bone('head', 'body', 0, .06, .56).bone('eyes', 'head', 0, .14, .22).bone('tail', 'body', 0, .16, -.68);
  for (const [n, x, z] of [['fr', -.23, .36], ['fl', .23, .36], ['br', -.22, -.36], ['bl', .22, -.36]]) {
    b.bone(n, 'body', x, -.14, z);
    b.add(n, limb(.36, .15, .11, .085), F, { grad: [D, -.12, -.36] }); b.add(n, lathe([[0, -.47], [.1, -.47], [.095, -.36]], 10), 0x33241f);
  }
  b.add('body', sph(.5, 22, 16), F, { s: [.88, .88, 1.32], grad: [0xc08a5c, -.1, -.4] });
  b.add('body', sph(.42, 18, 12), D, { p: [0, .16, .16], s: [.92, .84, 1.2] });
  // bramble hide: thorns with leaves and two pink blooms
  for (let i = 0; i < 26; i++) {
    const a = (hash3(i, 1, 2) - .5) * 1.9, z = .62 - i / 25 * 1.16, R = .46 * Math.sqrt(1 - (z / .78) ** 2) + .06, l = .2 + hash3(i, 5, 1) * .2;
    b.add('body', cone(.05, l, 5), 0x3f6b36, { p: [Math.sin(a) * R * .9, Math.cos(a) * R + .03, z], r: [-.6, 0, -a], grad: [0xd8e08a, .35, .75], flat: true });
    if (i % 2) leaf(b, 'body', [[Math.sin(a) * R * .8, Math.cos(a) * R, z], [Math.sin(a + .3) * (R + .12), Math.cos(a + .3) * (R + .1), z - .05], [Math.sin(a + .6) * (R + .1), Math.cos(a + .6) * (R + .08), z - .14]], .06, 0x5a9a45);
  }
  for (const [x, y, z] of [[-.24, .42, .1], [.2, .43, -.25]]) { for (let i = 0; i < 5; i++) b.add('body', sph(.055, 8, 6), 0xff8fbf, { p: [x + Math.cos(i / 5 * T) * .07, y, z + Math.sin(i / 5 * T) * .07], s: [1, .5, 1], emit: .15 }); b.add('body', sph(.035, 8, 6), 0xffd84d, { p: [x, y + .03, z], emit: .4 }); }
  if (old) { // Old Bristle: silver mane, moon-white tusk caps, a garden on his back
    for (let i = 0; i < 18; i++) { const a = (hash3(i, 3, 9) - .5) * 2.1, z = .5 - i * .05; b.add('body', cone(.05, .42, 5), 0xdfe6ea, { p: [Math.sin(a) * .42, Math.cos(a) * .42 + .06, z], r: [-.9, 0, -a], flat: true }); }
    for (const s of [-1, 1]) { b.add('head', torus(.052, .02, 6, 12), 0xffd24a, { p: [s * .29, .0, .585], emit: .5 }); b.add('head', sph(.04, 8, 6), 0xffffff, { p: [s * .25, .2, .58], emit: .9 }); }
    for (const [x, y, z] of [[.1, .56, .3], [-.12, .55, -.1], [.05, .5, -.45]]) { b.add('body', cone(.16, .3, 6), 0x4f8f3a, { p: [x, y - .05, z] }); for (let i = 0; i < 6; i++) b.add('body', sph(.07, 8, 6), 0xfff1d6, { p: [x + Math.cos(i) * .1, y + .26, z + Math.sin(i) * .1], s: [1, .5, 1], emit: .4 }); b.add('body', sph(.05, 8, 6), 0xffd84d, { p: [x, y + .29, z], emit: .8 }); }
  }
  b.add('head', sph(.33, 18, 14), F, { p: [0, .02, .08], s: [.95, .92, 1.05] });
  b.add('head', lathe([[.24, 0], [.19, .2], [.165, .32], [.17, .37], [0, .385]], 16), 0xa87050, { p: [0, -.06, .2], r: [Math.PI / 2 + .12, 0, 0] });
  b.add('head', sph(.155, 14, 10), 0xe59a86, { p: [0, -.105, .575], s: [1.05, .85, .35] });
  for (const s of [-1, 1]) {
    b.add('head', sph(.03, 8, 6), 0x7a3d38, { p: [s * .06, -.1, .625], s: [.8, 1.2, .5] });
    b.add('head', taper([[s * .13, -.15, .42], [s * .27, -.14, .53], [s * .3, .06, .6], [s * .25, .2, .58]], t => .046 * (1 - t * .88), 9, 7), 0xfff2d8, { emit: .08 });
    b.add('head', taper([[s * .18, .22, .02], [s * .32, .36, -.02], [s * .4, .34, .03]], t => .1 * (1 - t * .85), 6, 6), D, { s: [1, 1, .8] });
    b.add('head', taper([[s * .04, .19, .33], [s * .13, .245, .315], [s * .22, .25, .25]], t => .032 * (1 - t * .4), 5, 5), 0x3b241c);
  }
  eyes(b, 'eyes', .145, 0, .04, .05, { turn: .4 });
  b.add('tail', taper([[0, 0, 0], [0, .1, -.12], [.05, .05, -.2], [0, .12, -.24]], t => .03 * (1 - t * .5), 8, 5), D);
  return b.bake();
}
// ---------- mosshorn ----------
const bossActs = {
  spawn: { dur: 2.4, keys: [
    [.01, 'l', { 'root.p': [0, -4.9, 0], chest: [.9, 0, 0], head: [.7, 0, 0], armR: [-.4, 0, .1], armL: [-.4, 0, -.1] }],
    [.6, 'o', { 'root.p': [0, -.35, 0], chest: [.75, 0, 0], head: [.6, 0, 0], armR: [-.5, 0, -.1], armL: [-.5, 0, .1], legR: [-.5, 0, 0], shinR: [.9, 0, 0], legL: [-.5, 0, 0], shinL: [.9, 0, 0] }],
    [.8, 'io', { 'root.p': [0, 0, 0], chest: [-.3, 0, 0], head: [-.5, 0, 0], armR: [.2, 0, -.9], armL: [.2, 0, .9], foreR: [-.7, 0, 0], foreL: [-.7, 0, 0], legR: [0, 0, 0], shinR: [0, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0], jaw: [.5, 0, 0] }],
    [1, 'io', { chest: [.1, 0, 0], head: [0, 0, 0], armR: [0, 0, -.2], armL: [0, 0, .2], foreR: [-.3, 0, 0], foreL: [-.3, 0, 0], jaw: [0, 0, 0] }]] },
  windup: { dur: .9, keys: [
    [.65, 'io', { hips: [0, -.35, 0], chest: [-.1, -.75, .1], head: [0, .85, 0], armR: [-.2, -.9, -1.7], foreR: [-.9, 0, 0], armL: [-.8, 0, .1], foreL: [-.9, 0, 0], legR: [.3, 0, 0], shinR: [.2, 0, 0], legL: [-.35, 0, 0], shinL: [.4, 0, 0], 'root.p': [0, -.12, -.2] }],
    [1, 'l', { chest: [-.14, -.85, .12], armR: [-.25, -1.05, -1.75] }]] },
  attack: { dur: .9, keys: [
    [.35, 'i', { hips: [.05, .4, 0], chest: [.4, .75, -.1], head: [-.1, -.6, 0], armR: [.25, 1.2, -1.35], foreR: [-.05, 0, 0], armL: [.6, 0, .6], legR: [-.5, 0, 0], shinR: [.4, 0, 0], legL: [.4, 0, 0], shinL: [.2, 0, 0], 'root.p': [0, -.25, .5] }],
    [.6, 'o', { hips: [.05, .5, 0], chest: [.42, .95, -.12], armR: [.3, 1.7, -1.2], foreR: [-.3, 0, 0], 'root.p': [0, -.25, .55] }],
    [1, 'io', { hips: [0, 0, 0], chest: [.1, 0, 0], head: [0, 0, 0], armR: [0, 0, -.2], foreR: [-.3, 0, 0], armL: [0, 0, .2], foreL: [-.3, 0, 0], legR: [0, 0, 0], shinR: [0, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0], 'root.p': [0, 0, 0] }]] },
  slam: { dur: 1.7, keys: [
    [.36, 'io', { chest: [-.45, 0, 0], hips: [-.1, 0, 0], head: [.1, 0, 0], armR: [-2.9, 0, .1], foreR: [-.6, 0, 0], armL: [-2.9, 0, -.1], foreL: [-.6, 0, 0], legR: [.1, 0, 0], legL: [-.3, 0, 0], shinL: [.4, 0, 0], 'root.p': [0, .3, -.2] }],
    [.45, 'l', { chest: [-.52, 0, 0], armR: [-3.0, 0, .1], armL: [-3.0, 0, -.1], 'root.p': [0, .34, -.22] }],
    [.54, 'i', { chest: [.85, 0, 0], hips: [.35, 0, 0], head: [-.7, 0, 0], armR: [-1.05, 0, .12], foreR: [-.05, 0, 0], armL: [-1.05, 0, -.12], foreL: [-.05, 0, 0], legR: [-.75, 0, 0], shinR: [1.15, 0, 0], legL: [-.75, 0, 0], shinL: [1.15, 0, 0], 'root.p': [0, -.42, .3], jaw: [.5, 0, 0] }],
    [.78, 'l', { chest: [.87, 0, 0], armR: [-1.02, 0, .12], armL: [-1.02, 0, -.12], 'root.p': [0, -.44, .3], jaw: [.3, 0, 0] }],
    [1, 'io', { chest: [.1, 0, 0], hips: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, -.2], foreR: [-.3, 0, 0], armL: [0, 0, .2], foreL: [-.3, 0, 0], legR: [0, 0, 0], shinR: [0, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0], 'root.p': [0, 0, 0], jaw: [0, 0, 0] }]] },
  charge: { dur: 1.6, keys: [ // legs stay on the run cycle, so give update() a speed
    [.18, 'o', { chest: [.75, 0, 0], hips: [.35, 0, 0], head: [.15, 0, 0], armR: [.7, 0, -.5], foreR: [-.9, 0, 0], armL: [.7, 0, .5], foreL: [-.9, 0, 0], 'root.p': [0, -.25, .2] }],
    [.85, 'l', { chest: [.8, 0, 0], hips: [.38, 0, 0], head: [.1, 0, 0], armR: [.9, 0, -.55], armL: [.9, 0, .55], 'root.p': [0, -.25, .3] }],
    [1, 'io', { chest: [-.1, 0, 0], hips: [0, 0, 0], head: [-.4, 0, 0], armR: [0, 0, -.4], armL: [0, 0, .4], 'root.p': [0, 0, 0] }]] },
  roar: { dur: 1.7, keys: [
    [.25, 'io', { chest: [.55, 0, 0], head: [.45, 0, 0], armR: [-.6, 0, .25], foreR: [-1.2, 0, 0], armL: [-.6, 0, -.25], foreL: [-1.2, 0, 0], 'root.p': [0, -.25, 0], legR: [-.4, 0, 0], shinR: [.7, 0, 0], legL: [-.4, 0, 0], shinL: [.7, 0, 0] }],
    [.4, 'b', { chest: [-.42, 0, 0], head: [-.6, 0, 0], jaw: [.75, 0, 0], armR: [.35, 0, -1.15], foreR: [-.9, 0, 0], armL: [.35, 0, 1.15], foreL: [-.9, 0, 0], 'root.p': [0, .05, 0], legR: [0, 0, -.12], shinR: [0, 0, 0], legL: [0, 0, .12], shinL: [0, 0, 0] }],
    ...[.48, .54, .6, .66, .72, .78].map((t, i) => [t, 'l', { head: [-.62, i % 2 ? .12 : -.12, i % 2 ? .05 : -.05], jaw: [i % 2 ? .8 : .65, 0, 0], chest: [-.45, i % 2 ? .05 : -.05, 0] }]),
    [1, 'io', { chest: [.1, 0, 0], head: [0, 0, 0], jaw: [0, 0, 0], armR: [0, 0, -.2], armL: [0, 0, .2] }]] },
  summon: { dur: 1.8, keys: [
    [.3, 'io', { chest: [.6, 0, 0], head: [.3, 0, 0], armR: [-.7, 0, .1], foreR: [0, 0, 0], armL: [-.7, 0, -.1], foreL: [0, 0, 0], 'root.p': [0, -.5, 0], legR: [-.85, 0, 0], shinR: [1.4, 0, 0], legL: [-.85, 0, 0], shinL: [1.4, 0, 0] }],
    [.6, 'io', { chest: [-.3, 0, 0], head: [-.45, 0, 0], armR: [-2.3, 0, -.6], foreR: [-.4, 0, 0], armL: [-2.3, 0, .6], foreL: [-.4, 0, 0], 'root.p': [0, 0, 0], legR: [0, 0, 0], shinR: [0, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0] }],
    [.82, 'l', { chest: [-.34, 0, 0], armR: [-2.4, 0, -.7], armL: [-2.4, 0, .7] }]] },
  hit: { dur: .4, keys: [[.25, 'o', { chest: [-.22, .15, 0], head: [-.3, .2, .1] }], [1, 'io', { chest: [.05, 0, 0], head: [0, 0, 0] }]] },
  die: { dur: 3, hold: true, keys: [
    [.12, 'o', { chest: [-.5, .2, 0], head: [-.7, 0, .2], jaw: [.8, 0, 0], armR: [-.3, 0, -1.2], armL: [-.3, 0, 1.2], 'root.p': [0, 0, -.3] }],
    [.38, 'i', { chest: [.4, 0, 0], head: [.3, 0, 0], jaw: [.3, 0, 0], armR: [-.3, 0, -.3], armL: [-.3, 0, .3], legR: [.3, 0, 0], shinR: [1.5, 0, 0], legL: [.3, 0, 0], shinL: [1.5, 0, 0], 'root.p': [0, -.8, 0] }],
    [.5, 'l', { chest: [.45, .1, 0], head: [.35, 0, 0] }],
    [.68, 'i', { root: [.75, 0, .08], chest: [.7, .2, 0], head: [.1, .4, .1], armR: [-1.4, 0, -.6], armL: [-1.4, 0, .6], 'root.p': [0, -.95, .2], legR: [.4, 0, 0], legL: [.5, 0, 0] }],
    [1, 'l', { root: [.78, 0, .08], 'root.p': [0, -1.1, .2] }]] },
};
function bakeBoss() {
  const S = 0x77808a, M = 0x5f9a3c, G = 0x7dffd8;
  const moss = (k = .3) => (c, x, y, z, nx, ny, nz, i) => { const f = Math.floor(i / 3); if (ny + (hash3(f, 2, 9) - .5) * .5 > k) c.set(hash3(f, 8, 1) > .5 ? M : 0x7cb548); else c.multiplyScalar(.82 + hash3(f, 4, 4) * .36); };
  const R = (b, bone, r, seed, p, s, o = {}) => b.add(bone, rock(r, seed, .17, o.d ?? 2), o.c ?? S, { p, s, r: o.r, flat: true, col: moss(o.k) });
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('hips', 'root', 0, 1.45, 0).bone('chest', 'hips', 0, .45, 0).bone('head', 'chest', 0, 1.35, .7).bone('jaw', 'head', 0, -.12, .2);
  for (const [s, x] of [['R', -1], ['L', 1]]) b.bone('arm' + s, 'chest', x * 1.2, 1.0, .05).bone('fore' + s, 'arm' + s, 0, -1.0, 0).bone('leg' + s, 'hips', x * .52, -.1, 0).bone('shin' + s, 'leg' + s, 0, -.65, 0);
  R(b, 'hips', .68, 2, [0, 0, 0], [1.15, .75, .9]);
  R(b, 'chest', 1.12, 5, [0, .72, -.08], [1.12, .92, .9], { k: .2 });
  R(b, 'chest', .55, 9, [-.55, 1.35, -.35], [1.2, .9, 1.1], { k: 0 }); R(b, 'chest', .5, 11, [.5, 1.42, -.4], [1.3, .8, 1], { k: 0 }); R(b, 'chest', .45, 14, [0, 1.3, -.75], [1.2, 1, 1], { k: 0 });
  // living heart and runes
  b.add('chest', rock(.3, 3, .1, 1), G, { p: [0, .62, .84], s: [1, 1.25, .5], flat: true, emit: 1.5, vary: .4 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * T; R(b, 'chest', .17, 20 + i, [Math.sin(a) * .42, .62 + Math.cos(a) * .5, .84 - Math.abs(Math.cos(a)) * .1], [1, 1, .9], { d: 1, k: .6 }); }
  for (const [s, x] of [['R', -1], ['L', 1]]) {
    R(b, 'arm' + s, .58, 30 + x, [x * .08, .12, 0], [1.05, .95, 1.05], { k: .05 });
    R(b, 'arm' + s, .36, 33 + x, [0, -.55, 0], [.95, 1.45, .95]); R(b, 'fore' + s, .34, 36 + x, [0, .02, 0], 1, { k: .5 });
    R(b, 'fore' + s, .47, 39 + x, [0, -.52, 0], [1, 1.2, 1]); R(b, 'fore' + s, .55, 42 + x, [0, -1.02, .06], [1.05, .85, 1.1], { k: .55 });
    for (let i = 0; i < 3; i++) R(b, 'fore' + s, .2, 50 + i, [(i - 1) * .32, -1.36, .22], [1, 1.25, 1], { d: 1, k: .8 });
    b.add('fore' + s, torus(.46, .035, 5, 16), G, { p: [0, -.55, 0], emit: 1.2 });
    R(b, 'leg' + s, .43, 60 + x, [0, -.28, 0], [1, 1.25, 1], { k: .6 }); R(b, 'shin' + s, .42, 64 + x, [0, -.3, 0], [1, 1.05, 1], { k: .7 }); R(b, 'shin' + s, .46, 67 + x, [0, -.5, .16], [1, .5, 1.35], { k: .4 });
    // antlers
    const A = (pts, r) => b.add('head', taper(pts, t => r * (1 - t * .85), 10, 6), 0xd9c9a0, { flat: true, emit: .1, col: (c, vx, vy) => c.lerp(new THREE.Color(G), clamp((vy - .5) * .9)) });
    A([[x * .25, .35, -.05], [x * .75, .65, -.25], [x * 1.05, 1.15, -.2], [x * .95, 1.75, .05]], .11); A([[x * .7, .62, -.23], [x * 1.2, .72, -.05], [x * 1.45, 1.1, .1]], .075);
    A([[x * .98, 1.0, -.22], [x * 1.4, 1.3, -.3], [x * 1.5, 1.7, -.2]], .07); A([[x * .5, .5, -.14], [x * .55, .85, .15], [x * .5, 1.15, .3]], .06);
    for (const p of [[.95, 1.75, .05], [1.45, 1.1, .1], [1.5, 1.7, -.2], [.5, 1.15, .3]]) b.add('head', rock(.075, 3, .1, 0), G, { p: [x * p[0], p[1], p[2]], s: [1, 1.5, 1], flat: true, emit: 1.8 });
    b.add('head', sph(.085, 10, 8), 0xffd45a, { p: [x * .21, .14, .42], s: [1, .62, .6], r: [0, x * .5, -x * .3], emit: 2 });
    R(b, 'head', .16, 77 + x, [x * .26, .28, .36], [1.3, .6, 1], { d: 1, k: .4 });
    b.add('head', taper([[x * .38, .15, 0], [x * .7, .12, -.1], [x * .85, -.02, -.08]], t => .13 * (1 - t * .8), 6, 6), M, { flat: true });
  }
  R(b, 'head', .45, 80, [0, .12, .05], [1, .95, 1]); R(b, 'head', .33, 82, [0, -.02, .5], [.78, .72, 1.25], { k: .6 }); b.add('head', rock(.11, 2, .1, 1), 0x3c4148, { p: [0, .05, .9], s: [1.3, .8, .7], flat: true });
  R(b, 'jaw', .24, 85, [0, -.1, .28], [.85, .5, 1.35], { k: 2 });
  for (let i = -2; i <= 2; i++) b.add('jaw', taper([[i * .1, -.12, .25 + (2 - Math.abs(i)) * .1], [i * .13, -.5, .3], [i * .1, -.8 + Math.abs(i) * .14, .2]], t => .1 * (1 - t * .9), 6, 5), i % 2 ? M : 0x7cb548, { flat: true });
  return b.bake();
}

const KIND = {
  slime: { bake: bakeSlime, acts: slimeActs, radius: .65, height: 1.15, h: 1.1, rim: 0xb8ffe0 },
  shroom: { bake: bakeShroom, acts: shroomActs, radius: .55, height: 1.35, h: 1.3, rim: 0xffd8b0 },
  bristle: { bake: () => bakeBoar(true), acts: boarActs, radius: .85, height: 1.4, h: 1.3, rim: 0xffe8c0, big: 1 },
  boar: { bake: () => bakeBoar(false), acts: boarActs, radius: .85, height: 1.3, h: 1.3, rim: 0xffd0a0 },
  mosshorn: { bake: bakeBoss, acts: bossActs, radius: 1.7, height: 5, h: 5, rim: 0xa8ffe0, big: 2 },
  ...KIND2, ...KIND3, ...KIND4,
};
const cache = {};
const iceGeo = (() => { const b = new RigBuilder().bone('r', null, 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * T, h = .45 + hash3(i, 2, 3) * .5; b.add('r', cone(.16, h, 5), 0xa8ecff, { p: [Math.sin(a) * .95, -.05, Math.cos(a) * .95], r: [Math.cos(a) * .5, 0, -Math.sin(a) * .5], flat: true, emit: .45, vary: .5, grad: [0xffffff, .2, .8] }); } const g = b.bake().geo; g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; })();
const iceMat = creatureMat({ rim: 0xffffff, rimK: .8 });

const base = {
  slime(an, t, run, ph) {
    const hop = Math.max(0, Math.sin(ph)), sq = Math.sin(ph), idle = Math.sin(t * 2.6) * .05;
    const y = 1 + (sq > 0 ? sq * .22 : sq * .3) * run + idle * (1 - run), x = 1 / Math.sqrt(y);
    an.scl('body', x, y, x); an.pos('root', 0, hop * .5 * run, 0); an.rot('body', Math.cos(ph) * -.16 * run, 0, Math.sin(t * 1.3) * .04);
    an.rot('sprout', -Math.cos(ph) * .5 * run + Math.sin(t * 2.1) * .12, 0, Math.sin(t * 1.7) * .14);
  },
  shroom(an, t, run, ph) {
    const s = Math.sin(ph), br = Math.sin(t * 2.2);
    an.rot('root', 0, s * .15 * run, s * .2 * run); an.pos('root', 0, Math.abs(Math.cos(ph)) * .07 * run, 0);
    an.scl('body', 1 - br * .015, 1 + br * .025, 1 - br * .015); an.rot('cap', Math.cos(ph * 2) * .06 * run + br * .025, 0, -s * .16 * run + Math.sin(t * 1.1) * .05);
    an.rot('footR', s * .7 * run); an.pos('footR', 0, Math.max(0, Math.cos(ph)) * .1 * run, 0); an.rot('footL', -s * .7 * run); an.pos('footL', 0, Math.max(0, -Math.cos(ph)) * .1 * run, 0);
    an.rot('armR', s * .6 * run, 0, -.25 - br * .06 - .5 * run); an.rot('armL', -s * .6 * run, 0, .25 + br * .06 + .5 * run);
  },
  boar(an, t, run, ph) {
    const s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 2);
    an.pos('root', 0, Math.max(0, s) * .14 * run, 0); an.rot('body', -c * .11 * run, 0, 0); an.scl('body', 1 + br * .012, 1 + br * .016, 1);
    an.rot('head', c * .1 * run + br * .03 + Math.max(0, Math.sin(t * .6)) * .22 * (1 - run), Math.sin(t * .7) * .2 * (1 - run), 0); an.rot('tail', 0, Math.sin(t * 6) * .5, 0);
    an.rot('fr', Math.sin(ph) * .85 * run); an.rot('fl', Math.sin(ph + .5) * .85 * run); an.rot('br', Math.sin(ph + 2.7) * .85 * run); an.rot('bl', Math.sin(ph + 3.2) * .85 * run);
  },
  mosshorn(an, t, run, ph) {
    const s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 1.1), i = 1 - run;
    an.pos('root', 0, br * .03 * i + Math.abs(c) * .14 * run - .05, 0); an.rot('root', 0, 0, s * .06 * run); an.rot('hips', .05, s * .14 * run, 0);
    an.rot('chest', .1 + br * .025 + .12 * run, -s * .22 * run, 0); an.scl('chest', 1 + br * .012, 1 + br * .016, 1 + br * .02); an.rot('head', -.06 - br * .03 - .1 * run, Math.sin(t * .4) * .18 * i + s * .1 * run, Math.sin(t * .55) * .04);
    an.rot('jaw', .05 + br * .04); an.rot('armR', .05 - s * .5 * run, 0, -.2 - br * .025); an.rot('foreR', -.3 - .15 * run); an.rot('armL', .05 + s * .5 * run, 0, .2 + br * .025); an.rot('foreL', -.3 - .15 * run);
    an.rot('legR', (s * .55 - .1) * run); an.rot('shinR', Math.max(0, -c) * .85 * run); an.rot('legL', (-s * .55 - .1) * run); an.rot('shinL', Math.max(0, c) * .85 * run);
  },
};
base.bristle = base.boar; for (const k in KIND2) base[k] = KIND2[k].base; for (const k in KIND3) base[k] = KIND3[k].base; for (const k in KIND4) base[k] = KIND4[k].base;
export const isKind = k => !!KIND[k];
/** makes the body of a creature ahead of time, so that nobody waits when it first appears */
export function prepare(kind) { const K = KIND[kind], baked = cache[kind] ||= K.bake(); K.compiled ||= compile(baked, K.acts); }
export function createEnemy(kind, { moonlit = false, scale = 1, pale = 0 } = {}) {
  if (kind === 'mirrored') return reflection(); if (kind === 'book') return looseBook(); if (kind === 'warden') return warden(); if (kind === 'keeper') return keeper();
  const K = KIND[kind], baked = cache[kind] ||= K.bake(); K.compiled ||= compile(baked, K.acts);
  const mat = creatureMat({ rim: K.rim, rimK: .45, height: K.h, moon: moonlit, side: K.side, ...K.look }), rig = spawnRig(baked, mat, K.reach || K.h * 1.5 + 1, K.h * .5), group = new THREE.Group(), u = mat.userData.u;
  rig.top.scale.setScalar(scale); group.add(rig.top);
  const an = new Animator(rig, K.compiled); let jelly = null, ice = null, frozen = false, flash = 0, t = Math.random() * 10, ph = Math.random() * 6, run = 0, iceK = 0;
  if (kind === 'slime') {
    const jm = creatureMat({ transparent: true, opacity: .66, rim: 0xc8ffe4, rimK: .6, height: 1.1, moon: moonlit, key: 'jelly', head: '', vertex: 'transformed.xz*=1.+sin(position.y*9.+uTime*5.)*.025;', fragment: 'diffuseColor.a=clamp(diffuseColor.a+cF*.5+cEdge,0.,1.);' });
    jelly = new THREE.Mesh(jellyGeo, jm); jelly.castShadow = true; jelly.renderOrder = 1; rig.b.body.add(jelly);
  }
  return {
    group, radius: K.radius * scale, height: K.height * scale,
    play(name, dur) { an.play(name, dur); if (name === 'spawn') u.uDis.value = 0; },
    flash() { flash = 1; }, glow: u.uGlow, big: K.big || 0, fly: !!K.fly, bones: rig.b, get phase() { return ph; }, get action() { return an.act && an.act.name; },
    setFrozen(b) { frozen = b; if (b && !ice) { ice = new THREE.Mesh(iceGeo, iceMat); ice.scale.setScalar(K.radius * 1.15); ice.scale.y = K.height * .75; ice.castShadow = true; rig.top.add(ice); } },
    update(dt, { speed = 0 } = {}) {
      flash = damp(flash, 0, 13, dt); iceK = damp(iceK, frozen ? 1 : 0, 14, dt); u.uFlash.value = flash * .9; u.uIce.value = Math.max(iceK, pale);
      if (ice) { ice.visible = iceK > .02; ice.scale.y = K.height * .75 * Math.max(iceK, .01); }
      if (!frozen) {
        t += dt; run = damp(run, clamp(speed / (K.big === 2 ? 2 : 2.2)), 9, dt); if (run > .01) ph += dt * (K.ph ? K.ph + speed * (K.big === 2 ? .7 : 1) : K.big === 2 ? 1.6 + speed * .75 : base[kind] === base.boar ? 7 + speed * 1.1 : kind === 'slime' ? 6 + speed * .6 : 6 + speed * 1.8);
        an.reset(); base[kind](an, t, run, ph); an.update(dt);
      }
      const dying = an.act && an.act.name === 'die' ? an.progress : -1;
      u.uDis.value = dying < 0 ? 0 : clamp(K.fly ? (dying - .86) / .13 : (dying - .45) / .55) * 1.08; rig.mesh.castShadow = u.uDis.value < .35;
      const roar = an.act && /roar|summon|slam|windup|rays|rain|ring|spout/.test(an.act.name) ? .7 : 0; u.uGlow.value = damp(u.uGlow.value, K.fly && an.act && an.act.name === 'dizzy' ? .1 : dying > 0 ? 1 - dying * (K.fly ? 0 : .8) : 1 + roar + U.uNight.value * .25, 6, dt);
      if (jelly) { const j = jelly.material.userData.u; j.uFlash.value = u.uFlash.value; j.uIce.value = iceK; j.uDis.value = u.uDis.value; jelly.castShadow = rig.mesh.castShadow; }
    },
    dispose() { group.removeFromParent(); mat.dispose(); rig.skeleton.dispose(); if (jelly) jelly.material.dispose(); },
  };
}

/** the hero herself, made of cold water: the same body and the same moves */
function reflection() {
  const h = createHero(), MAP = { spawn: 'revive', windup: 'cast', roar: 'starfall', attack: 'slash1', attack2: 'slash2', attack3: 'slash3', open: 'heal' }; h.tint(0.85); h.setWeapon({ color: '#6f8cff' }); h.setAura(1.5); let ice = false, open = 0;
  return { group: h.group, radius: 0.6, height: 1.9, big: 1, fly: false, phase: 0, glow: { value: 1 }, flash() { h.play('hit', 0.2); }, setFrozen(b) { ice = b; h.tint(b ? 1.4 : 0.85); }, play(n, d) { if (n === 'open') { open = d; return; } if (n !== 'hit') h.play(MAP[n] || n, d); },
    update(dt, { speed = 0 } = {}) { if (ice) return; open -= dt; h.setAura(open > 0 ? 0.1 : 1.5); h.tint(open > 0 ? 0.25 : 0.85); h.update(dt, { speed, moving: speed > 0.3 }); },
    dispose() { h.group.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); } };
}
