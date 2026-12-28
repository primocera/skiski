// Everything built by hands: walls, tower, bridges, camp, beacons, chests, gate. Merged per zone.
import * as THREE from 'three';
import { L } from './tex.js';
import { lit } from './light.js';
import { rodRest } from '../world/rod.js';
import { dressRuins } from './ruins.js'; import { dressPlace, partsOf } from '../game/riddle-places.js';
import { lakeProps, lakeFx } from './lake.js';
import { NDECKS } from './night.js';
import { walls, columns, fires, rocks, RAISED, spots, props, WL, mulberry, noise, groundY, trees, waterD, Z0 } from './map.js';
const S = 24 / 128, E3 = new THREE.Euler(), Q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.st = [new THREE.Matrix4()]; }
  at(x, y, z, ry = 0, rx = 0, rz = 0) { this.st.push(this.st.at(-1).clone().multiply(new THREE.Matrix4().compose(V(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz, 'YXZ')), V(1, 1, 1)))); return this; }
  end() { this.st.pop(); return this; }
  add(geo, col, l, o = {}) { // texture runs in metres along the flattest plane of each triangle
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, M = this.st.at(-1), nm = new THREE.Matrix3().getNormalMatrix(M), c = new THREE.Color(col), a = V(0, 0, 0), b = V(0, 0, 0), e = o.e || 0, fr = Math.floor(noise(this.p.length * 0.13, 3) * 5) / 5.33, h0 = o.shade === undefined ? 0.12 : o.shade; geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, dy = Math.max(0.01, geo.boundingBox.max.y - y0);
    for (let i = 0; i < P.count; i += 3) {
      a.set(0, 0, 0); for (let k = 0; k < 3; k++) a.add(b.fromBufferAttribute(N, i + k)); const ax = Math.abs(a.x), ay = Math.abs(a.y), az = Math.abs(a.z);
      for (let k = 0; k < 3; k++) { const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k), sh = 1 - h0 + h0 * 1.6 * (y - y0) / dy; let u = ay >= ax && ay >= az ? [x, z] : ax > az ? [z, y] : [x, y]; if (o.turn) u = [u[1], u[0]]; this.u.push(u[0] * S + (o.fix ? 0 : fr), u[1] * S, l, e); b.set(x, y, z).applyMatrix4(M); this.p.push(b.x, b.y, b.z); b.fromBufferAttribute(N, i + k).applyMatrix3(nm).normalize(); this.n.push(b.x, b.y, b.z); this.c.push(c.r * sh, c.g * sh, c.b * sh); }
    }
    return this;
  }
  box(x, y, z, w, h, d, col, l, o) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return this.add(g, col, l, o); } // y is the bottom
  cyl(x, y, z, r0, r1, h, col, l, seg = 9, o) { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(x, y + h / 2, z); return this.add(g, col, l, o); }
  rod(a, b, r, col, l, o) { const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(r * 2, d.length(), r * 2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return this.add(g, col, l, o); }
  rock(x, y, z, s, sy, seed, col = '#8d7a5c') { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, d = new Map(), r = mulberry(seed * 97 + 5 | 0); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if (!d.has(k)) d.set(k, 0.78 + r() * 0.36); const q = d.get(k); p.setXYZ(i, p.getX(i) * q * s, p.getY(i) * q * s * sy, p.getZ(i) * q * s * 0.86); } g.computeVertexNormals(); g.rotateY(seed); g.translate(x, y, z); return this.add(g, col, L.rock, { shade: 0.45 }); }
  geo() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aU', f(this.u, 4)); g.computeBoundingSphere(); return g; }
}
export const stuff = (key = 'kit', cut = 1) => lit(key, {
  side: THREE.FrontSide, vertexColors: true, wrap: 0.12, cut, vhead: 'attribute vec4 aU; varying vec4 vU;', vert: 'vU = aU;', head: 'varying vec4 vU;',
  color: /* glsl */`if (vW.z > -66.4 && vW.z < -49. && vW.x > -2.6 && vW.x < 2.6 && vW.y > .86 && ign(gl_FragCoord.xy) > uIn + .02) discard; // the wall in front steps aside while you stand outside
    vec3 tx = texture(uLay, vec3(vU.xy, floor(vU.z + .5))).rgb * 1.4; diffuseColor.rgb = tx;`,
  nfrag: /* glsl */`{ vec3 wN = inverseTransformDirection(normal, viewMatrix); bool st = abs(vU.z - 1.) < .2 || abs(vU.z - 3.) < .2 || abs(vU.z - 8.) < .2; if (st && vW.z > -156.) { vec2 q = floor(vW.xz * 24.) / 24.; float m = texture2D(uNoise, q * .16 + floor(vW.y * 24.) / 24. * .11).b + texture2D(uNoise, q * .05).r * .5; float up = smoothstep(.2, .8, wN.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .24, .055) * (.7 + .5 * tx.g), step(1.02 - up * .30, m) * .9); } }`,
  extra: 'totalEmissiveRadiance += vU.w * diffuseColor.rgb;',
});
const WOOD = '#8a5f3a', DARK = '#5e3f28', IRON = '#5d6068', RAIL = '#aab4bf', STONE = '#a08c72', PALE = '#b39f84', COURT = '#9c7a62';

export function createBuildings(scene, map) {
  const zones = new Map(), K = z => { const k = Math.floor(z / 22); return zones.get(k) || zones.set(k, new Kit()).get(k); }, y = (x, z) => map.ground(x, z), r = mulberry(55);
  for (const f of spots.fish) rodRest(K(f.z), L, f.x, y(f.x - 1.15, f.z), f.z); // where one can fish
  for (const w of walls) {
    const k = K(w.z), court = w.z < -156 || w.cap, col = w.cap ? '#97908c' : court ? COURT : STONE, g0 = Math.min(y(w.x, w.z), y(w.x - Math.cos(w.ry) * w.l / 2, w.z + Math.sin(w.ry) * w.l / 2), y(w.x + Math.cos(w.ry) * w.l / 2, w.z - Math.sin(w.ry) * w.l / 2)) - 0.25;
    k.at(w.x, g0, w.z, w.ry); const n = Math.round(w.l / 0.667), step = w.l / n, hs = []; for (let i = 0; i < n; i++) { const v = noise(i * 0.42 + w.x * 1.7, w.z) * 0.75 + r() * 0.25; hs.push(Math.max(1, Math.round((w.h + 0.25) * (1 - w.broken * v) * 3)) / 3); if (court && w.h > 2) hs[i] = Math.round(w.h * 3) / 3 - (r() < 0.12 ? 0.667 : 0); }
    for (let i = 0; i < n;) { let j = i; while (j < n && hs[j] === hs[i]) j++; const X = -w.l / 2 + (i + j) / 2 * step, W = (j - i) * step; k.box(X, 0, 0, W, hs[i], w.d, col, L.brick, { fix: 1 }); if (court && w.h > 2) k.box(X, hs[i], 0, W + 0.1, 0.22, w.d + 0.24, PALE, L.soft); i = j; }
    k.end(); if (w.broken > 0.4) for (let i = 0; i < 5; i++) { const a = (r() - 0.5) * w.l, s = r() < 0.7 ? 1 : -1, o = w.d / 2 + 0.15 + r() * 0.35, X = w.x + Math.cos(w.ry) * a + Math.sin(w.ry) * o * s, Z = w.z - Math.sin(w.ry) * a + Math.cos(w.ry) * o * s; k.at(X, y(X, Z) - 0.05, Z, r() * 3, r() * 0.5, r() * 0.4).box(0, 0, 0, 0.3 + r() * 0.35, 0.2 + r() * 0.2, 0.25 + r() * 0.2, STONE, L.soft).end(); }
  }
  for (const c of columns) { const k = K(c.z), g = y(c.x, c.z), col = c.z < -140 ? '#a98b74' : PALE; k.box(c.x, g - 0.2, c.z, 1.05, 0.42, 1.05, col, L.soft).cyl(c.x, g + 0.2, c.z, c.r || 0.38, (c.r || 0.38) * 0.9, c.h - 0.4, col, L.brick, 10); if (c.h >= 2.4) k.box(c.x, g + c.h - 0.22, c.z, 0.95, 0.24, 0.95, col, L.soft); else if (c.h > 1) k.rock(c.x + 0.8, g + 0.1, c.z + 0.4, 0.34, 0.8, c.x + 40, col); }
  for (const f of fires) { const k = K(f.z), g = map.heightAt(f.x, f.z);
    if (f.kind === 'post') { k.rod([f.x, g - 0.2, f.z], [f.x + 0.03, g + 1.5, f.z], 0.055, DARK, L.bark).cyl(f.x, g + 1.42, f.z, 0.08, 0.17, 0.24, IRON, L.metal, 6); }
    else if (f.kind === 'bracket') { const s = f.s ? f.s : Math.abs(f.x) > 13 ? [Math.sign(f.x) * 0.55, 0] : [0, -0.5]; k.rod([f.x + s[0], g + f.y - 0.5, f.z + s[1]], [f.x, g + f.y - 0.25, f.z], 0.05, IRON, L.metal).cyl(f.x, g + f.y - 0.3, f.z, 0.08, 0.18, 0.22, IRON, L.metal, 6); }
    else if (f.kind === 'none') { /* only light */ }
    else if (f.bare) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.at(f.x + Math.cos(a) * 1.15, g - 0.05, f.z + Math.sin(a) * 1.05, -a).box(0, 0, 0, 0.42, 0.3 + (i % 3) * 0.05, 0.5, STONE, L.soft).end(); } k.cyl(f.x, g, f.z, 1, 1, 0.12, '#ff7a22', L.dirt, 12, { e: 0.9 }); }
    else if (f.kind === 'camp') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.at(f.x + Math.cos(a) * 0.62, g - 0.02, f.z + Math.sin(a) * 0.58, -a).box(0, 0, 0, 0.28, 0.2, 0.3, i % 3 ? '#7a5a46' : '#8c6a50', L.soft).end(); } for (let i = 0; i < 5; i++) { const a = i * 1.257; k.rod([f.x + Math.cos(a) * 0.5, g + 0.05, f.z + Math.sin(a) * 0.5], [f.x - Math.cos(a) * 0.08, g + 0.4, f.z - Math.sin(a) * 0.08], 0.075, DARK, L.bark, { e: 0.6 }); }
    }
    else { const b = f.kind === 'bowl' ? g : g + f.y - 0.85; if (f.kind === 'bowl') k.box(f.x, g, f.z, 0.8, 0.22, 0.8, PALE, L.soft).cyl(f.x, g + 0.2, f.z, 0.2, 0.16, 0.6, IRON, L.metal, 8); k.cyl(f.x, b + 0.62, f.z, 0.28, 0.58, 0.34, IRON, L.metal, 10).cyl(f.x, b + 0.9, f.z, 0.5, 0.5, 0.05, '#ff7a22', L.dirt, 10, { e: 1.6 }); }
  }
  for (const s of rocks) K(s.z).rock(s.x, s.wet ? WL + 0.02 : y(s.x, s.z) + s.s * 0.18, s.z, s.s, s.wet ? 0.72 : 0.8, s.ry);
  for (const b of RAISED) { const k = K(b.z1), w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; k.box(x, -0.8, z, w, b.y + 0.55, d, STONE, L.brick, { fix: 1, shade: 0.3 }).box(x, b.y - 0.26, z, w + 0.24, 0.26, d + 0.24, b.x0 > 0 ? '#2a1f1c' : PALE, b.x0 > 0 ? L.plank : L.flag); }
  for (const c of spots.climbs) { const k = K(c.from.z), y0 = map.heightAt(c.from.x, c.from.z), y1 = map.heightAt(c.to.x, c.to.z), z = (c.from.z + c.to.z) / 2 + 0.02 + (y0 > 1 ? 0.05 : 0.15), wall = RAISED.find(b => c.to.x > b.x0 && c.to.x < b.x1 && c.to.z < b.z1 && c.from.z > b.z1).z1 + 0.16; for (const s of [-0.36, 0.36]) k.rod([c.from.x + s, y0 - 0.1, wall + 0.05], [c.from.x + s, y1 + 0.35, wall], 0.055, WOOD, L.bark); for (let h = 0.25; h < y1 - y0 + 0.2; h += 0.33) k.rod([c.from.x - 0.36, y0 + h, wall + 0.06], [c.from.x + 0.36, y0 + h, wall + 0.06], 0.04, '#a87b4c', L.bark); }
  lakeProps(K, map); lakeFx(scene);
  for (const d0 of NDECKS) {
    const k = K((d0.z0 + d0.z1) / 2); let d = d0; if (d0.ew) { const cx = (d0.x0 + d0.x1) / 2, cz = (d0.z0 + d0.z1) / 2, hl = (d0.x1 - d0.x0) / 2, hw = (d0.z1 - d0.z0) / 2; d = { ...d0, x0: -hw, x1: hw, z0: -hl, z1: hl }; k.at(cx, 0, cz, Math.PI / 2); }
    const w = d.x1 - d.x0, x = (d.x0 + d.x1) / 2, iron = d.kind === 'iron'; let i = 0; for (let z = d.z0 + 0.14; z < d.z1; z += 0.28, i++) if (!(d.kind === 'dock' && i === 9)) k.box(x + (r() - 0.5) * 0.09, d.y - 0.12 - r() * 0.02, z, w + (r() - 0.5) * 0.14, 0.12, 0.25, r() < 0.3 ? '#7b5434' : WOOD, L.plank, { turn: 1 });
    for (const s of [d.x0 + 0.16, d.x1 - 0.16]) k.box(s, d.y - 0.34, (d.z0 + d.z1) / 2, 0.16, 0.22, d.z1 - d.z0, iron ? IRON : DARK, iron ? L.metal : L.bark);
    if (iron) for (const s of [d.x0 - 0.05, d.x1 + 0.05]) { const n = d.ew ? 13 : 8, u = (d.z1 - d.z0) / n; k.rod([s, d.y + 1.05, d.z0], [s, d.y + 1.05, d.z1], 0.06, RAIL, L.metal, { e: 0.10 }).rod([s, d.y, d.z0], [s, d.y, d.z1], 0.07, RAIL, L.metal, { e: 0.10 }); for (let q = 0; q <= n; q++) { k.rod([s, d.y, d.z0 + q * u], [s, d.y + 1.05, d.z0 + q * u], 0.045, RAIL, L.metal, { e: 0.10 }); if (q < n) k.rod([s, d.y + (q & 1), d.z0 + q * u], [s, d.y + (q & 1 ? 0 : 1), d.z0 + (q + 1) * u], 0.03, RAIL, L.metal, { e: 0.10 }); } for (const z of [d.z0 + 4, d.z1 - 4]) k.box(s, -2.6, z, 0.5, 2.7, 0.5, STONE, L.brick); }
    else for (let z = d.z0 + 0.3; z < d.z1; z += d.kind === 'dock' ? 1.95 : 2.2) for (const s of [d.x0 + 0.02, d.x1 - 0.02]) { const up = d.kind === 'dock' ? 0.45 : 0.95; k.cyl(s, -2, z, 0.12, 0.11, 2 + d.y + up, DARK, L.bark, 6).cyl(s, d.y + up - 0.02, z, 0.13, 0.1, 0.06, '#a87b4c', L.soft, 6); if (d.kind === 'bridge' && z + 2.2 < d.z1) k.rod([s, d.y + 0.8, z], [s, d.y + 0.8, z + 2.2], 0.04, WOOD, L.bark); }
    if (d0.ew) k.end();
  }
  for (const b of spots.beacons) { const k = K(b.z), g = map.heightAt(b.x, b.z), c = b.z < -156 ? COURT : PALE; k.cyl(b.x, g - 0.2, b.z, 1.35, 1.25, 0.4, c, L.flag, 8).cyl(b.x, g + 0.2, b.z, 0.98, 0.9, 0.3, c, L.flag, 8).cyl(b.x, g + 0.5, b.z, 0.5, 0.38, 2, c, L.brick, 8).cyl(b.x, g + 2.5, b.z, 0.5, 0.62, 0.2, c, L.soft, 8).cyl(b.x, g + 2.7, b.z, 0.5, 0.98, 0.5, IRON, L.metal, 10).cyl(b.x, g + 3.12, b.z, 0.84, 0.84, 0.05, '#2c2430', L.dirt, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3; k.rod([b.x + Math.cos(a) * 0.9, g + 3.1, b.z + Math.sin(a) * 0.9], [b.x + Math.cos(a) * 1.02, g + 3.65, b.z + Math.sin(a) * 1.02], 0.045, IRON, L.metal); } }
  { const w = spots.well, k = K(w.z), g = y(w.x, w.z); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.at(w.x + Math.cos(a) * 0.82, g - 0.2, w.z + Math.sin(a) * 0.82, -a).box(0, 0, 0, 0.34, 0.95 + (i % 3) * 0.05, 0.56, STONE, L.brick).end(); } k.cyl(w.x, g + 0.1, w.z, 0.7, 0.7, 0.05, '#0a1a20', L.soft, 10); for (const s of [-0.95, 0.95]) k.rod([w.x + s, g, w.z], [w.x + s, g + 2.1, w.z], 0.07, DARK, L.bark); k.rod([w.x - 0.95, g + 1.75, w.z], [w.x + 0.95, g + 1.75, w.z], 0.06, WOOD, L.bark); k.rod([w.x - 1.15, g + 2.12, w.z], [w.x + 1.15, g + 2.12, w.z], 0.1, DARK, L.bark); }
  { const c = props.cart, k = K(c.z), g = y(c.x, c.z); k.at(c.x, g, c.z, 0.25).box(0, 0.5, 0, 2, 0.1, 1.2, WOOD, L.plank).box(0, 0.6, 0.58, 2, 0.32, 0.07, WOOD, L.plank).box(0, 0.6, -0.58, 2, 0.32, 0.07, WOOD, L.plank).box(-0.97, 0.6, 0, 0.07, 0.32, 1.1, WOOD, L.plank); for (const s of [-0.72, 0.72]) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; k.rod([-0.3 + Math.cos(a) * 0.45, 0.46 + Math.sin(a) * 0.45, s], [-0.3 + Math.cos(b) * 0.45, 0.46 + Math.sin(b) * 0.45, s], 0.045, DARK, L.bark); if (i < 4) k.rod([-0.3 + Math.cos(a) * 0.42, 0.46 + Math.sin(a) * 0.42, s], [-0.3 - Math.cos(a) * 0.42, 0.46 - Math.sin(a) * 0.42, s], 0.03, DARK, L.bark); } for (let i = 0; i < 7; i++) k.rock(-0.6 + (i % 4) * 0.36, 0.8, i > 3 ? 0.2 : -0.2, 0.2, 0.9, i + 60, '#c98a3a'); k.rod([1, 0.55, 0.35], [2.1, 0.1, 0.35], 0.045, DARK, L.bark).rod([1, 0.55, -0.35], [2.1, 0.1, -0.35], 0.045, DARK, L.bark).end(); }
  dressRuins(K, map); dressPlace('east', (x, z) => K(z), L, y);
  const mat = stuff(); let tris = 0; for (const k of zones.values()) { const m = new THREE.Mesh(k.geo(), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); tris += k.p.length / 9; }

  // chests
  const base = new Kit(), lid = new Kit(), RED = '#a8552e', GOLD = '#d9a544'; base.box(0, 0, 0, 0.92, 0.42, 0.6, RED, L.plank, { turn: 1 }).box(0, 0, 0, 0.98, 0.09, 0.66, DARK, L.plank); for (const s of [-0.38, 0.38]) base.box(s, 0, 0, 0.1, 0.44, 0.64, GOLD, L.metal); base.box(0, 0.36, 0, 0.8, 0.07, 0.48, '#ffc45a', L.soft, { e: 0.8 });
  lid.box(0, 0, 0.3, 0.94, 0.16, 0.62, RED, L.plank, { turn: 1 }).box(0, 0.16, 0.3, 0.94, 0.1, 0.44, RED, L.plank, { turn: 1 }); for (const s of [-0.38, 0.38]) lid.box(s, 0, 0.3, 0.1, 0.18, 0.66, GOLD, L.metal).box(s, 0.16, 0.3, 0.1, 0.12, 0.47, GOLD, L.metal); lid.box(0, -0.1, 0.62, 0.16, 0.2, 0.06, GOLD, L.metal, { e: 0.25 });
  const mat2 = stuff('chest', 0), bg = base.geo(), lg = lid.geo(), chests = spots.chests.map((c, i) => { const g = new THREE.Group(), a = new THREE.Mesh(bg, mat2), b = new THREE.Mesh(lg, mat2); b.position.set(0, 0.44, -0.3); for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; } g.add(a, b); g.position.set(c.x, map.heightAt(c.x, c.z), c.z); scene.add(g); return { b, t: 0, open: false }; });
  return { chests, tris, riddle: partsOf('east', { THREE, scene, Kit, L, mat: mat2, y }) };
}
