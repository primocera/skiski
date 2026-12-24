// Vehicles and their drivers. Body, head and (for the Moth) wings are separate so they can move; wheels of all cars are one instanced draw.
import * as THREE from 'three';
import { U, clamp, lerp, damp, angleDelta } from './shared.js';
import { sph, lathe as latheUp, cone, torus, taper, part, merge, creatureMat } from './rig.js';

const lathe = (p, n) => latheUp(p[0][1] > p.at(-1)[1] ? [...p].reverse() : p, n); // profiles may be written either way round
const P2 = Math.PI / 2, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s), WOOD = '#8a5230', DARK = '#3d2a24', CREAM = '#fff4dc', BRASS = '#e9b04a';
const WHEELS = { acorn: { r: 0.36, w: 0.3, x: 0.76, f: 0.82, b: -0.78 }, petal: { r: 0.3, w: 0.24, x: 0.68, f: 0.76, b: -0.7 }, kettle: { r: 0.42, w: 0.36, x: 0.84, f: 0.78, b: -0.8 }, moth: { r: 0.33, w: 0.22, x: 0.7, f: 0.86, b: -0.74 } };
const SEAT = { acorn: [0, 0.62, -0.16], petal: [0, 0.56, -0.2], kettle: [0, 0.98, -0.22], moth: [0, 0.62, -0.34] };

function chassis(id) { // painted parts carry tint 1, so a colour choice is one uniform
  const g = [], add = (geo, c, o) => g.push(part(geo, c, o)), paint = { tint: 1 }, W = WHEELS[id];
  for (const z of [W.f, W.b]) add(cyl(0.07, 0.07, W.x * 2, 8), DARK, { r: [0, 0, P2], p: [0, W.r, z] });
  if (id === 'acorn') { // a nut on its side: polished shell, bark cap behind the seat
    add(lathe([[0, 1.28], [0.07, 1.16], [0.22, 1.02], [0.44, 0.74], [0.6, 0.32], [0.66, -0.1], [0.6, -0.5], [0.4, -0.72]], 26), '#ffffff', { r: [P2, 0, 0], p: [0, 0.52, 0], s: [1.05, 1, 0.78], ...paint });
    add(lathe([[0.74, -0.42], [0.79, -0.54], [0.76, -0.74], [0.58, -0.98], [0.3, -1.12], [0, -1.16]], 22), '#7a4a2c', { r: [P2, 0, 0], p: [0, 0.56, 0], s: [1, 1, 0.84], vary: 0.4, flat: true }); add(taper([[0, 0.6, -1.1], [0, 0.72, -1.3], [0, 0.95, -1.42]], t => 0.09 - t * 0.02), '#5a3422');
    add(torus(0.42, 0.07, 8, 24), CREAM, { p: [0, 1.0, -0.12], s: [1.05, 1, 1.15] }); add(sph(0.41, 18, 10), '#4a2c20', { p: [0, 0.98, -0.12], s: [1.05, 0.25, 1.15] });
    for (const s of [-1, 1]) { add(sph(0.13, 12, 10), '#fff1b8', { p: [s * 0.3, 0.66, 0.92], emit: 0.9 }); add(torus(0.13, 0.035, 6, 16), BRASS, { p: [s * 0.3, 0.66, 0.96], r: [P2, 0, 0] }); add(taper([[s * 0.62, 0.62, 1.12], [s * 0.86, 0.86, 0.86], [s * 0.86, 0.78, 0.46]], t => 0.075 * Math.sin(0.5 + t * 2.4)), '#5c9a3a', { s: [1, 1, 1] }); }
  } else if (id === 'petal') { // an open blossom
    add(lathe([[0, 0.24], [0.4, 0.26], [0.58, 0.42], [0.62, 0.62]], 20), '#5fa23c', { s: [1, 1, 1.4] });
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) { const a = (i + ring * 0.5) / 9 * 6.283, c = Math.cos(a), s = Math.sin(a), k = ring ? 0.86 : 1; add(sph(0.3, 10, 8), ring ? '#ffffff' : '#e9dfe6', { s: [0.95, 0.2, 1.35], r: [-0.72 - ring * 0.32, Math.atan2(s, c * 1), 0], p: [s * 0.62 * k, 0.62 + ring * 0.12, c * 0.9 * k - 0.02], tint: 1 }); }
    add(torus(0.4, 0.075, 8, 22), '#ffd35a', { p: [0, 0.86, -0.16], s: [1, 1, 1.1] }); add(sph(0.4, 16, 8), '#6b4a1e', { p: [0, 0.84, -0.16], s: [1, 0.2, 1.1] });
    for (const s of [-1, 1]) { add(taper([[s * 0.2, 0.55, 0.9], [s * 0.34, 1.0, 1.16], [s * 0.4, 1.16, 1.34]], t => 0.03), '#4f8f3a'); add(sph(0.12, 12, 10), '#fff1b8', { p: [s * 0.4, 1.17, 1.38], emit: 0.9 }); add(sph(0.34, 10, 6), '#4f8f3a', { p: [s * 0.74, 0.6, 0.74], s: [0.55, 0.16, 1], r: [0, 0, -s * 0.3] }); }
    add(taper([[0, 0.5, -0.9], [0, 0.8, -1.2], [0, 1.25, -1.24]], t => 0.05 - t * 0.02), '#4f8f3a'); add(sph(0.17, 10, 8), '#ffd35a', { p: [0, 1.32, -1.24], emit: 0.25 });
  } else if (id === 'kettle') { // enamel kettle, spout first
    add(lathe([[0, 0.18], [0.5, 0.18], [0.76, 0.3], [0.86, 0.56], [0.8, 0.84], [0.62, 1.04], [0.46, 1.1]], 28), '#ffffff', { s: [1.02, 1, 1.16], ...paint }); add(torus(0.85, 0.045, 8, 32), CREAM, { p: [0, 0.56, 0], s: [1.02, 1, 1.16] }); add(torus(0.47, 0.08, 8, 24), BRASS, { p: [0, 1.12, -0.14] }); add(sph(0.46, 16, 8), '#33241f', { p: [0, 1.1, -0.14], s: [1, 0.2, 1] });
    add(taper([[0, 0.5, 0.8], [0, 0.62, 1.16], [0, 0.98, 1.34], [0, 1.14, 1.52]], t => 0.24 - t * 0.12, 12, 12), '#ffffff', paint); add(torus(0.125, 0.035, 6, 16), BRASS, { p: [0, 1.15, 1.53], r: [0.9, 0, 0] });
    add(taper([[-0.72, 0.9, -0.3], [-0.72, 1.75, -0.62], [0, 2.08, -0.74], [0.72, 1.75, -0.62], [0.72, 0.9, -0.3]], () => 0.05, 20, 8), BRASS); add(taper([[-0.32, 2.02, -0.725], [0, 2.09, -0.74], [0.32, 2.02, -0.725]], () => 0.1, 8, 10), WOOD);
    add(lathe([[0, 0.3], [0.1, 0.26], [0.36, 0.12], [0.44, 0]], 20), BRASS, { p: [0, 0.86, -0.94], r: [-1.35, 0, 0] }); for (const s of [-1, 1]) { add(sph(0.14, 12, 10), '#fff1b8', { p: [s * 0.42, 0.66, 0.82], emit: 0.9 }); add(cyl(0.09, 0.12, 0.5, 10), BRASS, { p: [s * 0.46, 0.4, -1.0], r: [P2 - 0.2, 0, 0] }); }
  } else { // moth: a lantern body with a fur collar
    add(lathe([[0, 1.24], [0.16, 1.18], [0.3, 0.98], [0.4, 0.6], [0.42, 0.1], [0.4, -0.4], [0.26, -0.9], [0, -1.24]], 20), '#ffffff', { r: [P2, 0, 0], p: [0, 0.5, 0], s: [1.15, 1, 0.8], ...paint }); for (let i = 0; i < 4; i++) add(torus(0.4 - i * 0.055, 0.05, 6, 20), CREAM, { r: [P2, 0, 0], p: [0, 0.5, -0.45 - i * 0.2], s: [1.12, 0.82, 1] });
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; add(sph(0.15, 8, 6), i % 2 ? '#fff6e6' : '#f1dfc2', { p: [Math.cos(a) * 0.46, 0.98, Math.sin(a) * 0.46 - 0.3] }); } add(sph(0.42, 14, 8), '#2c2242', { p: [0, 0.93, -0.3], s: [1, 0.25, 1] });
    add(cyl(0.2, 0.2, 0.42, 8), '#ffe39a', { p: [0, 0.72, 1.0], emit: 1.5 }); for (let i = 0; i < 4; i++) { const a = i * P2 + 0.785; add(box(0.04, 0.5, 0.04), DARK, { p: [Math.cos(a) * 0.21, 0.72, 1 + Math.sin(a) * 0.21] }); } add(cone(0.27, 0.22, 8), DARK, { p: [0, 0.94, 1] }); add(cyl(0.25, 0.25, 0.06, 8), DARK, { p: [0, 0.48, 1] });
    for (const s of [-1, 1]) { add(taper([[s * 0.12, 0.72, 0.72], [s * 0.34, 1.3, 1.0], [s * 0.62, 1.56, 0.94]], t => 0.03, 10, 6), DARK); for (let i = 0; i < 5; i++) add(cone(0.03, 0.17, 4), '#f1dfc2', { p: [s * (0.3 + i * 0.07), 1.2 + i * 0.075, 0.97], r: [0.2, 0, -s * 1.2] }); }
  }
  add(torus(0.17, 0.032, 6, 18), DARK, { p: [0, SEAT[id][1] + 0.42, SEAT[id][2] + 0.5], r: [-0.9, 0, 0] });
  return g;
}
function wings() { const g = []; for (const s of [-1, 1]) for (const [a, l, w, y] of [[0.62, 1.35, 0.62, 0.1], [2.1, 0.95, 0.5, 0]]) { g.push(part(sph(1, 18, 10), '#ffffff', { s: [w, 0.035, l * 0.62], r: [0, s * a, 0], p: [s * Math.sin(a) * l * 0.66, y, Math.cos(a) * l * 0.5 - 0.15], tint: 1 })); g.push(part(sph(1, 12, 8), '#fff2cf', { s: [w * 0.45, 0.05, w * 0.45], p: [s * Math.sin(a) * l * 0.92, y, Math.cos(a) * l * 0.68 - 0.15], emit: 0.35 })); g.push(part(sph(1, 10, 6), '#35264f', { s: [w * 0.2, 0.062, w * 0.2], p: [s * Math.sin(a) * l * 0.92, y, Math.cos(a) * l * 0.68 - 0.15] })); } return g; }
function torso(L, id) { const [x, y, z] = SEAT[id], g = [], add = (geo, c, o = {}) => g.push(part(geo, c, { ...o, p: [x + (o.p?.[0] || 0), y + (o.p?.[1] || 0), z + (o.p?.[2] || 0)] }));
  add(lathe([[0.18, 0], [0.27, 0.12], [0.27, 0.34], [0.2, 0.5], [0.1, 0.56], [0, 0.57]], 16), L.top, { s: [1, 1, 0.86] }); add(torus(0.17, 0.065, 8, 18), L.hair ? '#e8432e' : CREAM, { p: [0, 0.53, 0] });
  for (const s of [-1, 1]) { g.push(part(taper([[x + s * 0.24, y + 0.4, z], [x + s * 0.34, y + 0.3, z + 0.22], [x + s * 0.17, y + 0.43, z + 0.46]], t => 0.085 - t * 0.015, 8, 8), L.top)); add(sph(0.095, 10, 8), L.ears === 'hair' ? '#fff4dc' : L.fur, { p: [s * 0.16, 0.44, 0.48] }); }
  return g; }
function head(L) { // origin at the neck
  const g = [], add = (geo, c, o) => g.push(part(geo, c, o)), y = 0.33;
  add(sph(0.36, 22, 18), L.fur, { p: [0, y, 0], s: [1.06, 0.97, 1] });
  if (!L.hair && L.ears !== 'cap') add(sph(0.27, 16, 12), L.belly, { p: [0, y - 0.09, 0.13], s: [1.05, 0.72, 1] });
  for (const s of [-1, 1]) { add(sph(0.075, 12, 10), '#1d1626', { p: [s * 0.145, y + 0.02, 0.318], s: [0.85, 1.28, 0.5] }); add(sph(0.027, 8, 6), '#ffffff', { p: [s * 0.145 + 0.022, y + 0.062, 0.352], emit: 0.5 }); add(sph(0.05, 8, 6), '#ff9f8f', { p: [s * 0.235, y - 0.085, 0.268], s: [1.1, 0.6, 0.4] }); }
  if (L.beak) { add(cone(0.1, 0.25, 8), L.beak, { p: [0, y - 0.06, 0.3], r: [P2 + 0.12, 0, 0], s: [1.25, 1, 0.7] }); for (let i = 0; i < 3; i++) add(cone(0.055, 0.24, 6), L.fur, { p: [0, y + 0.3, 0.05 - i * 0.1], r: [-0.3 - i * 0.45, 0, 0] }); }
  else if (!L.hair && L.ears !== 'cap') { if (L.snout) add(cone(0.16, 0.26, 12), L.belly, { p: [0, y - 0.09, 0.28], r: [P2, 0, 0], s: [1, 1, 0.75] }); add(sph(0.045, 10, 8), '#1d1626', { p: [0, y - 0.05 - (L.snout ? 0.02 : 0), L.snout ? 0.54 : 0.4], s: [1.25, 0.8, 0.8] }); }
  if (L.ears === 'round') for (const s of [-1, 1]) { add(sph(0.12, 12, 8), L.fur, { p: [s * 0.27, y + 0.27, 0], s: [1, 1, 0.5] }); add(sph(0.07, 10, 6), L.belly, { p: [s * 0.27, y + 0.27, 0.045], s: [1, 1, 0.4] }); }
  if (L.stripe) { add(sph(0.12, 12, 10), L.belly, { p: [0, y + 0.16, 0.24], s: [0.7, 1.6, 0.6] }); }
  if (L.ears === 'big') for (const s of [-1, 1]) { add(sph(0.22, 16, 10), L.fur, { p: [s * 0.35, y + 0.27, -0.03], s: [1, 1, 0.28] }); add(sph(0.16, 14, 8), '#f3a9a0', { p: [s * 0.35, y + 0.27, 0.02], s: [1, 1, 0.22] }); }
  if (L.ears === 'point') for (const s of [-1, 1]) { add(cone(0.14, 0.34, 10), L.fur, { p: [s * 0.22, y + 0.22, 0], r: [0, 0, -s * 0.32], s: [1, 1, 0.6] }); add(cone(0.08, 0.13, 8), '#33241f', { p: [s * 0.286, y + 0.42, 0.0], r: [0, 0, -s * 0.32], s: [1, 1, 0.6] }); }
  if (L.ears === 'long') for (const s of [-1, 1]) { add(taper([[s * 0.12, y + 0.26, 0], [s * 0.18, y + 0.58, -0.04], [s * 0.3, y + 0.84, -0.2]], t => 0.1 * Math.sin(0.6 + t * 2.3), 10, 8), L.fur, {}); add(taper([[s * 0.12, y + 0.32, 0.055], [s * 0.18, y + 0.56, 0.02], [s * 0.26, y + 0.72, -0.07]], t => 0.05 * Math.sin(0.6 + t * 2.3), 8, 6), '#f3b9a8', {}); }
  if (L.ears === 'cap') { add(lathe([[0.2, 0.0], [0.5, 0.02], [0.56, 0.1], [0.48, 0.3], [0.26, 0.46], [0, 0.52]], 22), L.cap, { p: [0, y + 0.1, -0.02] }); for (let i = 0; i < 8; i++) { const a = i * 2.4, e = 0.3 + i * 0.13; add(sph(0.075, 8, 6), '#fff3e0', { p: [Math.cos(a) * Math.sin(e) * 0.56, y + 0.13 + Math.cos(e) * 0.46, Math.sin(a) * Math.sin(e) * 0.56 - 0.02], s: [1, 0.6, 1], emit: 0.15 }); } }
  if (L.hair) { // the Larkmoon runner: silver hair, goggles up
    add(sph(0.385, 20, 14), L.hair, { p: [0, y + 0.05, -0.045], s: [1.05, 0.98, 0.97] }); add(sph(0.33, 18, 12), L.fur, { p: [0, y - 0.045, 0.085], s: [1.02, 0.82, 0.92] }); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; add(cone(0.085, 0.24, 6), L.hair, { p: [u * 0.27, y + 0.29 - Math.abs(u) * 0.07, 0.24 - Math.abs(u) * 0.1], r: [2.55, 0, u * 0.45] }); } for (let i = 0; i < 6; i++) { const a = i / 6 * 3.14 + 3.14; add(cone(0.11, 0.3, 6), L.hair, { p: [Math.cos(a) * 0.3, y + 0.0, Math.sin(a) * 0.26 - 0.06], r: [Math.sin(a) * 2.3, 0, -Math.cos(a) * 2.3] }); } add(taper([[0, y + 0.38, -0.06], [0.05, y + 0.54, -0.1], [0.15, y + 0.58, -0.04]], t => 0.04 - t * 0.03, 8, 6), L.hair, {});
    add(torus(0.375, 0.035, 6, 26), DARK, { p: [0, y + 0.17, -0.02], r: [-0.25, 0, 0] }); for (const s of [-1, 1]) { add(torus(0.1, 0.033, 8, 16), BRASS, { p: [s * 0.125, y + 0.26, 0.32], r: [P2 - 0.5, 0, 0] }); add(sph(0.095, 12, 8), '#6fe9ff', { p: [s * 0.125, y + 0.26, 0.315], s: [1, 1, 0.4], r: [-0.5, 0, 0], emit: 0.5 }); } }
  return g;
}
const cache = {}, baked = (k, f) => cache[k] || (cache[k] = merge(f()));
const wheelGeo = () => baked('wheel', () => { const g = [part(cyl(1, 1, 1, 18), '#33292e', { r: [0, 0, P2] }), part(torus(0.92, 0.14, 6, 18), '#443a40', { r: [0, 0, P2], s: [1, 1, 1] }), part(cyl(0.6, 0.6, 1.08, 14), CREAM, { r: [0, 0, P2] }), part(cyl(0.2, 0.24, 1.22, 8), BRASS, { r: [0, 0, P2] })]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.push(part(box(1.1, 0.34, 0.13), WOOD, { r: [a, 0, 0], p: [0, Math.cos(a) * 0.33, Math.sin(a) * 0.33] })); } return g; });

export function createCar(who, rideId, color, ghost = false) {
  const root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group(); root.add(tilt); tilt.add(body);
  const o = ghost ? { transparent: true, opacity: 0.32, rim: 0x7fe6ff, rimK: 1.4, key: 'g' } : { rimK: 0.3 }, mat = creatureMat({ ...o, height: 1.6 }), u = mat.userData.u; u.uWeapon.value.set(color); u.uNear.value = who.id === 'you' ? 0 : 1; if (ghost) mat.depthWrite = true;
  const mesh = (g, p) => { const m = new THREE.Mesh(g, mat); m.castShadow = !ghost; m.receiveShadow = !ghost; p.add(m); return m; };
  mesh(baked('body' + who.id + rideId, () => [...chassis(rideId), ...torso(who.look, rideId)]), body); const h = new THREE.Group(), S = SEAT[rideId]; h.position.set(S[0], S[1] + 0.53, S[2]); body.add(h); mesh(baked('head' + who.id, () => head(who.look)), h);
  let wing = null; if (rideId === 'moth') { wing = new THREE.Group(); wing.position.set(0, 0.94, -0.55); wing.rotation.x = 0.12; body.add(wing); mesh(baked('wing', wings), wing); }
  const bub = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 16), BUBBLE); bub.position.y = 0.8; bub.visible = false; bub.renderOrder = 7; root.add(bub);
  const st = { roll: 0, w: 0, sq: 0, look: 0, steer: 0, spin: 0, lean: 0, wheelY: [0, 0, 0, 0] };
  return { root, tilt, body, head: h, mat, u, st, rideId, who, bub, W: WHEELS[rideId],
    /** s: smoothed state {x,y,z,yaw,pitch,roll}; c: live car or null for menus and ghosts */
    pose(s, c, dt, lookAt) {
      root.position.set(s.x, s.y, s.z); root.rotation.set(0, s.yaw, 0); const v = c ? Math.hypot(c.vx, c.vz) : s.v || 0; st.roll += v * dt / WHEELS[rideId].r * (c && c.vf < -0.5 ? -1 : 1); const steer = c ? c.steer : s.steer || 0; st.steer = damp(st.steer, steer, 14, dt);
      let ty = 0, tx = 0, tz = 0; if (c?.trick) { const t = clamp(c.trick.t / c.trick.d), e = t * t * (3 - 2 * t) * Math.PI * 2; if (c.trick.kind === 'left') ty = e; else if (c.trick.kind === 'right') ty = -e; else tx = c.trick.kind === 'back' ? -e : e; }
      if (c?.spin > 0) ty += (1 - c.spin / 0.85) ** 0.6 * Math.PI * 4; const dd = c?.dd || 0; st.lean = damp(st.lean, dd ? -dd * 0.10 : steer * Math.min(1, v / 18) * 0.055, 9, dt); st.kick = damp(st.kick || 0, dd ? -dd * 0.16 : 0, 9, dt);
      tilt.position.y = 0.7; tilt.rotation.set(-s.pitch + tx, ty + st.kick, 0, 'YXZ'); body.position.y = -0.7; body.rotation.z = s.roll + st.lean; body.rotation.x = (c ? clamp((c.boost > 0 ? -0.07 : 0) + (c.inp?.brake && c.vf > 3 ? 0.07 : 0), -0.1, 0.1) : 0);
      if (c?.land > 0.28) st.sq = -0.34; st.sv = (st.sv || 0) + (-st.sq * 260 - (st.sv || 0) * 15) * dt; st.sq += st.sv * dt; const buzz = v > 1 ? Math.sin(U.uTime.value * 47 + s.x) * 0.006 : Math.sin(U.uTime.value * 26) * 0.008; body.scale.set(1 - st.sq * 0.45, 1 + st.sq + buzz, 1 - st.sq * 0.45);
      let ly = -st.steer * 0.42; if (lookAt) { const a = angleDelta(s.yaw, Math.atan2(lookAt.x - s.x, lookAt.z - s.z)); if (Math.abs(a) < 2.4) ly = clamp(a, -1.25, 1.25); } st.look = damp(st.look, ly, 7, dt); h.rotation.set(c?.boost > 0 ? -0.18 : 0, st.look, -st.steer * 0.13 + Math.sin(U.uTime.value * 2.2 + s.z * 0.02) * 0.02);
      if (wing) { const f = c?.air > 0.1 ? 13 : c?.boost > 0 ? 20 : 3.2; st.w += dt * f; wing.scale.set(1, 1, 1); wing.rotation.z = 0; wing.children[0].scale.set(1 - Math.abs(Math.sin(st.w)) * 0.32, 1, 1); wing.position.y = 0.94 + Math.sin(st.w) * 0.05; }
      bub.visible = !!c && (c.rescue > 0 || c.puff > 0); if (bub.visible) { const q = c.rescue > 0 ? 1.15 : 0.95 + Math.sin(U.uTime.value * 5) * 0.03; bub.scale.setScalar(q); } u.uFlash.value = c?.safe > 0 && c.puff <= 0 ? Math.max(0, Math.sin(U.uTime.value * 26)) * 0.16 : 0;
    } };
}
const BUBBLE = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime },
  vertexShader: 'varying vec3 vN, vV; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform float uTime; varying vec3 vN, vV; void main(){ vec3 n = normalize(vN); float f = pow(1. - abs(dot(n, normalize(vV))), 2.4) * smoothstep(3., 6.5, vV.z); vec3 c = mix(vec3(.45, .9, 1.), vec3(1., .75, .95), .5 + .5 * sin(n.y * 5. + uTime * 2.)); gl_FragColor = vec4(c * (f * 1.1 + .04), f * .7 + .03);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });

export function createWheels(scene, max) {
  const mat = creatureMat({ rimK: 0.2, height: 1.6 }), m = new THREE.InstancedMesh(wheelGeo(), mat, max * 4), o = new THREE.Object3D(), M = new THREE.Matrix4(); m.castShadow = true; m.frustumCulled = false; scene.add(m);
  return { mesh: m, update(cars, eye) { let n = 0; for (const c of cars) { const W = c.W, st = c.st; if (!c.root.visible || (eye && c.who.id !== 'you' && c.root.position.distanceTo(eye) < 4.9)) continue; c.body.updateWorldMatrix(true, false); for (const f of [1, 0]) for (const s of [-1, 1]) { o.position.set(s * W.x, W.r - (c.st.sq * 0.3), f ? W.f : W.b); o.rotation.set(0, f ? -st.steer * 0.42 : 0, 0, 'YXZ'); o.rotateX(st.roll); o.scale.set(W.w, W.r, W.r); o.updateMatrix(); M.multiplyMatrices(c.body.matrixWorld, o.matrix); m.setMatrixAt(n++, M); } } m.count = n; m.instanceMatrix.needsUpdate = true; } };
}
