// The tower of books in the upside-down castle: one dark round wall of old bindings, a broken way up, and a piece of the moon caught at the top.
import * as THREE from 'three';
import { mulberry, QUALITY, U } from '../shared.js';
import { Kit } from '../world/util.js';
import { beam } from './kit.js';
import { carved, crescent, archShape, archFrame, moonSkin, motes, halo, T, S, C } from './carve.js';

const ST = '#6d758c', SD = '#535a70', SL = '#838ba1', WOOD = '#43342f', DARK = '#2c2325', BR = '#6f5f45', IRON = '#3f404c';
const BOOKS = ['#4a3a34', '#3e3e46', '#52463d', '#443a40', '#3c403f', '#5a5046', '#46343a', '#3a3c48'];
export const TOWER = { r: 12.5, h: 44, shard: { x: .4, y: 16.6, z: -4.6 }, low: { x: 0, y: 3.3, z: -6.6 }, door: { x: -2.6, z: 10.4 }, lamps: [[5.2, 4.4], [-5.6, 4.2], [4.6, -5.4]], n: 14, safe: i => i % 4 === 2 || i === 13 };
/** the i-th step of the way up: angle, distance from the middle, height of its top */
export const STEP = i => { const a = -1.62 + i * .232, d = 8.6 - i * .13; return { a, d, x: S(a) * d, z: -C(a) * d, y: 1.11 + i * 1.02 }; };
const V = (...a) => new THREE.Vector3(...a);
/** a broken quarter of the moon: old cratered skin, a rough bright break */
export function moonShard(R = 2.9) {
  const g = new THREE.IcosahedronGeometry(R, 34), p = g.attributes.position, v = V(), N = a => V(...a).normalize(), rr = mulberry(19), cr = [[-.5, .2, .85, .2], [-.12, .62, .8, .13], [-.95, .4, .35, .22], [-.42, -.5, .85, .12], ...Array.from({ length: 34 }, () => [-rr() * 1.2 + .25, rr() * 2 - 1, rr() * 1.1 - .1, .025 + rr() * rr() * .075])].map(([x, y, z, r]) => { const n = N([x, y, z]); return [n.x * R, n.y * R, n.z * R, r * R]; });
  moonSkin(g, cr, { deep: .22, scale: 1.1 }); const col = g.attributes.color, glow = new Float32Array(p.count * 2), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) glow[i * 2] = .34; for (const [q, d] of [[N([.8, -.5, .3]), .08], [N([.72, .68, -.05]), .42]]) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const o = v.dot(q) - d * R; if (o <= 0) continue; const f = v.clone().addScaledVector(q, -v.dot(q)), j = .5 + .25 * S(f.x * 2.2 + f.z * 2.9) + .25 * S(f.y * 3.4 - f.x * 1.7 + 1), e = f.length() / R; v.addScaledVector(q, -o - .5 * j * Math.max(0, 1 - e * e)); p.setXYZ(i, v.x, v.y, v.z); c.set('#dfebff').lerp(new THREE.Color('#5f82c0'), j * 1.05).multiplyScalar(1.32); col.setXYZ(i, c.r, c.g, c.b); glow[i * 2] = .75; }
  g.computeVertexNormals(); g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 2)); return g;
}
export function buildTower(root) {
  const { r: R, h } = TOWER, r = mulberry(12), mat = carved({ inside: true }), k = new Kit(), arc = Math.PI, seg = QUALITY ? 64 : 40, q = TOWER.shard;
  const hoop = (rad, t, y, c) => k.add(new THREE.TorusGeometry(rad, t, 6, seg, arc * 2).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + arc), c, { y, vary: 0, ring: 3 });
  k.add(new THREE.CylinderGeometry(R, R, h, seg, 1, true, Math.PI - arc, arc * 2), ST, { y: h / 2, ring: 2, vary: 0 }); k.cyl(R + .1, R + .1, .6, SD, { y: -.3, vary: 0, ring: 5 }, 64);
  const on = (a, y, d, f) => { k.push(S(a) * d, y, -C(a) * d, -a); f(); k.pop(); };
  // the wall of books: four rings of shelves between stone piers; only the bay in the middle is left for a window
  const bays = 13, da = arc * 2 / bays, W = 2 * R * Math.sin(da / 2) - .4, D = 1, rows = 5, tierH = 7.6; for (let b = 0; b <= bays; b++) { const a = -arc + b * da; on(a, 0, R - .55, () => { k.box(.62, 31, 1.3, SD, { y: 15.5, ring: 3, vary: .03 }).box(1.1, 1.1, 1.6, SD, { y: .5, ring: 3 }).box(1.15, .5, 1.6, SD, { y: 31 }); }); }
  for (let b = 0; b < bays; b++) for (let t = 0; t < 4; t++) { const a = -arc + (b + .5) * da, Y = .4 + t * tierH; if ((b === 6 && t > 1) || (!b && !t)) continue; on(a, Y, R * Math.cos(da / 2) - .35, () => { k.box(W + .3, tierH - .3, .1, DARK, { y: tierH / 2, z: -D / 2 }); const H = (tierH - .6) / rows; for (let i = 0; i <= rows; i++) k.box(W + .1, .13, D, WOOD, { y: .3 + i * H, ring: 3, vary: .1 }); k.box(.12, tierH - .5, D, WOOD, { x: 0, y: tierH / 2, ring: 3 });
      for (let i = 0; i < rows; i++) for (const s of [-1, 1]) { let x = s < 0 ? -W / 2 + .05 : .1; const end = s < 0 ? -.1 : W / 2 - .05, tone = r() * 8 | 0, y1 = .3 + (i + 1) * H - .07; if (r() < .05) continue; while (x < end - .12) { if (r() < .07) { x += .3 + r() * .9; continue; } const w = .09 + r() * .17, bh = H * (.5 + r() * .36), lean = r() < .06 ? .22 : 0; k.box(w * .94, bh, D * (.55 + r() * .16), BOOKS[r() < .7 ? tone : r() * 8 | 0], { x: x + w / 2 + lean * .3, y: y1 - bh / 2, z: .08, rz: lean, vary: .22 }); x += w + lean * .9; } } }); }
  on(-arc + da / 2, 0, R - .7, () => { k.add(archFrame(0, 0, 4.6, 2.5, .36, 1), SL, { vary: 0, ring: 3 }).add(new THREE.ShapeGeometry(archShape(0, 0, 4.6, 2.5), 8), WOOD, { z: .05, vary: 0, ring: 3 }).box(4.4, 2.6, .5, SD, { y: 6.2, z: -.3, ring: 1 }); for (const y of [.9, 2.7]) k.box(2.3, .16, .12, IRON, { y, z: .1, vary: 0 }); }); // the door back to the hall
  for (let t = 1; t <= 4; t++) hoop(R - .9, .22, .4 + t * tierH, SD);
  // one tall window whose point is at the bottom
  on(0, 0, R - .35, () => { k.add(new THREE.ShapeGeometry(archShape(0, 31, 16.4, 3.6), 10), '#8fa9d8', { z: .1, glow: .3, vary: 0 }).add(archFrame(0, 31, 16.4, 3.6, .4, 1.1), SL, { ring: 3, vary: 0, z: .2 }); k.box(.16, 14, .2, IRON, { y: 24, z: .3 }); for (const y of [20, 23, 26, 29]) k.box(3.5, .08, .1, IRON, { y, z: .3 }); });
  // ground: a worn star of thin lines
  for (const s of [9, 8.75, 3.2]) k.add(new THREE.TorusGeometry(s, .022, 4, 72), '#575460', { y: .015, rx: 1.571, vary: 0 }); for (let i = 0; i < 16; i++) { const a = i / 16 * T, l = i & 1 ? 4.6 : 8.6, b = a + T / 32, m = 2.2; for (const s of [-1, 1]) { const e = a + s * T / 32, p0 = [S(a) * l, C(a) * l], p1 = [S(e) * m, C(e) * m], L = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]); k.box(L, .012, .035, '#4f4e5c', { x: (p0[0] + p1[0]) / 2, z: (p0[1] + p1[1]) / 2, y: .008, ry: -Math.atan2(p0[1] - p1[1], p0[0] - p1[0]), vary: 0 }); } }
  const treads = steps(root);
  // a few books on the ground, one ladder that lost its hold
  for (let i = 0; i < 17; i++) { const a = .75 + r() * .95, d = 7 + r() * 3; k.push(S(a) * d, .1 + (i % 4) * .13 * (d > 6.6), -C(a) * d, r() * 6, 0, r() < .25 ? .5 : 0); k.box(.62, .13, .85, BOOKS[i % 8], { vary: .2 }).box(.56, .09, .8, '#8b8475', { x: .05 }); k.pop(); }
  { const a = 1.45, L = 12.5; k.push(S(a) * 8.4, 0, -C(a) * 8.4, -a, -.2, .1); for (const s of [-1, 1]) k.box(.13, L, .16, WOOD, { x: s * .5, y: L / 2, ring: 3 }); for (let y = .7; y < L; y += .75) if ((y / .75 | 0) % 6 !== 4) k.cyl(.05, .05, 1, WOOD, { y, rz: 1.571 }, 5); k.pop(); }
  // iron crescent on three rods holds the piece
  k.push(q.x, q.y, q.z); k.add(crescent(3.9, .8, .7, -Math.PI / 2, 1.75, 44, 10), IRON, { vary: 0, ring: 3 }); for (const s of [-1, 1]) k.cyl(.05, .05, 16, IRON, { x: s * 2.7, y: 7.4, rz: s * .15 }, 5); k.pop();
  const m = new THREE.Mesh(k.build(), mat); m.castShadow = m.receiveShadow = true; m.name = 'tower'; root.add(m); const s = new THREE.Mesh(moonShard(), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#dfe6f4' })); s.position.set(q.x, q.y + .2, q.z); s.rotation.set(.3, .3, .05); s.name = 'shard'; root.add(s); const glow = halo(q.x, q.y + .2, q.z + 1, 8, '#7fa8ff', .22); root.add(glow);
  const spot = new THREE.SpotLight('#bcd2ff', 1150, 60, .8, .8, 1.75); spot.position.set(q.x, q.y + 1.5, q.z + .6); spot.target.position.set(-.6, 0, .6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0008; spot.shadow.normalBias = .06; spot.shadow.radius = 4; spot.shadow.camera.near = 4; root.add(spot, spot.target);
  const p = new THREE.PointLight('#a9c4fa', 95, 40, 1.55); p.position.set(q.x, q.y - 1.5, q.z + 3.4); root.add(p, new THREE.HemisphereLight('#5f76ac', '#38446a', .7)); const c = new THREE.PointLight('#ff9a48', 16, 9, 1.8); c.position.set(-4.6, 1.4, -1.4); root.add(c, halo(-4.8, 1.05, -2, 1.3, '#ff9238', .3));
  { const o = new Kit(); for (const [x, z, H, l] of [[-4.8, -2, .75, 1], [-5.15, -1.7, .42, 0], [-4.5, -1.75, .3, 0]]) { o.cyl(.1, .13, H, '#a49d8c', { x, z, y: H / 2, glow: l * .1 }, 8); if (l) o.ball(.075, '#ffb45c', { x, z, y: H + .15, sy: 2.1, glow: 2.2, vary: 0 }, 2); } root.add(new THREE.Mesh(o.build(), mat)); }
  beam(root, [-.6, 0, .6], [q.x, q.y - 2, q.z], 6.2, 2.2, '#7f9fe0', .075); beam(root, [-.6, 0, .6], [q.x, q.y - 2, q.z], 3.6, 1.4, '#8fb0f0', .06);
  root.add(motes({ w: 5, bays: [0], half: 5, y0: 20, y1: 0, dir: V(1, -.1, 0), h: 22, n: 260, rand: mulberry(4) }));
  return { treads, shard: s, glow, lamps: lamps(root) };
}
/** the way up: great books, and every fourth step a piece of shelf that always holds. Each can move by itself: out 0 in the wall, 1 in its place; dy sinks it. */
function steps(root) {
  const r = mulberry(31), list = []; for (let i = 0; i < TOWER.n; i++) { const p = STEP(i), k = new Kit(), firm = TOWER.safe(i), mat = carved({ inside: true, lit: firm ? 1 : 0 });
    if (firm) { const w = i === 13 ? 3.6 : 2.9, dd = i === 13 ? 2.6 : 1.9; k.box(w, .2, dd, WOOD, { y: -.1, ring: 3 }).box(w, .2, dd, WOOD, { y: -1.3, ring: 3 }).box(w + .06, .05, .08, '#8fa4cc', { y: -.06, z: dd / 2, glow: .25, vary: 0 }); for (const s of [-1, 1]) k.box(.14, 1.4, dd, DARK, { x: s * (w / 2 - .06), y: -.7 }); let x = -w / 2 + .2; while (x < w / 2 - .3) { const b = .12 + r() * .14, h = .6 + r() * .3; k.box(b * .94, h, dd * .6, BOOKS[r() * 8 | 0], { x, y: -.2 - h / 2 }); x += b; } }
    else { const c = BOOKS[(i * 3 + 1) % 8]; k.box(2.6, .09, 1.75, c, { y: -.045, ring: 3, vary: .1 }).box(2.6, .09, 1.75, c, { y: -.5, ring: 3, vary: .1 }).box(.1, .5, 1.75, c, { x: -1.28, y: -.27, ring: 3 }).box(2.4, .36, 1.6, '#8b8475', { x: .04, y: -.27, ring: 3, glow: .5, vary: .04 }).box(1.7, .012, .05, '#b9ccf5', { y: .004, z: .55, glow: .9, vary: 0 }).box(1.7, .012, .05, '#b9ccf5', { y: .004, z: -.55, glow: .9, vary: 0 }).box(.05, .012, 1.1, '#b9ccf5', { x: .85, y: .004, glow: .9, vary: 0 }).box(.05, .012, 1.1, '#b9ccf5', { x: -.85, y: .004, glow: .9, vary: 0 }); }
    const m = new THREE.Mesh(k.build(), mat); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; root.add(m);
    list.push({ ...p, i, firm, m, lit: mat.userData.lit, out: 0, dy: 0, on: 0, place() { const e = this.out * this.out * (3 - 2 * this.out), d = 11.15 + (p.d - 11.15) * e; m.position.set(S(p.a) * d, p.y + this.dy, -C(p.a) * d); m.rotation.set((1 - e) * 1.45 - this.dy * .16, -p.a, 0); m.visible = this.out > .01; } }); }
  for (const t of list) t.place(); return list;
}
/** three reading lamps on iron feet; lit[i] turns one on */
function lamps(root) {
  const k = new Kit(), out = []; for (const [x, z] of TOWER.lamps) k.push(x, 0, z).cyl(.36, .44, .12, IRON, { y: .06 }, 10).cyl(.05, .07, 1.5, IRON, { y: .8 }, 7).cyl(.3, .12, .2, IRON, { y: 1.62 }, 10).cyl(.12, .14, .26, '#a49d8c', { y: 1.8, vary: 0 }, 8).pop(); const m = new THREE.Mesh(k.build(), carved({ inside: true })); m.castShadow = true; root.add(m);
  for (const [x, z] of TOWER.lamps) { const f = new Kit(); f.ball(.1, '#ffb45c', { y: 2.06, sy: 2.1, glow: 2.2, vary: 0 }, 2); const g = new THREE.Group(); g.position.set(x, 0, z); g.add(new THREE.Mesh(f.build(), carved({ inside: true })), halo(0, 2.05, 0, 2.6, '#ff9238', .42)); g.visible = false; root.add(g); out.push(g); } return out;
}
