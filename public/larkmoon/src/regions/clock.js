// The tower of the bell in the upside-down castle: the works of a great clock that stands still. Ledges, wheels, lifts and one tram lead round the wall
// up to the bell; its clapper is a piece of the moon.
import * as THREE from 'three';
import { mulberry, QUALITY } from '../shared.js';
import { Kit } from '../world/util.js';
import { carved, crescent, archShape, archFrame, motes, halo, T, S, C } from './carve.js';
import { moonShard } from './tower.js';

const ST = '#626b83', SD = '#48506a', SL = '#7d86a0', WOOD = '#43342f', DARK = '#2b2730', BR = '#6e6049', IRON = '#3f404c', PALE = '#8fa4cc';
const V = (...a) => new THREE.Vector3(...a);
/** Angles run from the back wall (0) to the right. stair, ledge: a piece of a ring (a0..a1). lift: the same, between two heights. tram: slides along the ring by `to`.
 *  gear: a wheel that lies flat, turns with w and takes along whoever stands on it. pend: where a pendulum crosses the ledge. */
export const WAY = [
  { t: 'stair', a0: -2.2, a1: -1.5, y0: 0, y: 2 }, { t: 'gear', a: -1.17, d: 7.7, R: 2.4, w: .42, y: 2 }, { t: 'ledge', a0: -.87, a1: -.45, y: 2 },
  { t: 'lift', a0: -.45, a1: -.12, y: 2, y1: 6.2, go: 2.8, stay: 1.9 }, { t: 'ledge', a0: -.12, a1: .62, y: 6.2, pend: [.3] },
  { t: 'tram', a0: .62, a1: .95, to: .48, y: 6.2, go: 2.6, stay: 1.8 }, { t: 'ledge', a0: 1.43, a1: 1.76, y: 6.2 }, { t: 'gear', a: 2.05, d: 7.7, R: 2.4, w: -.62, y: 6.2 },
  { t: 'ledge', a0: 2.35, a1: 3.18, y: 6.2, pend: [2.64, 2.93] }, { t: 'lift', a0: 3.18, a1: 3.51, y: 6.2, y1: 11, go: 3, stay: 1.7 }, { t: 'ledge', a0: 3.51, a1: 3.87, y: 11 },
  { t: 'gear', a: 4.2, d: 5.4, R: 2.8, w: .3, y: 11 },
];
export const CLOCK = { r: 12.5, r0: 6.6, r1: 9, bell: { x: 0, y: 12.7, z: 0 }, low: { x: 0, y: 1.7, z: -4.4 }, door: { x: -2.6, z: 10.4 }, crank: { x: 0, z: -2.4 }, rope: { x: 6.4, z: 4.6 }, L: 6.6, amp: .78, period: 3.5 };
/** outline of a wheel with n teeth, radius 1 */
function wheel(n, spokes, hub = .2, rim = .74, depth = .1) {
  const s = new THREE.Shape(), step = T / n; for (let i = 0; i < n; i++) for (const [q, r] of [[0, .9], [.18, 1], [.46, 1], [.64, .9]]) { const a = (i + q) * step; s[i || q ? 'lineTo' : 'moveTo'](C(a) * r, S(a) * r); }
  for (let i = 0; i < spokes; i++) { const h = new THREE.Path(), a = i / spokes * T + .09 * 5 / spokes, b = (i + 1) / spokes * T - .09 * 5 / spokes, m = 7; for (let j = 0; j <= m; j++) { const q = a + (b - a) * j / m; h[j ? 'lineTo' : 'moveTo'](C(q) * rim, S(q) * rim); } for (let j = m; j >= 0; j--) { const q = a + (b - a) * j / m; h.lineTo(C(q) * hub * 1.5, S(q) * hub * 1.5); } s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2);
}
/** a bell from the shoulder to the lip; its mouth is at y 0 */
export function bellGeo(R = 1, seg = 36) { const p = [[.02, 1.5], [.3, 1.49], [.47, 1.42], [.56, 1.28], [.6, 1.05], [.64, .75], [.71, .46], [.83, .2], [1, .04], [1.03, -.04], [.97, -.06], [.86, .06], [.7, .3], [.6, .7], [.52, 1.2], [.02, 1.34]].map(([x, y]) => new THREE.Vector2(x * R, y * R)); return new THREE.LatheGeometry(p, seg); }
/** a slab that follows the wall */
function slab(a0, a1, r0, r1, t) { const s = new THREE.Shape(), n = Math.max(3, Math.ceil((a1 - a0) / .09)), P = (a, r) => [S(a) * r, C(a) * r]; for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](...P(a0 + (a1 - a0) * i / n, r1)); for (let i = n; i >= 0; i--) s.lineTo(...P(a0 + (a1 - a0) * i / n, r0)); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -t, 0); }

export function buildClock(root) {
  const { r: R, r0, r1 } = CLOCK, r = mulberry(63), mat = carved({ inside: true }), k = new Kit(), seg = QUALITY ? 60 : 38, h = 34, on = (K, a, y, d, f) => { K.push(S(a) * d, y, -C(a) * d, -a); f(); K.pop(); };
  k.add(new THREE.CylinderGeometry(R, R, h, seg, 1, true), ST, { y: h / 2, ring: 1, vary: 0 }); k.cyl(R + .1, R + .1, .6, SD, { y: -.3, vary: 0, ring: 5 }, 56);
  for (let i = 0; i < 10; i++) on(k, (i + .5) / 10 * T, 0, R - .35, () => k.box(.8, h, .9, SD, { y: h / 2, ring: 3, vary: .04 }).box(1.3, 1, 1.3, SD, { y: .4, ring: 3 }));
  for (const y of [5.3, 12.2, 19.6, 27]) k.add(new THREE.TorusGeometry(R - .15, .24, 6, seg).rotateX(Math.PI / 2), SL, { y, vary: 0, ring: 3 });
  on(k, -2.9, 0, R - .7, () => { k.add(archFrame(0, 0, 4.6, 2.5, .36, 1), SL, { vary: 0, ring: 3 }).add(new THREE.ShapeGeometry(archShape(0, 0, 4.6, 2.5), 8), WOOD, { z: .05, vary: 0, ring: 3 }); for (const y of [.9, 2.7]) k.box(2.3, .16, .12, IRON, { y, z: .1, vary: 0 }); });
  // the great dial over the back wall: moonlight stands behind it
  on(k, 0, 17.6, R - .75, () => { k.add(new THREE.CircleGeometry(4.5, 44), '#8ea9dc', { glow: .42, vary: 0 }).add(new THREE.TorusGeometry(4.65, .34, 7, 52), SL, { ring: 3, vary: 0 }).add(new THREE.TorusGeometry(3.1, .07, 5, 44), IRON, { z: .1, vary: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * T; k.box(i % 3 ? .13 : .3, i % 3 ? .75 : 1.05, .14, IRON, { x: S(a) * 3.75, y: C(a) * 3.75, z: .1, rz: -a, vary: 0 }); } });
  // the floor: a worn dial, its hours still to be seen
  for (const s of [9.6, 9.35, 5.2]) k.add(new THREE.TorusGeometry(s, .025, 4, 72), '#5d6377', { y: .014, rx: 1.571, vary: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * T; k.box(i % 3 ? .1 : .26, .014, i % 3 ? .9 : 1.7, '#565c70', { x: S(a) * 7.7, z: -C(a) * 7.7, y: .01, ry: -a, vary: 0 }); }
  // old wheels leaning on the wall, and stones; nothing where one walks
  for (const [a, d, s, tilt] of [[1.05, 10.9, 1.5, .24], [1.36, 11.1, .95, .2]]) on(k, a, s * .95, d, () => k.push(0, 0, 0, 0, tilt).add(wheel(14, 5), IRON, { sx: s, sy: s, sz: s * 1.6, ring: 3, vary: .05 }).pop());
  for (let i = 0; i < 9; i++) { const a = .75 + r() * .9, d = 9.9 + r(), s = .18 + r() * .36; k.box(s * 1.5, s, s, SD, { x: S(a) * d, y: s * .4, z: -C(a) * d, ry: r() * 6, rz: r() * .5, ring: 3, vary: .1 }); }
  { const m = new THREE.Mesh(k.build(), mat); m.receiveShadow = true; m.name = 'bell tower'; root.add(m); }
  // the hands of the dial
  const hands = [[2.9, .2, 0], [2, .3, 0]].map(([l, w]) => { const q = new Kit(); q.box(w, l, .1, DARK, { y: l / 2 - .3, vary: 0 }).add(crescent(w * 1.5, w * .8, .1, Math.PI / 2, 1.8, 14, 5), DARK, { y: l - .2, vary: 0 }).cyl(.22, .22, .16, DARK, { rx: 1.571, vary: 0 }, 12); const m = new THREE.Mesh(q.build(), mat); m.position.set(0, 17.6, -(R - .75) + .3 + w); root.add(m); return m; });

  // ---------- wheels on the wall: one geometry, one draw ----------
  const gk = new Kit(); gk.add(wheel(18, 5), '#ffffff', { ring: 3, vary: 0 }).cyl(.2, .2, .2, '#ffffff', { rx: 1.571, vary: 0 }, 10); const spec = [[-.62, 9.3, 1.9, 1], [-.98, 10.75, 1.25, -1.52], [-.3, 12.3, .95, -2], [.62, 11, 1.55, 1], [.9, 9.4, 1.05, -1.48], [1.32, 11.9, 2.3, .8], [1.75, 9.9, 1.2, -1.53], [2.5, 11.6, 1.8, .9], [2.88, 13, 1.1, -1.47], [-1.75, 7.2, 2.1, .8], [-2.2, 9.1, 1.2, -1.4], [-1.5, 14.2, 2.4, -.6], [-2.35, 14.6, 1.6, .9]];
  const cogs = new THREE.InstancedMesh(gk.build(), mat, spec.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(), Z = V(), X = V(0, 0, 1), Y = V(0, 1, 0), col = new THREE.Color(); spec.forEach((o, i) => cogs.setColorAt(i, col.set(i % 3 === 1 ? IRON : i % 3 ? '#5d5442' : BR))); cogs.frustumCulled = false; root.add(cogs);
  function turnCogs(t) { spec.forEach(([a, y, s, w], i) => { const d = R - .75 - (i % 2) * .16; P.set(S(a) * d, y, -C(a) * d); Q.setFromAxisAngle(Y, -a).multiply(Q2.setFromAxisAngle(X, t * w * .5 + i)); cogs.setMatrixAt(i, M.compose(P, Q, Z.set(s, s, s * 1.5))); }); cogs.instanceMatrix.needsUpdate = true; } turnCogs(0);

  // ---------- the way up ----------
  const pend = [], edge = (K, a0, a1, y = 0) => { for (const q of [r0 + .07, r1 - .07]) K.add(slab(a0 + .01, a1 - .01, q - .035, q + .035, .05), PALE, { y: y + .03, glow: .32, vary: 0 }); };
  const parts = WAY.map((o, i) => {
    const q = new Kit(), g = new THREE.Group(); if (o.t === 'gear') { // a wheel with a deck of planks, so that no foot falls between the spokes
      q.push(0, -.16, 0, 0, Math.PI / 2).add(wheel(22, 6, .2, .8, .3 / o.R), BR, { sx: o.R, sy: o.R, sz: o.R, ring: 3, vary: 0 }).pop(); q.cyl(o.R * .83, o.R * .83, .16, '#4d4240', { y: -.09, ring: 3, vary: 0 }, 30).add(new THREE.TorusGeometry(o.R * .8, .05, 5, 40), PALE, { y: 0, rx: 1.571, glow: .32, vary: 0 }); for (let j = 0; j < 6; j++) q.box(.09, .03, o.R * .62, BR, { x: S(j / 6 * T) * o.R * .44, z: C(j / 6 * T) * o.R * .44, ry: j / 6 * T, vary: 0 });
      q.cyl(.42, .5, .12, IRON, { y: .03, vary: 0 }, 14).cyl(.24, .3, 2.2, IRON, { y: -1.2, vary: 0 }, 10).ball(.34, IRON, { y: -2.3 }, 1); }
    else if (o.t === 'stair') { const n = 8; for (let j = 0; j < n; j++) { const a = o.a0 + (o.a1 - o.a0) * j / n, b = o.a0 + (o.a1 - o.a0) * (j + 1) / n, y = (j + .6) / n * o.y; q.add(slab(a, b, r0, r1, y), j & 1 ? ST : SD, { y, ring: 3, vary: .05 }).add(slab(a + .004, a + .014, r0 + .1, r1 - .1, .03), PALE, { y: y + .015, glow: .3, vary: 0 }); } }
    else { const wood = o.t !== 'ledge', b = (o.a0 + o.a1) / 2, d = (r0 + r1) / 2; q.add(slab(o.a0, o.a1, r0, r1, wood ? .2 : .4), wood ? '#54443c' : SL, { ring: 3, vary: 0 }); edge(q, o.a0, o.a1); if (wood) { for (const s of [o.a0 + .02, o.a1 - .02]) q.add(slab(s - .018, s + .018, r0, r1, .3), IRON, { y: .02, vary: 0 }); }
      else { q.add(slab(o.a0 + .02, o.a1 - .02, r0 + .3, r1, .5), SD, { y: -.38, ring: 3, vary: 0 }); for (let a = o.a0 + .12; a < o.a1; a += .3) on(q, a, -1.1, 10.4, () => q.box(.26, .3, 4.4, WOOD, { y: .2, ring: 3 }).box(.22, .22, 3.3, WOOD, { y: -.6, z: .3, rx: -.55, ring: 3 })); }
      if (o.t === 'lift') for (const s of [o.a0 + .05, o.a1 - .05]) q.cyl(.045, .045, 26, IRON, { x: S(s) * (r1 - .1), z: -C(s) * (r1 - .1), y: 13, vary: 0 }, 5); if (o.t === 'lift') q.cyl(.05, .05, 1.1, IRON, { x: S(b) * (r1 - .1), z: -C(b) * (r1 - .1), y: .9, rz: 1.571, ry: -b, vary: 0 }, 5);
      if (o.t === 'tram') { for (const s of [o.a0 + .05, o.a1 - .05]) q.cyl(.05, .05, 4.6, IRON, { x: S(s) * (r1 - .1), z: -C(s) * (r1 - .1), y: 2.3, vary: 0 }, 5).cyl(.3, .3, .1, BR, { x: S(s) * (r1 - .1), z: -C(s) * (r1 - .1), y: 4.6, rx: 1.571, ry: -s, vary: 0 }, 12); void d; }
      for (const a of o.pend || []) { q.add(slab(a - .11, a + .11, r0 + .02, r1 - .02, .02), '#3a3140', { y: .022, vary: 0 }); for (const s of [-.115, .115]) q.add(slab(a + s - .006, a + s + .006, r0 + .05, r1 - .05, .03), '#ffb46a', { y: .035, glow: .55, vary: 0 }); pend.push({ a, y: o.y, i, ph: pend.length * .37, ang: 0 }); } }
    const m = new THREE.Mesh(q.build(), mat); m.castShadow = m.receiveShadow = true; g.add(m); root.add(g); if (o.t === 'gear') g.position.set(S(o.a) * o.d, o.y, -C(o.a) * o.d); else g.position.y = o.t === 'stair' ? 0 : o.y;
    return { ...o, i, g, off: 0, h: o.y, turn: 0, mid: o.t === 'gear' ? o.a : (o.a0 + o.a1) / 2, x: o.t === 'gear' ? S(o.a) * o.d : 0, z: o.t === 'gear' ? -C(o.a) * o.d : 0 }; });
  { const o = WAY[5], q = new Kit(); q.add(slab(o.a0 - .1, o.a1 + o.to + .1, r1 - .2, r1, .14), IRON, { y: o.y + 4.75, vary: 0 }); for (const a of [o.a0, o.a1 + o.to / 2, o.a1 + o.to]) on(q, a, o.y + 4.8, 10.5, () => q.box(.16, .16, 3.6, IRON, { vary: 0 })); const m = new THREE.Mesh(q.build(), mat); root.add(m); parts[5].rail = m; }
  // pendulums: a rod and a heavy lens of brass. They hang from beams across the ledge
  const pk = new Kit(); pk.cyl(.05, .05, CLOCK.L, IRON, { y: -CLOCK.L / 2, vary: 0 }, 6).add(new THREE.SphereGeometry(.86, 22, 12), BR, { y: -CLOCK.L, sx: .42, ring: 3, vary: 0 }).add(new THREE.TorusGeometry(.86, .07, 6, 26), '#8b7a5c', { y: -CLOCK.L, ry: 1.571, vary: 0 }).ball(.2, IRON, {}, 1); for (const s of [-1, 1]) pk.add(crescent(.42, .2, .06, 0, 1.9, 18, 5), '#9c8b6a', { y: -CLOCK.L, x: s * .35, ry: 1.571, vary: 0, glow: .12 });
  const bobs = new THREE.InstancedMesh(pk.build(), mat, pend.length); bobs.castShadow = true; bobs.frustumCulled = false; root.add(bobs);
  const swing = out => { pend.forEach((o, i) => { const d = (r0 + r1) / 2 + (1 - out) * 7; P.set(S(o.a) * d, o.y + CLOCK.L + .95, -C(o.a) * d); Q.setFromAxisAngle(Y, -o.a).multiply(Q2.setFromAxisAngle(V(1, 0, 0), o.ang)); bobs.setMatrixAt(i, M.compose(P, Q, Z.setScalar(out < .02 ? 0 : 1))); }); bobs.instanceMatrix.needsUpdate = true; };

  // ---------- the bell, and the piece that hangs in it ----------
  const bell = new THREE.Group(), bk = new Kit(), B = 2.25; bk.add(bellGeo(B, QUALITY ? 48 : 34), BR, { ring: 3, vary: 0 }); for (const [q, y, t] of [[.74, .42, .05], [.62, .92, .04], [.58, 1.2, .035]]) bk.add(new THREE.TorusGeometry(q * B, t, 5, 44), '#857556', { y: y * B, rx: 1.571, vary: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * T; bk.add(crescent(.24, .11, .06, 0, 1.9, 12, 5), '#857556', { x: S(a) * B * .655, z: C(a) * B * .655, y: .68 * B, ry: a, vary: 0 }); } bk.add(new THREE.TorusGeometry(.42, .13, 7, 20), IRON, { y: 1.62 * B, vary: 0 }).box(.5, .5, .5, IRON, { y: 1.8 * B }).cyl(.09, .09, 14, IRON, { y: 1.8 * B + 7, vary: 0 }, 6);
  { const m = new THREE.Mesh(bk.build(), mat); m.position.y = -1.8 * B; m.castShadow = true; bell.add(m); bell.position.set(0, CLOCK.bell.y + 1.8 * B, 0); root.add(bell); }
  { const q = new Kit(); for (const s of [-1, 1]) q.box(24, .7, .6, WOOD, { y: CLOCK.bell.y + 1.8 * B + .35, z: s * .75, ring: 3 }); const m = new THREE.Mesh(q.build(), mat); root.add(m); }
  const shard = new THREE.Mesh(moonShard(1.15), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#cfd9ee' })), glow = halo(0, 0, 0, 4, '#7fa8ff', .26); shard.rotation.set(2.8, .2, .2); root.add(shard, glow);
  // the crank that winds the clock; it sinks away before the fight
  const crank = new THREE.Group(), arm = new THREE.Group(), ck = new Kit(), ak = new Kit(); ck.cyl(.9, 1.1, .3, SD, { y: .15, ring: 3 }, 18).cyl(.34, .46, .8, IRON, { y: .6 }, 12); ak.cyl(.2, .2, .5, IRON, { y: 1.1 }, 10).add(new THREE.TorusGeometry(.95, .08, 6, 28), BR, { y: 1.2, rx: 1.571, vary: 0 }); for (let i = 0; i < 3; i++) ak.push(0, 1.2, 0, i / 3 * T).box(2.5, .1, .14, WOOD, { ring: 3 }).pop(); { const a = new THREE.Mesh(ck.build(), mat), b = new THREE.Mesh(ak.build(), mat); a.castShadow = b.castShadow = true; arm.add(b); crank.add(a, arm); } crank.position.set(CLOCK.crank.x, 0, CLOCK.crank.z); root.add(crank);
  // the rope of the bell, for the fight
  const rope = new THREE.Group(), rk = new Kit(); rk.cyl(.05, .05, 24, '#6b6254', { y: 13.4, vary: 0 }, 5).add(new THREE.TorusGeometry(.26, .06, 6, 18), BR, { y: 1.15, vary: 0 }).ball(.12, '#6b6254', { y: 1.45 }, 1); const pull = halo(0, 1.2, 0, 1.7, '#ffb46a', 0); rope.add(new THREE.Mesh(rk.build(), mat), pull); rope.position.set(CLOCK.rope.x, 0, CLOCK.rope.z); rope.visible = false; root.add(rope);
  // light: the dial, and one candle by the door
  root.add(new THREE.HemisphereLight('#6d84b8', '#38415c', .72)); const win = new THREE.SpotLight('#bcd2ff', 900, 60, .72, .8, 1.65); win.position.set(0, 19, -10.6); win.target.position.set(0, 0, 2); win.castShadow = true; win.shadow.mapSize.set(768, 768); win.shadow.bias = -.0008; win.shadow.normalBias = .05; win.shadow.camera.near = 2; const p = new THREE.PointLight('#a9c4fa', 60, 34, 1.5); p.position.set(0, 9, 2); const c = new THREE.PointLight('#ff9a48', 14, 9, 1.8); c.position.set(-4.7, 1.6, 8.6); root.add(win, win.target, p, c, halo(-5, 1.12, 9, 1.2, '#ff9238', .3));
  { const o = new Kit(); for (const [x, z, H, l] of [[-5, 9, .8, 1], [-5.3, 8.7, .45, 0], [-4.65, 9.25, .3, 0]]) { o.cyl(.1, .13, H, '#a49d8c', { x, z, y: H / 2, glow: l * .1 }, 8); if (l) o.ball(.075, '#ffb45c', { x, z, y: H + .15, sy: 2.1, glow: 2.2, vary: 0 }, 2); } root.add(new THREE.Mesh(o.build(), mat)); }
  root.add(motes({ w: 5, bays: [0], half: 5, y0: 15, y1: 0, dir: V(1, -.1, 0), h: 16, n: 170, rand: mulberry(14) }));
  return { parts, pend, swing, turnCogs, hands, bell, shard, glow, crank, arm, rope, pull, lamp: p };
}
