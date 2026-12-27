// The cook and the guests. Everyone shares one chibi body; hair, hats and clothes make the person.
import * as THREE from 'three';
import { U, clamp, damp, angleDelta, QUALITY } from '../shared.js';
import { RigBuilder, spawnRig, creatureMat, Animator, sph as sph0, lathe as lathe0, cone, torus, taper, limb, part } from './rig.js';
const q = QUALITY ? 0.85 : 0.62; export const sph = (r, w = 16, h = 12) => sph0(r, Math.max(6, Math.round(w * q)), Math.max(5, Math.round(h * q))), lathe = (p, s = 18) => lathe0(p, Math.max(8, Math.round(s * q)));

export const SKIN = 0xffc391;
export function humanoid(st) {
  const b = new RigBuilder();
  b.bone('root', null, 0, 0, 0).bone('hips', 'root', 0, .47, 0).bone('chest', 'hips', 0, .16, 0).bone('head', 'chest', 0, .27, 0)
    .bone('eyes', 'head', 0, .3, .3);
  for (const [s, x] of [['R', -1], ['L', 1]]) {
    b.bone('arm' + s, 'chest', x * .235, .19, 0).bone('fore' + s, 'arm' + s, 0, -.2, 0).bone('hand' + s, 'fore' + s, 0, -.19, 0).bone('sword' + s, 'hand' + s, 0, -.02, .02)
      .bone('leg' + s, 'hips', x * .115, -.03, 0).bone('shin' + s, 'leg' + s, 0, -.2, 0);
  }
  // torso
  b.add('hips', lathe([[0, -.1], [.17, -.09], [.215, -.02], [.205, .06], [.17, .15]]), st.pants, { s: [1, 1, .86] });
  b.add('chest', lathe([[.165, -.12], [.2, -.05], [.225, .06], [.225, .15], [.18, .235], [.1, .28], [0, .29]]), st.top, { s: [1, 1, .82], grad: [st.topDark, .12, -.12] });
  b.add('chest', torus(.19, .034, 8, 24), st.belt, { p: [0, -.085, 0], s: [1.03, 1.3, .88] });
  b.add('chest', sph(.042, 10, 8), st.trim, { p: [0, -.085, .185], s: [1.1, 1, .5], emit: .15 });
  for (const [s, x] of [['R', -1], ['L', 1]]) {
    b.add('arm' + s, limb(.37, .085, .072, .06), st.sleeve, { to: ['fore' + s, -.13, -.27] });
    b.add('fore' + s, lathe([[.055, -.21], [.082, -.17], [.088, -.09], [.075, -.06]], 12), st.glove);
    b.add('hand' + s, sph(.082, 12, 10), st.hand ?? st.glove, { p: [0, -.02, .01], s: [.9, 1, 1.05] });
    b.add('leg' + s, limb(.38, .11, .092, .075), st.pants, { to: ['shin' + s, -.13, -.27] });
    b.add('shin' + s, lathe([[.0, -.235], [.1, -.232], [.105, -.19], [.09, -.12], [.115, -.045], [.105, -.03]], 14), st.boots);
    b.add('shin' + s, sph(.105, 12, 8), st.boots, { p: [0, -.185, .06], s: [.95, .62, 1.35] });
    b.add('shin' + s, torus(.105, .02, 6, 14), st.trim, { p: [0, -.045, 0] });
  }
  // head and face
  b.add('head', sph(.355, 24, 18), st.skin ?? SKIN, { p: [0, .34, 0], s: [1.03, .95, .97], grad: [st.skin ? new THREE.Color(st.skin).multiplyScalar(.86).getHex() : 0xf2ad86, .2, 0] });
  for (const x of [-1, 1]) {
    b.add('head', sph(.06, 10, 8), st.skin ?? 0xf4b48c, { p: [x * .362, .29, .0], s: [.6, 1, .9] });
    b.add('eyes', sph(.062, 12, 10), 0x2b1712, { p: [x * .128, 0, .028], s: [.82, 1.35, .4], r: [-.02, x * .34, 0] });
    b.add('eyes', sph(.038, 10, 8), st.iris, { p: [x * .128, -.028, .046], s: [.85, 1.1, .35], r: [0, x * .34, 0], emit: .25 });
    b.add('eyes', sph(.02, 8, 6), 0xffffff, { p: [x * .128 + .014, .04, .054], s: [1, 1.1, .4], emit: .8 });
    b.add('head', sph(.045, 10, 6), 0xff9a86, { p: [x * .215, .215, .262], s: [1, .55, .3], r: [0, x * .65, 0] });
    b.add('head', taper([[x * .07, .408, .335], [x * .13, .43, .322], [x * .195, .412, .29]], t => .017 * (1 - .5 * Math.abs(t - .4)), 6, 6), st.brow ?? st.hair);
  }
  b.add('head', sph(.02, 8, 6), 0xf2a780, { p: [0, .252, .348] });
  b.add('head', taper([[-.045, .19, .325], [0, .176, .334], [.045, .19, .325]], () => .0095, 6, 5), 0x8a3a2c);
  return b;
}
export const tuft = (b, pts, r, color, o) => b.add('head', taper(pts, t => r * Math.pow(1 - t, .7) * (t < .15 ? .6 + t * 2.7 : 1), 7, 7), color, o);

// ---------- wardrobe ----------
const cap = (b, c) => b.add('head', sph(.375, 20, 14), c, { p: [0, .37, -.045], s: [1.03, .95, .95], col: (k, x, y, z) => k.multiplyScalar(.88 + .24 * Math.abs(Math.sin(Math.atan2(x, z) * 8))) });
const fringe = (b, c, xs = [-.2, -.06, .1, .22]) => { for (const x of xs) tuft(b, [[x * .8, .62, .27], [x, .55, .35 - Math.abs(x) * .3], [x * 1.35, .44, .35 - Math.abs(x) * .4]], .075, c); };
const side = (b, c) => { for (const x of [-1, 1]) tuft(b, [[x * .3, .42, .08], [x * .38, .26, .08], [x * .35, .1, .12]], .07, c); };
export const HAIR = {
  short(b, c) { cap(b, c); fringe(b, c); side(b, c); for (const x of [-1, 0, 1]) tuft(b, [[x * .12, .3, -.3], [x * .16, .12, -.36], [x * .14, .02, -.42]], .1, c); },
  bob(b, c) { cap(b, c); fringe(b, c, [-.24, -.12, 0, .12, .24]); for (const x of [-1, 1]) { tuft(b, [[x * .3, .5, .1], [x * .41, .25, .1], [x * .3, .02, .16]], .12, c); tuft(b, [[x * .3, .4, -.15], [x * .4, .15, -.12], [x * .28, -.02, -.05]], .13, c); } tuft(b, [[0, .3, -.3], [0, .1, -.38], [0, -.02, -.3]], .2, c); },
  buns(b, c) { cap(b, c); fringe(b, c); side(b, c); for (const x of [-1, 1]) b.add('head', sph(.14, 14, 10), c, { p: [x * .27, .72, -.08] }).add('head', torus(.1, .03, 6, 14), 0xff8fb0, { p: [x * .24, .64, -.07], r: [0, 0, -x * .5] }); },
  long(b, c) { cap(b, c); fringe(b, c, [-.24, -.1, .06, .2]); side(b, c); for (const x of [-1, 0, 1]) tuft(b, [[x * .16, .35, -.3], [x * .22, 0, -.36], [x * .2, -.34, -.3]], .16, c); },
  plait(b, c) { cap(b, c); fringe(b, c); side(b, c); for (let i = 0; i < 5; i++) b.add('head', sph(.095 - i * .009, 10, 8), c, { p: [.05 + i * .05, .1 - i * .11, -.36 + i * .02] }); b.add('head', torus(.055, .02, 6, 12), 0xffd34a, { p: [.29, -.4, -.27] }); },
  curls(b, c) { cap(b, c); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1 - i / 22 * 1.1, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.sin(a) * r; if (z > .55 && y < .45) continue; b.add('head', sph(.125, 9, 7), c, { p: [Math.cos(a) * r * .36, .42 + y * .33, z * .35 - .05] }); } },
  beard(b, c) { cap(b, c); for (const x of [-1, 1]) { tuft(b, [[x * .3, .42, .08], [x * .38, .26, .08], [x * .35, .1, .12]], .08, c); tuft(b, [[x * .2, .2, .24], [x * .17, .03, .3], [x * .05, -.14, .3]], .11, c); tuft(b, [[x * .015, .22, .345], [x * .12, .2, .345], [x * .23, .13, .3]], .045, c); } tuft(b, [[0, .16, .27], [0, -.02, .34], [.02, -.2, .3]], .14, c); },
};
export const HAT = {
  chef(b) { b.add('head', lathe([[.33, .5], [.335, .53], [.33, .7], [.3, .71]], 22), 0xffffff, { p: [0, .03, -.04], r: [-.08, 0, 0] }); for (let i = 0; i < 7; i++) b.add('head', sph(.19, 12, 9), 0xffffff, { p: [Math.cos(i * .898) * .19, .84, Math.sin(i * .898) * .19 - .08], s: [1, .85, 1], grad: [0xdfe6f2, .84, .7] }); b.add('head', sph(.24, 14, 10), 0xffffff, { p: [0, .92, -.08], s: [1, .7, 1] }).add('head', torus(.334, .02, 6, 24), 0x2f9a8c, { p: [0, .585, -.045], r: [-.08, 0, 0] }); },
  straw(b) { b.add('head', lathe([[0, .3], [.2, .29], [.3, .16], [.33, .02], [.6, -.03], [.61, -.015], [.33, .045]].reverse(), 26), 0xf0c860, { p: [0, .56, -.05], r: [-.12, 0, 0], vary: .14 }).add('head', torus(.325, .03, 6, 24), 0xdc4f3c, { p: [0, .62, -.057], r: [-.12, 0, 0] }); },
  witch(b, c = 0x4a3aa8) { b.add('head', lathe([[0, .72], [.06, .6], [.17, .34], [.31, .08], [.34, .02], [.62, -.03], [.63, -.015], [.33, .045]].reverse(), 24), c, { p: [0, .56, -.05], r: [-.15, 0, .06] }).add('head', torus(.325, .035, 6, 24), 0xffd76a, { p: [0, .63, -.06], r: [-.15, 0, .06], emit: .2 }).add('head', sph(.06, 8, 6), 0xffe9a0, { p: [-.045, 1.28, -.17], emit: .7 }); },
  top(b) { b.add('head', lathe([[0, .46], [.26, .46], [.28, .44], [.25, .02], [.44, 0], [.45, .015], [.27, .04]].reverse(), 24), 0x3b2a4a, { p: [0, .6, -.05], r: [-.08, 0, 0] }).add('head', torus(.258, .035, 6, 24), 0xc21f48, { p: [0, .67, -.055], r: [-.08, 0, 0] }).add('head', taper([[.24, .72, 0], [.32, .92, -.04], [.3, 1.12, -.12]], t => .06 * Math.sin(3 * (t + .05)), 7, 6), 0x5fc3d8); },
  crown(b) { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; b.add('head', sph(.055, 8, 6), [0xff86bd, 0xffffff, 0xffb03a, 0xb795ff][i % 4], { p: [Math.cos(a) * .36, .56 + Math.sin(a) * -.05, Math.sin(a) * .35 - .03], s: [1, .8, 1] }).add('head', sph(.03, 6, 5), 0x5f9f3a, { p: [Math.cos(a + .2) * .37, .54, Math.sin(a + .2) * .36 - .03] }); } },
  cat(b, c = 0xf7a8c4) { for (const x of [-1, 1]) b.add('head', cone(.13, .24, 5), c, { p: [x * .23, .66, -.04], r: [-.08, 0, -x * .35], s: [1, 1, .6] }).add('head', cone(.075, .15, 4), 0xfff0f4, { p: [x * .235, .68, .03], r: [0, 0, -x * .35], s: [1, 1, .4] }); },
  scarf(b, c = 0xe0574f) { b.add('head', sph(.4, 20, 12), c, { p: [0, .43, -.06], s: [1, .86, .98], col: (k, x, y, z) => { if (Math.sin(x * 23) * Math.sin(y * 23) * Math.sin(z * 23) > .42) k.set(0xffe9c9); } }); for (const x of [-1, 1]) b.add('head', cone(.06, .18, 4), c, { p: [x * .06, .7, -.33], r: [-1.2, 0, -x * .9], s: [1, 1, .5] }); },
  cap(b, c = 0x3f7fd0) { b.add('head', sph(.385, 18, 12), c, { p: [0, .42, -.05], s: [1.02, .92, .97], col: (k, x, y) => { if (y < .46) k.set(0x2b4f8c); } }).add('head', lathe([[0, 0], [.2, 0], [.21, .02], [0, .03]], 14), c, { p: [0, .54, .34], r: [.25, 0, 0], s: [1.2, 1, .9] }); },
  none() {},
};
export const skirt = (b, c, c2, len = .3) => b.add('hips', lathe([[.3, -len], [.315, -len + .02], [.27, -.08], [.2, .12]], 22), c, { s: [1, 1, .9], grad: [c2, 0, -len] });
export const LOOK = {
  chef: { hair: 'short', hc: 0x6d3b20, hat: 'chef', top: 0xffffff, topDark: 0xdbe3ee, sleeve: 0xffffff, pants: 0x3a4a78, extra(b) { b.add('hips', lathe([[.235, -.3], [.25, -.28], [.24, -.05], [.2, .12]], 20), 0x2f9a8c, { p: [0, 0, .02], s: [1, 1, .86], grad: [0x23786d, 0, -.3] }).add('chest', sph(.15, 14, 10), 0x2f9a8c, { p: [0, .06, .115], s: [1.05, 1.05, .6] }).add('chest', torus(.145, .05, 8, 20), 0xdc4f3c, { p: [0, .24, .01], s: [1.1, 1, 1] }).add('chest', sph(.035, 8, 6), 0xf2b63c, { p: [0, .09, .205], s: [1.5, 1, .4], emit: .2 }); } },
  rowan: { hair: 'beard', hc: 0xe9e6de, iris: 0x3f8f6a, top: 0x3a5f5a, topDark: 0x27443f, sleeve: 0x3f7a70, pants: 0x4b3b32, extra(b) { b.add('hips', lathe([[.33, -.42], [.345, -.4], [.3, -.25], [.24, -.05], [.21, .12]], 22), 0x2f6b62, { s: [1, 1, .92], grad: [0x1f4a46, 0, -.4] }).add('head', torus(.372, .022, 6, 26), 0xe7b64c, { p: [0, .52, -.02], r: [.12, 0, 0], s: [1, 1, .97], emit: .1 }); } },
  tilda: { hair: 'plait', hc: 0xd9702e, hat: 'scarf', iris: 0x7a4fc0, top: 0xf0e4cc, sleeve: 0xf0e4cc, pants: 0x6a4a78, extra: b => skirt(b, 0x7e5a92, 0x5c3f70) },
  poppy: { hair: 'buns', hc: 0x3b2430, iris: 0xc0407a, top: 0xff8fb0, sleeve: 0xffd3df, pants: 0xffffff, extra: b => skirt(b, 0xe8485a, 0xb8304a) },
  bram: { hair: 'short', hc: 0x8a5a2c, hat: 'straw', top: 0x4a78c8, sleeve: 0xfff1d6, pants: 0x4a5a8c, skin: 0xe2a878 },
  nessa: { hair: 'long', hc: 0xf2d27a, hat: 'crown', iris: 0x4fa03f, top: 0xbfe3b0, sleeve: 0xffffff, pants: 0xffffff, extra: b => skirt(b, 0x8fcf8a, 0x5f9f6a, .36) },
  pim: { hair: 'curls', hc: 0xb5482a, iris: 0x3f8f6a, top: 0xffd23c, sleeve: 0xff8a3c, pants: 0x3f7f5a, s: .82 },
  juniper: { hair: 'bob', hc: 0x4a3f8c, hat: 'witch', iris: 0x9a5fe0, top: 0x5a47b8, sleeve: 0x7a66d8, pants: 0x2b2358, extra: b => skirt(b, 0x4a3aa8, 0x2f2470, .36) },
  otto: { hair: 'short', hc: 0x2b2430, hat: 'cap', iris: 0x3a78c0, top: 0xfff1d6, sleeve: 0xdc4f3c, pants: 0x5a3f34, skin: 0xb87a4e },
  mei: { hair: 'bob', hc: 0x262230, hat: 'cat', iris: 0x8a4a2c, top: 0xfff6ea, sleeve: 0xf7a8c4, pants: 0x9a5f7c, extra: b => skirt(b, 0xf7a8c4, 0xd87a9c) },
  sol: { hair: 'curls', hc: 0x2a1c18, iris: 0x7a4a1c, top: 0xff9a3c, sleeve: 0xffc46a, pants: 0x3f5f9c, skin: 0x8a5836 },
  quill: { hair: 'long', hc: 0xcfd3e6, hat: 'top', iris: 0xc21f48, top: 0x5a2f6a, sleeve: 0x7a4a8c, pants: 0x3b2a4a, extra(b) { skirt(b, 0x5a2f6a, 0x35193f, .38); b.add('eyes', torus(.085, .012, 6, 18), 0xffd76a, { p: [.128, 0, .06], r: [Math.PI / 2 - .05, 0, 0], emit: .2 }).add('chest', torus(.15, .055, 8, 20), 0xffffff, { p: [0, .24, .01], s: [1.1, 1, 1] }); } },
};
export const GUESTS = [ // who drops by, from which day, and what they love
  ['tilda', 'Tilda', 1, 'salad'], ['bram', 'Bram', 1, 'eggs'], ['poppy', 'Poppy', 1, 'eggs'], ['pim', 'Pim', 2, 'fizz'], ['rowan', 'Rowan', 3, 'soup'], ['nessa', 'Nessa', 3, 'salad'], ['otto', 'Otto', 4, 'toast'], ['mei', 'Mei', 5, 'trout'], ['juniper', 'Juniper', 5, 'fizz'], ['sol', 'Sol', 6, 'pancakes'], ['quill', 'Madame Quill', 7, 'pie'],
  ['ghost', 'Ghost', 2, 'pancakes', 'eve'], ['tallow', 'Tallow', 4, 'soup', 'eve'], // evenings only, see places/folk.js
];
export const baked = {};
function bakeLook(id) {
  if (baked[id]) return baked[id]; const L = LOOK[id], b = humanoid({ hair: L.hc, iris: L.iris ?? 0x2aa7d8, top: L.top, topDark: L.topDark ?? new THREE.Color(L.top).multiplyScalar(.72).getHex(), pants: L.pants, belt: 0x5b3522, trim: 0xe7b64c, sleeve: L.sleeve, glove: L.sleeve, hand: L.skin ?? SKIN, boots: 0x6b4129, skin: L.skin });
  HAIR[L.hair](b, L.hc); HAT[L.hat || 'none'](b); L.extra?.(b); return baked[id] = b.bake();
}

export function createPerson(id) {
  const lamp = { value: new THREE.Color(0, 0, 0) }, mat = creatureMat({ rim: 0xffe9c8, rimK: .3, height: 1.7, key: 'lamp', fragment: 'totalEmissiveRadiance+=diffuseColor.rgb*uLampC*uEveC*(.72+.28*normal.y);' });
  const base = mat.onBeforeCompile; mat.onBeforeCompile = s => { base(s); s.uniforms.uLampC = lamp; s.uniforms.uEveC = U.uEve; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLampC; uniform float uEveC;'); };
  const group = new THREE.Group(), rig = spawnRig(bakeLook(id), mat, 2, 1), an = new Animator(rig, {}), S = LOOK[id].s ?? 1; group.add(rig.top); group.scale.setScalar(S);
  const hold = new THREE.Group(); group.add(hold); hold.position.set(0, .86, .36);
  let t = Math.random() * 9, run = 0, phase = 0, sit = 0, carry = 0, eat = 0, work = 0, happy = 0, wave = 0, blink = 0.6 + Math.random() * 3, look = 0, fork = 0;
  const P = { id, group, hold, mat, lamp, scale: S, state: { moving: false, speed: 0, sit: false, carry: false, eat: false, work: '', wave: false, sad: false, look: 0 }, cheer() { happy = 1; },
    update(dt) {
      const s = P.state; t += dt; run = damp(run, s.moving ? clamp(s.speed / 3) : 0, 12, dt); phase += dt * (4.2 + s.speed * 2.3) * (run > .02 ? 1 : 0); sit = damp(sit, s.sit ? 1 : 0, 9, dt); carry = damp(carry, s.carry ? 1 : 0, 14, dt); eat = damp(eat, s.eat ? 1 : 0, 6, dt); work = damp(work, s.work ? 1 : 0, 10, dt); wave = damp(wave, s.wave ? 1 : 0, 7, dt); happy = Math.max(0, happy - dt * .8); look = damp(look, s.look, 6, dt); fork += dt * 5.2;
      const r = run, i = 1 - r, S1 = Math.sin(phase), c = Math.cos(phase), br = Math.sin(t * 2.1), sw = Math.sin(t * .9), hop = Math.abs(Math.sin(happy * 9)) * happy, w = Math.sin(t * 15), up = Math.max(carry, 0);
      an.reset(); an.pos('root', 0, br * .006 * i + Math.abs(c) * .07 * r + hop * .16 - sit * .055, 0); an.rot('root', .05 * r, 0, sw * .02 * i);
      an.rot('hips', .1 * r, S1 * .16 * r, 0); an.rot('chest', .03 * br * i + .06 * r + eat * .12 + (s.sad ? .16 : 0), -S1 * .24 * r, 0); an.scl('chest', 1 + br * .01, 1 + br * .012, 1 + br * .016);
      an.rot('head', -.02 * br - .1 * r + (s.sad ? .22 : 0) + eat * (.1 + .08 * Math.sin(fork)) - happy * .15, look + S1 * .1 * r + Math.sin(t * .43) * .14 * i * (1 - eat), sw * .03 + happy * Math.sin(t * 9) * .1);
      const aR = (.06 + br * .03) * i + S1 * .95 * r, aL = (.06 + br * .03) * i - S1 * .95 * r, k = 1 - up;
      an.rot('armR', aR * k * (1 - sit) - up * .95 - sit * k * .75 - eat * (.35 + .35 * Math.max(0, Math.sin(fork))) - happy * 2.2 * k, 0, (-.24 - .1 * r) * k + up * .1); an.rot('foreR', (-.35 * i - .8 * r) * k - up * .75 - sit * k * .55 - eat * (.45 + .75 * Math.max(0, Math.sin(fork))));
      an.rot('armL', aL * k * (1 - sit) - up * .95 - sit * k * .75 - happy * 2.2 * k - wave * 2.5, 0, (.24 + .1 * r) * k - up * .1 + wave * .3); an.rot('foreL', (-.35 * i - .8 * r) * k - up * .75 - sit * k * .55 - wave * .4, 0, wave * Math.sin(t * 9) * .5);
      if (work > .01) { an.rot('armR', -work * (.75 + (s.work === 'chop' ? .3 * w : .1)), work * (s.work === 'stir' ? Math.sin(t * 6) * .4 : 0), 0); an.rot('foreR', -work * .5); an.rot('armL', -work * .7); an.rot('foreL', -work * .6); an.rot('chest', work * .12); an.rot('head', work * .22); }
      an.rot('legR', S1 * .92 * r - .1 * r - sit * 1.5 - .02 * i, 0, -.05); an.rot('shinR', (.2 + 1.1 * Math.max(0, -c)) * r + sit * 1.35); an.rot('legL', -S1 * .92 * r - .1 * r - sit * 1.5 + .02 * i, 0, .05); an.rot('shinL', (.2 + 1.1 * Math.max(0, c)) * r + sit * (1.35 + Math.sin(t * 1.7) * .1));
      blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3; if (blink < .13 || happy > .25) an.scl('eyes', 1.05, .14, 1);
      an.update(dt); hold.position.y = .85 + br * .006 + Math.abs(c) * .06 * r;
    },
    dispose() { rig.skeleton.dispose(); mat.dispose(); } };
  return P;
}
