import * as THREE from 'three';
import { heightAt, pathDist, LAYOUT as L, REGION, QUALITY, U, mulberry, dist2d, POND_Y } from '../shared.js';
import { Kit, NIGHT_GLSL, baseUniforms, lin } from './util.js';
import { shadeSpot } from './ground.js';

export const W = { wood: '#8a5230', dark: '#5a3422', plaster: '#f3e6cc', stone: '#a7a69a', red: '#c8553d', teal: '#3f8f93', straw: '#e9bd55', cream: '#fff1d6' };
let glows = []; // {x,z,r,color} light pools on the ground
const ground = (x, z) => heightAt(x, z);

export function prism(w, h, d) { // gable roof, ridge along z
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
export function lantern(k, x, z, pole = true) {
  const y = ground(x, z); k.push(x, y, z, pathDist(x + 0.5, z) < pathDist(x - 0.5, z) ? 0 : Math.PI);
  if (pole) k.cyl(0.07, 0.1, 2.5, W.dark, { y: 1.2 }, 6).box(0.75, 0.08, 0.08, W.dark, { x: 0.3, y: 2.35 }).box(0.06, 0.5, 0.06, W.dark, { x: 0.22, y: 2.15, rz: 0.8 });
  k.box(0.26, 0.34, 0.26, '#ffd27a', { x: 0.6, y: 2.02, glow: 1, vary: 0 }).add(new THREE.ConeGeometry(0.26, 0.2, 4), W.dark, { x: 0.6, y: 2.28, ry: 0.785 }).box(0.32, 0.06, 0.32, W.dark, { x: 0.6, y: 1.84 });
  k.pop(); glows.push({ x, z, r: 4.2, c: '#ff9a3c' });
}
function cottage(k, c, roof) {
  k.push(c.x, ground(c.x, c.z), c.z, c.ry);
  k.box(5.2, 0.7, 4.6, W.stone, { y: 0.1 }).box(4.8, 2.7, 4.2, W.plaster, { y: 1.7 }).add(prism(4.8, 2.3, 4.15), W.plaster, { y: 3 });
  for (const x of [-2.4, 2.4]) for (const z of [-2.1, 0, 2.1]) k.box(0.22, 2.7, 0.22, W.dark, { x, y: 1.7, z });
  for (const z of [-2.13, 2.13]) { k.box(5, 0.2, 0.18, W.dark, { y: 3, z }).box(0.18, 2.2, 0.16, W.dark, { y: 4, z }).box(5, 0.16, 0.16, W.dark, { y: 0.52, z }); for (const s of [-1, 1]) k.box(0.15, 1.6, 0.15, W.dark, { x: s * 1.5, y: 1.4, z, rz: s * 0.6 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(0.85, 0.16, 5.3, roof, { x: s * (2.85 - i * 0.62), y: 2.78 + i * 0.6, rz: -s * 0.72, vary: 0.14 });
  k.box(0.3, 0.26, 5.4, W.dark, { y: 5.42 }).box(0.75, 1.9, 0.75, W.stone, { x: 1.4, y: 5, z: -1 }).box(0.95, 0.2, 0.95, W.dark, { x: 1.4, y: 5.95, z: -1 });
  k.box(1.15, 2, 0.14, W.wood, { y: 1.35, z: 2.16 }).cyl(0.6, 0.6, 0.12, W.wood, { y: 2.3, z: 2.16, rx: 1.571 }, 12).ball(0.07, '#ffcf6a', { x: 0.38, y: 1.3, z: 2.28 }).box(1.7, 0.2, 0.9, W.stone, { y: 0.3, z: 2.6 });
  const win = (x, z, ry) => { k.push(x, 1.9, z, ry); k.box(0.95, 0.95, 0.08, W.dark, {}).box(0.76, 0.76, 0.1, '#ffd98c', { z: 0.02, glow: 0.8, vary: 0 }).box(0.07, 0.8, 0.12, W.dark, { z: 0.03 }).box(0.8, 0.07, 0.12, W.dark, { z: 0.03 }).box(1.1, 0.2, 0.3, W.wood, { y: -0.58, z: 0.14 }); for (let i = 0; i < 4; i++) k.ball(0.12, ['#ff6f91', '#fff', '#ffcf5a', '#ff6f91'][i], { x: -0.4 + i * 0.27, y: -0.42, z: 0.18 }, 0); k.pop(); };
  win(-1.55, 2.12, 0); win(1.55, 2.12, 0); win(2.42, -1, 1.571); win(2.42, 1, 1.571); win(-2.42, 1, -1.571); win(0, -2.12, Math.PI);
  k.add(new THREE.CircleGeometry(0.36, 12), '#ffd98c', { y: 3.75, z: 2.14, glow: 0.8 });
  k.pop(); shadeSpot(c.x, c.z, 5.5, 0.6); const f = { x: c.x + Math.sin(c.ry) * 3.4, z: c.z + Math.cos(c.ry) * 3.4 }; glows.push({ ...f, r: 3.6, c: '#ff9a3c' });
}
function windmill(k) {
  const { x, z } = L.windmill, y = ground(x, z), ry = 0.95; k.push(x, y, z, ry);
  k.cyl(3.5, 3.9, 1.6, W.stone, { y: 0.6 }, 10).cyl(2.3, 3.3, 8, W.plaster, { y: 5.2 }, 10);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.314; k.push(0, 0, 0, a); k.box(0.24, 8.1, 0.2, W.dark, { y: 5.2, z: 2.82, rx: -0.124 }); for (const [h, r, w] of [[2.2, 3.02, 1.95], [6.9, 2.45, 1.6], [9.1, 2.18, 1.42]]) k.box(w, 0.2, 0.2, W.dark, { y: h, z: r }); k.pop(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.push(0, 4.6, 0, a); k.box(1.95, 0.16, 1.3, W.wood, { z: 3.2 }).box(0.1, 0.9, 0.1, W.dark, { z: 3.75, y: 0.5 }).box(2, 0.1, 0.1, W.dark, { z: 3.75, y: 0.95 }).box(0.12, 1.1, 0.12, W.dark, { z: 3.15, y: -0.5, rx: 0.8 }); k.pop(); }
  k.add(new THREE.ConeGeometry(3.05, 3, 10), W.red, { y: 10.7 }).add(new THREE.ConeGeometry(2.3, 2.4, 10), W.red, { y: 11.5 }).ball(0.22, W.straw, { y: 12.8 });
  k.box(1.4, 2.3, 0.3, W.wood, { y: 1.7, z: 3.45 }).cyl(0.7, 0.7, 0.28, W.wood, { y: 2.8, z: 3.42, rx: 1.571 }, 12);
  for (const [a, h, r] of [[0, 6, 2.78], [1.3, 3.7, 3.05], [-1.3, 3.7, 3.05], [2.4, 6.6, 2.7], [-2.4, 6.6, 2.7]]) { k.push(0, h, 0, a); k.box(0.95, 1.2, 0.2, W.dark, { z: r }).box(0.72, 0.95, 0.24, '#ffd98c', { z: r + 0.02, glow: 0.8, vary: 0 }).box(0.07, 1, 0.28, W.dark, { z: r + 0.02 }); k.pop(); }
  k.cyl(0.28, 0.28, 2, W.dark, { y: 9.4, z: 2.6, rx: 1.571 }).pop(); shadeSpot(x, z, 7, 0.6);
  const s = new Kit(); s.cyl(0.45, 0.45, 0.5, W.dark, { rx: 1.571 }, 10);
  for (let i = 0; i < 4; i++) { s.push(0, 0, 0, 0, 0, i * 1.5708); s.box(0.2, 6.6, 0.16, W.dark, { y: 3.4 }); s.box(1.35, 5, 0.05, W.cream, { x: 0.72, y: 4.1, ry: 0.16 }); for (let j = 0; j < 6; j++) s.box(1.5, 0.08, 0.1, W.wood, { x: 0.7, y: 1.6 + j, ry: 0.16 }); s.box(0.08, 5, 0.1, W.wood, { x: 1.4, y: 4.1, z: -0.1 }); s.pop(); }
  return { geo: s.build(), x: x + Math.sin(ry) * 3.75, y: y + 9.4, z: z + Math.cos(ry) * 3.75, ry };
}
export function mushroom(k, x, z, h, r, cap, dots, glow) {
  const y = ground(x, z), pts = []; for (let i = 0; i <= 7; i++) { const t = i / 7 * 1.62; pts.push(new THREE.Vector2(Math.sin(t) * r, Math.cos(t) * r * 0.72)); } pts.reverse();
  k.push(x, y, z, x * 3, 0, Math.sin(x * 5) * 0.09); const stem = new THREE.CylinderGeometry(r * 0.2, r * 0.36, h, 9, 3);
  k.add(stem, '#f1e3cf', { y: h / 2 - 0.1, glow: 0 }).add(new THREE.LatheGeometry(pts, 14), cap, { y: h - r * 0.05, glow: glow * 0.2, vary: 0.05 }).cyl(r * 0.97, r * 0.3, r * 0.16, '#ffe9d2', { y: h - r * 0.04, glow: glow * 0.7 }, 14);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, e = 0.25 + (i / 8) * 0.95; k.ball(r * (0.09 + (i % 3) * 0.035), dots, { x: Math.sin(e) * Math.cos(a) * r, z: Math.sin(e) * Math.sin(a) * r, y: h - r * 0.05 + Math.cos(e) * r * 0.72, sy: 0.55, glow }, 1); }
  k.pop();
}

// The old moon gate: two leaning pillars, a broken arch and a ring of runes. Its light is a separate mesh (see story.js).
export function moonGate(k, x, z, ry, colliders) {
  const y = ground(x, z), S = '#8f93a0', D = '#6d7284'; k.push(x, y, z, ry);
  k.cyl(3.5, 3.9, 0.5, D, { y: 0.05 }, 12).cyl(2.9, 3.1, 0.3, S, { y: 0.36 }, 12);
  for (const s of [-1, 1]) { k.box(1.1, 0.7, 1.2, D, { x: s * 2.25, y: 0.8, rz: s * 0.04 }).box(0.8, 2.5, 0.9, S, { x: s * 2.3, y: 2.2, rz: s * 0.05, vary: 0.12 }).box(1.05, 0.35, 1.1, D, { x: s * 2.3, y: 3.55 }).ball(0.4, '#6f8f4a', { x: s * 2.5, y: 3.8, sy: 0.4 }).ball(0.55, '#6f8f4a', { x: s * 2.9, y: 0.55, sy: 0.5 });
    for (let i = 0; i < 3; i++) { const g = { ring: 1, glow: 0.35, vary: 0, x: s * 2.28, z: 0.47 }; k.box(0.07, 0.4, 0.05, '#8fe8ff', { ...g, y: 1.5 + i * 0.62 }).box(0.26, 0.07, 0.05, '#8fe8ff', { ...g, y: 1.5 + i * 0.62 + (i - 1) * 0.12 }); } }
  for (let i = 0; i < 9; i++) { if (i === 6) continue; const a = 0.16 + i / 8 * 2.82, R = 2.35; k.box(0.92, 0.75, 0.95, i % 2 ? S : D, { x: Math.cos(a) * R, y: 3.6 + Math.sin(a) * R * 0.9, rz: a + 1.571, vary: 0.14 }); if (i % 2) k.box(0.3, 0.3, 0.06, '#8fe8ff', { x: Math.cos(a) * R, y: 3.6 + Math.sin(a) * R * 0.9, z: 0.49, rz: a, ring: 1, glow: 0.35, vary: 0 }); }
  k.box(0.9, 0.6, 0.8, S, { x: 3.9, y: 0.2, z: 1.5, ry: 0.7, rz: 0.4 }).pop(); shadeSpot(x, z, 6, 0.5);
  for (const s of [-1, 1]) colliders.push({ x: x + Math.cos(ry) * s * 2.3, z: z - Math.sin(ry) * s * 2.3, r: 0.8 });
}
/** The road north, for people who cannot read: a mushroom, and under it a tower that hangs head down. dir says which way the arrows point. */
export function signpost(k, { x, z, ry, dir }, colliders) {
  k.push(x, ground(x, z), z, ry); k.cyl(0.13, 0.19, 4.1, W.dark, { y: 1.9 }, 8).ball(0.42, W.stone, { x: 0.25, y: 0.1, z: 0.1, sy: 0.6 }).ball(0.34, W.stone, { x: -0.3, y: 0.06, z: 0.12, sy: 0.6 });
  k.box(0.4, 0.5, 0.4, '#ffd27a', { y: 4.12, glow: 1, vary: 0 }).box(0.5, 0.08, 0.5, W.dark, { y: 3.84 }).add(new THREE.ConeGeometry(0.42, 0.34, 4), W.dark, { y: 4.52, ry: 0.785 });
  for (const [y, w] of [[3.15, 2.5], [2.1, 2.3]]) { const c = dir * 0.35; k.box(w, 0.82, 0.14, W.wood, { x: c, y, z: 0.2, vary: 0.04 }).box(0.58, 0.58, 0.139, W.wood, { x: c + dir * w / 2, y, z: 0.2, rz: 0.785, vary: 0.04 }).box(w - 0.1, 0.06, 0.15, W.dark, { x: c, y: y - 0.38, z: 0.2 }).box(w - 0.1, 0.06, 0.15, W.dark, { x: c, y: y + 0.38, z: 0.2 }); }
  const a = dir * 0.35; k.cyl(0.09, 0.12, 0.34, W.cream, { x: a, y: 3.0, z: 0.31 }, 8).ball(0.31, '#e0455a', { x: a, y: 3.16, z: 0.3, sy: 0.72, sz: 0.35, glow: 0.25, vary: 0 }, 2); for (const [dx, dy] of [[-0.13, 0.05], [0.02, 0.13], [0.15, 0.04]]) k.ball(0.05, W.cream, { x: a + dx, y: 3.18 + dy, z: 0.41, sz: 0.5, glow: 0.3 });
  k.box(0.62, 0.12, 0.08, '#a9a4c8', { x: a, y: 2.36, z: 0.31 }).box(0.26, 0.34, 0.08, '#a9a4c8', { x: a, y: 2.15, z: 0.31, glow: 0.25 }).add(new THREE.ConeGeometry(0.2, 0.3, 4), '#7a5ac0', { x: a, y: 1.85, z: 0.31, rx: Math.PI, sz: 0.4, glow: 0.35 });
  k.pop(); colliders.push({ x, z, r: 0.4 }); shadeSpot(x, z, 1.6, 0.5); glows.push({ x, z, r: 5, c: '#ff9a3c' });
}
export function campfire(k, x, z, colliders) {
  const y = ground(x, z); k.push(x, y, z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.ball(0.26, '#8f9290', { x: Math.cos(a) * 0.85, z: Math.sin(a) * 0.85, y: 0.1, sy: 0.75, vary: 0.2 }, 0); }
  for (let i = 0; i < 4; i++) k.cyl(0.09, 0.11, 1.25, W.dark, { y: 0.32, rx: 0.95, ry: i * 1.571 + 0.4, z: 0 }, 6); k.pop();
  for (const [a, l] of [[0.6, 1.7], [2.9, 1.5], [4.6, 1.8]]) { const X = x + Math.cos(a) * 2.6, Z = z + Math.sin(a) * 2.6; k.cyl(0.3, 0.32, l, W.wood, { x: X, y: ground(X, Z) + 0.24, z: Z, rx: 1.571, ry: -a, vary: 0.1 }, 9); }
  colliders.push({ x, z, r: 0.9 }); shadeSpot(x, z, 2, 0.6); glows.push({ x, z, r: 7, c: '#ff8a2c' });
}
function propShader(s, ring, far) {
  baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uRing = ring; s.uniforms.uFar = { value: far };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; varying vec2 vGlow; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vWP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uPlayer; varying vec2 vGlow; varying vec3 vWP; uniform float uRing, uFar;\n${NIGHT_GLSL}`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(uFar, smoothstep(fogNear, fogFar, vFogDepth)));\n#endif')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 raw = diffuseColor.rgb; diffuseColor.rgb = nightTone(raw, vec3(.52, .60, .98), .6);')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float hd = distance(cameraPosition, uPlayer + vec3(0., 1., 0.)), dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float keep = max(smoothstep(2.2, 4.6, length(vViewPosition.xy)), smoothstep(hd - 2.2, hd - .6, vViewPosition.z)) * smoothstep(1.5, 4., vViewPosition.z); if (dn > keep && (uFar > .9 || vWP.y > uPlayer.y + .03)) discard; } // never hide the hero; in the land of the castle the ground she stands on stays whole`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += raw * (vGlow.x * uNight * (1.9 + .25 * sin(uTime * 5. + vWP.x * 3. + vWP.z)) + vGlow.y * uRing * (2.6 + .8 * sin(uTime * 3. + vWP.x)));');
}
const ringOf = { value: 0 }; let propMat = null; // sibling materials that share the program but not the ring light
/** far: how much of it the haze may take, so that a landmark never disappears */
export const propMaterial = (ring, far = 1) => {
  if (!ring && far === 1 && propMat) return propMat; const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.customProgramCacheKey = () => 'prop';
  mat.onBeforeCompile = s => propShader(s, ring || ringOf, far); if (!ring && far === 1) propMat = mat; return mat;
};

// One big mesh cut into squares of ground, so the parts out of view are skipped.
function* cells(geo, size) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, by = new Map();
  for (let i = 0; i < P.count; i += 3) { if (i % 12000 === 11997) yield; const k = Math.floor((P.getX(i) + size / 2) / size) + ',' + Math.floor((P.getZ(i) + size / 2) / size); (by.get(k) || by.set(k, []).get(k)).push(i); }
  const out = []; for (const l of by.values()) { yield; const o = new THREE.BufferGeometry(); for (const n in g.attributes) { const A = g.attributes[n], c = A.itemSize, d = new A.array.constructor(l.length * 3 * c); l.forEach((i, j) => d.set(A.array.subarray(i * c, (i + 3) * c), j * 3 * c)); o.setAttribute(n, new THREE.BufferAttribute(d, c, A.normalized)); } o.computeBoundingSphere(); out.push(o); } return out;
}

export function* createProps(scene, colliders) {
  glows = []; if (REGION.props) return yield* regionProps(scene, colliders);
  const k = new Kit(), r = mulberry(55); let y;
  cottage(k, L.cottages[0], W.red); cottage(k, L.cottages[1], W.teal); cottage(k, L.cottages[2], '#b8693f');
  for (const c of L.cottages) colliders.push({ x: c.x, z: c.z, r: 3.1 });
  const sail = windmill(k); colliders.push({ x: L.windmill.x, z: L.windmill.z, r: 4 });

  yield;
  // Fruit cart
  y = ground(L.cart.x, L.cart.z); k.push(L.cart.x, y, L.cart.z, 0.7);
  k.box(2.3, 0.14, 1.5, W.wood, { y: 0.85 }); for (const z of [-0.75, 0.75]) for (const h of [1.03, 1.27]) k.box(2.4, 0.2, 0.09, W.wood, { y: h, z }); for (const x of [-1.17, 1.17]) for (const h of [1.03, 1.27]) k.box(0.09, 0.2, 1.5, W.wood, { y: h, x });
  for (const z of [-0.92, 0.92]) { k.add(new THREE.TorusGeometry(0.62, 0.08, 5, 16), W.dark, { x: 0.35, y: 0.62, z }); k.cyl(0.13, 0.13, 0.2, W.dark, { x: 0.35, y: 0.62, z, rx: 1.571 }); for (let i = 0; i < 4; i++) k.box(0.07, 1.2, 0.06, W.wood, { x: 0.35, y: 0.62, z, rz: i * 0.785 }); }
  for (const z of [-0.5, 0.5]) k.box(1.7, 0.1, 0.1, W.dark, { x: -1.9, y: 0.62, z, rz: 0.28 });
  for (let i = 0; i < 48; i++) k.ball(0.17, ['#ff8a26', '#f6b52c', '#e84a2a', '#c9d23c'][i & 3], { x: -0.95 + (i % 8) * 0.27, z: -0.55 + (i / 8 | 0) * 0.22, y: 1.3 + r() * 0.12 }, QUALITY ? 1 : 0); k.pop();
  colliders.push({ x: L.cart.x, z: L.cart.z, r: 1.5 }); shadeSpot(L.cart.x, L.cart.z, 2.6, 0.5);

  yield;
  // Merchant stall behind Tilda
  const sx = L.tilda.x - 1.3, sz = L.tilda.z - 1.9; y = ground(sx, sz); k.push(sx, y, sz, 0.6);
  for (const x of [-1.6, 1.6]) for (const z of [-0.9, 0.9]) k.cyl(0.08, 0.09, 2.7, W.dark, { x, y: 1.35, z }, 6);
  k.box(3.3, 0.14, 1, W.wood, { y: 1, z: 0.5 }).box(3.2, 0.9, 0.1, W.wood, { y: 0.5, z: 0.95 });
  for (let i = 0; i < 8; i++) k.box(0.47, 0.09, 2.7, i & 1 ? W.cream : '#e05a4d', { x: -1.65 + i * 0.47, y: 2.85, z: 0.15, rx: 0.24, vary: 0 }).box(0.45, 0.3, 0.06, i & 1 ? W.cream : '#e05a4d', { x: -1.65 + i * 0.47, y: 2.38, z: 1.46, vary: 0 });
  ['#e5484d', '#3d8bfd', '#35c58c', '#b26bff', '#e5484d', '#3d8bfd'].forEach((c, i) => k.ball(0.13, c, { x: -1.2 + i * 0.46, y: 1.2, z: 0.6, glow: 0.35 }).cyl(0.04, 0.05, 0.16, W.cream, { x: -1.2 + i * 0.46, y: 1.36, z: 0.6 }, 6));
  k.box(0.8, 0.7, 0.8, W.wood, { x: 2.3, y: 0.35, z: 0.3, ry: 0.3 }).cyl(0.42, 0.36, 0.9, W.wood, { x: -2.3, y: 0.42, z: 0.4 }, 10).cyl(0.44, 0.44, 0.08, W.dark, { x: -2.3, y: 0.6, z: 0.4 }, 10); k.pop();
  colliders.push({ x: sx, z: sz, r: 1.45 }); shadeSpot(sx, sz, 3.2, 0.5);

  yield;
  // Hives and haystacks
  const hive = (x, z, s) => { k.push(x, ground(x, z), z, r() * 6, 0, 0, s); k.cyl(0.95, 1, 0.25, W.wood, { y: 0.15 }, 10); for (let i = 0; i < 7; i++) { const a = i / 7, q = 0.88 * Math.cos(a * a * 1.35); k.add(new THREE.TorusGeometry(q, 0.15, 5, 14), i & 1 ? '#d9a441' : W.straw, { y: 0.4 + i * 0.2, rx: 1.571 }); } k.ball(0.8, '#d9a441', { y: 0.75, sy: 1.1 }).ball(0.2, W.dark, { y: 0.62, z: 0.86, sz: 0.4 }).pop(); colliders.push({ x, z, r: s }); shadeSpot(x, z, 2, 0.5); };
  hive(-9.2, 30, 1); hive(29, 29, 0.9); hive(31, 30.5, 0.75);
  for (const [x, z, s] of [[-33, -9, 1.3], [-47, -14, 1.5], [44, 57, 1.4], [70, 58, 1.6], [-30, 11, 1.1]]) { y = ground(x, z); k.push(x, y, z, r() * 6, 0, 0, s); k.cyl(1.05, 1.25, 1, W.straw, { y: 0.4 }, 11).add(new THREE.ConeGeometry(1.35, 1.3, 11), '#f2cc66', { y: 1.45 }).cyl(0.05, 0.05, 1, W.dark, { y: 2.1 }, 5).pop(); colliders.push({ x, z, r: 1.2 * s }); shadeSpot(x, z, 2.8, 0.5); }

  // Fences run beside paths
  const fence = (x, z, ry, n) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(ry) * i * 1.9, Z = z - Math.sin(ry) * i * 1.9; if (pathDist(X, Z) < 2.3) continue; k.push(X, ground(X, Z), Z, ry + (r() - 0.5) * 0.08); for (const a of [-0.9, -0.45, 0, 0.45]) k.box(0.16, 1.1 + r() * 0.18, 0.1, '#7b4a30', { x: a, y: 0.45, rz: (r() - 0.5) * 0.12 }); for (const h of [0.4, 0.8]) k.box(1.95, 0.12, 0.08, W.dark, { y: h, z: 0.08, rz: (r() - 0.5) * 0.05 }); k.pop(); colliders.push({ x: X, z: Z, r: 0.75 }); } };
  fence(7, 36, 1.3, 4); fence(-9, 43, 0.15, 4); fence(-28, -2, 0.7, 4); fence(24, 12, 0.35, 5); fence(24, 30, -0.3, 5); fence(-7, -14, 1.4, 5); fence(40, 52, 0.2, 5);

  for (const [x, z] of [[3.4, 25], [-4, 12], [-8.6, 10], [5.6, -6], [-20, -5], [-33, -15.6], [21, 26.5], [3.2, -34], [-27, 43], [3.2, 51], [27, 61], [3.6, -57], [-14, -61.2], [-27.9, -94.9], [-12.6, -111.2]]) { lantern(k, x, z); colliders.push({ x, z, r: 0.3 }); }

  yield;
  // Mushroom hollow
  const caps = [['#e8485a', '#fff3e0'], ['#5b7be8', '#b9f3ff'], ['#9a55dd', '#ffd0ff'], ['#27a7a8', '#d5fff2']], h = L.hollow;
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + 0.4, d = 5.5 + 11 * Math.sqrt(i / 13), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; if (pathDist(x, z) < 3) continue; const s = 1 + r() * 1.5, c = caps[i & 3]; mushroom(k, x, z, 1.6 + s * 1.5, 1 + s * 0.75, c[0], c[1], 0.75); colliders.push({ x, z, r: 0.55 + s * 0.2 }); shadeSpot(x, z, 3.5, 0.5); glows.push({ x, z, r: 4.5, c: i & 1 ? '#4a7dff' : '#a04dff' }); }
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 17 * Math.sqrt(r()), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; if (pathDist(x, z) > 1.6) { const c = caps[i & 3], s = 0.13 + r() * 0.2; k.cyl(s * 0.3, s * 0.4, s * 2, '#f1e3cf', { x, y: ground(x, z) + s, z }, 5).add(new THREE.SphereGeometry(s, 7, 4, 0, 6.283, 0, 1.6), c[0], { x, y: ground(x, z) + s * 1.7, z, glow: 0.5 }); } }

  yield;
  // Standing stones. The rune face looks at the centre.
  const A = L.arena;
  for (let i = 0; i < 11; i++) {
    const a = (i + 0.5) / 11 * 6.283 + Math.PI / 2; if (Math.abs(i - 10) < 1 && false) continue;
    const x = A.x + Math.cos(a) * (A.r - 0.5), z = A.z + Math.sin(a) * (A.r - 0.5); if (pathDist(x, z) < 2.6) continue;
    const H = 3.6 + r() * 2.2; k.push(x, ground(x, z), z, Math.atan2(A.x - x, A.z - z), (r() - 0.5) * 0.12, (r() - 0.5) * 0.14);
    k.cyl(0.62, 1.05, H, '#8f9290', { y: H / 2 - 0.3, sz: 0.62, ry: 0.785 }, 4).ball(0.56, '#6f8f4a', { y: H - 0.38, sy: 0.35, sz: 0.7 }).ball(0.6, '#7f8380', { x: 1, y: 0.1, sy: 0.6 }).ball(0.5, '#6f8f4a', { x: -0.8, y: 0.05, sy: 0.6 });
    for (let j = 0; j < 3; j++) { const ry = 1.1 + j * 0.85, zz = 0.47 - j * 0.075 + 0.02; k.push(0, ry, zz, 0, -0.07); const g = { ring: 1, glow: 0.18, vary: 0 }, c = '#6ff0ff'; k.box(0.07, 0.5, 0.05, c, g); if ((i + j) % 3 === 0) k.box(0.34, 0.07, 0.05, c, { y: 0.12, ...g }).box(0.07, 0.3, 0.05, c, { x: 0.14, y: -0.1, rz: 0.6, ...g }); else if ((i + j) % 3 === 1) k.box(0.07, 0.36, 0.05, c, { x: 0.12, y: 0.12, rz: -0.7, ...g }).box(0.07, 0.36, 0.05, c, { x: -0.12, y: 0.12, rz: 0.7, ...g }); else k.add(new THREE.TorusGeometry(0.15, 0.035, 4, 10), c, { y: 0.05, ...g }); k.pop(); }
    if (i % 3 === 0) k.box(1.2, 0.5, 0.7, '#7f8380', { x: 1.9, y: 0.1, z: 0.8, ry: 1, rz: 0.2 });
    k.pop(); colliders.push({ x, z, r: 0.95 }); shadeSpot(x, z, 2.6, 0.5);
  }
  for (const [rad, n] of [[6, 26], [11.5, 46]]) for (let i = 0; i < n; i++) if (i % 5) { const a = i / n * 6.283; k.box(rad * 6.283 / n * 0.86, 0.1, 0.24, '#74d8e8', { x: A.x + Math.cos(a) * rad, y: ground(A.x + Math.cos(a) * rad, A.z + Math.sin(a) * rad) + 0.0, z: A.z + Math.sin(a) * rad, ry: -a + 1.571, ring: 0.9, glow: 0.06, vary: 0 }); }

  yield;
  // Rocks, reeds, lilies, signpost
  for (let i = 0, n = 0; i < 200 && n < 40; i++) { const a = r() * 6.283, d = 114 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (pathDist(x, z) < 3 || dist2d(x, z, L.pond.x, L.pond.z) < 14 || dist2d(x, z, A.x, A.z) < 20 || colliders.some(c => dist2d(x, z, c.x, c.z) < c.r + 1.5)) continue; const s = 0.35 + r() * r() * 1.3; k.ball(s, '#9da09a', { x, y: ground(x, z) + s * 0.15, z, sy: 0.7, sx: 1.2, ry: a, vary: 0.15 }).ball(s * 0.55, '#8c9089', { x: x + s, y: ground(x + s, z) + 0.05, z: z + s * 0.4, sy: 0.7 }); if (s > 0.6) k.ball(s * 0.72, '#7ba04a', { x, y: ground(x, z) + s * 0.6, z, sy: 0.3, sx: 1.15, ry: a }); if (s > 0.45) colliders.push({ x, z, r: s * 1.05 }); n++; }
  const P = L.pond;
  for (let i = 0; i < 90; i++) { const a = Math.floor(i / 10) * 0.75 + r() * 0.42, d = 11.4 + r() * 1.8, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, H = 1.1 + r() * 0.9; k.add(new THREE.ConeGeometry(0.05, H, 3), '#6fa548', { x, y: POND_Y + H / 2 - 0.2, z, rz: (r() - 0.5) * 0.3 }); if (i % 3 === 0) k.cyl(0.07, 0.07, 0.36, '#7a4526', { x, y: POND_Y + H - 0.15, z }, 6); }
  for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 4 + r() * 6.4, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, s = 0.35 + r() * 0.4; k.add(new THREE.CircleGeometry(s, 12, 0.3, 5.7), '#4f9f4a', { x, y: POND_Y + 0.05, z, rx: -1.571, ry: a }); if (i % 3 === 0) for (let j = 0; j < 6; j++) k.add(new THREE.ConeGeometry(0.09, 0.3, 4), '#ff9ccb', { x: x + Math.cos(j * 1.047) * 0.12, z: z + Math.sin(j * 1.047) * 0.12, y: POND_Y + 0.18, rz: -Math.cos(j * 1.047) * 0.7, rx: Math.sin(j * 1.047) * 0.7, glow: 0.4 }); }
  colliders.pond = { x: P.x, z: P.z, r: P.r - 1.2 }; colliders.push(colliders.pond);
  for (const s of L.signs) signpost(k, s, colliders);

  yield;
  const mat = propMaterial();
  for (const g of yield* cells(yield* k.buildSlow(), QUALITY ? 58 : 42)) { const m = new THREE.Mesh(g, mat); m.userData.lim = QUALITY ? 260 : 150; m.castShadow = m.receiveShadow = true; scene.add(m); }
  const s = new THREE.Mesh(sail.geo, mat); s.position.set(sail.x, sail.y, sail.z); s.rotation.y = sail.ry; s.castShadow = true; s.userData.lim = 260; scene.add(s);

  yield; const pools = lightPools(scene); pools.userData.lim = 0;
  return { update(dt, near) { s.rotation.z += dt * 0.45 * U.uWind.value; pools.visible = near && U.uNight.value > 0.02; } };
}

// Light pools: one draped additive mesh, cheaper than real point lights
export const setRing = k => { ringOf.value = k; };
let poolMat = null;
function lightPools(scene) {
  const gp = [], gc = [], gu = [], n = 6;
  for (const g of glows) { const c = lin(g.c); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const u = (i + a) / n * 2 - 1, v = (j + b) / n * 2 - 1, X = g.x + u * g.r, Z = g.z + v * g.r; gp.push(X, ground(X, Z) + 0.1, Z); gc.push(c.r, c.g, c.b); gu.push(u, v); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2));
  const pools = new THREE.Mesh(gg, poolMat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight }, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec3 vC; varying vec2 vU; void main(){ vC = color; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uNight; varying vec3 vC; varying vec2 vU; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vC * d * d * .5 * uNight, 1.);\n#include <colorspace_fragment>\n}' }));
  pools.renderOrder = 2; scene.add(pools); return pools;
}

// Later regions fill named kits, one mesh each, so whatever is behind the camera is never drawn.
// `lim(name, metres)` says from how far away a kit is still drawn; `split(name, size)` cuts a kit that is spread over the whole land.
function* regionProps(scene, colliders) {
  const kits = new Map(), kit = n => kits.get(n) || kits.set(n, new Kit()).get(n), r = mulberry(55), lims = {}, cut = {}, own = {};
  yield* REGION.props({ kit, r, colliders, ground, glow: (x, z, R, c) => glows.push({ x, z, r: R, c }), shade: shadeSpot, QUALITY, lim: (n, d) => { lims[n] = d; }, split: (n, s) => { cut[n] = s; }, paint: (n, m) => { own[n] = m; } });
  for (const [n, k] of kits) { yield; const g = yield* k.buildSlow(); for (const q of cut[n] ? yield* cells(g, cut[n]) : [g]) { q.computeBoundingSphere(); const m = new THREE.Mesh(q, own[n] || propMaterial()); m.name = n; m.castShadow = m.receiveShadow = true; m.userData.lim = lims[n] || 330; scene.add(m); } }
  yield; const pools = lightPools(scene); pools.userData.lim = 0; return { update(dt, near) { pools.visible = near && U.uNight.value > 0.02; } };
}
