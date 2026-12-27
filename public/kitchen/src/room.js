// Turns a Layout into meshes: floor, furniture, four walls that slice open towards the camera, and a roof for the garden view.
import * as THREE from 'three';
import { U, clamp, damp, heightAt, smooth } from './shared.js';
import { Kit3, kitMat, STYLE } from './kit.js';
import { ITEMS, FLOORS, PAPERS, itemArrays } from './items.js';
import { FY, Z0, TD, WALL_H } from './layout.js';

const TH = 0.18, CURB = 0.3, WOOD = '#6b3f28', PLASTER = '#f6ead0', STONE = '#b3ada0';
const PANEL = [['#e9cf9f', '#b5753c'], ['#fff6e2', '#8fb488'], ['#fff6ea', '#e88a8a'], ['#43549f', '#ffd76a'], ['#d9a877', '#7a4526'], ['#eef6f0', '#2f8f88'], ['#c98a4e', '#8a5230']];
const _p = new THREE.Vector3();

function bake(parts, lamps, ao) { // [{a, x, y, z, ry}] -> one geometry with lamp light and contact shade painted in
  let n = 0; for (const q of parts) n += q.a.p.length; const P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n), L = new Float32Array(n), G = new Float32Array(n / 3 * 2); let o = 0;
  for (const { a, x = 0, y = 0, z = 0, ry = 0, shade = 1 } of parts) {
    const c = Math.cos(ry), s = Math.sin(ry), m = a.p.length;
    for (let i = 0; i < m; i += 3) {
      const px = a.p[i] * c + a.p[i + 2] * s + x, py = a.p[i + 1] + y, pz = -a.p[i] * s + a.p[i + 2] * c + z, nx = a.n[i] * c + a.n[i + 2] * s, ny = a.n[i + 1], nz = -a.n[i] * s + a.n[i + 2] * c, k = o + i;
      P[k] = px; P[k + 1] = py; P[k + 2] = pz; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz;
      let d = shade ? 0.72 + 0.28 * Math.min(1, (py - FY) / 0.4) : 1; if (ao && ny > 0.9 && py < FY + 0.03) d *= ao(px, pz);
      C[k] = a.c[i] * d; C[k + 1] = a.c[i + 1] * d; C[k + 2] = a.c[i + 2] * d;
      let r = 0, g = 0, b = 0;
      for (const q of lamps) { const dx = q.x - px, dy = q.y - py, dz = q.z - pz, dd = dx * dx + dy * dy + dz * dz; if (dd > q.r * q.r) continue; const l = Math.sqrt(dd) + 0.001, f = 1 - dd / (q.r * q.r), w = q.i * f * f / (0.55 + dd * 0.42) * (0.22 + 0.78 * Math.max(0, (nx * dx + ny * dy + nz * dz) / l)); r += q.c.r * w; g += q.c.g * w; b += q.c.b * w; }
      L[k] = r; L[k + 1] = g; L[k + 2] = b;
    }
    G.set(a.g, o / 3 * 2); o += m;
  }
  const g = new THREE.BufferGeometry(), A = (b, k) => new THREE.BufferAttribute(b, k); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 3)); g.setAttribute('aGlow', A(G, 2)); g.setAttribute('aLamp', A(L, 3)); return g;
}
function grid(x0, z0, x1, z1, y, code, step = 0.25) {
  const p = [], n = [], c = [], g = [], a = Math.round((x1 - x0) / step), b = Math.round((z1 - z0) / step);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const X = x0 + i * step, Z = z0 + j * step; for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { p.push(X + u * step, y, Z + v * step); n.push(0, 1, 0); c.push(1, 1, 1); g.push(code, 0.3); } }
  return { p, n, c, g };
}
const quads = (k, x0, y0, x1, y1, z, code, back) => { // wall face, finely split so lamp light falls off smoothly
  const nx = Math.max(1, Math.round((x1 - x0) / 0.27)), ny = Math.max(1, Math.round((y1 - y0) / 0.27)), w = (x1 - x0) / nx, h = (y1 - y0) / ny; if (w <= 0.001 || h <= 0.001) return; const M = k.stack.at(-1), v = new THREE.Vector3(), nn = new THREE.Vector3(0, 0, back ? -1 : 1).transformDirection(M), col = new THREE.Color(back ? PLASTER : '#ffffff');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [a, b] of back ? [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { v.set(x0 + (i + a) * w, y0 + (j + b) * h, z).applyMatrix4(M); k.p.push(v.x, v.y, v.z); k.n.push(nn.x, nn.y, nn.z); const s = 0.84 + 0.16 * Math.min(1, v.y / 0.6) - 0.12 * smooth(2.0, 2.5, v.y); k.c.push(col.r * s, col.g * s, col.b * s); k.g.push(back ? 0 : code, back ? 0 : 0.12); }
};
function wallCell(k, x, hole, style, last) { // one metre of wall centred at x, inside is +Z
  const H = WALL_H, [pc, rc] = PANEL[style]; k.push(x, 0, 0);
  if (!hole) { quads(k, -0.5, 0, 0.5, H, 0, -1); quads(k, -0.5, 0, 0.5, H, -TH, 0, true); }
  else {
    const [w, h, cy, round] = hole, l = -w / 2, r = w / 2, b = cy - h / 2, t = cy + h / 2;
    for (const [z, back] of [[0, false], [-TH, true]]) { quads(k, -0.5, 0, 0.5, b, z, -1, back); quads(k, -0.5, t, 0.5, H, z, -1, back); quads(k, -0.5, b, l, t, z, -1, back); quads(k, r, b, 0.5, t, z, -1, back); }
    if (round) for (const [z, back] of [[0, false], [-TH, true]]) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const sh = new THREE.Shape(); sh.moveTo(sx * w / 2, 0); sh.lineTo(sx * w / 2, sy * h / 2); sh.lineTo(0, sy * h / 2); for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * (1 - i / 8); sh.lineTo(sx * Math.cos(a) * w / 2, sy * Math.sin(a) * h / 2); } const g = new THREE.ShapeGeometry(sh); if (back) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const s = q[i]; q[i] = q[i + 1]; q[i + 1] = s; } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setZ(i, -1); } k.add(g, back ? PLASTER : '#ffffff', { y: cy, z, glow: back ? 0 : -1, gloss: 0.1, grad: 0 }); }
    if (!round) { const m = -TH / 2, D = TH; k.box(w, 0.012, D, '#e9d9b8', { y: b, z: m }).box(w, 0.012, D, '#b9a686', { y: t, z: m }).box(0.012, h, D, '#d9c8a6', { x: l, y: cy, z: m }).box(0.012, h, D, '#d9c8a6', { x: r, y: cy, z: m }); }
    else k.add(new THREE.CylinderGeometry(w / 2, w / 2, TH, 28, 1, true).scale(-1, 1, 1), '#d9c8a6', { y: cy, z: -TH / 2, rx: Math.PI / 2 });
  }
  if (!hole || hole[2] - hole[1] / 2 > 0.8) { for (let i = 0; i < 4; i++) k.rbox(0.236, 0.66, 0.035, pc, { x: -0.375 + i * 0.25, y: 0.39, z: 0.016, r: 0.012, gloss: 0.3 }); k.rbox(1, 0.055, 0.07, rc, { y: 0.745, z: 0.03, r: 0.015, gloss: 0.4 }); }
  k.box(1, 0.1, 0.06, rc, { y: 0.05, z: 0.03 }).box(1, 0.11, 0.07, rc, { y: H - 0.055, z: 0.03 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.ball(0.15, ['#b3ada0', '#a59d90', '#c2bbad'][(i * 2 + j + Math.round(x * 2 + 40)) % 3], { x: -0.4 + i * 0.2 + j * 0.09, y: 0.07 + j * 0.17, z: -TH - 0.0, sy: 0.72, sz: 0.55, sx: 0.85, seg: 9, grad: 0.3 }); // field stones along the foot of a smooth plaster wall
  k.box(1, 0.02, TH, rc, { y: CURB - 0.012, z: -TH / 2 }); // seen as the top edge once the wall is sliced
  k.pop();
}
function buildWall(L, s, holes, style) {
  const k = new Kit3(), horiz = s === 0 || s === 3, n0 = horiz ? -L.W / 2 : Z0, n1 = horiz ? L.W / 2 : L.zf, h = L.W / 2;
  const T = s === 0 ? [0, Z0, 0] : s === 3 ? [0, L.zf, Math.PI] : s === 1 ? [-h, 0, Math.PI / 2] : [h, 0, -Math.PI / 2], sg = s === 0 || s === 2 ? 1 : -1; k.push(T[0], FY, T[1], T[2]);
  for (let i = n0; i < n1; i++) { if (s === 3 && (i === -1 || i === 0)) continue; wallCell(k, sg * (i + 0.5), holes[s + ',' + i], style); }
  for (const e of [n0, n1]) { const x = sg * e + (sg * e > sg * (n0 + n1) / 2 ? 1 : -1) * TH / 2; k.cyl(0.17, 0.19, WALL_H + 0.02, PLASTER, { x, y: WALL_H / 2, z: -TH / 2, seg: 22, grad: 0.1 }).cyl(0.16, 0.16, 0.02, '#e2cfa8', { x, y: CURB - 0.01, z: -TH / 2, seg: 22 }); }
  if (s === 2) cottage(k, L, holes);
  if (s === 3) { // the entrance
    const H = WALL_H, [, rc] = PANEL[style];
    for (const a of [-1, 1]) { k.push(a * 0.9, 0, 0); quads(k, -0.1, 0, 0.1, H, 0, -1); quads(k, -0.1, 0, 0.1, H, -TH, 0, true); k.pop(); k.rbox(0.14, 2.12, TH + 0.1, WOOD, { x: a * 0.8, y: 1.06, z: -TH / 2, r: 0.03 }).box(0.2, 0.02, TH, rc, { x: a * 0.9, y: CURB - 0.012, z: -TH / 2 });
      k.push(a * 0.8, 0, -TH - 0.05, a * 1.95); k.rbox(0.7, 1.96, 0.06, '#2f8a7c', { x: -a * 0.36, y: 1.0, r: 0.02, gloss: 0.4 }).rbox(0.44, 0.6, 0.07, '#cfeaf2', { x: -a * 0.36, y: 1.45, r: 0.02, gloss: 0.9, glow: 0.35 }).box(0.035, 0.6, 0.085, '#fff1d6', { x: -a * 0.36, y: 1.45 }).box(0.44, 0.035, 0.085, '#fff1d6', { x: -a * 0.36, y: 1.45 }).rbox(0.46, 0.5, 0.075, '#38988a', { x: -a * 0.36, y: 0.6, r: 0.03, gloss: 0.4 }).ball(0.04, '#f2b63c', { x: -a * 0.63, y: 1.0, z: 0.05, gloss: 1.6, seg: 8 }).ball(0.04, '#f2b63c', { x: -a * 0.63, y: 1.0, z: -0.05, gloss: 1.6, seg: 8 }); k.pop(); }
    quads(k, -0.8, 2.08, 0.8, H, 0, -1); quads(k, -0.8, 2.08, 0.8, H, -TH, 0, true); k.rbox(1.76, 0.14, TH + 0.12, WOOD, { y: 2.12, z: -TH / 2, r: 0.03 });
    for (let i = 0; i < 12; i++) { const x = -1.1 + i * 0.2; k.push(x, 2.36, -TH - 0.05, 0, 0.42); k.box(0.2, 0.03, 0.8, i & 1 ? '#fff1d6' : '#dc4f3c', { z: -0.38, grad: 0 }).cyl(0.1, 0.1, 0.03, i & 1 ? '#fff1d6' : '#dc4f3c', { y: -0.05, z: -0.78, rx: 1.5708, seg: 12, grad: 0 }); k.pop(); }
  }
  k.pop(); return k.arrays();
}
// The garden side: a Dutch door with its upper half open, a round-topped window and a climbing rose. They sit where the player has hung no window.
const archPts = (w, h, n = 16) => { const r = w / 2, p = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); } return p; };
const archGeo = (w, h) => new THREE.ShapeGeometry(new THREE.Shape(archPts(w, h).map(p => new THREE.Vector2(...p))));
const archFrame = (k, w, h, t, c, z = 0) => { const p = archPts(w, h); k.tube([...p, p[0]].map(q => [q[0], q[1], z]), t, c, { seg: 6, tub: 54 }); };
const ROSE = ['#ff8fb0', '#ffb3c8', '#fff1f0', '#f2648c'], LEAF = ['#4f9a3c', '#6fb648', '#3f8743'];
function rose(k, pts, n, spread) { // pts: the stem; blossoms and leaves around it
  k.tube(pts, 0.03, '#6b4a30', { seg: 5 }); const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { c.getPoint(i / n, v); const a = i * 2.4, d = spread * (0.35 + 0.65 * ((i * 7) % 10) / 9), x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d * 0.8, z = v.z + 0.05 + 0.03 * Math.sin(i * 3); k.leaf(0.17, 0.11, LEAF[i % 3], { x, y, z, ry: a, rx: 0.7, bend: 0.3 }); if (i % 3 === 0) k.ball(0.062, ROSE[(i / 3 | 0) % 4], { x: x + 0.03, y: y + 0.02, z: z + 0.05, seg: 9 }).ball(0.036, '#ffd9e4', { x: x + 0.035, y: y + 0.03, z: z + 0.095, seg: 7 }); }
}
function cottage(k, L, holes) {
  const free = i => i >= Z0 && i < L.zf && !holes['2,' + i], out = x => { k.push(x, 0, -TH - 0.02, Math.PI); }; let door = [0, 1, -1, 2, -2, -3, -4, 3, 4].find(free), win = [-3, -4, -2, 1, 2, 3].find(i => free(i) && free(i + 1) && (door === undefined || door < i - 0 || door > i + 1));
  if (door !== undefined) { out(door + 0.5); k.add(archGeo(1.0, 2.12), '#fff3dc', { z: 0.02, grad: 0 }).add(archGeo(0.84, 2.02), '#5a3a28', { y: 0.02, z: 0.035, grad: 0 }); archFrame(k, 1.0, 2.14, 0.045, '#fff3dc', 0.05); k.rbox(0.82, 0.98, 0.07, '#e8734f', { y: 0.53, z: 0.07, r: 0.02, gloss: 0.4 }).rbox(0.58, 0.62, 0.03, '#f08a64', { y: 0.53, z: 0.11, r: 0.02, gloss: 0.4 }).rbox(0.92, 0.07, 0.2, '#c98a4e', { y: 1.05, z: 0.12, r: 0.02 }).ball(0.035, '#f2c14e', { x: 0.3, y: 0.86, z: 0.13, gloss: 1.5 }).rbox(1.2, 0.12, 0.46, STONE, { y: 0.02, z: 0.26 });
    k.add(archGeo(0.78, 0.9), '#ffce86', { y: 1.08, z: 0.045, grad: 0.4, glow: 0.7 }); k.push(-0.4, 1.09, 0.08, -1.9); k.add(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.76, 0], [0.76, 0.5], [0.66, 0.74], [0.5, 0.86], [0.38, 0.9], [0.2, 0.84], [0.06, 0.66], [0, 0.5]].map(p => new THREE.Vector2(...p))), { depth: 0.05, bevelEnabled: false }), '#e8734f', { gloss: 0.4 }); k.pop(); // the upper half stands open
    k.lathe([[0, 0], [0.1, 0], [0.13, 0.16], [0.11, 0.17]], '#3f9fb0', { x: -0.2, y: 1.09, z: 0.14, gloss: 0.6 }); for (let i = 0; i < 5; i++) k.ball(0.055, i % 2 ? '#fff4ea' : '#ffd05a', { x: -0.2 + Math.sin(i * 1.26) * 0.07, y: 1.32, z: 0.14 + Math.cos(i * 1.26) * 0.06, seg: 8 }); k.pop(); }
  if (win !== undefined) { out(win + 1); k.push(0, 0.72, 0); k.add(archGeo(1.34, 1.5), '#d9964e', { z: 0.02, grad: 0.35, glow: 0.7 }); archFrame(k, 1.36, 1.52, 0.06, '#fff3dc', 0.05); k.box(0.045, 0.95, 0.05, '#fff3dc', { y: 0.46, z: 0.05 }).box(1.32, 0.045, 0.05, '#fff3dc', { y: 0.86, z: 0.05 }); for (const a of [-0.62, 0, 0.62]) k.box(0.035, 0.6, 0.045, '#fff3dc', { x: Math.sin(a) * 0.32, y: 0.86 + Math.cos(a) * 0.32, z: 0.05, rz: -a }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.07, 0.09, 0.78, '#fff6ea', { x: s * (0.56 - i * 0.11), y: 0.46, z: 0.03, sz: 0.3, seg: 8 }); k.lathe([[0, 0], [0.09, 0.01], [0.12, 0.08], [0.06, 0.16], [0, 0.17]], '#e8596a', { x: 0.16, y: 0.02, z: 0.07, sz: 0.6, gloss: 0.7 });
    k.rbox(1.6, 0.2, 0.26, '#3f9a8c', { y: -0.12, z: 0.16, r: 0.04 }); for (let i = 0; i < 11; i++) { const x = -0.7 + i * 0.14; k.ball(0.085, LEAF[i % 3], { x, y: 0.0, z: 0.17 + (i % 2) * 0.05, seg: 8 }).ball(0.055, ['#ff7aa8', '#fff4ea', '#ffd05a', '#b98cf0'][i % 4], { x: x + 0.03, y: 0.07 + (i % 3) * 0.025, z: 0.21 + (i % 2) * 0.04, seg: 8 }); if (i % 2) k.leaf(0.24, 0.07, LEAF[(i + 1) % 3], { x, y: -0.02, z: 0.28, rx: 1.3 }); } k.pop(); k.pop(); }
  const rx = L.zf - 0.3; out(rx); rose(k, [[0, 0, 0.08], [-0.08, 0.8, 0.09], [0.06, 1.6, 0.09], [0, 2.48, 0.1]], 60, 0.24); k.pop(); // up the corner
}
/** Height of the rounded roof, 0 at the ridge line, 1 at the eaves. */
const roofY = u => 1 - Math.pow(u, 1.75);
function buildRoof(L) {
  const k = new Kit3(), W = L.W + 1, D = L.D + 1.1, zc = Z0 + L.D / 2, rise = D * 0.36, cols = Math.round(W / 0.5), T = ['#c8553d', '#d4654a', '#b94a35', '#dc7556'];
  k.push(0, FY + WALL_H, zc); const R0 = D / 2, crv = Array.from({ length: 61 }, (_, i) => [rise * roofY(i / 60), R0 * i / 60]), sum = [0]; for (let i = 1; i < 61; i++) sum.push(sum[i - 1] + Math.hypot(crv[i][0] - crv[i - 1][0], crv[i][1] - crv[i - 1][1])); const at = q => { let i = 1; while (i < 60 && sum[i] < q * sum[60]) i++; const f = (q * sum[60] - sum[i - 1]) / (sum[i] - sum[i - 1]), y = crv[i - 1][0] + (crv[i][0] - crv[i - 1][0]) * f, z = crv[i - 1][1] + (crv[i][1] - crv[i - 1][1]) * f; return [y, z, Math.atan2(crv[i - 1][0] - crv[i][0], crv[i][1] - crv[i - 1][1])]; }, n = Math.round(sum[60] / 0.44);
  for (const s of [0, Math.PI]) { k.push(0, 0, 0, s); for (let r = 0; r < n; r++) { const [y, z, e] = at((r + 0.5) / n); k.box(W, 0.06, sum[60] / n + 0.08, WOOD, { y: y - 0.03, z, rx: e }); for (let c = 0; c < cols; c++) { const x = -W / 2 + (c + 0.5 + (r % 2 ? 0.25 : -0.25) * (c && c < cols - 1 ? 1 : 0)) * W / cols, col = T[(r * 7 + c * 5 + (r * c) % 3) % 4]; k.push(x, y + 0.045, z, 0, e - 0.09); k.rbox(W / cols * 0.98, 0.07, 0.4, col, { z: -0.06, r: 0.025, gloss: 0.25 }).cyl(W / cols * 0.49, W / cols * 0.49, 0.07, col, { z: 0.14, seg: 14, gloss: 0.25, sz: 0.62 }); k.pop(); } } k.pop(); } // rounded tiles, like scales
  for (let i = 0; i < W * 2.4; i++) k.ball(0.17, T[i % 4], { x: -W / 2 + 0.1 + i / 2.4, y: rise + 0.03, sy: 0.8, sx: 1.35, seg: 12, gloss: 0.25 });
  const prof = f => { const p = []; for (let i = -24; i <= 24; i++) p.push(f(i / 24)); return p; }, gable = prof(u => new THREE.Vector2(u * (L.D / 2 + TH), Math.max(0, rise * roofY(Math.abs(u) * (L.D / 2 + TH) / R0) - 0.06)));
  for (const s of [-1, 1]) { const X = s * (L.W / 2 + TH), g = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(L.D / 2 + TH, 0), ...[...gable].reverse(), new THREE.Vector2(-L.D / 2 - TH, 0)])); k.push(X, 0, 0, s * Math.PI / 2); k.add(g, PLASTER, { grad: 0.06 }); k.tube(prof(u => [u * R0, rise * roofY(Math.abs(u)) - 0.03, 0.42]), 0.085, '#fff3dc', { seg: 7, tub: 70 });
    // an arched window under the ridge, with a little balcony of flowers
    k.push(0, rise * 0.22, 0.03); k.add(archGeo(1.1, 1.36), '#d9964e', { grad: 0.35, glow: 0.8 }); archFrame(k, 1.12, 1.38, 0.06, '#fff3dc', 0.03); k.box(0.045, 1.34, 0.05, '#fff3dc', { y: 0.68, z: 0.03 }); for (const q of [-1, 1]) k.tube([[q * 0.03, 0.72, 0.03], [q * 0.28, 0.94, 0.03], [q * 0.53, 0.82, 0.03]], 0.02, '#fff3dc', { seg: 5 }); k.rbox(1.5, 0.16, 0.3, '#3f9a8c', { y: -0.1, z: 0.14, r: 0.04 }); for (let i = 0; i < 9; i++) k.ball(0.09, LEAF[i % 3], { x: -0.62 + i * 0.155, y: 0.02, z: 0.17, seg: 8 }).ball(0.058, ROSE[i % 4], { x: -0.6 + i * 0.15, y: 0.1 + (i % 2) * 0.03, z: 0.22, seg: 8 }); k.pop();
    { const e = -s * (L.D / 2 - 0.12), q = (u, y) => [e * u, y, 0.1]; rose(k, [q(0.985, -0.1), q(0.9, 0.42), q(0.72, 0.95), q(0.5, 1.35), q(0.3, 1.95)], 64, 0.26); } k.pop(); }
  // a sleepy eyebrow window in the roof, and the kitchen chimney
  { const y0 = rise * roofY(0.62) - 0.05, z0 = R0 * 0.62; k.push(0, y0, z0 - 0.1); k.add(new THREE.ExtrudeGeometry(new THREE.Shape(archPts(1.3, 0.98).map(p => new THREE.Vector2(...p))), { depth: 1.5, bevelEnabled: false }), PLASTER, { z: -1.2, y: -0.1 }).add(archGeo(0.92, 0.72), '#d9964e', { y: 0.02, z: 0.32, glow: 1.1 }); archFrame(k, 0.94, 0.74, 0.045, '#fff3dc', 0.33); k.box(0.04, 0.7, 0.04, '#fff3dc', { y: 0.36, z: 0.34 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const a = (i + 0.5) / 9 * Math.PI; k.rbox(0.3, 0.07, 0.48, T[(i * 3 + j * 5) % 4], { x: Math.cos(a) * 0.74, y: 0.23 + Math.sin(a) * 0.72, z: 0.24 - j * 0.42, rz: a - Math.PI / 2, r: 0.025, gloss: 0.25 }); } k.pop(); }
  k.rbox(0.72, 1.7, 0.72, STONE, { x: -L.W * 0.29, y: rise * 0.9, z: -D * 0.2, r: 0.05 }).rbox(0.9, 0.16, 0.9, '#8f897e', { x: -L.W * 0.29, y: rise * 0.9 + 0.88, z: -D * 0.2, r: 0.04 });
  k.pop(); return k.arrays();
}

/** The roof's shadow comes from a plain bent sheet: nobody sees the difference, and the shadow pass saves thousands of shingles. */
function roofShade(L) {
  const k = new Kit3(), W = L.W + 1, D = L.D + 1.1, zc = Z0 + L.D / 2, rise = D * 0.36, R0 = D / 2, N = 12; k.push(0, FY + WALL_H, zc);
  for (const s of [0, Math.PI]) { k.push(0, 0, 0, s); for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, ya = rise * roofY(a), yb = rise * roofY(b), dz = R0 / N, dy = yb - ya; k.box(W, 0.1, Math.hypot(dz, dy) + 0.03, WOOD, { y: (ya + yb) / 2, z: (a + b) / 2 * R0, rx: Math.atan2(-dy, dz) }); } k.pop(); }
  k.box(0.8, 1.7, 0.8, STONE, { x: -L.W * 0.29, y: rise * 0.9, z: -D * 0.2 }); k.pop(); return k.build();
}

function signTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#5a3422'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#2f7f74'; g.beginPath(); g.roundRect(12, 12, 488, 136, 40); g.fill(); g.strokeStyle = '#f2b63c'; g.lineWidth = 6; g.beginPath(); g.roundRect(24, 24, 464, 112, 32); g.stroke();
  g.fillStyle = '#fff1d6'; g.font = '700 62px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Lark & Ladle', 256, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createRoom(scene, layout) {
  const root = new THREE.Group(); scene.add(root); const main = new THREE.Mesh(new THREE.BufferGeometry(), kitMat({ side: THREE.DoubleSide })); main.castShadow = main.receiveShadow = true; root.add(main);
  const walls = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), kitMat({ side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.cut = 9; root.add(m); return m; });
  const roof = new THREE.Mesh(new THREE.BufferGeometry(), kitMat({ side: THREE.DoubleSide })); roof.receiveShadow = true; root.add(roof); const shade = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); root.add(shade); let roofFor = '';
  const paneMat = new THREE.MeshBasicMaterial({ color: '#ffb250', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), panes = new THREE.Group(); root.add(panes); // evening light in the windows, seen from the garden
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.54), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6 })); root.add(sign); sign.material.emissive.set('#ffffff'); sign.material.emissiveMap = sign.material.map;
  const R = { main, walls, roof, root, lamps: [], hidden: [], tris: 0 };
  R.rebuild = () => {
    const L = layout, lamps = R.lamps = [], parts = [], wp = [[], [], [], []], holes = {}, feet = [];
    for (const t of L.d.items) {
      const it = ITEMS[t.id]; if (R.hidden.includes(t)) { if (it.hole) holes[t.s + ',' + t.i] = undefined; continue; } const c = L.center(t), y = FY + (it.layer === 'top' ? 0.62 : 0);
      if (it.layer === 'wall') { if (it.hole) holes[t.s + ',' + t.i] = it.hole; wp[t.s].push({ a: itemArrays(t.id), ...c, y: FY }); } else parts.push({ a: itemArrays(t.id), ...c, y });
      for (const l of it.lamp || []) lamps.push({ x: c.x + Math.cos(c.ry) * l.x + Math.sin(c.ry) * l.z, y: y + l.y, z: c.z - Math.sin(c.ry) * l.x + Math.cos(c.ry) * l.z, i: l.i, r: l.r, c: new THREE.Color(l.c) });
      if (it.layer === 'floor') { const [w, d] = L.dims(t), s = it.seats ? 0.24 : it.w === 1 ? 0.12 : 0.08; feet.push([t.i + s, t.j + s, t.i + w - s, t.j + d - s, it.seats || it.table ? 0.3 : 0.5]); }
    }
    if (!lamps.length) lamps.push({ x: 0, y: 2.2, z: Z0 + L.D / 2, i: 0.8, r: 7, c: new THREE.Color('#ffb45c') });
    const h = L.W / 2, ao = (x, z) => { let v = 1; for (const [a, b, c, d, s] of feet) { const dx = Math.max(a - x, x - c, 0), dz = Math.max(b - z, z - d, 0), e = dx * dx + dz * dz; if (e < 0.4) v *= 1 - s * Math.exp(-e * 16); } if (z < L.zf) { const e = Math.min(x + h, h - x, z - Z0, Math.abs(x) < 0.8 ? 9 : L.zf - z); v *= 1 - 0.3 * Math.exp(-e * 5); } return v; };
    const g = grid(-h, Z0, h, L.zf, FY, -2); parts.push({ a: g, shade: 0 });
    const k = new Kit3(); k.rbox(L.W + 0.7, 0.2, L.D + 0.7, STONE, { y: 0.03, z: Z0 + L.D / 2, r: 0.05 }).rbox(1.7, 0.12, 0.5, STONE, { y: 0.075, z: L.zf + 0.2, r: 0.03 });
    if (L.d.terrace) { // deck, fence and light poles
      parts.push({ a: grid(-h, L.zf, h, L.z1, FY, -3), shade: 0 }); k.box(L.W + 0.16, 0.16, 0.08, '#8a5a36', { y: 0.06, z: L.z1 + 0.04 }).rbox(1.9, 0.1, 0.5, '#a9744a', { y: 0.04, z: L.z1 + 0.3, r: 0.02 }); for (const s of [-1, 1]) k.box(0.08, 0.16, TD, '#8a5a36', { x: s * (h + 0.04), y: 0.06, z: L.zf + TD / 2 });
      const rail = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0))), ry = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) k.rbox(0.09, 0.62, 0.09, '#fff1d6', { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, y: FY + 0.3, r: 0.02 }).ball(0.055, '#f2b63c', { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, y: FY + 0.64, seg: 7 }); for (const y of [0.22, 0.48]) k.rbox(Math.hypot(x1 - x0, z1 - z0), 0.07, 0.045, '#fff1d6', { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: FY + y, ry, r: 0.015 }); };
      rail(-h, L.zf + 0.5, -h, L.z1); rail(h, L.zf + 0.5, h, L.z1); rail(-h, L.z1, -1.05, L.z1); rail(1.05, L.z1, h, L.z1);
      const pole = (x, z) => k.cyl(0.035, 0.045, 2.3, WOOD, { x, z, y: FY + 1.15, seg: 7 }), wire = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) * 2.2), p = []; for (let i = 0; i <= n; i++) { const t = i / n, y = FY + 2.28 - Math.sin(t * Math.PI) * 0.34; p.push([x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t]); if (i && i < n) k.ball(0.042, '#ffe2a0', { x: p[i][0], y: y - 0.05, z: p[i][2], glow: 2.2, seg: 7, grad: 0 }); } k.tube(p, 0.006, '#4a3226', { seg: 4, tub: 12 }); };
      pole(-h, L.z1); pole(h, L.z1); wire(-h, L.z1, -h, L.zf); wire(h, L.z1, h, L.zf); for (const s of [-1, 1]) lamps.push({ x: s * (h - 0.6), y: FY + 2, z: L.zf + TD * 0.6, i: 0.7, r: 5, c: new THREE.Color('#ffbd6a') });
    }
    parts.push({ a: k.arrays(), shade: 0 });
    main.geometry.dispose(); main.geometry = bake(parts, lamps, ao);
    walls.forEach((m, s) => { m.geometry.dispose(); m.geometry = bake([{ a: buildWall(L, s, holes, L.d.wall), shade: 0 }, ...wp[s].map(q => ({ ...q, shade: 0 }))], lamps); });
    for (const m of [...panes.children]) { panes.remove(m); m.geometry.dispose(); } for (const t of L.d.items) { const q = ITEMS[t.id].hole; if (!q || R.hidden.includes(t)) continue; const c = L.center(t), m = new THREE.Mesh(q[3] ? new THREE.CircleGeometry(q[0] / 2, 24) : new THREE.PlaneGeometry(q[0], q[1]), paneMat); m.position.set(c.x - Math.sin(c.ry) * 0.06, FY + q[2], c.z - Math.cos(c.ry) * 0.06); m.rotation.y = c.ry; panes.add(m); }
    const rk = L.W + ',' + L.D; if (rk !== roofFor) { roofFor = rk; roof.geometry.dispose(); roof.geometry = bake([{ a: buildRoof(L), shade: 0 }], []); shade.geometry.dispose(); shade.geometry = roofShade(L); }
    sign.position.set(0, FY + 3.02, L.zf + TH + 0.52); const f = FLOORS[L.d.floor], w = PAPERS[L.d.wall]; STYLE.uFK.value = f[1]; STYLE.uFA.value.set(f[2]); STYLE.uFB.value.set(f[3]); STYLE.uWK.value = w[1]; STYLE.uWA.value.set(w[2]); STYLE.uWB.value.set(w[3]);
    U.uRect.value.set(-h - 0.4, Z0 - 0.4, h + 0.4, L.z1 + 0.45); R.tris = [main, roof, ...walls].reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0);
  };
  /** Which walls stand between the camera and the room. */
  R.faces = (s, cam) => s === 0 ? cam.z < Z0 : s === 3 ? cam.z > layout.zf : s === 1 ? cam.x < -layout.W / 2 : cam.x > layout.W / 2;
  R.update = (dt, cam, out, slow) => {
    const h = layout.W / 2;
    walls.forEach((m, s) => { const over = s === 0 ? Z0 - cam.z : s === 3 ? cam.z - layout.zf : s === 1 ? -h - cam.x : cam.x - h, want = out > 0.5 || over < 0.4 ? WALL_H + FY + 0.45 : CURB + FY; m.cut = damp(m.cut, want, slow ? 4 : 9, dt); const u = m.material.userData.u.uCut; u.value = m.cut > WALL_H + FY + 0.3 ? 9 : m.cut; m.castShadow = m.cut > 1.6; });
    paneMat.opacity = 0.62 * U.uEve.value * smooth(0.5, 1, out); panes.visible = paneMat.opacity > 0.01;
    roof.material.userData.u.uFade.value = smooth(0.35, 0.95, out); roof.visible = out > 0.36; shade.visible = shade.castShadow = out > 0.7; sign.visible = walls[3].cut > 2.6; sign.material.emissiveIntensity = 0.55 * U.uEve.value;
  };
  R.root = root; R.lampAt = (x, y, z, c) => { c.setRGB(0, 0, 0); for (const q of R.lamps) { const dx = q.x - x, dy = q.y - y, dz = q.z - z, dd = dx * dx + dy * dy + dz * dz; if (dd > q.r * q.r) continue; const f = 1 - dd / (q.r * q.r), w = 0.62 * q.i * f * f / (0.7 + dd * 0.42); c.r += q.c.r * w; c.g += q.c.g * w; c.b += q.c.b * w; } return c; };
  R.floorY = (x, z) => { const h = layout.W / 2 + 0.1, dx = Math.abs(x) - h, dz = Math.max(z - layout.z1 - 0.35, Z0 - z), d = Math.max(dx, dz), g = heightAt(x, z); return d <= 0 ? FY : d < 0.35 ? FY + (g - FY) * d / 0.35 : g; };
  return R;
}
