// The three guardians of the castle's towers. The kinds keep their old names (saves and quests know them): warden = the cat on her book, mirrored = the man of shadows, keeper = the woman with the moon glaive.
import * as THREE from 'three';
import { clamp, damp } from '../shared.js';
import { crescent, crescentLine } from '../regions/carve.js';
import { RigBuilder, sph, lathe, cone, torus, taper, limb, hash3, part, creatureMat, compile, Animator, spawnRig } from './rig.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, T = PI * 2, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const C2 = new THREE.Color(), blend = (c, hex, k) => c.lerp(C2.set(hex), clamp(k)), SIDES = [['R', -1], ['L', 1]];
const act = (dur, ...keys) => { const end = {}; for (const k of keys) for (const n in k[2]) end[n] = n.endsWith('.s') ? [1, 1, 1] : [0, 0, 0]; return { dur, keys: [...keys, [1, 'io', end]] }; }, stay = (dur, ...keys) => ({ dur, hold: true, keys });
const scaled = (q, k) => { q.geo.scale(k, k, k); for (const d of q.defs) { d.l = d.l.map(v => v * k); d.w = d.w.map(v => v * k); } return q; };
const grid = (nu, nv, f) => { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); if (i < nu && j < nv) { const c = i * (nv + 1) + j; ix.push(c, c + 1, c + nv + 1, c + 1, c + nv + 2, c + nv + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const lock = (pts, r, seg = 10, rad = 7) => taper(pts, t => r * (t < .2 ? .5 + t * 2.5 : Math.pow(1 - (t - .2) / .8, .7)) + .002, seg, rad);
/** cloth and hair: one piece over a row of bones that hang below each other, L apart. Points are written from the first bone */
function chain(b, names, L, geo, color, o = {}) {
  const g = part(geo, color, o), P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), id = names.map(x => b.idx[x]);
  for (let v = 0; v < n; v++) { const k = clamp(-P.getY(v) / L - .35, 0, names.length - 1), i = Math.min(names.length - 2, Math.floor(k)), f = names.length > 1 ? ss(0, 1, k - i) : 0; si[v * 4] = id[Math.max(0, i)]; si[v * 4 + 1] = id[Math.max(0, i) + 1] ?? 0; sw[v * 4] = 1 - f; sw[v * 4 + 1] = f; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.translate(...b.defs[id[0]].w); b.geos.push(g);
}
const row = (b, name, n, parent, x, y, z, L) => { const l = []; for (let i = 0; i < n; i++) { b.bone(name + i, i ? name + (i - 1) : parent, i ? 0 : x, i ? -L : y, i ? 0 : z); l.push(name + i); } return l; };
/** where the body has been going lately, so that hair and cloth can trail behind: v ahead, u to the side, w turning */
function drift(an, t) {
  const g = an.rig.top.parent, q = an.drift ||= { x: 0, z: 0, y: 0, t, v: 0, u: 0, w: 0 }; if (!g) return q; const dt = clamp(t - q.t, .001, .1), a = g.rotation.y, dx = clamp(g.position.x - q.x, -.6, .6) / dt, dz = clamp(g.position.z - q.z, -.6, .6) / dt, dw = Math.atan2(S(a - q.y), C(a - q.y)) / dt;
  q.x = g.position.x; q.z = g.position.z; q.y = a; q.t = t; q.v = damp(q.v, clamp(dx * S(a) + dz * C(a), -14, 14), 6, dt); q.u = damp(q.u, clamp(dx * C(a) - dz * S(a), -14, 14), 6, dt); q.w = damp(q.w, clamp(dw, -8, 8), 5, dt); return q;
}
const trail = (an, name, n, t, d, { free = 1, rest = 0, seed = 0 } = {}) => { for (let i = 0; i < n; i++) { const k = free * (i ? .55 : 1); an.rot(name + i, (i ? 0 : rest) + clamp(d.v * .05, -.5, .75) * k + S(t * 1.7 - i * .8 + seed) * (.035 + i * .012) * free, 0, clamp(-d.u * .05 - d.w * .07, -.6, .6) * k + S(t * 1.25 - i * .9 + seed * 2) * (.04 + i * .015) * free); } };
/** bones of a tall slender person, 1.8 high; right hand is -X */
function person({ sh, hip = .085 }) {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('hips', 'root', 0, .95, 0).bone('chest', 'hips', 0, .14, 0).bone('head', 'chest', 0, .43, .01);
  for (const [s, x] of SIDES) b.bone('arm' + s, 'chest', x * sh, .325, 0).bone('fore' + s, 'arm' + s, 0, -.27, 0).bone('hand' + s, 'fore' + s, 0, -.26, 0).bone('leg' + s, 'hips', x * hip, -.05, 0).bone('shin' + s, 'leg' + s, 0, -.43, 0).bone('foot' + s, 'shin' + s, 0, -.42, 0);
  return b;
}
const shell = (r, a = 0, d = PI) => new THREE.SphereGeometry(r, 20, 10, a, T, 0, d);

// ---------- Ilvane, the last hour ----------
function bakeIlvane() {
  const b = person({ sh: .185 }), SKIN = 0xa8745a, IVORY = 0xb9b2a4, SHADE = 0x5f6480, INK = 0x242c4c, DARK = 0x171b30, BRASS = 0x8a6f48, HAIR = 0xb4bcd4, HAIRD = 0x6876a4, COLD = 0xbfdcff;
  const iv = (y0, y1) => ({ grad: [SHADE, y1, y0] }), strands = (c, x, y, z) => blend(c, HAIRD, .5 + .5 * S(Math.atan2(x, z) * 17 + y * 6) - .25);
  // body: dark cloth below, ivory plates over it
  b.add('hips', lathe([[0, -.14], [.09, -.12], [.138, -.03], [.128, .05], [.098, .15]], 20), DARK, { s: [1, 1, .8] });
  b.add('chest', lathe([[.098, -.04], [.09, .02], [.1, .1], [.125, .19], [.134, .25], [.125, .32], [.066, .375], [.046, .44], [0, .45]], 22), DARK, { s: [1, 1, .72] });
  // breastplate: one smooth shell with a ridge down the middle, cut out at the neck
  b.add('chest', grid(36, 18, (u, v) => { const a = (u - .5) * T, f = Math.max(0, C(a)), y = lerp(-.01, .318 - .055 * Math.pow(f, 6), v), r = v < .55 ? lerp(.096, .14, ss(0, .55, v)) : lerp(.14, .13, ss(.55, 1, v)), bust = .03 * Math.exp(-(((Math.abs(a) - .5) / .4) ** 2)) * Math.exp(-(((y - .205) / .062) ** 2)), ridge = .007 * Math.exp(-((a / .09) ** 2)) * (1 - v); return [S(a) * (r + bust) * 1.03, y, C(a) * (r + bust + ridge) * .81]; }), IVORY, { col: (c, x, y, z) => { blend(c, SHADE, ss(.12, 0, y) * .9); if (y > .245 && z > .1) blend(c, BRASS, .5); } });
  b.add('chest', lathe([[.052, .36], [.062, .4], [.054, .45]], 16), DARK, { s: [1, 1, .9] }); b.add('chest', torus(.062, .008, 5, 18), BRASS, { p: [0, .4, 0], s: [1, 1, .9] });
  for (const y of [.04, -.01]) b.add('chest', torus(.106, .012, 5, 22), BRASS, { p: [0, y, 0], s: [1, 1, .82] });
  b.add('hips', torus(.12, .017, 7, 22), INK, { p: [0, .07, 0], s: [1.03, 1.5, .84] });
  b.add('hips', new THREE.CylinderGeometry(.055, .055, .02, 20).rotateX(PI / 2), BRASS, { p: [0, .055, .118] }); for (const [r, l] of [[.4, .036], [2.6, .026]]) b.add('hips', new THREE.BoxGeometry(.007, l, .006).translate(0, l / 2, 0), DARK, { p: [0, .055, .131], r: [0, 0, r] });
  for (const [s, x] of SIDES) {
    b.add('arm' + s, limb(.52, .048, .037, .027), DARK, { to: ['fore' + s, -.2, -.34] });
    b.add('fore' + s, lathe([[.03, -.25], [.042, -.2], [.05, -.1], [.056, -.02], [.047, .0]], 14), IVORY, iv(-.05, -.25)); b.add('fore' + s, cone(.03, .13, 4), IVORY, { p: [0, -.03, -.045], r: [-.75, .78, 0], ...iv(.05, -.05) });
    b.add('hand' + s, sph(.037, 12, 9), DARK, { p: [0, -.035, .008], s: [.72, 1.25, 1] });
    b.add('leg' + s, limb(.85, .084, .056, .034, 14), DARK, { to: ['shin' + s, -.34, -.52] });
    b.add('shin' + s, lathe([[.036, -.41], [.042, -.34], [.064, -.17], [.06, -.03], [.066, .03]], 16), IVORY, iv(-.05, -.4)); b.add('shin' + s, cone(.045, .09, 4), IVORY, { p: [0, -.02, .035], r: [-.12, .785, 0], s: [1, 1, .6], ...iv(.12, -.02) });
    b.add('foot' + s, sph(.05, 12, 8), IVORY, { p: [0, -.012, .062], s: [.78, .62, 2.05], ...iv(.02, -.03) }); b.add('foot' + s, cone(.02, .06, 6), IVORY, { p: [0, .0, -.035], r: [PI, 0, 0] });
  }
  // one great shoulder on her left, like the lid of a clock case; a small one on the right
  for (const [i, r] of [[0, .118], [1, .1], [2, .082]]) { b.add('armL', shell(r, 0, 1.35), IVORY, { p: [.028 + i * .022, .005 - i * .055, 0], r: [0, 0, -.62], s: [1, .82, 1.08], ...iv(.12, -.02) }); b.add('armL', torus(r * .985, .006, 5, 24), BRASS, { p: [.028 + i * .022 + .012, .023 - i * .055, 0], r: [0, 0, -.62], s: [1, 1, 1.08] }); }
  b.add('armL', cone(.03, .19, 4), IVORY, { p: [.09, .07, 0], r: [0, 0, -.95], s: [1, 1, 2.1], ...iv(.2, .05) }); b.add('armR', shell(.075, 0, 1.4), IVORY, { p: [-.014, -.004, 0], r: [0, 0, .5], ...iv(.08, 0) });
  // the split coat
  const cloth = (name, a0, a1, r1, len, hang) => { const l = row(b, name, 3, 'hips', 0, .06, 0, len / 3), jag = u => 1 + hang * (Math.abs(u * 2 - 1) - .5) ; chain(b, l, len / 3, grid(10, 12, (u, v) => { const a = lerp(a0, a1, u), q = v * jag(u), r = lerp(.118, r1, Math.pow(q, .8)) + S(u * 14) * .012 * v; return [S(a) * r, -q * len, C(a) * r * .86]; }), INK, { col: (c, x, y, z, nx, ny, nz, i) => { const u = Math.floor(i / 13) / 10, v = i % 13 / 12; blend(c, 0x3f4c7e, .55 * (1 - v)); if (v > .93 || u < .05 || u > .95) blend(c, SHADE, .75); } }); };
  cloth('cf', -.36, .36, .3, .72, -.34); cloth('cr', -1.95, -.72, .36, .8, .24); cloth('cl', .72, 1.95, .36, .8, .24); cloth('cb', 2.1, 4.18, .46, .98, -.22);
  for (const x of [-1, 1]) { b.add('hips', grid(6, 5, (u, v) => { const a = x * lerp(.75, 1.95, u), r = .14 + v * .035; return [S(a) * r, .045 - v * (.17 + .06 * S(u * PI)), C(a) * r * .86]; }), IVORY, iv(.02, -.17)); }
  // head
  const face = sph(1, 26, 20), P = face.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y < .1 ? 1 - .46 * Math.pow((.1 - y) / 1.1, 1.5) : 1; P.setXYZ(i, P.getX(i) * k, y, P.getZ(i) * (y < .1 ? lerp(1, .82, (.1 - y) / 1.1) : 1)); } face.computeVertexNormals();
  b.add('head', face, SKIN, { p: [0, .135, .012], s: [.11, .142, .116], grad: [0x7d5240, .06, -.01] });
  for (const x of [-1, 1]) {
    b.add('head', sph(.028, 12, 8), 0x12131f, { p: [x * .044, .132, .108], s: [1.05, .55, .4], r: [0, x * .42, x * .2] }); b.add('head', sph(.0145, 12, 8), 0x7fa8e6, { p: [x * .044, .13, .117], s: [.95, .95, .4], r: [0, x * .42, x * .2], emit: .3 });
    b.add('head', taper([[x * .018, .158, .126], [x * .05, .175, .117], [x * .083, .172, .094]], t => .0062 * (1 - .6 * t), 6, 5), HAIRD);
  }
  b.add('head', taper([[0, .13, .122], [0, .105, .131], [0, .09, .127]], t => .006 + t * .004, 6, 6), SKIN); b.add('head', taper([[-.022, .056, .108], [0, .058, .114], [.022, .056, .108]], t => .0058, 5, 5), 0x5e2c34);
  // hair: smooth crown, a parting, long locks at the temples, and one heavy tail to her knees
  b.add('head', sph(.126, 24, 18), HAIR, { p: [0, .163, -.022], s: [1.02, 1.04, 1.02], col: strands });
  for (const [x, l, r] of [[-1, .13, .026], [1, .17, .03]]) b.add('head', lock([[x * -.015, .285, .055], [x * .05, .262, .108], [x * .1, .19, .092], [x * .112, .19 - l, .062]], r), HAIR, { col: strands });
  b.add('head', lock([[.02, .286, .05], [-.03, .262, .118], [-.062, .205, .122], [-.07, .165, .112]], .026), HAIR, { col: strands });
  for (const [n, x] of [['hr', -1], ['hl', 1]]) { const l = row(b, n, 3, 'head', x * .102, .17, .045, .15); for (const [dx, dz, r, e] of [[0, 0, .02, .5], [x * .016, -.03, .017, .38]]) chain(b, l, .15, lock([[dx, .05, dz], [dx + x * .018, -.12, dz + .012], [dx - x * .01, -.28, dz], [dx + x * .02, -e, dz + .01]], r, 12), HAIR, { col: strands }); }
  b.add('head', sph(.062, 14, 10), HAIR, { p: [0, .235, -.125], s: [1, 1, .9], col: strands }); b.add('head', torus(.045, .014, 6, 18), BRASS, { p: [0, .245, -.168], r: [-1.05, 0, 0] });
  const tail = row(b, 'ht', 6, 'head', 0, .235, -.165, .2); for (const [dx, dz, r, e, q] of [[0, 0, .066, 1.24, 0], [-.045, .01, .042, 1.02, 1], [.045, .012, .042, 1.1, 2], [-.02, -.045, .042, .92, 3], [.025, -.04, .038, 1.16, 4]]) chain(b, tail, .2, lock([[dx * .3, .02, 0], [dx * .8, -.03, -.09 + dz], [dx * 1.4 + S(q) * .02, -e * .3, -.12 + dz], [dx * 1.7 - S(q * 2) * .03, -e * .62, -.1 + dz], [dx + S(q * 3) * .05, -e, -.06 + dz]], r, 18, 8), HAIR, { col: (c, x, y, z, nx, ny, nz) => { blend(c, HAIRD, .5 + .5 * S(Math.atan2(nx, nz) * 5 + y * 9 + q) - .35); blend(c, 0x9fb6ff, ss(-.7, -1.2, y) * .4); } });
  for (const [r, l] of [[-.72, .34], [1.02, .25]]) b.add('head', taper([[0, -.05, 0], [0, l * .8, 0], [0, l, 0]], t => .0105 * (t > .78 ? (1 - t) * 6 + .1 : .75) , 14, 5), BRASS, { p: [0, .255, -.13], r: [-.18, 0, r], emit: .12 }); // two hands of a clock hold it up
  // the glaive: a pole and a great new moon
  b.bone('blade', 'handR', 0, -.04, .01); b.add('blade', new THREE.CylinderGeometry(.013, .015, 1.72, 8), 0x3a3550, { p: [0, -.02, 0] }); for (const y of [-.86, .1, -.12, .62, .82]) b.add('blade', torus(.018, .008, 5, 12), BRASS, { p: [0, y, 0] }); b.add('blade', cone(.02, .16, 5), IVORY, { p: [0, -.87, 0], r: [PI, 0, 0] });
  const A = 2.55, OP = 1.95, at = { p: [.09, 1.12, 0] }; b.add('blade', crescent(.5, .24, .05, A, OP, 44, 8), 0xaab6d2, { ...at, col: (c, x, y) => { const q = Math.hypot(x - .09, y - 1.12); blend(c, 0x4a5274, ss(.44, .3, q)); } }); b.add('blade', crescentLine(.502, .24, A, OP, .011, .0, false, 44), COLD, { ...at, emit: 1.7 }); b.add('blade', crescentLine(.5, .24, A, OP * .93, .006, .012, true, 40), BRASS, at); b.add('blade', sph(.032, 12, 8), COLD, { p: [0, .72, 0], emit: 1.1 });
  return scaled(b.bake(), 1.86);
}
const ilvaneBase = (an, t, run, ph) => {
  const br = S(t * 1.5), i = 1 - run, s = S(ph), c = C(ph), d = drift(an, t);
  an.pos('root', 0, Math.abs(c) * .05 * run + br * .006 * i, 0); an.rot('hips', .02 * i + .18 * run, .3 * i + s * .12 * run, -.1 * i); an.rot('chest', -.07 + br * .018 + .12 * run, -.28 * i - s * .2 * run, .13 * i); an.rot('head', .02 - .22 * run + br * .012, -.06 * i + S(t * .6) * .08 * i, -.03 * i); an.scl('chest', 1 + br * .008, 1, 1 + br * .02);
  an.rot('legR', (.05) * i - s * .8 * run, 0, .02 * i); an.rot('shinR', .06 * i + Math.max(0, c) * 1.1 * run + .15 * run); an.rot('legL', -.34 * i + s * .8 * run, .3 * i, .22 * i); an.rot('shinL', .4 * i + Math.max(0, -c) * 1.1 * run + .15 * run); an.rot('footR', .02 * i + .2 * run); an.rot('footL', .05 * i + .2 * run);
  an.rot('armR', -.42 + .1 * run, 0, -.42 - br * .015); an.rot('foreR', -.72 - .25 * run); an.rot('handR', 0, 0, .1); an.rot('blade', 1.12 + .35 * run, .35, .34 - .5 * run); an.rot('armL', .12 + s * .35 * run + .25 * run, 0, .3 + br * .02 + .15 * run); an.rot('foreL', -.38 - .3 * run);
  trail(an, 'ht', 6, t, d, { rest: .1 }); trail(an, 'hr', 3, t, d, { free: .55, seed: 1 }); trail(an, 'hl', 3, t, d, { free: .55, seed: 2 });
  trail(an, 'cf', 3, t, d, { free: .3, rest: -.05 - Math.abs(s) * .42 * run, seed: 3 }); trail(an, 'cr', 3, t, d, { free: .55, seed: 4 }); trail(an, 'cl', 3, t, d, { free: .55, seed: 5 }); trail(an, 'cb', 3, t, d, { free: .75, rest: .06, seed: 6 });
};
const KNEEL = { 'root.p': [0, -.62, 0], hips: [.12, 0, 0], legR: [-1.5, 0, -.12], shinR: [1.55, 0, 0], legL: [.1, 0, .1], shinL: [1.62, 0, 0], footL: [.6, 0, 0], footR: [0, 0, 0] };
const DRAW = { chest: [-.06, -.95, .05], hips: [.05, -.45, 0], head: [.02, .95, 0], armR: [-.35, -.55, -1.5], foreR: [-.35, 0, 0], blade: [2.75, .2, 0], armL: [-1.05, 0, .35], foreL: [-.5, 0, 0], legR: [.35, 0, -.2], shinR: [.35, 0, 0], legL: [-.55, 0, .12], shinL: [.6, 0, 0], 'root.p': [0, -.13, -.12] };
const SWEEP = { chest: [.16, 1.05, -.04], hips: [.08, .5, 0], head: [0, -.75, 0], armR: [-.3, 1.0, -1.45], foreR: [-.08, 0, 0], blade: [3.05, 1.2, 0], armL: [.7, 0, .75], foreL: [-.3, 0, 0], legR: [-.1, 0, -.25], shinR: [.5, 0, 0], legL: [-.8, 0, .1], shinL: [.75, 0, 0], 'root.p': [0, -.2, .3] };
const ilvaneActs = {
  spawn: act(2, [0, 'l', { 'root.p': [0, 5.5, 0], legR: [-.5, 0, 0], shinR: [1, 0, 0], legL: [.2, 0, 0], shinL: [.4, 0, 0], armL: [0, 0, 1.4], armR: [-.2, 0, -1.7], blade: [2.2, 0, 0] }], [.42, 'i', { 'root.p': [0, 0, 0] }], [.5, 'o', { ...KNEEL, armL: [-.3, 0, .9], armR: [-.6, 0, -.7], blade: [1.1, .3, .7] }], [.72, 'io', { ...KNEEL }]),
  windup: stay(1.2, [.55, 'o', DRAW], [1, 'io', { ...DRAW, chest: [-.08, -1.12, .06], 'root.p': [0, -.17, -.16] }]),
  slash1: act(.55, [.02, 'l', DRAW], [.32, 'o', SWEEP], [.62, 'io', { ...SWEEP, chest: [.18, 1.2, -.05] }]),
  slash2: act(.55, [.02, 'l', SWEEP], [.32, 'o', { ...DRAW, chest: [.05, -1.1, 0], 'root.p': [0, -.16, .34] }], [.62, 'io', { ...DRAW, chest: [.05, -1.2, 0], 'root.p': [0, -.16, .34] }]),
  cast: act(2, [.18, 'o', { armR: [-2.6, 0, -.5], foreR: [-.25, 0, 0], blade: [2.95, .3, -.4], armL: [-.9, 0, 1.15], foreL: [-.35, 0, 0], chest: [-.16, .1, 0], head: [-.12, 0, 0], legR: [.15, 0, -.1], shinR: [.05, 0, 0], legL: [-.15, 0, .1], shinL: [.1, 0, 0], 'root.p': [0, .28, 0] }], [.5, 'io', { armL: [-1.3, 0, .75], 'root.p': [0, .36, 0], armR: [-2.75, 0, -.42] }], [.86, 'io', { armR: [-2.6, 0, -.5], armL: [-.9, 0, 1.15], 'root.p': [0, .28, 0] }]),
  leap: stay(.8, [.2, 'o', { armR: [-2.7, 0, -.35], foreR: [-.7, 0, 0], blade: [2.4, 0, 0], armL: [-2.2, 0, .3], foreL: [-.8, 0, 0], chest: [-.3, 0, 0], legR: [.5, 0, 0], shinR: [1.2, 0, 0], legL: [-.9, 0, 0], shinL: [1.3, 0, 0] }], [.8, 'io', { chest: [-.42, 0, 0], armR: [-3.0, 0, -.3] }], [1, 'i', { chest: [.5, 0, 0], armR: [-1.1, 0, -.2], blade: [2.9, 0, 0], legL: [-1.1, 0, 0] }]),
  attack: act(.7, [.12, 'o', { ...KNEEL, chest: [.62, 0, 0], head: [-.4, 0, 0], armR: [-.95, 0, -.15], foreR: [-.1, 0, 0], blade: [2.75, 0, 0], armL: [.5, 0, .9] }], [.55, 'io', { ...KNEEL, chest: [.55, 0, 0], armR: [-.95, 0, -.15] }]),
  roar: act(1.8, [.22, 'o', { 'root.p': [0, -.12, 0], chest: [.3, 0, 0], head: [.2, 0, 0], armR: [-.3, 0, -.4], armL: [-.5, 0, .3], blade: [1, .3, .3] }], [.45, 'o', { 'root.p': [0, .3, 0], chest: [-.3, 0, 0], head: [-.3, 0, 0], armR: [-2.9, 0, -.55], blade: [3.0, .3, 0], armL: [-.2, 0, 1.7], foreL: [-.2, 0, 0] }], [.8, 'io', { 'root.p': [0, .34, 0], chest: [-.34, 0, 0], armR: [-2.95, 0, -.6] }]),
  open: act(4.6, [.05, 'o', { ...KNEEL, chest: [.4, .1, 0], head: [.42, 0, .1], armR: [-.95, 0, -.25], foreR: [-.55, 0, 0], blade: [1.05, .3, .25], armL: [.05, 0, .22], foreL: [-.9, 0, 0] }], [.5, 'io', { chest: [.48, .06, 0], head: [.5, 0, .1] }], [.9, 'io', { ...KNEEL, chest: [.4, .1, 0], head: [.42, 0, .1], armR: [-.95, 0, -.25], blade: [1.05, .3, .25] }]),
  hit: act(.3, [.3, 'o', { chest: [-.2, .2, 0], head: [-.2, 0, 0] }]),
  die: stay(1.6, [.3, 'o', { ...KNEEL, chest: [.35, 0, 0], head: [.35, 0, 0], armR: [-.95, 0, -.25], blade: [1.1, .3, .25] }], [1, 'io', { chest: [.2, 0, 0], head: [-.3, 0, 0], armL: [-.6, 0, .5] }]),
};

// ---------- Kess, the quiet knife ----------
function bakeKess() {
  const b = person({ sh: .2, hip: .095 }), CLOTH = 0x2b2c3c, DEEP = 0x14151f, PLATE = 0x4d4a58, EDGE = 0x8d8796, ASH = 0x9c9080, ASHD = 0x4f4a48, BONE = 0x85796a, EYE = 0xffa850, STEEL = 0x8b94a8, fold = (c, x, y, z) => c.multiplyScalar(.86 + .22 * S(y * 60 + Math.atan2(x, z) * 3));
  b.add('hips', lathe([[0, -.15], [.1, -.13], [.142, -.03], [.135, .06], [.118, .15]], 18), CLOTH, { s: [1, 1, .82] });
  b.add('chest', lathe([[.118, -.04], [.122, .04], [.15, .14], [.172, .24], [.15, .33], [.08, .385], [.06, .45], [0, .46]], 22), CLOTH, { s: [1.04, 1, .74], col: fold });
  for (const x of [-1, 1]) b.add('chest', taper([[x * .13, .345, .04], [x * .04, .24, .128], [-x * .07, .08, .112], [-x * .115, -.03, .05]], t => .036, 12, 8), x > 0 ? 0x3a3b50 : 0x323347, { s: [1, 1, 1] });
  for (let i = 0; i < 4; i++) b.add('chest', grid(8, 2, (u, v) => { const a = lerp(-.62, .62, u) + PI, r = .165 - i * .008; return [S(a) * r, .33 - i * .075 - v * .085, C(a) * r * (.82 + v * .06)]; }), PLATE, { col: (c, x, y, z, nx, ny, nz, k) => { if (k % 3 === 2) blend(c, EDGE, .7); } });
  b.add('hips', torus(.138, .03, 7, 22), DEEP, { p: [0, .075, 0], s: [1.02, 1.25, .86] }); b.add('hips', torus(.142, .009, 5, 22), ASHD, { p: [0, .075, 0], s: [1.02, 1, .88] }); b.add('hips', sph(.03, 8, 6), ASHD, { p: [.1, .07, .085], s: [1, 1, .7] });
  for (const [s, x] of SIDES) {
    b.add('arm' + s, limb(.52, .066, .05, .036), CLOTH, { to: ['fore' + s, -.2, -.34], col: fold });
    for (let i = 0; i < 3; i++) b.add('arm' + s, shell(.098 - i * .008, 0, 1.25), PLATE, { p: [x * (.022 + i * .02), .02 - i * .062, 0], r: [0, 0, -x * .75], s: [1, .72, 1.12], col: (c, X, Y, Z, nx, ny) => blend(c, EDGE, ny < .35 ? .55 : 0) });
    b.add('fore' + s, lathe([[.036, -.25], [.048, -.19], [.058, -.09], [.06, -.02], [.045, .01]], 14), PLATE, { col: (c, X, y) => { if (S(y * 75) > .55) blend(c, DEEP, .6); } });
    b.add('hand' + s, sph(.042, 12, 9), DEEP, { p: [0, -.035, .01], s: [.8, 1.1, 1.05] });
    // one long hooked blade along the outside of each forearm, from behind the elbow to past the fist
    const pts = [[x * .075, .3, -.13], [x * .085, .12, -.045], [x * .088, -.1, .0], [x * .086, -.32, .025], [x * .075, -.56, .1]], bl = t => .034 * Math.pow(S(PI * clamp(t * .96 + .03)), .7); const g = taper(pts, bl, 22, 6); b.add('fore' + s, g, STEEL, { emit: .05, col: (c, X, y, z, nx, ny, nz) => blend(c, 0x5a6078, nz < 0 ? .7 : 0) });
    b.add('fore' + s, new THREE.BoxGeometry(.035, .13, .05), DEEP, { p: [x * .066, -.1, .005] });
    // wide trousers gathered under the knee, wrapped shins, split shoes
    b.add('leg' + s, lathe([[.07, -.5], [.1, -.44], [.122, -.3], [.112, -.12], [.098, .02], [0, .06]], 18), CLOTH, { to: ['shin' + s, -.36, -.5], col: (c, X, y, z) => c.multiplyScalar(.84 + .26 * S(Math.atan2(X, z) * 7)) });
    b.add('shin' + s, lathe([[.036, -.41], [.044, -.33], [.062, -.17], [.066, -.05], [.05, .0]], 14), 0x45434f, { col: (c, X, y, z) => { if (S(y * 90 + Math.atan2(X, z)) > .3) blend(c, DEEP, .45); } });
    b.add('shin' + s, shell(.066, 0, 1.3), PLATE, { p: [0, -.01, .03], r: [1.35, 0, 0], s: [.95, .8, 1.35], col: (c, X, Y, Z, nx, ny, nz) => blend(c, EDGE, nz < .5 ? .5 : 0) });
    b.add('foot' + s, sph(.052, 12, 8), DEEP, { p: [0, -.012, .055], s: [.85, .62, 1.95] });
  }
  // short torn skirts of cloth
  const flap = (n, a0, a1, len) => chain(b, row(b, n, 2, 'hips', 0, .06, 0, len / 2), len / 2, grid(10, 8, (u, v) => { const a = lerp(a0, a1, u), k = v * (1 - (v > .9 ? hash3(Math.round(u * 10), a0, 3) * .3 : 0)), r = .14 + k * .13; return [S(a) * r, -k * len, C(a) * r * .86]; }), 0x353648, { col: (c, X, y) => blend(c, DEEP, -y / len * .6) }); flap('ff', -.42, .42, .46); flap('fb', 2.3, 3.98, .6);
  // hood, mask, two narrow eyes
  b.add('head', grid(26, 16, (u, v) => { const a = (u - .5) * T, th = v * 2.35, front = Math.max(0, C(a)), sy = C(th), sr = S(th), r = .152 + .03 * front * sr; let z = C(a) * sr * r * 1.1 - .012, y = .16 + sy * .165; const back = Math.max(0, -C(a)); z -= back * ss(.5, 1.6, th) * .05; y += front * front * ss(.25, .8, th) * (1 - ss(.8, 1.0, th)) * .02; if (front > .45 && th > .95) { const k = ss(.45, .75, front); y = lerp(y, .185 + (y - .1) * .05, k * ss(.95, 1.2, th)); z += k * .05; } return [S(a) * sr * r, y, z]; }), CLOTH, { col: (c, x, y, z) => { if (z > .12) blend(c, 0x45465e, .7); c.multiplyScalar(.9 + .16 * S(Math.atan2(x, z) * 9)); } });
  b.add('head', cone(.075, .2, 7), CLOTH, { p: [0, .235, -.115], r: [-1.95, 0, 0] });
  b.add('head', sph(.112, 18, 14), 0x08090f, { p: [0, .135, .02], s: [1, 1.12, 1.02] });
  const mk = grid(16, 8, (u, v) => { const a = lerp(-1.25, 1.25, u), k = 1 - v; return [S(a) * lerp(.112, .055, v * v), .108 - v * .115 + Math.abs(S(a)) * .02 * k - .022 * Math.exp(-((a / .5) ** 2)) * k * -1, .025 + C(a) * lerp(.122, .1, v) + (1 - Math.abs(a) / 1.25) * .016 * S(v * 2.6)]; }); b.add('head', mk, BONE, { grad: [ASHD, .05, -.01], col: (c, x, y, z) => { const q = Math.abs(x); if ((Math.abs(q - .022) < .006 || q < .004) && y < .09 && y > .02) blend(c, 0x1a1712, .85); } });
  for (const x of [-1, 1]) b.add('head', sph(.026, 14, 8), EYE, { p: [x * .042, .15, .124], s: [1.1, .2, .3], r: [0, x * .3, x * .36], emit: 1.5 });
  // the pale scarf: a thick wrap and two torn ends
  b.add('chest', torus(.112, .05, 9, 24), ASH, { p: [0, .4, .012], s: [1.12, .95, 1.02], r: [.16, 0, .06], col: (c, x, y, z) => blend(c, ASHD, .5 + .5 * S(Math.atan2(x, z) * 5 + y * 50) - .2) }); b.add('chest', torus(.12, .034, 8, 24), ASH, { p: [0, .345, .02], s: [1.14, 1, 1.02], r: [.26, 0, -.1], col: (c, x, y, z) => blend(c, ASHD, .5 + .5 * S(Math.atan2(x, z) * 4 + 1)) });
  for (const [n, x, len, w] of [['sa', .05, 1.15, .1], ['sb', -.05, .85, .08]]) chain(b, row(b, n, 5, 'chest', x, .41, -.105, len / 5), len / 5, grid(6, 20, (u, v) => { const k = v * (1 - (v > .94 ? hash3(Math.round(u * 6), len, 1) * .22 : 0)), q = w * (1 + k * .45); return [(u - .5) * q * 2 * (.6 + .4 * Math.min(1, v * 5)) , -k * len, -.02 - S((u - .5) * PI) * .02 + S(k * 9) * .02]; }), ASH, { col: (c, X, y) => { blend(c, ASHD, -y / len * .65); if (S(y * 40) > .93) blend(c, ASHD, .5); } });
  return scaled(b.bake(), 1.62);
}
const kessBase = (an, t, run, ph) => {
  const br = S(t * 2.1), i = 1 - run, s = S(ph), c = C(ph), d = drift(an, t);
  an.pos('root', 0, -.26 + br * .012 * i + Math.abs(c) * .05 * run, 0); an.rot('hips', .28 + .3 * run, -.35 * i, 0); an.rot('chest', .3 + br * .02 + .12 * run, .25 * i - s * .12 * run, 0); an.rot('head', -.46 - .34 * run, .1 * i + S(t * .7) * .1 * i, S(t * .5) * .05);
  an.rot('legR', -.95 * i - (.35 + s * .95) * run, 0, -.3 * i); an.rot('shinR', 1.2 * i + (.45 + Math.max(0, c) * 1.1) * run); an.rot('footR', -.3 * i); an.rot('legL', .1 * i - (.35 - s * .95) * run, .3 * i, .32 * i); an.rot('shinL', .75 * i + (.45 + Math.max(0, -c) * 1.1) * run); an.rot('footL', -.2 * i);
  an.rot('armR', (-.35 + br * .03) * i + 1.0 * run, 0, -.55 * i - .4 * run); an.rot('foreR', -1.35 * i - .25 * run, .2, 0); an.rot('armL', (-.6 + br * .03) * i + 1.0 * run, 0, .5 * i + .4 * run); an.rot('foreL', -1.15 * i - .25 * run, -.2, 0);
  trail(an, 'sa', 5, t * 1.25, d, { rest: .75, free: 1.1 }); trail(an, 'sb', 5, t * 1.25, d, { rest: .6, free: 1.1, seed: 2 }); an.rot('sa0', 0, 0, .95 * i); an.rot('sb0', 0, 0, .55 * i); an.rot('sa1', .1, 0, .25 * i);  trail(an, 'ff', 2, t, d, { free: .4, rest: -.5 - .1 * run, seed: 3 }); trail(an, 'fb', 2, t, d, { free: .5, rest: .1, seed: 4 });
};
const LOW = { 'root.p': [0, -.62, 0], hips: [.5, 0, 0], legR: [-1.75, 0, -.3], shinR: [1.9, 0, 0], legL: [-.35, 0, .3], shinL: [1.75, 0, 0] };
const kessActs = {
  spawn: act(2, [0, 'l', { 'root.p': [0, 6, 0], armR: [1, 0, -.7], armL: [1, 0, .7], foreR: [-.3, 0, 0], foreL: [-.3, 0, 0], sa0: [2.6, 0, .2], sb0: [2.6, 0, -.2] }], [.34, 'i', { 'root.p': [0, 0, 0] }], [.4, 'o', { ...LOW, chest: [.55, 0, 0], head: [.1, 0, 0], armR: [-.7, 0, -.8], armL: [.9, 0, .8] }], [.72, 'io', { ...LOW, chest: [.5, 0, 0], head: [-.7, 0, 0] }]),
  windup: stay(.9, [.5, 'o', { chest: [.15, -.9, 0], head: [-.35, .8, 0], armR: [.5, 0, -1.2], foreR: [-1.7, 0, 0], armL: [-1.4, .3, .1], foreL: [-.5, 0, 0], 'root.p': [0, -.36, -.12] }], [1, 'io', { chest: [.15, -1.1, 0], 'root.p': [0, -.4, -.16] }]),
  attack: act(.45, [.25, 'o', { chest: [.35, .8, 0], head: [-.4, -.6, 0], armR: [-1.5, .5, -.3], foreR: [-.1, 0, 0], armL: [.8, 0, .7], 'root.p': [0, -.36, .3] }], [.6, 'io', { chest: [.35, .9, 0], armR: [-1.4, .8, -.3], 'root.p': [0, -.36, .3] }]),
  attack2: act(.45, [.25, 'o', { chest: [.35, -.8, 0], head: [-.4, .6, 0], armL: [-1.5, -.5, .3], foreL: [-.1, 0, 0], armR: [.8, 0, -.7], 'root.p': [0, -.36, .3] }], [.6, 'io', { chest: [.35, -.9, 0], armL: [-1.4, -.8, .3], 'root.p': [0, -.36, .3] }]),
  cross: act(1.1, [.25, 'o', { chest: [.4, 0, 0], head: [-.2, 0, 0], armR: [-1.5, .75, -.1], foreR: [-1.1, 0, 0], armL: [-1.5, -.75, .1], foreL: [-1.1, 0, 0], 'root.p': [0, -.42, 0] }], [.85, 'io', { chest: [.45, 0, 0], armR: [-1.55, .8, -.1], armL: [-1.55, -.8, .1], 'root.p': [0, -.46, 0] }]),
  vanish: stay(.5, [.3, 'o', { ...LOW, chest: [.5, 0, 0], armR: [-.6, 0, -.3], armL: [-.6, 0, .3] }], [1, 'i', { 'root.s': [.25, .02, .25], 'root.p': [0, 0, 0] }]),
  appear: act(.4, [0, 'l', { 'root.s': [.3, .05, .3], 'root.p': [0, 0, 0] }], [.6, 'o', { 'root.s': [1, 1, 1], 'root.p': [0, -.1, 0], armR: [-2.6, 0, -.5], armL: [-2.6, 0, .5], chest: [-.1, 0, 0] }]),
  dash: act(.5, [.15, 'o', { hips: [.75, 0, 0], chest: [.35, 0, 0], head: [-.9, 0, 0], armR: [1.2, 0, -.5], armL: [1.2, 0, .5], foreR: [-.2, 0, 0], foreL: [-.2, 0, 0], legR: [-1.2, 0, 0], shinR: [1.2, 0, 0], legL: [.5, 0, 0], shinL: [.4, 0, 0] }], [.8, 'l', { hips: [.75, 0, 0] }]),
  roar: act(1.8, [.25, 'o', { ...LOW, chest: [.6, 0, 0], armR: [-1.2, .7, 0], armL: [-1.2, -.7, 0], foreR: [-1, 0, 0], foreL: [-1, 0, 0] }], [.42, 'o', { 'root.p': [0, 0, 0], hips: [0, 0, 0], chest: [-.2, 0, 0], head: [-.1, 0, 0], armR: [-.1, 0, -1.6], armL: [-.1, 0, 1.6], foreR: [-.3, 0, 0], foreL: [-.3, 0, 0], legR: [-.3, 0, -.3], shinR: [.3, 0, 0], legL: [0, 0, .3], shinL: [.2, 0, 0], sa0: [1.6, 0, .4], sb0: [1.5, 0, -.4] }], [.8, 'io', { chest: [-.24, 0, 0], sa0: [1.8, 0, .2], sb0: [1.7, 0, -.2] }]),
  open: act(3.6, [.06, 'o', { ...LOW, chest: [.55, .15, 0], head: [.25, 0, .1], armR: [-.95, 0, -.15], foreR: [-.35, 0, 0], armL: [-.3, 0, .1], foreL: [-1.6, 0, 0], sa0: [.1, 0, .2], sb0: [.1, 0, -.1] }], [.5, 'io', { chest: [.63, .15, 0], head: [.32, 0, .1] }], [.9, 'io', { ...LOW, chest: [.55, .15, 0], head: [.25, 0, .1], armR: [-.95, 0, -.15] }]),
  hit: act(.3, [.3, 'o', { chest: [0, .25, 0], head: [-.2, 0, 0] }]),
  die: stay(1.6, [.25, 'o', { ...LOW, chest: [.6, 0, 0], head: [.3, 0, 0], armR: [-.95, 0, -.15], armL: [-.3, 0, .1] }], [1, 'io', { chest: [.8, 0, 0], head: [.6, 0, 0] }]),
};

// ---------- Madam Vellum, the library cat ----------
function bakeVellum() {
  const b = new RigBuilder().bone('root', null, 0, 0, 0).bone('book', 'root', 0, 1.0, 0).bone('covR', 'book', 0, 0, 0).bone('covL', 'book', 0, 0, 0).bone('pgR', 'book', 0, .06, 0).bone('pgL', 'book', 0, .06, 0).bone('cat', 'book', 0, .27, -.1).bone('chest', 'cat', 0, .42, .02).bone('head', 'chest', 0, .52, .14);
  for (const [s, x] of SIDES) b.bone('ear' + s, 'head', x * .22, .33, -.02).bone('eye' + s, 'head', x * .152, .1, .335).bone('paw' + s, 'chest', x * .15, .02, .33).bone('toe' + s, 'paw' + s, 0, -.28, .02);
  const FUR = 0x564c58, DUSK = 0x2c2838, CREAM = 0xc9b797, INKY = 0x20263f, LEATHER = 0x5b3a30, BRASS = 0xa98a55, PAPER = 0xb8a784, PAPERD = 0x75684f, AMBER = 0xffb648;
  const tabby = (c, x, y, z, nx, ny, nz) => { blend(c, DUSK, ss(.35, .8, .5 + .5 * S(y * 17 + Math.abs(x) * 7 + S(z * 9) * .8)) * .8 * ss(.55, -.35, nz)); };
  // the book
  for (const [s, x] of SIDES) {
    b.add('cov' + s, new THREE.BoxGeometry(1.42, .075, 1.86, 6, 1, 6), LEATHER, { p: [x * .73, .02, 0], col: (c, X, y, z) => { if (Math.abs(z) > .85 || Math.abs(X) > 1.36) blend(c, 0x35211f, .6); } });
    for (const z of [-.87, .87]) { b.add('cov' + s, new THREE.BoxGeometry(.3, .1, .3), BRASS, { p: [x * 1.32, .02, z * .94] }); b.add('cov' + s, sph(.05, 8, 6), BRASS, { p: [x * 1.27, -.04, z * .9] }); }
    // block of pages: swells beside the fold, thin at the outside, lines of old writing on it
    const top = (u, v) => [x * u * 1.32, .05 + .25 * Math.pow(S(PI * Math.pow(u, .52)), .8) * (1 - u * .35) + .03 * (1 - u), (v - .5) * 1.7];
    b.add('pg' + s, grid(16, 34, top), PAPER, { emit: .16, col: (c, X, y, z, nx, ny, nz, i) => { const u = Math.floor(i / 35) / 16, v = i % 35; if (u > .16 && u < .88 && v > 3 && v < 31 && v % 3 === 1 && !(v % 12 === 10 && u > .55)) blend(c, 0x4c5f96, .62); if (u < .08) blend(c, PAPERD, .6); } });
    for (const v of [0, 1]) b.add('pg' + s, grid(16, 5, (u, q) => { const p = top(u, v); return [p[0], lerp(p[1], .0, q), p[2]]; }), PAPER, { emit: .12, col: (c, X, y, z, nx, ny, nz, i) => { if (i % 6 % 2) blend(c, PAPERD, .75); } }); b.add('pg' + s, grid(8, 4, (q, v) => { const p = top(1, q); return [p[0], lerp(p[1], 0, v), p[2]]; }), PAPER, { emit: .12, col: (c, X, y, z, nx, ny, nz, i) => { if (i % 5 % 2) blend(c, PAPERD, .75); } });
    // two loose leaves that lift as it flies
    b.bone('lf' + s, 'pg' + s, x * .14, .22, 0); b.add('lf' + s, grid(10, 6, (u, v) => [x * u * 1.12, .02 + S(u * 2.6) * .2, (v - .5) * 1.6]), PAPER, { emit: .1, col: (c, X, y, z, nx, ny, nz, i) => { if (i % 7 % 2 && i > 14 && i < 63) blend(c, 0x4c5f96, .35); } });
  }
  b.add('book', new THREE.CylinderGeometry(.1, .1, 1.86, 10, 1, false).rotateX(PI / 2), 0x4a2d27, { p: [0, 0, 0], s: [1, .75, 1] }); for (const z of [-.6, 0, .6]) b.add('book', new THREE.TorusGeometry(.1, .016, 5, 14), BRASS, { p: [0, 0, z], s: [1.05, .8, 1] });
  // ribbon to mark the page, with a small key at its end
  const rb = row(b, 'rb', 4, 'book', 0, .05, .92, .2); chain(b, rb, .2, grid(3, 14, (u, v) => [(u - .5) * .11, -v * .8, S(v * 5) * .03]), 0x7c3440); chain(b, rb, .2, torus(.05, .014, 5, 14).rotateX(PI / 2), BRASS, { p: [0, -.85, .0] }); chain(b, rb, .2, new THREE.BoxGeometry(.02, .15, .02), BRASS, { p: [0, -.96, 0] }); chain(b, rb, .2, new THREE.BoxGeometry(.06, .02, .02), BRASS, { p: [.03, -1.02, 0] });
  // the cat: haunches, back, a deep ruff
  b.add('cat', lathe([[0, -.02], [.36, .0], [.45, .12], [.44, .3], [.36, .52], [.27, .72], [.2, .86], [0, .92]], 26), FUR, { s: [1, 1, .95], p: [0, 0, -.06], col: tabby });
  for (const [s, x] of SIDES) { b.add('cat', sph(.27, 18, 14), FUR, { p: [x * .27, .19, .1], s: [.82, .92, 1.15], col: tabby }); b.add('cat', sph(.12, 14, 10), INKY, { p: [x * .32, .06, .42], s: [.95, .6, 1.35], grad: [FUR, .06, .16] }); for (const q of [-1, 0, 1]) b.add('cat', sph(.035, 8, 6), 0x343c60, { p: [x * .32 + q * .055, .05, .56], s: [1, 1, .9] }); }
  b.add('chest', sph(.29, 20, 16), CREAM, { p: [0, .13, .1], s: [.98, 1.25, .8], grad: [0xb9a68e, -.05, -.25] });
  for (let i = 0; i < 17; i++) { const r = i < 9 ? 0 : 1, n = r ? 8 : 9, k = r ? i - 9 : i, a = lerp(-1.75, 1.75, k / (n - 1)), R = .21 + r * .02, y = .38 - r * .13; b.add('chest', lock([[S(a) * R, y, C(a) * R * .8 + .08], [S(a) * (R + .11), y - .13, C(a) * (R + .1) * .8 + .1], [S(a) * (R + .1), y - .24 + Math.abs(a) * .04, C(a) * (R + .09) * .8 + .1]], .085, 7, 6), CREAM, { col: (c, x, Y) => { blend(c, 0xb9a68e, ss(y - .1, y - .32, Y) * .6); blend(c, FUR, ss(1.2, 1.75, Math.abs(a)) * .8); } }); }
  for (const [s, x] of SIDES) { b.add('paw' + s, limb(.42, .115, .092, .088, 14), FUR, { to: ['toe' + s, -.18, -.34], col: (c, X, y) => { blend(c, INKY, ss(-.2, -.32, y)); } }); b.add('toe' + s, sph(.115, 14, 10), INKY, { p: [0, -.15, .055], s: [.95, .66, 1.2] }); for (const q of [-1, 0, 1]) b.add('toe' + s, sph(.036, 8, 6), 0x343c60, { p: [q * .055, -.155, .175] }); }
  // tail, thick as a brush
  const tl = row(b, 'tl', 6, 'cat', .2, .12, -.4, .24); chain(b, tl, .24, taper([[0, .04, 0], [0, -.3, 0], [0, -.7, 0], [0, -1.1, 0], [0, -1.46, 0]], t => .075 + .115 * S(PI * Math.pow(t, 1.3)) * (.92 + .08 * S(t * 50)) - (t > .93 ? (t - .93) * 1.0 : 0), 30, 11), FUR, { col: (c, x, y) => { blend(c, DUSK, S(y * 24) > .2 ? .75 : 0); blend(c, INKY, ss(-1.05, -1.2, y)); } }); for (let i = 0; i < 14; i++) { const y = -.35 - i * .075, a = i * 2.4; chain(b, tl, .24, lock([[S(a) * .1, y, C(a) * .1], [S(a) * .165, y - .1, C(a) * .165], [S(a) * .15, y - .24, C(a) * .15]], .06, 5, 5), y < -1.05 ? INKY : i & 1 ? DUSK : FUR); }
  // head
  const hd = sph(1, 28, 22), P = hd.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = 1 + .13 * Math.exp(-((y + .25) ** 2) * 7) * Math.abs(x); P.setXYZ(i, x * w, y * (y > 0 ? .92 : .96), z * (z > 0 ? 1 - .1 * Math.max(0, y) : 1)); } hd.computeVertexNormals();
  b.add('head', hd, FUR, { p: [0, .1, .02], s: [.4, .345, .345], col: (c, x, y, z) => { const f = ss(.12, .3, z); blend(c, DUSK, f * ss(.18, .3, y) * (Math.abs(Math.abs(x) - .06) < .022 || Math.abs(x) < .012 || Math.abs(Math.abs(x) - .125) < .02 ? .85 : 0)); blend(c, DUSK, (1 - f) * ss(.4, .8, .5 + .5 * S(y * 22 + 1)) * .6); blend(c, CREAM, ss(.02, -.1, y) * f * .95); blend(c, CREAM, f * ss(.05, .02, Math.abs(x)) * ss(.16, .05, y)); } });
  for (const [s, x] of SIDES) {
    b.add('head', sph(.105, 16, 12), CREAM, { p: [x * .072, -.035, .325], s: [1, .78, .8] });
    const ear = cone(.17, .36, 14); b.add('ear' + s, ear, FUR, { p: [x * .02, -.09, 0], r: [-.1, 0, -x * .3], s: [1, 1, .5], grad: [DUSK, .12, .27] }); b.add('ear' + s, cone(.11, .26, 12), 0x9a6a68, { p: [x * .02, -.07, .055], r: [-.06, 0, -x * .3], s: [1, 1, .35] }); for (const q of [-.4, 0, .5]) b.add('ear' + s, lock([[x * .09, .2, 0], [x * (.115 + q * .03), .26, .0], [x * (.12 + q * .06), .33, -.01]], .02, 5, 5), DUSK); for (const q of [0, 1, 2]) b.add('ear' + s, lock([[x * (-.05 + q * .045), -.05, .08], [x * (-.02 + q * .035), .05, .12], [x * (.0 + q * .035), .13, .11]], .026, 5, 5), CREAM);
    for (const q of [0, 1, 2]) b.add('head', lock([[x * .33, .02 - q * .06, .12], [x * .45, -.03 - q * .09, .1], [x * (.56 - q * .05), -.1 - q * .12, .06]], .07, 6, 6), q === 2 ? CREAM : FUR);
    b.add('eye' + s, sph(.1, 18, 14), 0x15121c, { p: [0, 0, -.045], s: [1.06, .98, .6] }); b.add('eye' + s, sph(.088, 18, 14), AMBER, { p: [0, 0, -.026], s: [1, .95, .55], emit: .62, col: (c, X, y) => blend(c, 0xd2602a, ss(.02, -.07, y) * .7) }); b.add('eye' + s, sph(.05, 12, 10), 0x0b0910, { p: [0, 0, .012], s: [.5, 1.35, .38] }); b.add('eye' + s, sph(.02, 8, 6), 0xffffff, { p: [-.028, .04, .027], emit: .9 });
    b.add('head', torus(.128, .0125, 6, 26).rotateX(PI / 2), BRASS, { p: [x * .152, .085, .375], r: [0, x * .3, 0], emit: .12 }); b.add('head', taper([[x * .275, .1, .34], [x * .36, .12, .16], [x * .4, .12, 0]], () => .01, 8, 5), BRASS);
    for (const q of [-1, 0, 1]) b.add('head', taper([[x * .12, -.035 + q * .02, .385], [x * .34, -.02 + q * .055, .37], [x * .56, -.05 + q * .1, .3]], t => .0065 * (1 - t * .7), 8, 4), 0xf4ecdc, { emit: .25 });
  }
  b.add('head', taper([[-.032, .105, .392], [0, .122, .4], [.032, .105, .392]], () => .011, 6, 5), BRASS); b.add('head', sph(.036, 12, 8), 0xa85a5c, { p: [0, .022, .392], s: [1.15, .75, .7] }); for (const x of [-1, 1]) b.add('head', taper([[0, -.03, .404], [x * .03, -.065, .4], [x * .075, -.052, .385]], () => .0075, 6, 5), 0x3a2230); b.add('head', sph(.06, 12, 8), CREAM, { p: [0, -.105, .3], s: [1.1, .7, .8] });
  // pages that circle round her
  for (let i = 0; i < 6; i++) { b.bone('p' + i, 'root', 0, 1.6, 0); b.add('p' + i, grid(5, 6, (u, v) => [(u - .5) * .34, S(u * 3 + v * 2) * .035, (v - .5) * .46]), PAPER, { emit: .3, col: (c, X, y, z, nx, ny, nz, k) => { if (k % 7 % 2 && k > 6 && k < 35) blend(c, 0x4c5f96, .5); } }); }
  return scaled(b.bake(), 1.12);
}
const vellumBase = (an, t, run, ph) => {
  const w = S(t * 1.5), d = drift(an, t), f = S(t * (3 + run * 3)), look = S(t * .55) * S(t * .23), blink = S(t * .9 + S(t * .37) * 2) > .985 ? .08 : 1;
  an.pos('root', 0, w * .1, 0); an.rot('book', .16 + clamp(d.v * .03, -.2, .35) + S(t * 1.1) * .03, 0, clamp(-d.u * .05 + d.w * .06, -.45, .45) + S(t * .9) * .04); an.rot('covR', 0, 0, -.2 - f * .06); an.rot('covL', 0, 0, .2 + f * .06); an.rot('pgR', 0, 0, -.2 - f * .06); an.rot('pgL', 0, 0, .2 + f * .06); an.rot('lfR', 0, 0, -.02 - (.5 + .5 * S(t * 2.3)) * .16); an.rot('lfL', 0, 0, .02 + (.5 + .5 * S(t * 1.9 + 2)) * .16);
  an.rot('cat', -.1 + w * .012 - clamp(d.v * .02, -.1, .2), 0, S(t * .9) * -.05 + clamp(d.u * .03 - d.w * .05, -.3, .3)); an.scl('cat', 1.24 + S(t * 2) * .008, 1.24 + S(t * 2) * .012, 1.24); an.rot('head', .08 + S(t * .8) * .04, look * .35, S(t * .47) * .1); an.rot('earR', 0, 0, S(t * 7) > .97 ? .3 : 0); an.rot('earL', 0, S(t * 5.3 + 1) > .975 ? .5 : 0, 0); an.scl('eyeR', 1, blink, 1); an.scl('eyeL', 1, blink, 1);
  an.rot('pawR', -.16, 0, 0); an.rot('toeR', .1); an.rot('pawL', -.16 - Math.max(0, S(t * .8)) * .1, 0, 0); an.rot('toeL', .1);
  an.rot('tl0', 1.5, 0, .75 + S(t * 1.3) * .2); for (let i = 1; i < 6; i++) an.rot('tl' + i, .22 + S(t * 1.6 - i * .7) * .1 + (i > 3 ? .15 : 0), 0, .34 + S(t * 1.3 - i * .8) * .16); trail(an, 'rb', 4, t, d, { free: .8, rest: -.05 });
  for (let i = 0; i < 6; i++) { const a = t * (.55 + i % 2 * .12) * (i % 2 ? -1 : 1) + i / 6 * T, r = 2.25 + S(t * .7 + i) * .25; an.pos('p' + i, S(a) * r, -.3 + i * .22 + S(t * 1.3 + i * 2) * .22, C(a) * r); an.rot('p' + i, S(t * 1.1 + i) * .7, a, .5 + C(t * 1.4 + i) * .7); }
};
const FLAT = { cat: [.32, 0, 0], head: [-.28, 0, 0], earR: [-.7, 0, .5], earL: [-.7, 0, -.5], pawR: [-.75, 0, -.2], pawL: [-.75, 0, .2], tl0: [2.2, 0, 0] }, BACK = { earR: [-.6, 0, .55], earL: [-.6, 0, -.55] };
const vellumActs = {
  spawn: act(2, [0, 'l', { 'root.p': [0, 6, -1], book: [.9, 0, 0], covR: [0, 0, -1.2], covL: [0, 0, 1.2], pgR: [0, 0, -1.2], pgL: [0, 0, 1.2], ...FLAT }], [.4, 'io', { 'root.p': [0, 1.2, 0], book: [-.3, 0, .3], covR: [0, 0, .25], covL: [0, 0, -.25], pgR: [0, 0, .25], pgL: [0, 0, -.25] }], [.62, 'io', { 'root.p': [0, -.25, 0], book: [.15, 0, 0], covR: [0, 0, -.35], covL: [0, 0, .35], pgR: [0, 0, -.35], pgL: [0, 0, .35], cat: [0, 0, 0], head: [.1, 0, 0] }]),
  windup: act(1, [.35, 'o', { book: [-.4, 0, 0], cat: [-.12, 0, 0], head: [.05, 0, 0], pawR: [-2.0, 0, -.25], toeR: [-.3, 0, 0], 'root.p': [0, .35, -.25], lfR: [0, 0, -1.1], lfL: [0, 0, 1.1], ...BACK }], [.85, 'io', { book: [-.46, 0, 0], pawR: [-2.3, 0, -.3], 'root.p': [0, .42, -.3] }]),
  attack: act(.55, [.25, 'o', { book: [.42, 0, 0], cat: [.22, 0, 0], head: [-.2, 0, 0], pawR: [-.95, 0, .15], toeR: [.1, 0, 0], 'root.p': [0, 0, .3], lfR: [0, 0, -.1], lfL: [0, 0, .1], ...BACK }], [.6, 'io', { book: [.35, 0, 0], 'root.p': [0, 0, .25] }]),
  slam: act(1.75, [.3, 'o', { 'root.p': [0, 1.5, -.35], book: [-.5, 0, 0], covR: [0, 0, .35], covL: [0, 0, -.35], pgR: [0, 0, .35], pgL: [0, 0, -.35], ...FLAT }], [.5, 'io', { 'root.p': [0, 1.75, .4], book: [-.35, 0, 0], covR: [0, 0, .45], covL: [0, 0, -.45], pgR: [0, 0, .45], pgL: [0, 0, -.45] }], [.56, 'i', { 'root.p': [0, -.92, 1.5], book: [.12, 0, 0], covR: [0, 0, -.04], covL: [0, 0, .04], pgR: [0, 0, -.04], pgL: [0, 0, .04], ...FLAT }], [.76, 'io', { 'root.p': [0, -.88, 1.4], ...FLAT }]),
  swoop: act(.8, [.12, 'o', { book: [.5, 0, 0], covR: [0, 0, .2], covL: [0, 0, -.2], pgR: [0, 0, .2], pgL: [0, 0, -.2], 'root.p': [0, -.35, 0], ...FLAT }], [.7, 'l', { book: [.45, 0, .25], 'root.p': [0, -.35, 0], ...FLAT }]),
  roar: act(1.8, [.25, 'o', { cat: [.05, 0, 0], 'cat.s': [1.38, 1.46, 1.38], head: [-.2, 0, 0], tl0: [2.9, 0, 0], pawR: [-.2, 0, 0], pawL: [-.2, 0, 0], book: [-.15, 0, 0], 'root.p': [0, .6, 0], covR: [0, 0, .3], covL: [0, 0, -.3], pgR: [0, 0, .3], pgL: [0, 0, -.3], lfR: [0, 0, -1.3], lfL: [0, 0, 1.3], ...BACK }], [.8, 'io', { 'cat.s': [1.42, 1.5, 1.42], tl0: [2.95, 0, .1], 'root.p': [0, .75, 0], covR: [0, 0, -.1], covL: [0, 0, .1], pgR: [0, 0, -.1], pgL: [0, 0, .1] }]),
  open: act(3.4, [.09, 'o', { 'root.p': [0, -.86, 0], book: [.05, 0, 0], covR: [0, 0, -.03], covL: [0, 0, .03], pgR: [0, 0, -.03], pgL: [0, 0, .03], cat: [.2, 0, 0], head: [.62, .28, 0], pawR: [-.65, 0, .1] }], [.35, 'io', { head: [.62, -.28, 0] }], [.42, 'io', { pawR: [-.65, 0, -.3] }], [.62, 'io', { head: [.62, .28, 0], pawR: [-.65, 0, .1] }], [.9, 'io', { head: [.6, -.2, 0], 'root.p': [0, -.86, 0], book: [.05, 0, 0], cat: [.2, 0, 0] }]),
  hit: act(.3, [.3, 'o', { head: [-.2, .2, 0], book: [-.1, 0, .1] }]),
  die: stay(1.6, [.35, 'o', { 'root.p': [0, -.88, 0], book: [.02, 0, 0], cat: [.4, 0, 0], head: [.5, 0, .35], earR: [0, 0, 0], earL: [0, 0, 0], eyeR: [0, 0, 0], 'eyeR.s': [1, .08, 1], 'eyeL.s': [1, .08, 1] }], [1, 'io', { head: [.62, 0, .45] }]),
};

const side = THREE.DoubleSide;
export const KIND5 = {
  warden: { bake: bakeVellum, acts: vellumActs, base: vellumBase, radius: 1.35, height: 3.2, h: 3, rim: 0xcfe0ff, ph: 3, big: 1, reach: 6, side, look: { rimK: .55 } },
  mirrored: { bake: bakeKess, acts: kessActs, base: kessBase, radius: .75, height: 2.7, h: 2.8, rim: 0xa9b8ff, ph: 6, big: 1, reach: 6, side, look: { rimK: .45 } },
  keeper: { bake: bakeIlvane, acts: ilvaneActs, base: ilvaneBase, radius: .95, height: 3.5, h: 3.5, rim: 0xcfe0ff, ph: 5, big: 1, reach: 8, side, look: { rimK: .4 } },
};
/** the shadows Kess leaves behind: his shape cut out of the night. Flat, see-through, no scarf colour and no eyes, so that nobody takes one for him */
export function shade(baked) {
  const mat = creatureMat({ transparent: true, opacity: .88, side: THREE.FrontSide, height: 2.8, key: 'shade', fragment: 'totalEmissiveRadiance=vec3(.012,.008,.03)+pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8)*vec3(.34,.16,.85)*(.8+.2*sin(uTime*5.+vObj.y*6.)); diffuseColor.rgb=vec3(.01,.008,.02);' }), rig = spawnRig(baked, mat, 6, 1.4), g = new THREE.Group(), an = new Animator(rig, compile(baked, kessActs)); rig.mesh.castShadow = false; g.add(rig.top); g.visible = false; let t = Math.random() * 9, k = 0;
  return { group: g, on: false, play(n, d) { an.play(n, d); }, set(x, y, z, yaw) { g.position.set(x, y, z); g.rotation.y = yaw; g.visible = this.on = true; }, off() { this.on = false; }, update(dt, eye) { k = damp(k, this.on ? 1 : 0, 10, dt); g.visible = k > .03; if (!g.visible) return; t += dt * .4; mat.opacity = .88 * k * clamp((g.position.distanceTo(eye) - 3) / 4, .12, 1); /* never in the way of the hero */ an.reset(); kessBase(an, t, 0, 0); an.update(dt); }, dispose() { g.removeFromParent(); mat.dispose(); rig.skeleton.dispose(); } };
}
/** the thrown blade: three hooks round a ring */
export const wheelGeo = () => { const l = [new THREE.TorusGeometry(.13, .035, 5, 16)]; for (let i = 0; i < 3; i++) { const a = i / 3 * T; l.push(crescent(.36, .17, .05, 0, 1.3, 14, 5).translate(-.02, .0, 0).rotateZ(a)); } return l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); return q.rotateX(PI / 2); }); };
