// Extra people: ghost, Tallow, and guests dressed for winter and for the beach. Same body, material and rig as the game's guests.
import * as THREE from 'three';
import { QUALITY } from '../shared.js'; import { createPerson, LOOK, HAIR, HAT, humanoid, tuft, skirt, baked, SKIN, sph, lathe } from '../creatures/people.js';
import { RigBuilder, cone, torus, taper, limb } from '../creatures/rig.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, dk = (c, k = .72) => new THREE.Color(c).multiplyScalar(k).getHex();
const bend = (g, f) => { const P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v, i); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const inside = g => { const h = g.clone(), q = h.index.array; for (let i = 0; i < q.length; i += 3) { const s = q[i]; q[i] = q[i + 1]; q[i + 1] = s; } const N = h.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return h; };
const cutFaces = (g, keep) => { const q = g.index.array, P = g.attributes.position, o = []; for (let i = 0; i < q.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += P.getX(q[i + k]) / 3; y += P.getY(q[i + k]) / 3; z += P.getZ(q[i + k]) / 3; } if (keep(x, y, z)) o.push(q[i], q[i + 1], q[i + 2]); } g.setIndex(o); return g; };

/** Like bakeLook in the game, with a choice of boots and gloves on top. */
export function bake(id, L) {
  const b = humanoid({ hair: L.hc, iris: L.iris ?? 0x2aa7d8, top: L.top, topDark: L.topDark ?? dk(L.top), pants: L.pants, belt: L.belt ?? 0x5b3522, trim: L.trim ?? 0xe7b64c, sleeve: L.sleeve, glove: L.glove ?? L.sleeve, hand: L.hand ?? L.skin ?? SKIN, boots: L.boots ?? 0x6b4129, skin: L.skin, brow: L.brow });
  if (L.head) { b.geos.length = 18; L.head(b); } else { HAIR[L.hair](b, L.hc); HAT[L.hat || 'none'](b, ...(L.hatC ? [L.hatC] : [])); } L.extra?.(b); LOOK[id] = L; baked[id] = b.bake(); return id;
}
const napkin = (b, c = 0xe8485a) => { b.add('chest', torus(.17, .045, 8, 24), c, { p: [0, .25, .0], s: [1.15, 1, 1.05] }); b.add('chest', bend(new THREE.CircleGeometry(.2, 4, -PI / 2, TAU), v => { v.y = v.y * 1.05 - .02; v.z = .255 - Math.abs(v.x) * .35 - Math.max(0, -v.y) * .06; }), c, { p: [0, .1, 0], col: (k, x, y) => { if ((Math.floor(x * 18 + 50) + Math.floor(y * 18 + 50)) % 2) k.set(0xfff1e2); } }); };

// ---------- the ghost ----------
function bakeGhost() {
  const b = new RigBuilder(), W = 0xf4f8ff, B = 0x9dbcff; b.bone('root', null, 0, 0, 0).bone('hips', 'root', 0, .47, 0).bone('chest', 'hips', 0, .16, 0).bone('head', 'chest', 0, .27, 0).bone('eyes', 'head', 0, .33, .3);
  for (const [s, x] of [['R', -1], ['L', 1]]) b.bone('arm' + s, 'chest', x * .27, .2, .04).bone('fore' + s, 'arm' + s, 0, -.16, 0).bone('hand' + s, 'fore' + s, 0, -.15, 0).bone('sword' + s, 'hand' + s, 0, -.02, .02).bone('leg' + s, 'hips', x * .115, -.03, 0).bone('shin' + s, 'leg' + s, 0, -.2, 0);
  const prof = [[.47, -.58], [.43, -.5], [.375, -.34], [.335, -.16], [.33, -.02], [.365, .1], [.405, .26], [.4, .42], [.345, .58], [.24, .7], [.12, .765], [0, .78]];
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(p => new THREE.Vector2(...p))).getPoints(QUALITY ? 44 : 24).map(p => new THREE.Vector2(Math.max(p.x, 1e-4), p.y)), QUALITY ? 72 : 44);
  bend(g, v => { const a = Math.atan2(v.x, v.z), k = sm(-.05, -.58, v.y), w = C(a * 7 + .6); v.x *= 1 + w * .1 * k; v.z *= (1 + w * .1 * k) * .95; v.y += w * .055 * k * k; if (v.y > .5) { const q = sm(.5, .78, v.y); v.x += q * .05; v.y += q * .05; } });
  const gi = inside(g); b.add('head', g, W, { to: ['chest', .12, -.12], grad: [B, .1, -.56], emit: .16 }); b.add('head', gi, 0x7fa0ea, { to: ['chest', .12, -.12], emit: .1 });
  for (const [s, x] of [['R', -1], ['L', 1]]) { b.add('arm' + s, limb(.3, .1, .088, .08, 16), W, { to: ['fore' + s, -.1, -.22], emit: .16 }); b.add('hand' + s, sph(.088, 14, 12), W, { p: [0, .0, .01], emit: .16 }); b.add('hand' + s, sph(.04, 10, 8), W, { p: [-x * .07, .02, .04], emit: .16 }); }
  for (const x of [-1, 1]) { b.add('eyes', sph(.078, 18, 14), 0x251d3c, { p: [x * .142, 0, .066], s: [.84, 1.28, .4], r: [-.02, x * .34, 0] }); b.add('eyes', sph(.026, 10, 8), 0xffffff, { p: [x * .142 + .02, .042, .1], s: [1, 1.15, .4], emit: 1 }); b.add('eyes', sph(.013, 8, 6), 0xffffff, { p: [x * .142 - .02, -.045, .098], s: [1, 1, .4], emit: 1 }); b.add('head', sph(.055, 12, 8), 0xff9cb4, { p: [x * .245, .21, .3], s: [1, .6, .3], r: [0, x * .65, 0], emit: .15 }); }
  b.add('head', sph(.055, 14, 12), 0x4a2440, { p: [0, .185, .368], s: [1, .95, .4] }).add('head', sph(.034, 10, 8), 0xff7a94, { p: [0, .16, .381], s: [1, .6, .35] });
  napkin(b); b.add('swordR', taper([[0, -.02, .02], [0, .03, .14], [0, .05, .24]], () => .013, 6, 6), 0xf2cf6a).add('swordR', sph(.045, 10, 8), 0xf2cf6a, { p: [0, .06, .28], s: [.8, .35, 1.2] });
  LOOK.ghost = { s: 1 }; baked.ghost = b.bake();
}
/** Baked before the evening starts, so that nothing stutters when they walk in. */
export const ready = id => { if (!baked[id]) (id === 'ghost' ? bakeGhost : bakeTallow)(); };
export function ghost() {
  if (!baked.ghost) bakeGhost(); const p = createPerson('ghost'); p.mat.transparent = true; p.mat.opacity = .9; p.mat.userData.u.uRim.value.set(0x9fc4ff); p.mat.userData.u.uRimK.value = .9; return p;
}

// ---------- Tallow, the pumpkin merchant ----------
const RIBS = 9, face = (x, y) => { // carved as in the other game: slanted eyes and the widest grin, a little kinder here
  const s = Math.abs(x) - .4, q = y - .24, d = Math.min(.25 - Math.abs(s), .2 + s * .5 - q, q + .17 - s * .22 - s * s * 1.5); if (d > 0) return 1; if (d > -.045) return 2;
  const X = Math.abs(x) / .8; if (X > 1.03) return 0; const m = -.4 + X * X * .42, w = .29 * Math.sqrt(Math.max(0, 1 - X ** 3)), e = y - m; if (Math.abs(e) > w + .05) return 0; if (Math.abs(e) > w || X > 1) return 2;
  const saw = k => { const f = (((x * 3 + k) % 1) + 1) % 1; return f > .22 && f < .78 ? 1 : 0; }; return (w - e < w * .5 && saw(.5)) || (w + e < w * .5 && saw(0) && X < .72) ? 3 : 1; };
function bakeTallow() {
  const HOOD = 0x1f8d88, HD = 0x125a60; bake('tallow', { hc: 0, top: 0x1c6f70, topDark: 0x124a50, sleeve: 0x1f7f7c, glove: 0x1f7f7c, hand: 0x4f7f6a, pants: 0x2f3f4a, belt: 0x4a2e1e, trim: 0xf2bd4a, boots: 0x4a2e1e, head(b) {
    const g = new THREE.SphereGeometry(1, QUALITY ? 110 : 80, QUALITY ? 110 : 84); bend(g, v => { const a0 = Math.atan2(v.x, v.z), q0 = Math.hypot(v.x, v.z), a = Math.sign(a0) * PI * Math.pow(Math.abs(a0) / PI, 1.6); v.x = S(a) * q0; v.z = C(a) * q0; /* most of the detail sits where the face is carved */ const r = Math.pow(Math.abs(S(a * RIBS / 2)), .55), pole = 1 - Math.pow(Math.abs(v.y), 5) * .16; const h = Math.hypot(v.x, v.z); const k = .9 + .1 * r * Math.min(1, h * 1.6); v.x *= .475 * k; v.z *= .425 * k; v.y *= .375 * pole; });
    b.add('head', g, 0xf5832a, { p: [0, .375, 0], col(c, X, Y, Z) { const x = X / .475, y = (Y - .375) / .375, a = Math.atan2(X, Z), r = Math.abs(S(a * RIBS / 2)); const f = Z > .02 ? face(x, y) : 0; if (f === 1) return c.set(0x3fe6c4); if (f === 2) return c.set(0x7a2c10); if (f === 3) return c.set(0xffb45a); c.lerp(new THREE.Color(0xc24d12), (1 - sm(.05, .5, r)) * .75).lerp(new THREE.Color(0xffa648), sm(.6, 1, r) * sm(-.2, .6, y) * .5); } });
    { const q = b.geos.at(-1), c = q.attributes.color, f = q.attributes.aFx, L = new THREE.Color(0x3fe6c4); for (let i = 0; i < c.count; i++) if (Math.abs(c.getX(i) - L.r) < .01 && Math.abs(c.getY(i) - L.g) < .01) f.setX(i, .5); }
    b.add('head', taper([[0, .7, 0], [.0, .83, .02], [.05, .93, .05], [.13, .96, .08]], t => .062 * (1.25 - t * .5), 8, 9), 0x6f8f3a); for (const x of [-1, 1]) b.add('head', sph(.05, 10, 8), 0xff6a3a, { p: [x * .33, .3, .28], s: [1, .5, .3], r: [0, x * .85, 0] });
    const hood = new THREE.SphereGeometry(1, QUALITY ? 64 : 44, QUALITY ? 44 : 30); bend(hood, v => { const back = sm(.2, -1, v.z); v.x *= .565; v.y = v.y * .49 + .03; v.z = v.z * .52 - .06; if (v.y > .3) { const q = sm(.3, .52, v.y); v.z -= q * .06; v.y += q * .05; } v.y -= back * 0; });
    cutFaces(hood, (x, y, z) => { const X = x / .5, Y = (y + .0) / .43; return !(z > .02 && X * X + Y * Y < 1.12) && !(y < -.4 && z > -.1); });
    const hi = inside(hood); b.add('head', hood, HOOD, { p: [0, .4, -.02], grad: [HD, .3, -.1] }).add('head', hi, HD, { p: [0, .4, -.02] });
    const rim = []; for (let i = 0; i <= 34; i++) { const a = (i / 34 - .5) * 5.0; rim.push([S(a) * .535, .4 + C(a) * .47 + S(i * 2.1) * .006, .1 + C(a) * .03 - Math.abs(S(a)) * .04]); } b.add('head', taper(rim, t => .05 - .015 * Math.pow(Math.abs(t * 2 - 1), 3), 90, 9), 0x2aa39c);
    b.add('head', taper([[0, .84, -.2], [.12, 1.0, -.27], [.32, 1.02, -.28], [.5, .88, -.22], [.56, .7, -.14]], t => .21 * Math.pow(1 - t, .75) + .02, 16, 14), HOOD).add('head', sph(.055, 12, 10), 0xffcf5a, { p: [.565, .64, -.12], emit: .25 });
    for (let i = 0; i < 4; i++) b.add('head', taper([[-.38 + i * .05, .74 + i * .035, .13 - i * .03], [-.33 + i * .05, .69 + i * .04, .17 - i * .03]], () => .013, 3, 5), 0xf2d27a); // straw stitches
  }, extra(b) {
    const ck = new THREE.LatheGeometry([[.47, -.5], [.475, -.48], [.4, -.24], [.3, .02], [.27, .16], [.17, .27]].map(p => new THREE.Vector2(...p)), 60, .62, TAU - 1.24); bend(ck, v => { const k = sm(-.1, -.5, v.y); v.y -= Math.abs(S(Math.atan2(v.x, v.z) * 5.5)) * .08 * k; v.z = v.z * .9 - .02; }); const ci = inside(ck); b.add('chest', ck, HOOD, { grad: [HD, 0, -.5] }).add('chest', ci, HD);
    b.add('chest', torus(.19, .055, 8, 24), 0x2aa39c, { p: [0, .25, 0], s: [1.1, 1, 1] }).add('chest', sph(.045, 12, 10), 0xffcf5a, { p: [0, .22, .215], emit: .3 });
    b.add('chest', taper([[-.2, .2, .13], [-.03, .06, .215], [.16, -.08, .17]], () => .024, 8, 7), 0x6a472e); [[0xff4a5a, -.11, .1, .2], [0xa06cff, 0, .0, .225], [0x4ab4ff, .1, -.08, .205]].forEach(([c, x, y, z]) => { b.add('chest', sph(.047, 14, 12), c, { p: [x, y - .03, z], emit: .8 }).add('chest', lathe([[.02, 0], [.022, .04], [0, .045]], 10), 0xe7b64c, { p: [x, y + .01, z] }); });
    for (const s of ['R', 'L']) b.add('fore' + s, lathe([[.115, -.21], [.12, -.19], [.09, -.05]], 14), HOOD);
  } });
}
export function tallow() { if (!baked.tallow) bakeTallow(); return createPerson('tallow'); }

// ---------- clothes for the places the truck goes to ----------
HAT.wool = (b, c = 0xe8485a) => { b.add('head', new THREE.SphereGeometry(.425, 30, 16, 0, TAU, 0, PI * .5), c, { p: [0, .47, -.055], s: [1, .9, .98], col: (k, x, y, z) => { k.multiplyScalar(.88 + .2 * Math.abs(S(Math.atan2(x, z + .05) * 13))); if (y > .56 && y < .63) k.set(0xfff1dc); } }); b.add('head', torus(.405, .08, 10, 40), 0xfff1dc, { p: [0, .54, -.05], r: [-.13, 0, 0], s: [1.02, 1.1, 1.01] }); b.add('head', sph(.115, 14, 12), 0xfff6ea, { p: [0, .9, -.07] }); };
HAT.fur = (b, c = 0x7a4f34) => { b.add('head', new THREE.SphereGeometry(.425, 28, 16, 0, TAU, 0, PI * .5), c, { p: [0, .48, -.06], s: [1, .8, .98] }); b.add('head', torus(.395, .098, 12, 36), 0xf0dfc6, { p: [0, .55, -.05], r: [-.13, 0, 0], s: [1.03, 1, 1.02] }); for (const x of [-1, 1]) b.add('head', sph(.11, 12, 10), 0xf0dfc6, { p: [x * .36, .27, .0], s: [.7, 1.5, 1] }); };
HAT.sun = (b, c = 0xf0c860) => { b.add('head', bend(lathe([[0, .3], [.2, .29], [.31, .17], [.34, .02], [.55, -.03], [.72, -.05], [.73, -.035], [.55, -.005], [.34, .045]].reverse(), 40), v => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z); v.y += S(a * 3) * .025 * sm(.4, .7, r); }), c, { p: [0, .56, -.05], r: [-.14, 0, 0], vary: .1 }).add('head', torus(.335, .035, 6, 28), 0xff6f91, { p: [0, .62, -.057], r: [-.14, 0, 0] }); };
export const shades = (b, c = 0xe8485a) => { for (const x of [-1, 1]) { b.add('eyes', sph(.088, 14, 10), 0x2a2238, { p: [x * .132, 0, .062], s: [1, .86, .28], r: [0, x * .3, 0] }); b.add('eyes', torus(.088, .015, 6, 22), c, { p: [x * .132, 0, .068], r: [PI / 2, 0, -x * .3], s: [1, 1, .86] }); b.add('eyes', sph(.018, 6, 5), 0xffffff, { p: [x * .132 + .03, .03, .09], emit: .8 }); } b.add('eyes', taper([[-.05, .01, .085], [.05, .01, .085]], () => .013, 3, 5), c); };
const scarf = (b, c, c2) => { b.add('chest', torus(.185, .072, 10, 28), c, { p: [0, .25, .01], s: [1.12, 1, 1.05], col: (k, x, y, z) => { if (Math.floor((Math.atan2(x, z) + 9) * 3.2) % 2) k.set(c2); } }); b.add('chest', taper([[.1, .22, .2], [.13, .06, .255], [.12, -.1, .25]], t => .055, 8, 8), c, { s: [1, 1, 1], col: (k, x, y) => { if (Math.floor((y + 1) * 15) % 2) k.set(c2); } }); };
const coat = (b, c, len = .3, fur) => { b.add('hips', lathe([[.32, -len], [.335, -len + .03], [.29, -.1], [.235, .03], [.215, .14]], 26), c, { s: [1, 1, .92], grad: [dk(c, .78), 0, -len] }); if (fur) b.add('hips', torus(.325, .05, 8, 30), fur, { p: [0, -len + .01, 0], s: [1, 1, .92] }); for (const y of [.12, .02]) b.add('chest', sph(.025, 8, 6), 0xf2c14e, { p: [0, y, .195], emit: .15 }); };
const L0 = { ...LOOK };
export const winter = () => {
  if (baked.w_poppy) return;
  const w = (id, from, o, c, sc) => bake(id, { ...L0[from], ...o, boots: o.boots ?? 0x5a3a2c, extra: b => { coat(b, c, o.len ?? .3, o.fur); scarf(b, ...sc); if (o.more) o.more(b); } });
  w('w_poppy', 'poppy', { hat: 'none', top: 0xd83a52, sleeve: 0xd83a52, glove: 0xfff1dc, hand: 0xfff1dc, fur: 0xfff6ea, len: .34, more: b => { for (const x of [-1, 1]) b.add('head', sph(.12, 14, 12), 0xfff1dc, { p: [x * .375, .33, 0], s: [.55, 1, 1] }); b.add('head', taper([[-.37, .38, 0], [-.3, .66, 0], [0, .77, 0], [.3, .66, 0], [.37, .38, 0]], () => .024, 18, 7), 0xd83a52); } }, 0xd83a52, [0xfff1dc, 0xf2b63c]);
  w('w_bram', 'bram', { hat: 'wool', hatC: 0x2f8f88, top: 0xc98a3c, sleeve: 0xc98a3c, glove: 0x2f8f88, hand: 0x2f8f88 }, 0xc98a3c, [0x2f8f88, 0xfff1dc]);
  w('w_pim', 'pim', { hair: 'short', hat: 'wool', hatC: 0xf2b63c, top: 0x4a78c8, sleeve: 0x4a78c8, glove: 0xe8485a, hand: 0xe8485a, len: .24 }, 0x4a78c8, [0xe8485a, 0xffd76a]);
  w('w_rowan', 'rowan', { hat: 'fur', top: 0x3a6f5a, sleeve: 0x3a6f5a, glove: 0x6b4129, hand: 0x6b4129, fur: 0xf0dfc6, len: .38 }, 0x3a6f5a, [0xc8553d, 0xc8553d]);
  w('w_mei', 'mei', { hat: 'wool', hatC: 0xb48cf0, top: 0xf2a0bc, sleeve: 0xf2a0bc, glove: 0xb48cf0, hand: 0xb48cf0, len: .34, fur: 0xfff6ea }, 0xf2a0bc, [0xb48cf0, 0xfff1ff]);
  w('w_sol', 'sol', { hair: 'short', hat: 'wool', hatC: 0xe8653a, top: 0x55589c, sleeve: 0x55589c, glove: 0xe8653a, hand: 0xe8653a }, 0x55589c, [0xe8653a, 0xffe3b0]);
  w('w_tilda', 'tilda', { hat: 'fur', hatC: 0x8a5a3c, top: 0x7a4f8c, sleeve: 0x7a4f8c, glove: 0xfff1dc, hand: 0xfff1dc, fur: 0xf0dfc6, len: .36 }, 0x7a4f8c, [0xf2b63c, 0xfff1dc]);
  w('w_quilt', 'nessa', { hat: 'wool', hatC: 0x4f9a6c, top: 0x4f9a6c, sleeve: 0x4f9a6c, glove: 0xfff1dc, hand: 0xfff1dc, fur: 0xfff6ea, len: .36 }, 0x4f9a6c, [0xffd76a, 0xfff1dc]);
  const c = L0.chef; bake('w_chef', { ...c, extra: b => { c.extra(b); scarf(b, 0xe8485a, 0xfff1dc); } });
};
export const summer = () => {
  if (baked.b_poppy) return;
  const w = (id, from, o, f) => { const k = o.skin ?? L0[from].skin ?? SKIN; bake(id, { ...L0[from], sleeve: k, glove: k, hand: k, boots: o.boots ?? 0xe8a04a, ...o, extra: f }); };
  w('b_poppy', 'poppy', { top: 0xffd23c, pants: 0xffd23c }, b => { skirt(b, 0xff7a9a, 0xf2557c, .24); });
  w('b_bram', 'bram', { hat: 'sun', top: 0xffffff, pants: 0x3f9fd0, hc: 0x8a5a2c }, b => b.add('chest', lathe([[.212, -.1], [.235, .06], [.235, .14], [.19, .236], [.11, .285]], 24), 0xffffff, { s: [1, 1, .84], col: (k, x, y) => { if (Math.floor((y + 1) * 14) % 2) k.set(0x3f8fd0); } }));
  w('b_pim', 'pim', { top: 0xffc391, pants: 0xe8485a, belt: 0xe8485a }, b => { b.add('chest', torus(.3, .1, 12, 36), 0xffffff, { p: [0, -.1, 0], s: [1.05, 1, 1], col: (k, x, y, z) => { if (Math.floor((Math.atan2(x, z) + 9) * 1.91) % 2) k.set(0xff5a5a); } }); });
  w('b_nessa', 'nessa', { top: 0x5fd0c4, pants: 0x5fd0c4 }, b => skirt(b, 0x5fd0c4, 0x3fa8a8, .36));
  w('b_sol', 'sol', { top: 0xff8a4a, pants: 0x2f8f88 }, b => { b.add('chest', lathe([[.212, -.1], [.235, .06], [.235, .14], [.19, .236], [.11, .285]], 24), 0xff8a4a, { s: [1, 1, .84], col: (k, x, y, z) => { if (S(x * 31) * S(y * 31 + 1) * C(z * 20) > .3) k.set(0xfff1c8); } }); shades(b, 0xf2b63c); });
  w('b_mei', 'mei', { hat: 'sun', hatC: 0xfff1dc, top: 0xff8fb0, pants: 0xffffff }, b => skirt(b, 0xffffff, 0xffc8d8, .3));
  w('b_otto', 'otto', { hat: 'none', top: 0xf2d23c, pants: 0x3a78c0 }, () => {});
  w('b_tilda', 'tilda', { hat: 'sun', top: 0x9a6fd0, pants: 0x9a6fd0 }, b => skirt(b, 0x9a6fd0, 0x7a4fb0, .32));
};
/** Tallow's box of wares: carried in, then set down beside his chair. */
export const wares = k => { k.rbox(.5, .34, .36, '#7a4a2c', { y: .19, r: .04 }); k.rbox(.54, .06, .4, '#4a2e1e', { y: .36, r: .02 }); for (const s of [-.16, .16]) k.rbox(.05, .36, .39, '#e7b64c', { x: s, y: .2, gloss: 1.4, r: .01 }); [['#ff4a5a', -.14], ['#a06cff', .02], ['#4ab4ff', .16]].forEach(([c, x]) => { k.ball(.065, c, { x, y: .45, glow: .9, gloss: .9 }); k.cyl(.022, .025, .06, '#e8dcc0', { x, y: .52, seg: 8 }); }); };
