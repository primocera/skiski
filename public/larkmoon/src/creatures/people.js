// Hero and villagers. Right hand is -X because everyone faces +Z.
import * as THREE from 'three';
import { U, env, clamp, damp, smooth, angleDelta, normalAt } from '../shared.js';
import { folk } from './folk.js';
import { RigBuilder, spawnRig, creatureMat, compile, Animator, NOISE, sph, lathe, cone, torus, taper, limb, rock, part } from './rig.js';

export const SKIN = 0xffc391;
export function humanoid(st) {
  const skin = st.skin ?? SKIN, ear = st.skin2 ?? 0xf4b48c;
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
  b.add('head', sph(.355, 24, 18), skin, { p: [0, .34, 0], s: [1.03, .95, .97], grad: [st.skin2 ?? 0xf2ad86, .2, 0] });
  for (const x of [-1, 1]) {
    b.add('head', sph(.06, 10, 8), ear, { p: [x * .362, .29, .0], s: [.6, 1, .9] });
    b.add('eyes', sph(.062, 12, 10), 0x2b1712, { p: [x * .128, 0, .028], s: [.82, 1.35, .4], r: [-.02, x * .34, 0] });
    b.add('eyes', sph(.038, 10, 8), st.iris, { p: [x * .128, -.028, .046], s: [.85, 1.1, .35], r: [0, x * .34, 0], emit: .25 });
    b.add('eyes', sph(.02, 8, 6), 0xffffff, { p: [x * .128 + .014, .04, .054], s: [1, 1.1, .4], emit: .8 });
    b.add('head', sph(.045, 10, 6), st.blush ?? 0xff9a86, { p: [x * .215, .215, .262], s: [1, .55, .3], r: [0, x * .65, 0] });
    b.add('head', taper([[x * .07, .408, .335], [x * .13, .43, .322], [x * .195, .412, .29]], t => .017 * (1 - .5 * Math.abs(t - .4)), 6, 6), st.brow ?? st.hair);
  }
  b.add('head', sph(.02, 8, 6), st.skin2 ?? 0xf2a780, { p: [0, .252, .348] });
  b.add('head', taper([[-.045, .19, .325], [0, .176, .334], [.045, .19, .325]], () => .0095, 6, 5), 0x8a3a2c);
  return b;
}
export const tuft = (b, pts, r, color, o) => b.add('head', taper(pts, t => r * Math.pow(1 - t, .7) * (t < .15 ? .6 + t * 2.7 : 1), 7, 7), color, o);
function sword(b, bone, len, w, tint = 1) {
  // rhombic glowing blade, wide on Z so the edge leads the swing
  const v = [], ring = (y, k) => [[w * k * .32, y, 0], [0, y, w * k], [-w * k * .32, y, 0], [0, y, -w * k]];
  const rs = [ring(.12, .8), ring(.2, 1.05), ring(len * .55, .86), ring(len * .84, 1.02), ring(len, .02)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = rs[i][j], c = rs[i][(j + 1) % 4], d = rs[i + 1][j], e = rs[i + 1][(j + 1) % 4]; v.push(...a, ...d, ...c, ...c, ...d, ...e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  b.add(bone, g, 0xffffff, { flat: true, emit: 1.35, tint, vary: .3 });
  b.add(bone, taper([[0, .1, -w * 2.1], [0, .13, -w], [0, .1, 0], [0, .13, w], [0, .1, w * 2.1]], t => .026 * (1.35 - Math.abs(t - .5) * 1.7), 10, 7), 0xe7b64c, { emit: .1 });
  b.add(bone, sph(.038, 10, 8), 0xffffff, { p: [0, .11, 0], emit: 1.6, tint });
  b.add(bone, lathe([[.0, -.13], [.024, -.12], [.021, .1]], 8), 0x4a2c25);
  b.add(bone, sph(.034, 8, 8), 0xe7b64c, { p: [0, -.13, 0] });
}

const heroBaked = (() => {
  const HAIR = 0x6d3b20, ICE = 0x2fb4e6;
  const b = humanoid({ hair: HAIR, iris: 0x2aa7d8, top: 0x35507c, topDark: 0x24345a, pants: 0x3a3350, belt: 0x5b3522, trim: 0xe7b64c, sleeve: 0xe9e2d6, glove: 0x6b4129, boots: 0x6b4129 });
  for (const s of ['R', 'L']) b.bone('twin' + s, 'sword' + s, 0, 0, 0);
  b.bone('big', 'swordR', 0, 0, 0);
  // breastplate, pauldrons, scarf
  b.add('chest', sph(.2, 16, 12), 0xc8dbe8, { p: [0, .085, .045], s: [.96, .72, .82], grad: [0x7f9db8, .1, -.05] });
  b.add('chest', rock(.045, 3, .1, 0), 0x9ff0ff, { p: [0, .1, .212], s: [.8, 1.25, .5], flat: true, emit: 1.1 });
  for (const [s, x] of [['R', -1], ['L', 1]]) {
    b.add('arm' + s, sph(.125, 14, 8), 0xc8dbe8, { p: [x * .015, .035, 0], s: [1, .78, 1.05], grad: [0x7f9db8, .06, -.04] });
    b.add('arm' + s, cone(.05, .15, 4), ICE, { p: [x * .06, .09, 0], r: [0, .4, -x * .75], flat: true, emit: .5, vary: .4 });
  }
  b.add('chest', torus(.145, .062, 10, 22), 0x9c2536, { p: [0, .235, .0], s: [1.12, 1.0, 1], r: [.12, 0, 0] });
  b.add('chest', sph(.05, 10, 8), 0xe7b64c, { p: [.1, .215, .155], s: [1, 1, .5], emit: .15 });
  // hair: mop at the back, spiky fringe and sideburns poking out from under the crystal
  b.add('head', sph(.375, 20, 14), HAIR, { p: [0, .375, -.035], s: [1.02, .95, .95], col: (c, x, y, z) => c.multiplyScalar(.85 + .3 * Math.abs(Math.sin(Math.atan2(x, z) * 9))) });
  for (const [x, l, k] of [[-.25, .15, -.09], [-.14, .19, -.03], [-.02, .16, .05], [.1, .2, .05], [.22, .16, .08]])
    tuft(b, [[x * .85, .62, .27], [x, .53, .365 - Math.abs(x) * .3], [x + k, .56 - l, .375 - Math.abs(x) * .42]], .078, HAIR, { grad: [0x9a5a30, .6, .4] });
  for (const x of [-1, 1]) {
    tuft(b, [[x * .32, .5, .12], [x * .385, .32, .13], [x * .33, .12, .17]], .075, HAIR);
    tuft(b, [[x * .27, .3, -.2], [x * .34, .12, -.27], [x * .42, .04, -.36]], .1, HAIR);
    tuft(b, [[x * .1, .24, -.28], [x * .13, .06, -.36], [x * .1, -.04, -.47]], .11, HAIR);
  }
  // crystal cat helmet: faceted cap with the face cut open
  let cap = new THREE.IcosahedronGeometry(.435, 3); {
    const p = cap.attributes.position, keep = [];
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      if (y > (z > .05 ? .17 : -.08 - z * .1)) for (let j = i; j < i + 3; j++) keep.push(p.getX(j), p.getY(j), p.getZ(j));
    }
    for (let i = 0; i < keep.length; i += 3) { const q = v => Math.round(v * 50), k = 1 + (Math.abs(Math.sin(q(keep[i]) * 12.9 + q(keep[i + 1]) * 78.2 + q(keep[i + 2]) * 37.7)) - .5) * .06; keep[i] *= k; keep[i + 1] *= k; keep[i + 2] *= k; }
    cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); cap.computeVertexNormals();
  }
  const ice = { flat: true, emit: .2, vary: .7 };
  b.add('head', cap, ICE, { p: [0, .37, -.02], s: [1, 1, .99], ...ice, grad: [0x8fe6fb, .5, .88] });
  b.add('head', taper([[-.4, .49, .06], [-.27, .56, .29], [0, .6, .395], [.27, .56, .29], [.4, .49, .06]], () => .036, 12, 5), 0x9cecff, { flat: true, emit: .45 });
  b.add('head', rock(.062, 5, .12, 0), 0xffffff, { p: [0, .625, .405], s: [.8, 1.35, .6], flat: true, emit: .9, tint: 1 });
  for (const x of [-1, 1]) {
    b.add('head', cone(.165, .38, 4), ICE, { p: [x * .245, .64, -.02], r: [-.08, x * .5, -x * .36], s: [1, 1, .62], ...ice, grad: [0xa6eefc, .7, 1.05] });
    b.add('head', cone(.1, .25, 3), 0xe89ab8, { p: [x * .25, .665, .05], r: [.06, x * .3, -x * .36], s: [1, 1, .5], flat: true, emit: .25 });
    b.add('head', cone(.09, .24, 4), ICE, { p: [x * .385, .47, -.02], r: [-.5, 0, -x * 2.55], s: [.6, 1, 1.3], ...ice });
    b.add('head', cone(.07, .26, 4), 0x6fd6f4, { p: [x * .3, .5, -.25], r: [-1.1, 0, -x * .7], ...ice });
  }
  for (let i = 0; i < 3; i++) b.add('head', cone(.075 - i * .012, .24 - i * .04, 4), 0x6fd6f4, { p: [0, .76 - i * .17, -.16 - i * .13], r: [-.55 - i * .45, .78, 0], ...ice });
  sword(b, 'big', 1.32, .1); sword(b, 'twinR', .92, .066); sword(b, 'twinL', .92, .066);
  return b.bake();
})();

// Pose snippets. arm: rz raises sideways, ry sweeps around, rx pitches. sword rx 1.6 = across the palm, 3.1 = straight out of the arm.
const T = Math.PI * 2;
const slash = {
  slash1: { dur: .42, keys: [ // forehand, high right to low left
    [.2, 'o', { chest: [-.05, -.85, .08], hips: [0, -.3, 0], armR: [-.55, -1.0, -1.65], foreR: [-.7, 0, 0], swordR: [3.5, 0, 0], armL: [-.7, 0, .35], head: [0, .6, 0], 'root.p': [0, -.03, -.05] }],
    [.45, 'o', { chest: [.2, .75, -.08], hips: [.05, .35, 0], armR: [.4, 1.75, -1.35], foreR: [-.1, 0, 0], swordR: [2.55, 0, 0], armL: [.7, 0, .7], head: [0, -.5, 0], 'root.p': [0, -.07, .14] }],
    [.7, 'o', { chest: [.2, .95, -.1], hips: [.05, .4, 0], armR: [.5, 2.25, -1.2], foreR: [-.4, 0, 0], swordR: [2.1, 0, 0], armL: [.8, 0, .8], head: [0, -.6, 0], 'root.p': [0, -.06, .15] }],
    [1, 'io', { chest: [.08, .4, 0], hips: [0, .15, 0], armR: [.2, 1.4, -.9], foreR: [-.5, 0, 0], swordR: [2, 0, 0], armL: [.3, 0, .4], head: [0, -.3, 0], 'root.p': [0, 0, .04] }]] },
  slash2: { dur: .4, keys: [ // backhand, rising to the right
    [.18, 'o', { chest: [.18, 1.0, .06], hips: [0, .4, 0], armR: [.6, 2.4, -1.15], foreR: [-.9, 0, 0], swordR: [2.2, 0, 0], armL: [.4, 0, .5], head: [0, -.6, 0], 'root.p': [0, -.1, 0] }],
    [.45, 'o', { chest: [-.12, -.75, .1], hips: [0, -.3, 0], armR: [-.65, -.35, -1.75], foreR: [-.05, 0, 0], swordR: [3.65, 0, 0], armL: [-.8, 0, .9], head: [0, .5, 0], 'root.p': [0, .03, .14] }],
    [.72, 'o', { chest: [-.15, -.95, .12], hips: [0, -.38, 0], armR: [-.8, -.8, -1.9], foreR: [-.3, 0, 0], swordR: [3.9, 0, 0], armL: [-.7, 0, 1], head: [0, .6, 0], 'root.p': [0, .02, .14] }],
    [1, 'io', { chest: [0, -.35, 0], hips: [0, -.1, 0], armR: [-.4, -.3, -1.1], foreR: [-.5, 0, 0], swordR: [2.6, 0, 0], armL: [-.2, 0, .4], head: [0, .25, 0], 'root.p': [0, 0, .04] }]] },
  slash3: { dur: .6, keys: [ // leaping two-handed cleave
    [.28, 'o', { chest: [-.42, -.2, 0], hips: [-.15, 0, 0], armR: [-3.35, 0, .18], foreR: [-.75, 0, 0], swordR: [2.5, 0, 0], armL: [-3.2, 0, -.3], foreL: [-.75, 0, 0], head: [.3, 0, 0], legR: [-1.0, 0, 0], shinR: [1.5, 0, 0], legL: [.2, 0, 0], shinL: [1.1, 0, 0], 'root.p': [0, .55, 0] }],
    [.47, 'i', { chest: [.7, .1, 0], hips: [.35, 0, 0], armR: [-.95, 0, .25], foreR: [0, 0, 0], swordR: [3.35, 0, 0], armL: [-.95, 0, -.35], foreL: [-.1, 0, 0], head: [-.55, 0, 0], legR: [-1.15, 0, 0], shinR: [1.0, 0, 0], legL: [.55, 0, 0], shinL: [.5, 0, 0], 'root.p': [0, -.13, .2] }],
    [.72, 'o', { chest: [.78, .1, 0], hips: [.38, 0, 0], armR: [-.8, 0, .25], foreR: [0, 0, 0], swordR: [3.45, 0, 0], armL: [-.8, 0, -.35], foreL: [-.1, 0, 0], head: [-.6, 0, 0], legR: [-1.2, 0, 0], shinR: [1.05, 0, 0], legL: [.6, 0, 0], shinL: [.5, 0, 0], 'root.p': [0, -.15, .2] }],
    [1, 'io', { chest: [.2, 0, 0], hips: [.1, 0, 0], armR: [-.3, 0, -.3], foreR: [-.4, 0, 0], swordR: [2.2, 0, 0], armL: [-.2, 0, .3], foreL: [-.4, 0, 0], head: [-.2, 0, 0], legR: [-.3, 0, 0], shinR: [.3, 0, 0], legL: [.2, 0, 0], shinL: [.2, 0, 0], 'root.p': [0, 0, .05] }]] },
};
const mirror = v => [v[0], -v[1], -v[2]];
const twinSlash = {};
for (const n in slash) twinSlash[n] = { dur: slash[n].dur * .85, keys: slash[n].keys.flatMap(([t, e, p], i) => {
  const { armL, foreL, ...r } = p; // off hand crosses a beat later for an X cut
  return [[t, e, r], [Math.min(1, t + (i < 3 ? .1 : 0)), e, { armL: mirror(p.armR), foreL: mirror(p.foreR), swordL: mirror(p.swordR) }]];
}) };
const spinArms = { armR: [0, .25, -1.5], foreR: [0, 0, 0], swordR: [2.95, 0, 0], armL: [0, -.25, 1.5], foreL: [0, 0, 0], swordL: [2.95, 0, 0] };
const heroActs = {
  spin: { dur: .7, keys: [
    [.14, 'o', { root: [0, -.9, 0], chest: [.1, -.4, 0], ...spinArms, armR: [0, -.6, -1.4], legR: [-.5, 0, -.2], shinR: [.7, 0, 0], legL: [.1, 0, .25], shinL: [.4, 0, 0], 'root.p': [0, -.1, 0] }],
    [.8, 'l', { root: [0, T * 2, .08], chest: [.12, .25, 0], ...spinArms, legR: [-.35, 0, -.3], shinR: [.6, 0, 0], legL: [.35, 0, .3], shinL: [.7, 0, 0], 'root.p': [0, .08, 0] }],
    [1, 'o', { root: [0, T * 2, 0], chest: [.2, .5, 0], armR: [.3, 1.3, -1.1], foreR: [-.2, 0, 0], swordR: [2.3, 0, 0], armL: [.4, 0, .7], legR: [-.3, 0, -.15], shinR: [.4, 0, 0], legL: [.3, 0, .1], shinL: [.3, 0, 0], 'root.p': [0, -.06, 0] }]] },
  cast: { dur: .55, keys: [
    [.3, 'o', { chest: [-.15, .55, 0], hips: [0, .2, 0], armL: [.6, 0, .5], foreL: [-1.9, 0, 0], armR: [.5, 0, -.6], swordR: [1.2, 0, 0], head: [0, -.45, 0], 'root.p': [0, .02, -.06] }],
    [.48, 'b', { chest: [.15, -.6, 0], hips: [0, -.25, 0], armL: [-1.6, 0, .1], foreL: [0, 0, 0], armR: [.8, 0, -.8], swordR: [.8, 0, 0], head: [0, .5, 0], 'root.p': [0, -.05, .12] }],
    [.8, 'l', { chest: [.12, -.55, 0], armL: [-1.55, 0, .1], foreL: [0, 0, 0], 'root.p': [0, -.05, .12] }]] },
  heal: { dur: .9, keys: [
    [.28, 'io', { chest: [.25, 0, 0], armL: [-.9, 0, -.4], foreL: [-1.4, 0, 0], armR: [-.9, 0, .4], foreR: [-1.4, 0, 0], swordR: [-.3, 0, 0], head: [.35, 0, 0], 'root.p': [0, -.08, 0] }],
    [.55, 'b', { chest: [-.25, 0, 0], armL: [-2.6, 0, .6], foreL: [-.2, 0, 0], armR: [-2.6, 0, -.6], foreR: [-.2, 0, 0], swordR: [2.9, 0, 0], head: [-.4, 0, 0], 'root.p': [0, .22, 0], legR: [.25, 0, 0], shinR: [.4, 0, 0], legL: [.05, 0, 0], shinL: [.3, 0, 0] }],
    [.82, 'l', { chest: [-.22, 0, 0], armL: [-2.5, 0, .7], armR: [-2.5, 0, -.7], 'root.p': [0, .16, 0] }]] },
  push: { dur: 2, keys: [ // both hands on a heavy door, and lean in
    [.16, 'io', { chest: [.16, 0, 0], hips: [.08, 0, 0], armR: [-1.42, 0, .1], foreR: [-.5, 0, 0], swordR: [1.7, 0, 0], armL: [-1.42, 0, -.1], foreL: [-.5, 0, 0], head: [.05, 0, 0] }],
    [.4, 'io', { chest: [.42, 0, 0], hips: [.16, 0, 0], armR: [-1.62, 0, .06], foreR: [-.16, 0, 0], armL: [-1.62, 0, -.06], foreL: [-.16, 0, 0], head: [-.18, 0, 0] }],
    [.72, 'io', { chest: [.3, 0, 0], armR: [-1.5, 0, -.35], foreR: [-.1, 0, 0], swordR: [1.7, 0, 0], armL: [-1.5, 0, .35], foreL: [-.1, 0, 0], head: [-.3, 0, 0] }],
    [1, 'io', { chest: [.12, 0, 0], hips: [.08, 0, 0], armR: [.2, 0, -.4], foreR: [-.35, 0, 0], swordR: [1.4, 0, 0], armL: [.1, 0, .3], foreL: [-.5, 0, 0], head: [-.3, 0, 0] }]] },
  dash: { dur: .32, keys: [
    [.25, 'o', { root: [.62, 0, 0], armR: [1.2, 0, -.5], foreR: [0, 0, 0], swordR: [3.0, 0, 0], armL: [1.1, 0, .6], foreL: [0, 0, 0], head: [-.5, 0, 0], legR: [-.9, 0, 0], shinR: [.9, 0, 0], legL: [.8, 0, 0], shinL: [.3, 0, 0], 'root.p': [0, -.02, .1] }],
    [.8, 'l', { root: [.55, 0, 0], armR: [1.25, 0, -.55], armL: [1.15, 0, .65], 'root.p': [0, .02, .12] }]] },
  starfall: { dur: 1.1, keys: [
    [.12, 'o', { 'root.p': [0, -.16, 0], chest: [.4, 0, 0], armR: [.8, 0, -.4], armL: [.8, 0, .4], legR: [-.8, 0, 0], shinR: [1.2, 0, 0], legL: [-.8, 0, 0], shinL: [1.2, 0, 0], swordR: [1.6, 0, 0] }],
    [.42, 'o', { root: [0, T, 0], 'root.p': [0, 1.9, 0], chest: [-.4, 0, 0], armR: [-3.1, 0, -.1], foreR: [0, 0, 0], armL: [-2.2, 0, .9], swordR: [3.1, 0, 0], head: [-.4, 0, 0], legR: [.3, 0, 0], shinR: [.6, 0, 0], legL: [-.4, 0, 0], shinL: [.9, 0, 0] }],
    [.62, 'l', { root: [0, T, 0], 'root.p': [0, 1.98, 0], chest: [-.45, 0, 0], armR: [-3.15, 0, -.1], swordR: [3.1, 0, 0] }],
    [.76, 'i', { root: [0, T, 0], 'root.p': [0, -.14, .1], chest: [.65, 0, 0], armR: [-.9, 0, .1], armL: [.7, 0, .9], swordR: [3.3, 0, 0], head: [-.5, 0, 0], legR: [-1.2, 0, 0], shinR: [1.2, 0, 0], legL: [.5, 0, 0], shinL: [.7, 0, 0] }],
    [1, 'io', { 'root.p': [0, 0, 0], chest: [.1, 0, 0], armR: [-.1, 0, -.35], armL: [0, 0, .35], head: [0, 0, 0], legR: [0, 0, 0], shinR: [.1, 0, 0], legL: [0, 0, 0], shinL: [.1, 0, 0], swordR: [1.9, 0, 0] }]] },
  cyclone: { dur: 1.4, keys: [
    [.12, 'o', { root: [0, -1.2, 0], chest: [.2, -.4, 0], ...spinArms, 'root.p': [0, -.14, 0], legR: [-.5, 0, -.2], shinR: [.9, 0, 0], legL: [-.2, 0, .2], shinL: [.7, 0, 0] }],
    [.88, 'io', { root: [0, T * 5, 0], chest: [-.1, .2, 0], ...spinArms, armR: [0, .1, -1.9], armL: [0, -.1, 1.9], 'root.p': [0, .75, 0], legR: [.15, 0, -.1], shinR: [.7, 0, 0], legL: [-.3, 0, .1], shinL: [.9, 0, 0] }],
    [1, 'i', { root: [0, T * 5, 0], chest: [.35, .3, 0], armR: [.2, 1, -1.2], armL: [.2, -1, 1.2], 'root.p': [0, -.08, 0], legR: [-.5, 0, -.1], shinR: [.7, 0, 0], legL: [.2, 0, .1], shinL: [.4, 0, 0] }]] },
  eclipse: { dur: 1.8, keys: [
    [.16, 'io', { chest: [.45, 0, 0], armR: [-.6, 0, .35], foreR: [-1.5, 0, 0], swordR: [.1, 0, 0], armL: [-.6, 0, -.35], foreL: [-1.5, 0, 0], head: [.45, 0, 0], 'root.p': [0, -.14, 0], legR: [-.6, 0, 0], shinR: [1, 0, 0], legL: [-.3, 0, 0], shinL: [.8, 0, 0] }],
    [.42, 'b', { chest: [-.5, 0, 0], armR: [-3.05, 0, -.15], foreR: [0, 0, 0], swordR: [3.1, 0, 0], armL: [-.3, 0, 1.6], foreL: [0, 0, 0], head: [-.55, 0, 0], 'root.p': [0, 1.0, 0], legR: [.35, 0, 0], shinR: [.6, 0, 0], legL: [.1, 0, 0], shinL: [.8, 0, 0] }],
    [.7, 'l', { root: [0, 0, 0], chest: [-.55, 0, 0], armR: [-3.1, 0, -.1], 'root.p': [0, 1.15, 0], armL: [-.3, 0, 1.75] }],
    [.8, 'i', { root: [0, 0, 0], chest: [.75, 0, 0], armR: [-.75, 0, .2], armL: [-.2, 0, 1.1], swordR: [3.4, 0, 0], head: [-.6, 0, 0], 'root.p': [0, -.16, .1], legR: [-1.25, 0, 0], shinR: [1.25, 0, 0], legL: [.6, 0, 0], shinL: [.7, 0, 0] }],
    [.92, 'l', { chest: [.75, 0, 0], 'root.p': [0, -.16, .1] }]] },
  hit: { dur: .3, keys: [
    [.25, 'o', { chest: [-.4, .3, 0], head: [-.3, .2, .15], armR: [-.5, 0, -.8], armL: [-.5, 0, .9], eyes: [0, 0, 0], 'eyes.s': [1.1, .25, 1], 'root.p': [0, -.04, -.14] }],
    [.6, 'l', { 'eyes.s': [1.1, .3, 1] }]] },
  die: { dur: 1.2, hold: true, keys: [
    [.2, 'o', { chest: [-.45, .2, 0], head: [-.4, 0, .1], armR: [-.8, 0, -1.2], armL: [-.8, 0, 1.2], 'root.p': [0, .1, -.15], root: [0, 0, 0], 'eyes.s': [1.1, .3, 1] }],
    [.5, 'io', { chest: [.35, 0, 0], head: [.5, 0, 0], armR: [.1, 0, -.3], armL: [.1, 0, .3], legR: [.35, 0, 0], shinR: [1.6, 0, 0], legL: [.35, 0, 0], shinL: [1.6, 0, 0], 'root.p': [0, -.17, -.05], root: [0, 0, 0], swordR: [1.7, 0, 0] }],
    [.8, 'i', { root: [1.42, .15, 0], 'root.p': [0, .22, -.3], chest: [.05, 0, 0], head: [-.15, .7, 0], armR: [-2.2, 0, -.7], armL: [-.4, 0, 1.0], legR: [.05, 0, -.1], shinR: [.15, 0, 0], legL: [.05, 0, .1], shinL: [.35, 0, 0], swordR: [2.7, 0, 0], 'eyes.s': [1.1, .1, 1] }]] },
  revive: { dur: 1.1, keys: [
    [.35, 'io', { root: [0, 0, 0], 'root.p': [0, .55, 0], chest: [-.4, 0, 0], head: [-.3, 0, 0], armR: [.2, 0, -1.1], armL: [.2, 0, 1.1], 'eyes.s': [1, .1, 1], legR: [.2, 0, 0], shinR: [.4, 0, 0], legL: [0, 0, 0], shinL: [.5, 0, 0] }],
    [.7, 'l', { 'root.p': [0, .6, 0], chest: [-.35, 0, 0], 'eyes.s': [1, 1, 1] }],
    [.9, 'i', { 'root.p': [0, -.08, 0], chest: [.25, 0, 0], head: [0, 0, 0], armR: [0, 0, -.5], armL: [0, 0, .5], legR: [-.5, 0, 0], shinR: [.8, 0, 0], legL: [-.3, 0, 0], shinL: [.7, 0, 0] }]] },
};
const bigActs = compile(heroBaked, { ...heroActs, ...slash }), twinActs = compile(heroBaked, { ...heroActs, ...twinSlash });

// ---------- cape: verlet cloth, pinned to the shoulders ----------
class Cape {
  constructor(mat) {
    const W = this.W = 7, H = this.H = 9, n = W * H; this.n = n;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.acc = 0; this.first = true;
    this.pin = []; this.rest = new Float32Array(n * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / (W - 1) * 2 - 1, v = y / (H - 1), w = .235 + v * .15;
      this.rest.set([u * w, .235 - v * .74, -.1 - .115 * (1 - u * u) - v * .16], (y * W + x) * 3);
    }
    this.cons = [];
    const C = (a, b, k) => { const r = this.rest, d = Math.hypot(r[a * 3] - r[b * 3], r[a * 3 + 1] - r[b * 3 + 1], r[a * 3 + 2] - r[b * 3 + 2]); this.cons.push([a, b, d, k]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (x < W - 1) C(i, i + 1, 1); if (y < H - 1) C(i, i + W, 1);
      if (x < W - 1 && y < H - 1) { C(i, i + W + 1, .5); C(i + 1, i + W, .5); } if (x < W - 2) C(i, i + 2, .35); if (y < H - 2) C(i, i + W * 2, .3);
    }
    const g = new THREE.PlaneGeometry(1, 1, W - 1, H - 1);
    this.geo = part(g, 0x8f1f30, { col: (c, x, y, z, a, b, d, i) => { const r = Math.floor(i / W), k = i % W; if (r === H - 1) c.set(0xd9a441); else if (k === 0 || k === W - 1) c.set(0xb04a3a); else c.multiplyScalar(1.15 - r * .06); } });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.a = new THREE.Vector3(); this.inv = new THREE.Matrix4(); this.last = new THREE.Vector3();
  }
  step(h, chest, t, gust) {
    const { p, q, W, H, n } = this, v = this.a, wx = Math.sin(t * 1.3) * .8 + 1.1, wz = Math.cos(t * .9) * .7;
    for (let i = W; i < n; i++) {
      const k = i * 3, f = 1 + Math.sin(t * 5 + i * .7) * .7;
      const ax = wx * f * gust, ay = -9, az = wz * f * gust, dr = .955;
      for (let c = 0; c < 3; c++) { const s = p[k + c], vel = Math.max(-.22, Math.min(.22, (s - q[k + c]) * dr)); q[k + c] = s; p[k + c] = s + vel + (c === 0 ? ax : c === 1 ? ay : az) * h * h; }
    }
    for (let i = 0; i < W; i++) { v.fromArray(this.rest, i * 3).applyMatrix4(chest); v.toArray(p, i * 3); v.toArray(q, i * 3); }
    for (let it = 0; it < 4; it++) for (const [a, b, d, s] of this.cons) {
      const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], l = Math.hypot(x, y, z) || 1e-5, m = (l - d) / l * s;
      const wa = a < W ? 0 : b < W ? 1 : .5, wb = b < W ? 0 : a < W ? 1 : .5;
      p[A] += x * m * wa; p[A + 1] += y * m * wa; p[A + 2] += z * m * wa; p[B] -= x * m * wb; p[B + 1] -= y * m * wb; p[B + 2] -= z * m * wb;
    }
    // stay behind the body, in chest space
    for (let i = W; i < n; i++) {
      v.fromArray(p, i * 3).applyMatrix4(this.inv);
      const back = -.2 * Math.sqrt(Math.max(0, 1 - (v.x / .34) ** 2)) - .02;
      if (Math.abs(v.x) < .34 && v.z > back && v.y < .3) { v.z = back; v.applyMatrix4(chest); v.toArray(p, i * 3); }
    }
  }
  update(dt, chestBone, group, gust) {
    chestBone.updateWorldMatrix(true, false); const M = chestBone.matrixWorld; this.inv.copy(M).invert();
    const v = this.a;
    if (this.first || group.position.distanceTo(this.last) > 2.5) { for (let i = 0; i < this.n; i++) { v.fromArray(this.rest, i * 3).applyMatrix4(M); v.toArray(this.p, i * 3); v.toArray(this.q, i * 3); } this.first = false; }
    this.last.copy(group.position);
    this.acc = Math.min(this.acc + dt, .05); const h = 1 / 60;
    while (this.acc >= h) { this.step(h, M, U.uTime.value, gust); this.acc -= h; }
    for (let i = 0; i < this.W; i++) { v.fromArray(this.rest, i * 3).applyMatrix4(M); v.toArray(this.p, i * 3); }
    this.inv.copy(group.matrixWorld).invert(); const P = this.geo.attributes.position;
    for (let i = 0; i < this.n; i++) { v.fromArray(this.p, i * 3).applyMatrix4(this.inv); P.setXYZ(i, v.x, v.y, v.z); }
    P.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

// ---------- aura (premultiplied, half additive, so it reads on bright grass too) ----------
const PREMUL = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
function auraShell(rig, aura, color) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...PREMUL, uniforms: { uTime: U.uTime, uNight: U.uNight, uK: aura, uC: color },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      attribute vec2 aFx; uniform float uTime,uK; varying float vF,vY,vB;
      void main(){ vec3 transformed=position; vec3 objectNormal=normal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      float w=sin(transformed.y*9.-uTime*7.+transformed.x*6.)*.5+.5;
      transformed+=normalize(objectNormal)*(.03+.035*w)*(.6+.4*uK); transformed.y+=w*.03;
      vec4 mv=modelViewMatrix*vec4(transformed,1.); vec3 n=normalize(normalMatrix*objectNormal);
      vF=1.-abs(dot(n,normalize(-mv.xyz))); vY=transformed.y; vB=aFx.y; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime,uK,uNight; uniform vec3 uC; varying float vF,vY,vB;
      void main(){ float s=.65+.35*sin(vY*16.-uTime*9.); float a=pow(clamp(vF,0.,1.),2.2)*s*uK*(.55+.35*uNight)*(1.-vB*.4);
      gl_FragColor=vec4(uC*a*1.3,a*.5);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.SkinnedMesh(rig.mesh.geometry, m); mesh.bind(rig.skeleton, new THREE.Matrix4());
  mesh.boundingSphere = rig.mesh.boundingSphere; mesh.renderOrder = 3; return mesh;
}
function flameCard(aura, color) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...PREMUL, uniforms: { uTime: U.uTime, uNight: U.uNight, uK: aura, uC: color },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; vec4 c=modelViewMatrix*vec4(0.,.95,0.,1.); vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      c.xyz+=vec3(1.,0.,0.)*position.x*2.1+up*position.y*2.9; c.xyz+=normalize(c.xyz)*.35; gl_Position=projectionMatrix*c; }`,
    fragmentShader: `uniform float uTime,uK,uNight; uniform vec3 uC; varying vec2 vUv; ${NOISE}
      void main(){ vec2 p=vec2((vUv.x-.5)*2.1,(vUv.y-.5)*2.9+.95);
      float n=cNoise(vec3(p.x*4.5,p.y*2.6-uTime*2.6,uTime*.5))*.65+cNoise(vec3(p.x*10.,p.y*5.-uTime*4.4,uTime))*.35;
      float w=.6*smoothstep(-.1,.35,p.y)*(1.-smoothstep(1.2,2.35,p.y)*.75);
      float d=abs(p.x)/max(w,.01); float body=1.-smoothstep(.35,1.35,d+n*.55-.1);
      float edge=smoothstep(.35,.95,d+n*.3)*body; float top=1.-smoothstep(1.1,2.3,p.y+n*.7);
      float halo=exp(-3.2*length(vec2(p.x*1.15,(p.y-.95)*.72)))*.55;
      float a=((body*.26+edge*.75)*top*smoothstep(-.05,.2,p.y)+halo)*uK*(.95-.15*uNight);
      a*=smoothstep(1.,.45,abs(vUv.x-.5)*2.)*smoothstep(1.,.5,abs(vUv.y-.5)*2.);
      a=min(a,1.); gl_FragColor=vec4(mix(uC,vec3(.6,.95,1.),a*.45)*a*1.15,a*(.8-.45*uNight));
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.frustumCulled = false; mesh.renderOrder = 2; return mesh;
}
function footRing(aura, color) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: U.uTime, uK: aura, uC: color },
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uK; uniform vec3 uC; varying vec2 vP; void main(){ float r=length(vP), a=atan(vP.y,vP.x);
      float line=1.-smoothstep(.0,.028,abs(r-.56)); float soft=exp(-abs(r-.56)*13.)*.4; float dash=.75+.25*sin(a*3.+uTime*1.5);
      float al=(line*dash+soft)*(.55+.4*min(uK,1.)); vec3 c=mix(uC,vec3(1.,.97,.82),line*.75); gl_FragColor=vec4(c*1.1,al*.9);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), m); mesh.renderOrder = 1; return mesh;
}

export function createHero() {
  const group = new THREE.Group(), mat = creatureMat({ rim: 0x6fe4ff, rimK: .9, height: 1.7 }), rig = spawnRig(heroBaked, mat, 4, 1.2);
  group.add(rig.top);
  const an = new Animator(rig, bigActs), color = { value: new THREE.Color(0x18c4ff) }, aura = { value: .8 }, u = mat.userData.u;
  const shell = auraShell(rig, aura, color), flame = flameCard(aura, color), ring = footRing(aura, color), holder = new THREE.Group();
  rig.top.add(shell); holder.add(flame); holder.position.y = 0; group.add(holder, ring);
  const cape = new Cape(creatureMat({ side: THREE.DoubleSide, rim: 0x6fe4ff, rimK: .45, height: 1.7 })); group.add(cape.mesh);
  let twin = false, twinK = 0, phase = 0, run = 0, lean = 0, lastYaw = null, blink = 2, t = 0, auraT = .8, burst = 0;
  const n = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), axis = new THREE.Vector3(), qy = new THREE.Quaternion();
  const hero = {
    group, dead: false,
    setTwin(b) { if (b !== twin) { twin = b; an.actions = b ? twinActs : bigActs; burst = 1; } },
    setWeapon({ color: c }) { u.uWeapon.value.set(c); color.value.set(c).lerp(new THREE.Color(0x2fd2ff), .35); },
    setAura(k) { auraT = k; }, tint(k) { u.uIce.value = k; },
    /** the whole hero was moved in one piece: the cape comes along */
    shift(d) { const { p, q, last } = cape; for (let i = 0; i < p.length; i += 3) { p[i] += d.x; p[i + 1] += d.y; p[i + 2] += d.z; q[i] += d.x; q[i + 1] += d.y; q[i + 2] += d.z; } last.add(d); },
    play(name, dur) {
      if (hero.dead && name !== 'revive') return;
      if (name === 'die') hero.dead = true; if (name === 'revive') hero.dead = false;
      if (name === 'hit') u.uFlash.value = .7;
      an.play(name, dur); if (/cyclone|eclipse|starfall|revive|heal/.test(name)) burst = 1;
    },
    blade(i, base, tip) {
      const s = i ? rig.b.twinL : twin ? rig.b.twinR : rig.b.big; s.updateWorldMatrix(true, false);
      base.set(0, .16, 0).applyMatrix4(s.matrixWorld); tip.set(0, twin || i ? .92 : 1.32, 0).applyMatrix4(s.matrixWorld);
    },
    update(dt, { speed = 0, moving = false } = {}) {
      t += dt; run = damp(run, moving ? clamp(speed / 5.5) : 0, 12, dt); phase += dt * (5 + speed * 2) * (run > .02 ? 1 : 0);
      const yaw = group.rotation.y; if (lastYaw === null) lastYaw = yaw;
      const rate = dt > 0 ? angleDelta(lastYaw, yaw) / dt : 0; lastYaw = yaw; lean = damp(lean, clamp(rate * .05, -.3, .3) * run, 8, dt);
      const r = run, i = 1 - r, s = Math.sin(phase), c = Math.cos(phase), br = Math.sin(t * 2.3), sway = Math.sin(t * 1.15);
      an.reset();
      an.pos('root', 0, br * .008 * i - .015 * i + (Math.abs(c) * .085 - .02) * r, 0);
      an.rot('root', .06 * r, 0, -lean);
      an.rot('hips', .16 * r, s * .22 * r, sway * .025 * i);
      an.rot('chest', .03 * br * i + .12 * r, -.18 * i - s * .42 * r, -sway * .03 * i);
      an.rot('head', -.02 * br * i - .22 * r, .18 * i + s * .2 * r + Math.sin(t * .43) * .16 * i, sway * .03 * i - lean * .5);
      an.scl('chest', 1 + br * .012 * i, 1 + br * .014 * i, 1 + br * .022 * i);
      an.rot('armR', (.12 + br * .04) * i + (.75 + s * .22) * r, 0, (-.34 - br * .03) * i - .5 * r); an.rot('foreR', -.45 * i - .25 * r);
      an.rot('swordR', 1.62 * i - 1.45 * r, 0, 0);
      const tw = twin ? 1 : 0;
      an.rot('armL', (.1 + br * .04) * i + (tw ? .75 - s * .22 : -s * 1.05) * r, 0, (.32 + br * .03) * i + (tw ? .5 : .18) * r); an.rot('foreL', -.35 * i - (tw ? .25 : 1.15) * r);
      an.rot('swordL', 1.62 * i - 1.45 * r, 0, 0);
      an.rot('legR', (-.12) * i + (s * .98 - .22) * r, 0, -.07 * i); an.rot('shinR', .14 * i + (.25 + 1.25 * Math.max(0, -c)) * r);
      an.rot('legL', (.08) * i + (-s * .98 - .22) * r, 0, .09 * i); an.rot('shinL', .08 * i + (.25 + 1.25 * Math.max(0, c)) * r);
      blink -= dt; if (blink < 0) blink = 1.6 + Math.random() * 3; if (blink < .13) an.scl('eyes', 1.05, .12, 1);
      twinK = damp(twinK, tw, 14, dt); const g1 = Math.max(1 - twinK * 1.02, .001), g2 = Math.max(twinK * 1.02 - .02, .001);
      an.scl('big', g1, g1, g1); an.scl('twinR', g2, g2, g2); an.scl('twinL', g2, g2, g2);
      an.update(dt);
      u.uFlash.value = damp(u.uFlash.value, 0, 14, dt); burst = damp(burst, 0, 2.2, dt);
      aura.value = damp(aura.value, hero.dead ? 0 : auraT, 6, dt) * 1 + 0; flame.material.uniforms.uK = flameK; flameK.value = aura.value + burst * .9;
      u.uGlow.value = hero.dead ? .35 : 1 + burst * .5 + Math.sin(t * 3) * .04;
      holder.position.y = an.out[4]; holder.visible = aura.value > .01; shell.visible = holder.visible;
      ring.position.y = .07; normalAt(group.position.x, group.position.z, n); n.applyQuaternion(qy.setFromAxisAngle(Y, -yaw)); ring.quaternion.setFromUnitVectors(Z, n);
      group.updateMatrixWorld(true); cape.update(dt, rig.b.chest, group, .8 + U.uWind.value * .8);
      cape.mesh.material.userData.u.uFlash.value = u.uFlash.value;
    },
  };
  const flameK = { value: .8 };
  return hero;
}

// ---------- villagers ----------
const bakedNPC = {
  rowan() {
    const W = 0xe9e6de, CL = 0x2f6b62, GOLD = 0xe7b64c;
    const b = humanoid({ hair: W, iris: 0x3f8f6a, top: 0x3a5f5a, topDark: 0x27443f, pants: 0x4b3b32, belt: 0x5b3522, trim: GOLD, sleeve: 0x3f7a70, glove: 0x3f7a70, hand: SKIN, boots: 0x5a3b28 });
    b.add('hips', lathe([[.33, -.42], [.345, -.4], [.3, -.25], [.24, -.05], [.21, .12]], 22), CL, { s: [1, 1, .92], grad: [0x1f4a46, 0, -.4] });
    b.add('hips', torus(.335, .02, 6, 26), GOLD, { p: [0, -.4, 0], s: [1, 1, .92] });
    b.add('chest', lathe([[.33, -.16], [.33, -.1], [.3, .06], [.25, .18], [.14, .29], [.1, .31]], 22), CL, { s: [1.02, 1, .9], grad: [0x3f8578, 0, .25] });
    b.add('chest', torus(.33, .02, 6, 26), GOLD, { p: [0, -.15, 0], s: [1.02, 1, .9] });
    b.add('chest', torus(.16, .06, 8, 20), 0x24524c, { p: [0, .27, -.02], s: [1.15, 1, 1.05] });
    b.add('chest', sph(.045, 10, 8), 0xffffff, { p: [0, .2, .215], emit: .9, col: c => c.set(0x67e8d2) });
    b.add('head', sph(.37, 20, 14), W, { p: [0, .37, -.05], s: [1.03, .95, .95] });
    for (const x of [-1, 1]) {
      tuft(b, [[x * .05, .7, .16], [x * .24, .6, .28], [x * .37, .4, .16]], .09, W); tuft(b, [[x * .3, .3, -.15], [x * .35, .05, -.2], [x * .3, -.1, -.24]], .1, W);
      tuft(b, [[x * .015, .22, .345], [x * .12, .2, .345], [x * .23, .13, .3]], .045, W);
      tuft(b, [[x * .2, .2, .24], [x * .17, .03, .3], [x * .05, -.14, .3]], .11, W);
    }
    tuft(b, [[0, .16, .27], [0, -.02, .34], [.02, -.24, .3]], .14, W, { grad: [0xcfd6d4, 0, -.2] });
    b.add('head', torus(.372, .022, 6, 26), GOLD, { p: [0, .52, -.02], r: [.12, 0, 0], s: [1, 1, .97], emit: .1 });
    // staff stands in the right hand
    b.add('swordR', taper([[0, -.62, 0], [.015, 0, 0], [-.01, .6, 0], [.02, .98, 0]], t => .03 + .012 * t, 12, 8), 0x6b4329);
    b.add('swordR', taper([[.02, .95, 0], [.13, 1.08, 0], [.12, 1.27, 0], [0, 1.34, 0], [-.09, 1.25, 0], [-.07, 1.15, 0]], t => .036 * (1 - t * .7), 14, 7), 0x6b4329);
    b.add('swordR', rock(.075, 4, .1, 0), 0x67e8d2, { p: [.02, 1.18, 0], s: [.85, 1.3, .85], flat: true, emit: 1.5 });
    return b.bake();
  },
  tilda() {
    const H = 0xd9702e, G = 0xe7b64c, PK = 0x9a6236;
    const b = humanoid({ hair: H, iris: 0x7a4fc0, top: 0xf0e4cc, topDark: 0xd9c39c, pants: 0x6a4a78, belt: 0x5b3522, trim: G, sleeve: 0xf0e4cc, glove: 0xf0e4cc, hand: SKIN, boots: 0x7d4a2c });
    b.add('hips', lathe([[.3, -.24], [.315, -.22], [.27, -.08], [.2, .12]], 22), 0x7e5a92, { s: [1, 1, .9], grad: [0x5c3f70, 0, -.24] });
    b.add('hips', lathe([[.0, -.2], [.13, -.19], [.16, -.05], [.12, .1]], 12), 0xf7efe0, { p: [0, 0, .15], s: [1, 1, .55] });
    b.add('chest', lathe([[.205, -.12], [.235, 0], [.24, .12], [.2, .2]], 20), 0x3f9a8a, { s: [1, 1, .86] });
    b.add('chest', torus(.14, .05, 8, 20), 0xe0574f, { p: [0, .245, .01], s: [1.1, 1, 1] });
    b.add('head', sph(.375, 20, 14), H, { p: [0, .37, -.045], s: [1.03, .95, .95] });
    b.add('head', sph(.4, 20, 10), 0xe0574f, { p: [0, .43, -.06], s: [1, .86, .98], col: (c, x, y, z) => { if (hashDot(x, y, z)) c.set(0xffe9c9); } });
    for (const x of [-.2, -.06, .1, .22]) tuft(b, [[x * .8, .62, .27], [x, .55, .35 - Math.abs(x) * .3], [x * 1.35, .44, .35 - Math.abs(x) * .4]], .075, H);
    for (const x of [-1, 1]) {
      tuft(b, [[x * .3, .42, .08], [x * .38, .26, .08], [x * .35, .08, .12]], .07, H);
      for (let i = 0; i < 4; i++) b.add('head', sph(.072 - i * .008, 10, 8), H, { p: [x * (.36 + i * .015), .06 - i * .1, .1 + i * .02] });
      b.add('head', torus(.05, .016, 6, 12), 0x3f9a8a, { p: [x * .41, -.32, .16] });
      b.add('head', cone(.06, .18, 4), 0xe0574f, { p: [x * .06, .7, -.33], r: [-1.2, 0, -x * .9], s: [1, 1, .5] });
      b.add('chest', taper([[x * .15, .22, -.12], [x * .17, .24, .06], [x * .16, .08, .19], [x * .19, -.06, .08]], () => .026, 10, 6), 0x5b3522);
    }
    // the backpack that is bigger than she is
    b.add('chest', sph(.4, 18, 14), PK, { p: [0, .16, -.46], s: [.95, 1.18, .72], grad: [0x6d4022, .1, -.3] });
    b.add('chest', sph(.41, 18, 10), 0xb87a45, { p: [0, .4, -.47], s: [.97, .62, .76] });
    b.add('chest', lathe([[0, -.52], [.09, -.52], [.105, -.45], [.105, .45], [.09, .52], [0, .52]], 14), 0x5fa8b8, { p: [0, .74, -.47], r: [0, 0, Math.PI / 2] });
    for (const x of [-1, 1]) { b.add('chest', torus(.108, .018, 6, 14), G, { p: [x * .28, .74, -.47], r: [0, 0, Math.PI / 2] }); b.add('chest', sph(.15, 12, 10), 0x86552f, { p: [x * .38, -.02, -.45], s: [.7, 1, 1] }); }
    b.add('chest', torus(.1, .03, 6, 14), 0x5b3522, { p: [0, .12, -.76], r: [Math.PI / 2, 0, 0] });
    b.add('chest', lathe([[0, -.1], [.06, -.09], [.075, 0], [.05, .09], [0, .1]], 10), 0xffc65a, { p: [.48, .3, -.4], emit: 1.4 });
    b.add('chest', taper([[.2, .72, -.4], [.42, .72, -.4], [.48, .42, -.4]], () => .013, 8, 5), 0x5b3522);
    return b.bake();
  },
};
const hashDot = (x, y, z) => Math.sin(x * 23) * Math.sin(y * 23) * Math.sin(z * 23) > .42;
const npcCache = {}, SCALE = { rowan: 1.06, bram: 1.16, pip: .7, orsel: 1.02 };
export function createNPC(kind) {
  const baked = npcCache[kind] ||= (bakedNPC[kind] || folk[kind])(), group = new THREE.Group(), mat = creatureMat({ rim: 0xffe2b0, rimK: .3, height: 1.7 }), rig = spawnRig(baked, mat, 2, 1);
  group.add(rig.top); rig.top.scale.setScalar(SCALE[kind] || 1);
  const an = new Animator(rig, {}), rowan = kind === 'rowan'; let t = Math.random() * 9, talk = false, tk = 0, home = null, look = 0, blink = 2, run = 0, ph = 0, cheer = 0, sit = 0;
  return {
    group, kind, height: 2.05 * (SCALE[kind] || 1), talk(b) { talk = b; }, cheer(d = 1.2) { cheer = d; }, sit(b) { sit = b ? 1 : 0; }, setHome(y) { home = y; },
    /** speed > 0 while walking: the caller moves and turns the group itself */
    update(dt, pp, speed = 0) {
      t += dt; tk = damp(tk, talk ? 1 : 0, 6, dt); if (home === null) home = group.rotation.y;
      let headYaw = 0;
      run = damp(run, clamp(speed / 2.5), 8, dt); if (run > .01) ph += dt * (3 + speed * 1.7); cheer -= dt;
      if (pp && speed < .1) {
        const dx = pp.x - group.position.x, dz = pp.z - group.position.z, d = Math.hypot(dx, dz), want = d < 7 ? Math.atan2(dx, dz) : home;
        const df = angleDelta(group.rotation.y, want); group.rotation.y += df * (1 - Math.exp(-3.2 * dt)); headYaw = clamp(df, -.8, .8);
      }
      look = damp(look, headYaw, 7, dt);
      const br = Math.sin(t * 1.9), sw = Math.sin(t * .8), g = Math.sin(t * 5.2), g2 = Math.sin(t * 3.7 + 1);
      an.reset(); an.pos('root', 0, br * .006, 0); an.rot('hips', 0, 0, sw * .03);
      an.rot('chest', br * .02 + (rowan ? .06 : -.04), sw * .05, -sw * .03); an.scl('chest', 1 + br * .008, 1 + br * .012, 1 + br * .016);
      an.rot('head', br * .02 + g * .06 * tk - (rowan ? .04 : 0), look + Math.sin(t * .37) * .15 * (1 - tk), sw * .05 + g2 * .06 * tk);
      if (rowan) { an.rot('armR', -.75 + br * .02, 0, -.42); an.rot('foreR', -.5); an.rot('swordR', 1.25 - br * .02, 0, .36); an.rot('armL', .05 - tk * (.7 + g2 * .2), 0, .22 + tk * .3); an.rot('foreL', -.35 - tk * (.9 + g * .35)); }
      else if (kind === 'maren') { an.rot('armR', -.7 + br * .02, 0, -.3); an.rot('foreR', -.6); an.rot('swordR', 1.3 - br * .02, 0, .25); an.rot('armL', .05 - tk * (.8 + g2 * .2), 0, .22 + tk * .3); an.rot('foreL', -.4 - tk * (.8 + g * .35)); }
      else if (kind === 'bram') { an.rot('armR', -.15 - tk * (.5 + g * .2), 0, -.38); an.rot('foreR', -.5 - tk * .6); an.rot('swordR', 1.9, 0, 0); an.rot('armL', .1 - tk * .4, 0, .5); an.rot('foreL', -1.7 + tk * .5 * g2); }
      else if (kind === 'pip') { const k = 1 - run; an.rot('armR', (-.2 - tk * (1.2 + g * .4)) * k + Math.sin(ph) * .9 * run, 0, -.3 - .2 * run); an.rot('foreR', -.5 - run * .6); an.rot('armL', (-.2 - tk * (1 + g2 * .4)) * k - Math.sin(ph) * .9 * run, 0, .3 + .2 * run); an.rot('foreL', -.5 - run * .6); an.pos('root', 0, Math.abs(g) * .04 * tk + Math.abs(Math.cos(ph)) * .06 * run, 0); }
      else if (kind === 'orsel') { an.rot('armR', -.5 - tk * (.7 + g * .25), 0, -.2); an.rot('foreR', -1.2 + tk * .4 * g2); an.rot('armL', -.45 - tk * .2, 0, .2); an.rot('foreL', -1.25); }
      else { an.rot('armR', -.1 - tk * (.8 + g * .25), 0, -.25 - tk * .3); an.rot('foreR', -1.35 - tk * .2 * g2); an.rot('armL', -.1 - tk * (.4 + g2 * .3), 0, .25); an.rot('foreL', -1.35 + tk * .3 * g); an.pos('root', 0, Math.abs(g) * .03 * tk, 0); }
      if (run > .01) { an.rot('chest', .16 * run, 0, 0); an.rot('head', -.12 * run, 0, 0); for (const [q, o] of [['R', 0], ['L', Math.PI]]) { const k = Math.sin(ph + o); an.rot('leg' + q, -k * .9 * run); an.rot('shin' + q, Math.max(0, Math.cos(ph + o)) * 1.1 * run); } }
      if (cheer > 0) { const k = Math.min(1, cheer * 4), j = Math.abs(Math.sin(t * 7)); an.pos('root', 0, j * .22 * k, 0); an.rot('armR', -2.4 * k, 0, -.3 * k); an.rot('armL', -2.4 * k, 0, .3 * k); }
      if (sit) { an.pos('root', 0, -.24, 0); an.rot('legR', -1.5, 0, -.12); an.rot('legL', -1.5, 0, .12); an.rot('shinR', 1.1); an.rot('shinL', 1.1); an.rot('chest', .2); }
      an.rot('legR', -.03, 0, -.05); an.rot('legL', .03, 0, .05);
      blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3; if (blink < .13) an.scl('eyes', 1, .12, 1);
      an.update(dt);
    },
    dispose() { group.removeFromParent(); mat.dispose(); rig.skeleton.dispose(); },
  };
}
