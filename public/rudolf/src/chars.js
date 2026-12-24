// The cast: Rudolf and the eight, elves and Santa. One skinned mesh each, all motion is procedural.
// Everybody faces +Z.
import * as THREE from 'three';
import { RigBuilder, spawnRig, creatureMat, Animator, sph, taper, limb, torus, cone, lathe } from './rig.js';
import { clamp, damp, lerp, smooth } from './shared.js';

const S = Math.sin, C = Math.cos, W = '#fffdf6';
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- reindeer ----------
export const TEAM = {
  rudolf:  { fur: '#a9622c', belly: '#f6dfba', antler: '#8d5a33', tip: '#f0cf96', cloth: '#1f9a5c', cloth2: '#f3f0e2', nose: '#d80a08', hero: true },
  dasher:  { fur: '#7c4a2a', belly: '#e9caa0', antler: '#5f3d27', tip: '#d6ad74', cloth: '#2f7be0', cloth2: '#ffffff', extra: 'band' },
  dancer:  { fur: '#c98a56', belly: '#fff0d8', antler: '#a87548', tip: '#ffe2b0', cloth: '#ef6fae', cloth2: '#ffe0ef', extra: 'bow' },
  vixen:   { fur: '#b4502a', belly: '#ffe3c4', antler: '#6d3b26', tip: '#e6b47a', cloth: '#7a45c9', cloth2: '#ffd76a', extra: 'mask' },
  comet:   { fur: '#6f6a80', belly: '#dcdcec', antler: '#4e4a63', tip: '#c9c6e6', cloth: '#1c9db0', cloth2: '#ffe07a', extra: 'star' },
  cupid:   { fur: '#bd7a48', belly: '#ffe8cc', antler: '#7f5233', tip: '#eac592', cloth: '#d8344a', cloth2: '#ffd4da' },
  prancer: { fur: '#8f5a36', belly: '#efd3ac', antler: '#6b452b', tip: '#ddb883', cloth: '#e08a24', cloth2: '#fff1cf' },
  donder:  { fur: '#5d3f2e', belly: '#d9b78f', antler: '#46301f', tip: '#c49c69', cloth: '#3d5fb8', cloth2: '#dfe8ff' },
  blitzen: { fur: '#d2a878', belly: '#fff5e2', antler: '#9b7550', tip: '#ffe9c4', cloth: '#e5c22e', cloth2: '#fffbe0' },
};
export const HARD = ['dasher', 'dancer', 'vixen', 'comet'];

function bakeDeer(o) {
  const r = new RigBuilder(), dark = '#3a2318';
  r.bone('root', null, 0, 0, 0).bone('body', 'root', 0, 0.72, 0).bone('neck', 'body', 0, 0.16, 0.3).bone('head', 'neck', 0, 0.36, 0.1).bone('nose', 'head', 0, -0.03, 0.52)
    .bone('earL', 'head', 0.27, 0.15, -0.06).bone('earR', 'head', -0.27, 0.15, -0.06).bone('eyes', 'head', 0, 0.04, 0.3).bone('tail', 'body', 0, 0.14, -0.44).bone('scarf', 'neck', 0.1, 0.06, -0.16).bone('harn', 'body', 0, 0, 0);
  for (const [n, x, z] of [['fl', 0.17, 0.24], ['fr', -0.17, 0.24], ['bl', 0.17, -0.25], ['br', -0.17, -0.25]]) r.bone(n, 'body', x, -0.14, z).bone(n + '2', n, 0, -0.24, 0);
  // body: warm belly below, darker saddle and a few snow spots on the rump
  const spots = [[0.2, 0.18, -0.3], [0.1, 0.27, -0.2], [0.27, 0.1, -0.16], [-0.2, 0.18, -0.3], [-0.1, 0.27, -0.2], [-0.27, 0.1, -0.16], [0, 0.3, -0.34]], be = new THREE.Color(o.belly), dk = new THREE.Color(o.fur).multiplyScalar(0.62);
  r.add('body', sph(0.37, 24, 18), o.fur, { s: [0.86, 0.84, 1.26], col: (c, x, y, z) => { c.lerp(dk, smooth(0.16, 0.3, y) * 0.55); c.lerp(be, smooth(-0.13, -0.26, y)); for (const s of spots) { const d = Math.hypot(x - s[0], y - s[1], z - s[2]); if (d < 0.075) c.lerp(be, 0.85); } } });
  r.add('neck', sph(0.24, 16, 12), o.belly, { p: [0, -0.05, 0.1], s: [0.95, 1.05, 0.72] }); // chest fluff
  r.add('neck', taper([[0, -0.14, -0.08], [0, 0.08, 0.0], [0, 0.3, 0.07]], t => lerp(0.24, 0.19, t), 6, 12), o.fur);
  for (let i = -2; i <= 2; i++) r.add('neck', cone(0.07, 0.16, 5), o.belly, { p: [i * 0.075, -0.12 - (2 - Math.abs(i)) * 0.03, 0.23 - Math.abs(i) * 0.03], r: [Math.PI - 0.35, 0, i * 0.12] });
  // head
  r.add('head', sph(0.37, 28, 20), o.fur, { s: [1.02, 0.95, 0.97], col: (c, x, y, z) => { c.lerp(dk, smooth(0.2, 0.36, y) * 0.35); c.lerp(be, smooth(-0.12, -0.26, y) * 0.9); c.lerp(be, smooth(0.13, 0.05, Math.hypot(Math.abs(x) - 0.16, (y - 0.06) * 0.8)) * smooth(0.12, 0.25, z) * 0.55); } });
  r.add('head', sph(0.215, 20, 14), o.belly, { p: [0, -0.12, 0.29], s: [1.08, 0.8, 0.95] });
  r.add('head', new THREE.TorusGeometry(0.062, 0.012, 5, 12, Math.PI), dark, { p: [0, -0.14, 0.494], r: [0.25, 0, Math.PI] });
  for (const s of [1, -1]) {
    r.add('head', sph(0.062, 10, 8), '#ff8f86', { p: [s * 0.245, -0.075, 0.255], s: [1, 0.7, 0.42], r: [0, s * 0.75, 0] });
    r.add('eyes', sph(0.088, 16, 12), '#140c14', { p: [s * 0.158, 0, 0.018], s: [0.82, 1.2, 0.5], r: [0, s * 0.42, 0] });
    r.add('eyes', sph(0.031, 8, 6), W, { p: [s * 0.158 + 0.018, 0.042, 0.066], emit: 0.9 }); r.add('eyes', sph(0.015, 6, 5), W, { p: [s * 0.158 - 0.026, -0.038, 0.062], emit: 0.7 });
    r.add('head', box(0.1, 0.022, 0.03), dark, { p: [s * 0.16, 0.185, 0.305], r: [-0.3, s * 0.42, s * (o.extra === 'mask' ? -0.34 : 0.16)] });
    const ear = s > 0 ? 'earL' : 'earR';
    r.add(ear, sph(0.12, 12, 8), o.fur, { p: [s * 0.13, 0.015, 0], s: [1.25, 0.6, 0.34], r: [0, 0, s * 0.25] }); r.add(ear, sph(0.08, 10, 7), '#f2a79a', { p: [s * 0.14, 0.012, 0.024], s: [1.2, 0.5, 0.28], r: [0, 0, s * 0.25] });
    const A = [[s * 0.11, 0.3, -0.03], [s * 0.2, 0.46, -0.08], [s * 0.31, 0.6, -0.05], [s * 0.29, 0.77, 0.02]], g = [o.tip, 0.45, 0.78], k = o.hero ? 1 : 1.06;
    const sc = p => p.map(v => [v[0] * k, 0.3 + (v[1] - 0.3) * k, v[2]]);
    r.add('head', taper(sc(A), t => 0.047 * (1 - t * 0.5), 10, 8), o.antler, { grad: g });
    r.add('head', taper(sc([[s * 0.17, 0.41, -0.06], [s * 0.2, 0.5, 0.05], [s * 0.18, 0.57, 0.13]]), t => 0.036 * (1 - t * 0.5), 6, 7), o.antler, { grad: g });
    r.add('head', taper(sc([[s * 0.28, 0.57, -0.05], [s * 0.4, 0.61, -0.02], [s * 0.45, 0.71, 0.01]]), t => 0.034 * (1 - t * 0.5), 6, 7), o.antler, { grad: g });
    for (const q of [A[3], [s * 0.18, 0.57, 0.13], [s * 0.45, 0.71, 0.01]]) r.add('head', sph(0.028, 8, 6), o.tip, { p: sc([q])[0] });
  }
  if (o.hero) for (let i = -1; i <= 1; i++) r.add('head', cone(0.06, 0.17, 6), o.fur, { p: [i * 0.055, 0.31 - Math.abs(i) * 0.02, 0.1], r: [0.75, 0, i * 0.4] }); // tuft
  r.add('nose', sph(o.hero ? 0.1 : 0.07, 18, 14), o.nose || '#2c1a17', { s: [1.12, 0.95, 0.9], emit: o.hero ? 1.1 : 0 }); r.add('nose', sph(0.024, 8, 6), W, { p: [0.035, 0.05, 0.07], emit: o.hero ? 1 : 0.4 });
  // scarf with stripes and a golden bell
  const st = new THREE.Color(o.cloth2);
  r.add('neck', torus(0.215, 0.07, 9, 26), o.cloth, { p: [0, 0.07, 0.01], r: [0.22, 0, 0], s: [1, 1.15, 1], col: (c, x, y, z) => { if (S(Math.atan2(z, x) * 7) > 0.55) c.copy(st); } });
  r.add('scarf', taper([[0, 0, 0], [0.05, -0.05, -0.12], [0.08, -0.17, -0.2], [0.07, -0.31, -0.23]], () => 0.062, 9, 6), o.cloth, { s: [1.3, 1, 0.7], col: (c, x, y) => { if (y < -0.24 || (y < -0.12 && y > -0.17)) c.copy(st); } });
  r.add('neck', sph(0.062, 12, 10), '#ffc93a', { p: [0, -0.02, 0.245], emit: 0.25 }); r.add('neck', box(0.07, 0.014, 0.02), '#7a4a12', { p: [0, -0.045, 0.295] });
  if (o.extra === 'band') r.add('head', torus(0.355, 0.038, 6, 26), o.cloth, { p: [0, 0.18, 0], r: [-0.12, 0, 0], s: [1, 1.2, 0.96] });
  if (o.extra === 'bow') for (const s of [1, -1]) r.add('head', cone(0.1, 0.19, 10), o.cloth, { p: [0.17 + s * 0.0, 0.34, 0.05], r: [0, 0, s * Math.PI / 2 + 0.25], s: [1, 1, 0.55] }); if (o.extra === 'bow') r.add('head', sph(0.05, 8, 6), o.cloth2, { p: [0.17, 0.34, 0.07] });
  if (o.extra === 'mask') r.add('head', new THREE.TorusGeometry(0.1, 0.03, 6, 14), '#4d2a78', { p: [0.155, 0.045, 0.31], r: [0, 0.42, 0], s: [1, 1.15, 0.6] }).add('head', new THREE.TorusGeometry(0.1, 0.03, 6, 14), '#4d2a78', { p: [-0.155, 0.045, 0.31], r: [0, -0.42, 0], s: [1, 1.15, 0.6] });
  if (o.extra === 'star') for (let i = 0; i < 5; i++) r.add('head', cone(0.035, 0.11, 4), '#ffe27a', { p: [0, 0.37, 0.12], r: [0.35, 0, i * 1.2566], emit: 0.9 });
  r.add('tail', sph(0.12, 12, 9), o.fur, { p: [0, 0.03, -0.05], s: [0.85, 1.1, 0.8], grad: [W, 0.02, 0.1] });
  for (const n of ['fl', 'fr', 'bl', 'br']) {
    r.add(n, limb(0.24, n[0] === 'b' ? 0.125 : 0.105, 0.085, 0.07, 10), o.fur, { grad: [dk, -0.05, -0.24] });
    r.add(n + '2', limb(0.2, 0.072, 0.064, 0.066, 10), o.fur, { grad: [o.belly, -0.05, -0.16] }); r.add(n + '2', lathe([[0, -0.34], [0.088, -0.34], [0.094, -0.31], [0.07, -0.21], [0, -0.2]], 12), dark);
  }
  // harness, scaled away until needed
  r.add('harn', torus(0.335, 0.03, 6, 26), '#c8202c', { r: [Math.PI / 2, 0, 0], s: [0.97, 0.97, 1], p: [0, 0, 0.06] }).add('harn', torus(0.3, 0.024, 6, 24), '#c8202c', { r: [Math.PI / 2, 0, 0], s: [1, 1, 1], p: [0, 0, -0.24] });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; r.add('harn', sph(0.038, 8, 7), '#ffd04a', { p: [S(a) * 0.335, C(a) * 0.335, 0.07], emit: 0.45 }); }
  return r.bake();
}
const bakes = {};
export function createDeer(id) {
  const o = TEAM[id], mat = creatureMat({ height: 1.9, rim: 0x9fc4ff, rimK: 0.55 }), rig = spawnRig(bakes[id] ||= bakeDeer(o), mat, 1.5, 0.9), an = new Animator(rig, {}), u = mat.userData.u;
  let ph = 0, air = 0, blink = 2, t = Math.random() * 9, lk = 0, gl = 0, sl = 0, dg = 0, sq = 0, harness = 0, flyK = 0, sleep = 0; const P = {};
  const api = {
    id, top: rig.top, mesh: rig.mesh, b: rig.b, u, o, squash: v => { sq = v; }, onStep: null,
    setHarness(v) { harness = v ? 1 : 0; },
    /** speed m/s, air bool, vy, glide, slide, dig 0..1, fly, look [yaw,pitch], dance, happy, sleep, nose power */
    update(dt, s = {}) {
      t += dt; const sp = s.speed || 0, run = smooth(2.5, 6.5, sp), mv = clamp(sp / 1.6), p0 = ph; ph += dt * (3.2 + sp * 1.28) * (mv > 0.05 || s.fly ? 1 : 0); flyK = damp(flyK, s.fly ? 1 : 0, 5, dt);
      air = damp(air, s.air ? 1 : 0, 14, dt); gl = damp(gl, s.glide ? 1 : 0, 9, dt); sl = damp(sl, s.slide ? 1 : 0, 8, dt); dg = damp(dg, s.dig ? 1 : 0, 12, dt); sleep = damp(sleep, s.sleep ? 1 : 0, 4, dt); sq = damp(sq, 0, 9, dt);
      const g = 1 - air, gait = mv * g * (1 - sl); an.reset();
      const leg = (n, off, amp) => { const a = S(ph + off), li = Math.max(0, C(ph + off)); an.rot(n, a * amp * gait - 0.12 * gait, 0, 0); an.rot(n + '2', li * (0.5 + run * 0.7) * gait * (n[0] === 'f' ? 1 : -1) * (n[0] === 'f' ? 1 : -0.9), 0, 0); };
      const trot = [0, Math.PI, Math.PI, 0], gal = [0, 0.7, 3.5, 4.1], amp = lerp(0.45, 0.95, run);
      ['fl', 'fr', 'bl', 'br'].forEach((n, i) => leg(n, lerp(trot[i], gal[i], run), amp));
      // airborne: stretch up, tuck down; gliding paddles gently
      const st = clamp((s.vy || 0) / 8, -1, 1) * 0.5 + 0.35, pd = gl * 0.4;
      an.rot('fl', -air * (0.7 * st + 0.35) + S(t * 9) * pd, 0, 0); an.rot('fr', -air * (0.9 * st + 0.25) + S(t * 9 + 2) * pd, 0, 0); an.rot('bl', air * (0.8 * st + 0.3) + S(t * 9 + 3) * pd, 0, 0); an.rot('br', air * (0.6 * st + 0.45) + S(t * 9 + 5) * pd, 0, 0);
      an.rot('fl2', air * 0.8, 0, 0); an.rot('fr2', air * 0.6, 0, 0); an.rot('bl2', air * 0.5, 0, 0); an.rot('br2', air * 0.7, 0, 0);
      // sleigh flight: big slow gallop
      if (flyK > 0.01) { ['fl', 'fr', 'bl', 'br'].forEach((n, i) => { const a = ph * 0.62 + gal[i]; an.rot(n, (S(a) * 0.85 - (i < 2 ? 0.45 : -0.3)) * flyK, 0, 0); an.rot(n + '2', (0.55 + 0.5 * C(a)) * flyK, 0, 0); }); an.pos('body', 0, S(ph * 0.62) * 0.07 * flyK, 0); an.rot('body', (S(ph * 0.62 + 1) * 0.08 - 0.05) * flyK, 0, 0); }
      const bob = Math.abs(S(ph)) * 0.055 * gait + S(ph * 2) * 0.035 * run * gait;
      an.pos('body', 0, bob + S(t * 2.1) * 0.008 * (1 - mv), 0); an.rot('body', S(ph + 0.6) * 0.11 * run * gait - air * clamp((s.vy || 0) / 14, -0.5, 0.5), 0, (s.lean || 0));
      an.scl('body', 1 + sq * 0.16, 1 - sq * 0.24, 1 + sq * 0.14);
      an.rot('neck', -S(ph + 0.9) * 0.13 * run * gait + 0.1 * run * g, 0, 0); an.rot('head', S(t * 1.6) * 0.025 + air * 0.1, (s.look?.[0] || 0) * 0.7 + S(t * 0.7) * 0.06 * (1 - mv), S(t * 0.9) * 0.03 + (s.tilt || 0)); an.rot('neck', (s.look?.[1] || 0), (s.look?.[0] || 0) * 0.4, 0);
      if (sl > 0.01) { an.pos('body', 0, -0.36 * sl, 0); for (const n of ['fl', 'fr']) an.rot(n, -1.35 * sl, 0, (n === 'fl' ? 0.35 : -0.35) * sl); for (const n of ['bl', 'br']) an.rot(n, 1.3 * sl, 0, (n === 'bl' ? 0.35 : -0.35) * sl); an.rot('head', -0.25 * sl, 0, 0); }
      if (dg > 0.01) { an.rot('body', 0.3 * dg, 0, 0); an.rot('neck', 0.55 * dg, 0, 0); an.rot('fl', (-0.5 + S(t * 26) * 0.7) * dg, 0, 0); an.rot('fr', (-0.5 - S(t * 26) * 0.7) * dg, 0, 0); }
      if (sleep > 0.01) { an.pos('body', 0, -0.42 * sleep, 0); for (const n of ['fl', 'fr']) { an.rot(n, -1.45 * sleep, 0, 0); an.rot(n + '2', 1.9 * sleep, 0, 0); } for (const n of ['bl', 'br']) { an.rot(n, 1.0 * sleep, 0, 0); an.rot(n + '2', -1.9 * sleep, 0, 0); } an.rot('neck', 0.25 * sleep, 0, 0); an.rot('head', 0.2 * sleep, 0.3 * sleep, 0.12 * sleep); }
      if (s.dance) { const k = s.dance; an.rot('body', 0, S(t * 5) * 0.25 * k, S(t * 10) * 0.08 * k); an.pos('body', 0, Math.abs(S(t * 5)) * 0.14 * k, 0); an.rot('fl', -0.7 * Math.max(0, S(t * 5)) * k, 0, 0); an.rot('fr', -0.7 * Math.max(0, -S(t * 5)) * k, 0, 0); an.rot('head', 0, 0, S(t * 5) * 0.2 * k); }
      if (s.happy) { an.pos('body', 0, Math.abs(S(t * 7)) * 0.2 * s.happy, 0); an.rot('body', -0.16 * Math.abs(S(t * 7)) * s.happy, 0, 0); an.rot('fl', -0.5 * s.happy * Math.abs(S(t * 7)), 0, 0); an.rot('fr', -0.6 * s.happy * Math.abs(S(t * 7)), 0, 0); }
      const flop = S(ph * 2 + 1) * 0.18 * gait + air * 0.5 * clamp(-(s.vy || 0) / 8, -0.6, 1); an.rot('earL', 0, 0, S(t * 1.3) * 0.06 + flop + gl * 0.3); an.rot('earR', 0, 0, -S(t * 1.3 + 0.5) * 0.06 - flop - gl * 0.3);
      an.rot('tail', 0, S(t * (s.happy || mv ? 13 : 3)) * (0.15 + mv * 0.35), 0); an.rot('scarf', -(0.25 + 0.85 * smooth(1, 8, sp + (s.fly ? 9 : 0) + air * 4)) + S(t * 11) * 0.09 * mv, S(t * 7) * 0.16 * (mv + flyK), 0);
      blink -= dt; if (blink < 0) blink = 1.6 + Math.random() * 3.4; const bl = sleep > 0.4 ? 0.12 : blink < 0.13 ? 0.12 : s.happy ? 0.62 : 1; an.scl('eyes', 1, bl, 1);
      an.scl('harn', harness || 1e-3, harness || 1e-3, harness || 1e-3); const np = s.nose || 0; lk = damp(lk, np, 9, dt); an.scl('nose', 1 + lk * 0.22 + S(t * 8) * 0.03 * lk, 1 + lk * 0.22 + S(t * 8) * 0.03 * lk, 1 + lk * 0.1);
      if (o.hero) u.uGlow.value = 0.5 + S(t * 3) * 0.08 + lk * 1.2;
      an.update(dt); if (gait > 0.4 && Math.floor(ph / Math.PI) !== Math.floor(p0 / Math.PI)) api.onStep?.(Math.floor(ph / Math.PI) % 2);
      return P;
    },
  };
  return api;
}

// ---------- elves and Santa ----------
function bakePerson(o) {
  const r = new RigBuilder(), k = o.santa, H = k ? 1.32 : 1; // body sizes
  const hip = k ? 0.42 : 0.36;
  r.bone('root', null, 0, 0, 0).bone('body', 'root', 0, hip, 0).bone('head', 'body', 0, k ? 0.78 : 0.5, 0).bone('hat', 'head', 0, k ? 0.42 : 0.36, -0.06).bone('hat2', 'hat', 0, 0.2, -0.05).bone('eyes', 'head', 0, k ? 0.12 : 0.06, k ? 0.3 : 0.27)
    .bone('armL', 'body', k ? 0.36 : 0.19, k ? 0.62 : 0.36, 0).bone('armL2', 'armL', 0, k ? -0.27 : -0.2, 0).bone('armR', 'body', k ? -0.36 : -0.19, k ? 0.62 : 0.36, 0).bone('armR2', 'armR', 0, k ? -0.27 : -0.2, 0)
    .bone('legL', 'body', k ? 0.17 : 0.1, 0, 0).bone('legR', 'body', k ? -0.17 : -0.1, 0, 0);
  const skin = o.skin || '#f7c39c', coat = o.coat, trim = o.trim || W;
  if (k) {
    r.add('body', lathe([[0, -0.1], [0.4, -0.08], [0.47, 0.1], [0.485, 0.28], [0.42, 0.52], [0.27, 0.72], [0, 0.76]], 26), coat); r.add('body', torus(0.435, 0.075, 8, 28), W, { p: [0, -0.06, 0] });
    r.add('body', torus(0.475, 0.05, 6, 28), '#33211d', { p: [0, 0.24, 0], s: [1.01, 1.3, 1.01] }); r.add('body', box(0.2, 0.16, 0.06), '#ffcb3d', { p: [0, 0.24, 0.5], emit: 0.2 }); r.add('body', box(0.11, 0.08, 0.07), '#33211d', { p: [0, 0.24, 0.505] });
    for (let i = 0; i < 6; i++) r.add('body', sph(0.075, 8, 6), W, { p: [0, 0.34 + i * 0.075, 0.46 - i * i * 0.0085], s: [1, 1, 0.7] });
    r.add('head', sph(0.33, 24, 18), skin, { p: [0, 0.1, 0], s: [1, 0.95, 0.95] });
    for (const [x, y, z, q] of [[0, -0.13, 0.27, 0.2], [0.15, -0.06, 0.25, 0.16], [-0.15, -0.06, 0.25, 0.16], [0.25, 0.02, 0.14, 0.13], [-0.25, 0.02, 0.14, 0.13], [0.09, -0.27, 0.27, 0.15], [-0.09, -0.27, 0.27, 0.15], [0, -0.38, 0.27, 0.11], [0.29, 0.14, 0.02, 0.1], [-0.29, 0.14, 0.02, 0.1]]) r.add('head', sph(q, 12, 9), '#fbf8f2', { p: [x, y, z], grad: ['#ffffff', y - q, y + q] });
    for (const s of [1, -1]) { r.add('head', sph(0.1, 10, 8), '#fffefa', { p: [s * 0.085, 0.015, 0.345], s: [1.15, 0.6, 0.7], r: [0, 0, -s * 0.3] }); r.add('head', sph(0.07, 10, 8), '#ff9d8c', { p: [s * 0.2, 0.09, 0.245], s: [1, 0.8, 0.5] }); r.add('head', sph(0.055, 8, 6), W, { p: [s * 0.12, 0.23, 0.28], s: [1.3, 0.5, 0.6], r: [0, 0, s * -0.15] }); }
    r.add('head', sph(0.068, 12, 9), '#ff8a76', { p: [0, 0.085, 0.345] });
  } else {
    r.add('body', lathe([[0, -0.08], [0.25, -0.1], [0.23, 0.05], [0.18, 0.2], [0.15, 0.4], [0, 0.44]], 18), coat); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; r.add('body', cone(0.075, 0.13, 4), trim, { p: [S(a) * 0.225, -0.07, C(a) * 0.225], r: [Math.PI, a, 0] }); }
    r.add('body', torus(0.205, 0.028, 6, 20), '#4a2c1c', { p: [0, 0.13, 0] }); r.add('body', box(0.075, 0.07, 0.03), '#ffcb3d', { p: [0, 0.13, 0.225], emit: 0.2 }); r.add('body', torus(0.13, 0.05, 6, 16), trim, { p: [0, 0.4, 0] });
    r.add('head', sph(0.3, 24, 18), skin, { p: [0, 0.05, 0], s: [1, 0.94, 0.96] });
    r.add('head', sph(0.31, 20, 14), o.hair, { p: [0, 0.1, -0.05], s: [1.02, 0.93, 0.95] }); for (let i = -2; i <= 2; i++) r.add('head', sph(0.085, 8, 6), o.hair, { p: [i * 0.095, 0.24 - Math.abs(i) * 0.03, 0.2 - Math.abs(i) * 0.025], s: [1, 0.8, 0.7] });
    for (const s of [1, -1]) { r.add('head', cone(0.075, 0.27, 7), skin, { p: [s * 0.26, 0.04, -0.01], r: [0, 0, -s * 1.25], s: [1, 1, 0.5] }); r.add('head', sph(0.05, 8, 6), '#ff9184', { p: [s * 0.19, -0.03, 0.225], s: [1, 0.7, 0.5] }); }
    r.add('head', sph(0.042, 8, 7), '#f39b7e', { p: [0, 0.0, 0.3] }); r.add('head', new THREE.TorusGeometry(0.055, 0.011, 5, 10, Math.PI), '#6b2c22', { p: [0, -0.055, 0.283], r: [0.2, 0, Math.PI] });
  }
  for (const s of [1, -1]) { const x = k ? 0.115 : 0.115; r.add('eyes', sph(k ? 0.042 : 0.056, 12, 9), '#1b1016', { p: [s * x, 0, 0], s: [0.85, 1.2, 0.5] }); r.add('eyes', sph(0.018, 6, 5), W, { p: [s * x + 0.014, 0.024, 0.026], emit: 0.8 }); }
  const hr = k ? 0.29 : 0.265, hc = o.hat || coat; r.add('hat', torus(hr, 0.066, 8, 24), k ? W : trim, { p: [0, -0.13, 0.06], r: [-0.12, 0, 0] });
  r.add('hat', lathe([[hr, -0.13], [hr * 0.86, 0.02], [hr * 0.55, 0.2], [0, 0.22]], 18), hc, { r: [-0.12, 0, 0], p: [0, 0, 0.05] }); r.add('hat2', cone(hr * 0.55, 0.32, 12), hc, { r: [-0.5, 0, 0.1] }); r.add('hat2', sph(0.07, 10, 8), k ? W : '#ffd04a', { p: [-0.035, 0.3, -0.165], emit: k ? 0 : 0.35 });
  const al = k ? 0.27 : 0.2, ar = k ? 0.13 : 0.07;
  for (const s of ['L', 'R']) { r.add('arm' + s, limb(al, ar, ar * 0.95, ar * 0.9, 10), coat); r.add('arm' + s + '2', limb(al * 0.75, ar * 0.9, ar * 0.9, ar * 0.9, 10), coat); r.add('arm' + s + '2', torus(ar * 0.9, k ? 0.05 : 0.026, 6, 14), k ? W : trim, { p: [0, -al * 0.75, 0] }); r.add('arm' + s + '2', sph(ar * 0.98, 10, 8), k ? '#2f8a4d' : skin, { p: [0, -al * 0.98, 0] }); }
  const lt = o.tights || '#e8e4da'; for (const s of ['L', 'R']) { const lh = hip; r.add('leg' + s, limb(lh - 0.1, k ? 0.16 : 0.08, k ? 0.13 : 0.06, k ? 0.13 : 0.055, 10), k ? coat : lt, k ? {} : { col: (c, x, y) => { if (S(y * 60) > 0) c.set(trim === W ? '#d23b3b' : trim); } }); r.add('leg' + s, sph(k ? 0.15 : 0.085, 12, 9), k ? '#2b1c1a' : '#7a3f22', { p: [0, -lh + (k ? 0.12 : 0.07), 0.04], s: [1, 0.85, 1.4] }); if (!k) r.add('leg' + s, sph(0.035, 8, 6), '#ffd04a', { p: [0, -lh + 0.14, 0.17], emit: 0.3 }); if (k) r.add('leg' + s, torus(0.135, 0.045, 6, 16), W, { p: [0, -lh + 0.27, 0] }); }
  if (o.hammer) { r.add('armR2', new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), '#8a5a34', { p: [0, -0.22, 0.12], r: [Math.PI / 2, 0, 0] }); r.add('armR2', box(0.09, 0.17, 0.09), '#9fb0c4', { p: [0, -0.22, 0.29] }); }
  return r.bake();
}
export const ELVES = {
  pip: { coat: '#2f9a4e', hat: '#2f9a4e', trim: '#ffd85c', hair: '#c9632a', name: 'Pip' }, juni: { coat: '#c7313c', hat: '#c7313c', hair: '#4a2a1c', skin: '#c98a5f', name: 'Juniper' },
  wick: { coat: '#2c6fc0', hat: '#2c6fc0', trim: '#e9f4ff', hair: '#f0c665', name: 'Wick' }, fern: { coat: '#7c46b8', hat: '#7c46b8', trim: '#ffd9f2', hair: '#2b1c22', skin: '#8f5b3d', hammer: true, name: 'Fern' }, toby: { coat: '#e08a24', hat: '#2f9a4e', hair: '#a03a22', name: 'Toby' },
};
export function createPerson(id) {
  const o = id === 'santa' ? { santa: true, coat: '#c4141f' } : ELVES[id], mat = creatureMat({ height: 1.6, rim: 0x9fc4ff, rimK: 0.5 }), rig = spawnRig(bakes[id] ||= bakePerson(o), mat, 1.3, 0.8), an = new Animator(rig, {}); let t = Math.random() * 9, ph = 0, blink = 2, mvk = 0;
  return { id, name: o.name || 'Santa', top: rig.top, mesh: rig.mesh, b: rig.b, u: mat.userData.u,
    update(dt, s = {}) {
      t += dt; const sp = s.speed || 0; ph += dt * (4 + sp * 2.6); mvk = damp(mvk, clamp(sp / 1.2), 9, dt); an.reset(); const w = mvk, big = o.santa ? 0.7 : 1;
      an.rot('legL', S(ph) * 0.75 * w, 0, 0); an.rot('legR', -S(ph) * 0.75 * w, 0, 0); an.rot('armL', -S(ph) * 0.65 * w, 0, 0.16 + (o.santa ? 0.22 : 0.06)); an.rot('armR', S(ph) * 0.65 * w, 0, -0.16 - (o.santa ? 0.22 : 0.06)); an.rot('armL2', -0.25, 0, 0); an.rot('armR2', -0.25, 0, 0);
      an.pos('body', 0, Math.abs(S(ph)) * 0.05 * w + S(t * 2) * 0.008, 0); an.scl('body', 1, 1 + S(t * 2) * 0.012, 1 + S(t * 2) * 0.008); an.rot('body', 0, 0, S(ph) * 0.05 * w); an.rot('head', S(t * 1.3) * 0.03 + (s.look?.[1] || 0), S(t * 0.6) * 0.12 * (1 - w) + (s.look?.[0] || 0), S(t * 0.9) * 0.04);
      if (s.talk) { an.rot('head', S(t * 9) * 0.05, 0, S(t * 4.3) * 0.05); an.rot('armR', -0.7 - S(t * 4) * 0.25, 0, -0.2); an.rot('armR2', -0.7, 0, 0); }
      if (s.cheer) { const j = Math.abs(S(t * 6 + (o.santa ? 1 : 0))); an.pos('body', 0, j * 0.22 * big, 0); an.rot('armL', -2.7 + S(t * 12) * 0.25, 0, 0.35); an.rot('armR', -2.7 - S(t * 12) * 0.25, 0, -0.35); an.rot('legL', j * 0.4, 0, 0); an.rot('legR', -j * 0.4, 0, 0); }
      if (s.wave) { an.rot('armR', -2.6, 0, -0.35 + S(t * 9) * 0.35); }
      if (s.hammer) { const h = (t * 1.7) % 1, q = h < 0.65 ? -1.9 * smooth(0, 0.6, h) : -1.9 * (1 - smooth(0.65, 0.75, h)); an.rot('armR', q - 0.5, 0, 0); an.rot('body', 0.12 + q * -0.04, 0, 0); }
      if (s.sit) { an.rot('legL', -1.45, 0.15, 0); an.rot('legR', -1.45, -0.15, 0); an.rot('armL', -0.95 + S(t * 5) * 0.08, 0, 0); an.rot('armR', -0.95 - S(t * 5) * 0.08, 0, 0); }
      an.rot('hat', S(t * 1.7) * 0.03 - 0.05 * w, 0, S(t * 1.2) * 0.04); an.rot('hat2', S(t * 2.3 + 1) * 0.09 - 0.3 * w - (s.sit ? 0.5 : 0), 0, S(t * 1.9) * 0.12);
      blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3.5; an.scl('eyes', 1, blink < 0.12 ? 0.1 : s.cheer ? 0.55 : 1, 1); an.update(dt);
    },
  };
}
