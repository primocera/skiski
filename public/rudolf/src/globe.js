// The little world: a globe that turns under the sleigh, six places, chimneys, stars, storms and fog along one closed route.
// Route coordinates: s = metres along the route, x = metres to the right, y = height above the sea.
import * as THREE from 'three';
import { U, QUALITY, clamp, lerp, smooth, mulberry } from './shared.js';
import { Kit, propMat, lampAt, fbm, noise, HASH, detailTexture } from './kit.js';

export const R = 170; const D = Math.PI / 180, C = h => new THREE.Color(h), SNOW = '#eef4ff', WARM = '#ffb350', GOLD = '#ffc94a';
const ll = (lat, lon) => new THREE.Vector3(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D));
export const PLACES = [
  { id: 'japan', name: 'Japan', at: [34, 140], roof: '#39507f', wall: '#f1e3cd' }, { id: 'egypt', name: 'Egypt', at: [20, 40], roof: '#c98f55', wall: '#dba76a' }, { id: 'alps', name: 'The Alps', at: [53, 27], roof: SNOW, wall: '#9a5a36' },
  { id: 'paris', name: 'Paris', at: [47, -14], roof: '#4b5a80', wall: '#ecdcc0' }, { id: 'newyork', name: 'New York', at: [38, -74], roof: '#54402f', wall: '#a5523b' }, { id: 'rio', name: 'Rio', at: [-19, -46], roof: '#d0593a', wall: '#f4c553' },
];
const NP = 1600, pts = [ll(89.9, 160), ll(62, 146), ll(...PLACES[0].at), ll(24, 88), ll(...PLACES[1].at), ll(...PLACES[2].at), ll(...PLACES[3].at), ll(46, -46), ll(...PLACES[4].at), ll(8, -64), ll(...PLACES[5].at), ll(12, -30), ll(52, -25)];
const cv = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), dirs = [], len = [0];
for (let i = 0; i <= NP; i++) { dirs.push(cv.getPoint(i / NP).normalize()); if (i) len.push(len[i - 1] + dirs[i].distanceTo(dirs[i - 1]) * R); }
export const ROUTE = len[NP];
const up = new THREE.Vector3(), tan = new THREE.Vector3(), rt = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), FR = { up, tan, rt };
function dirAt(s, o) { s = clamp(s, 0, ROUTE - 1e-3); let a = 0, b = NP; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] <= s) a = m; else b = m; } return o.copy(dirs[a]).lerp(dirs[a + 1], (s - len[a]) / (len[a + 1] - len[a])).normalize(); }
export function frameAt(s) { dirAt(s, up); dirAt(s + 3, tan); dirAt(s - 3, _b); tan.sub(_b); tan.addScaledVector(up, -tan.dot(up)).normalize(); rt.crossVectors(tan, up).normalize(); return FR; }
export function toGlobe(s, x, y, o = new THREE.Vector3()) { const f = frameAt(s); return o.copy(f.up).addScaledVector(f.rt, x / R).normalize().multiplyScalar(R + y); }
for (const p of PLACES) { p.dir = ll(...p.at); let b = 0, d = 9; for (let i = 0; i <= NP; i++) { const q = dirs[i].distanceToSquared(p.dir); if (q < d) { d = q; b = i; } } p.s = len[b]; p.a = p.s - 34; p.b = p.s + 34; }

// ---------- land ----------
const LAND = [ // [lat, lon, half height, half width, turn] rough continents, bent by noise; the places always sit on land
  [58, 75, 17, 62, 0], [60, 118, 15, 36, 0], [40, 95, 14, 34, 0], [22, 79, 14, 11, 0], [27, 108, 14, 14, 0], [51, 14, 11, 32, 0], [48, -13, 9, 13, 0], [24, 46, 13, 13, 0], [9, 21, 26, 21, 0], [-15, 25, 20, 13, 0], [15, 0, 13, 20, 0], [35, 139, 8, 10, 0.5],
  [56, -102, 15, 36, 0], [40, -96, 13, 27, 0], [40, -77, 9, 12, 0], [64, -150, 8, 16, 0], [20, -101, 9, 8, 0.6], [-8, -60, 17, 17, 0], [-18, -48, 13, 11, 0], [-33, -65, 18, 8, 0], [-25, 134, 13, 20, 0], [73, -42, 11, 17, 0], [0, 113, 7, 10, 0], [-6, 141, 5, 9, 0], [-82, 0, 12, 200, 0], [66, 20, 8, 12, 0.8], [86, 0, 9, 200, 0],
];
export function landAt(lat, lon) { let v = -1; for (const [a, b, h, w, t] of LAND) { let y = lat - a, x = ((lon - b + 540) % 360) - 180; if (t) { const c = Math.cos(t), s = Math.sin(t), q = x * c - y * s; y = x * s + y * c; x = q; } v = Math.max(v, 1 - Math.hypot(x / w, y / h)); } return v + (fbm(lon * 0.09 + 40, lat * 0.12 + 40) - 0.5) * 0.75 + (noise(lon * 0.5 + 90, lat * 0.6 + 60) - 0.5) * 0.12; }
const CL = { sand: C('#e2b878'), dune: C('#c98a4c'), grass: C('#2f7f5a'), wood: C('#17534a'), snow: C('#dde8ff') };

export function createGlobe(scene) {
  const root = new THREE.Group(), globe = new THREE.Group(); root.add(globe); root.position.y = -R; scene.add(root);
  let lamps = []; const mat = propMat({ key: 'g', glit: true, see: false }), rnd = mulberry(4), v = new THREE.Vector3(), c = new THREE.Color(), light = (x, y, z, color, i, r) => lamps.push({ x, y, z, c: C(color), i, r });

  // ---------- small builders ----------
  function torii(k, x, y, z, s) { k.push(x, y, z, 0, s); for (const q of [-1, 1]) { k.cyl(0.24, 0.3, 5, '#e0382c', { x: q * 1.8, y: 2.5, rz: q * 0.05 }, 9); k.cyl(0.36, 0.4, 0.5, '#26202c', { x: q * 1.92, y: 0.2 }, 9); } k.box(4.6, 0.34, 0.36, '#e0382c', { y: 3.75 }); k.box(6, 0.42, 0.6, '#e0382c', { y: 4.85 }); k.box(6.5, 0.24, 0.76, '#26202c', { y: 5.15 }); k.box(6.5, 0.18, 0.8, SNOW, { y: 5.35 }); k.box(0.5, 0.8, 0.3, GOLD, { y: 4.3, glow: 0.8 }); k.pop(); }
  function cherry(k, x, z, s) { k.push(x, 0, z, x, s); k.cyl(0.13, 0.2, 1.4, '#4a2b2c', { y: 0.7 }, 6); for (const [a, b, c2, r] of [[0, 2, 0, 0.95], [0.7, 1.75, 0.3, 0.65], [-0.6, 1.8, -0.3, 0.7], [0, 1.8, 0.7, 0.6]]) k.ball(r, '#ff9cc4', { x: a, y: b, z: c2, wob: 0.1, top: '#ffe0ee', glow: 0.12 }, 8); k.pop(); }
  function palm(k, x, z, s = 1) { k.push(x, 0, z, x * 3 + z, s); k.tube([[0, 0, 0], [0.15, 1.4, 0], [0.5, 2.7, 0]], 0.12, '#8a5c38', {}, 5, 5); for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.28, 1.7, 4).scale(1, 1, 0.25).translate(0, 0.8, 0), '#1f7a52', { x: 0.5, y: 2.7, ry: i * 0.9, rx: 1.75, top: '#5fc27c' }); for (let i = 0; i < 4; i++) k.ball(0.09, ['#ff4f42', '#ffd04a', '#4fe08a', '#57b4ff'][i], { x: 0.05 + i * 0.13, y: 0.6 + i * 0.55, z: 0.14, glow: 2.4, tw: 0.2 + i * 0.2 }, 5); k.pop(); }
  function fir(k, x, z, s, y = 0) { k.push(x, y, z, x, s); k.cone(1, 1.7, '#0f4740', { y: 1.1, top: '#246f5a' }, 7); k.cone(0.72, 1.4, '#0f4740', { y: 2.05, top: SNOW }, 7); k.pop(); }
  function lollipop(k, x, z) { k.push(x, 0, z); k.cyl(0.09, 0.12, 1, '#4a2f2a', { y: 0.5 }, 5); k.ball(0.75, '#1f6a4c', { y: 1.5, top: '#57a86c' }, 8); for (let i = 0; i < 5; i++) k.ball(0.08, '#ffe2a0', { x: Math.sin(i * 1.26) * 0.72, y: 1.5 + Math.cos(i * 2) * 0.35, z: Math.cos(i * 1.26) * 0.72, glow: 2.8, tw: 0.1 + i * 0.17 }, 5); k.pop(); }
  function cottage(k, x, z, ry, wall, roof) { k.push(x, 0, z, ry); k.box(2.5, 1.5, 2.2, wall, { y: 0.75 }); k.box(1.6, 0.55, 2.26, WARM, { y: 0.8, glow: 1.5 }); k.box(0.14, 0.6, 2.3, wall, { y: 0.8 }); k.prism(3.2, 1.5, 2.8, roof, { y: 1.5 }); k.pop(); }
  function hauss(k, x, z) { const H = 3.6 + rnd() * 1.2; k.push(x, 0, z); k.box(5, H, 3.9, '#ecdcc0', { y: H / 2, shade: 0.3 }); for (let f = 0; f < 3; f++) for (let q = -1; q <= 1; q++) { const lit = rnd() < 0.68, o = { y: 0.9 + f * (H / 3.2), glow: lit ? 1.4 : 0 }, cl = lit ? WARM : '#5d6a92'; k.box(5.06, 0.72, 0.5, cl, { ...o, z: q * 1.2 }); if (q) k.box(0.55, 0.72, 3.96, cl, { ...o, x: q * 1.4 }); } k.add(new THREE.CylinderGeometry(2.5, 3.4, 1.5, 4).rotateY(Math.PI / 4), '#46557e', { y: H + 0.75, sz: 0.8 }); k.box(3.1, 0.16, 2.6, SNOW, { y: H + 1.53 }); for (let i = 0; i < 3; i++) k.cyl(0.13, 0.13, 0.6, '#b2563c', { x: -1 + i * 0.4, y: H + 1.8 }, 5); k.pop(); }
  function tower(k, x, z, w, H) { const cl = ['#565c86', '#7b5866', '#4a6286', '#8a6a5c', '#5e5a8c'][Math.floor(rnd() * 5)]; k.box(w, H, w, cl, { x, y: H / 2, z, shade: 0.45, top: '#8f8fb6' }); if (rnd() < 0.5) k.box(w * 0.6, H * 0.18, w * 0.6, cl, { x, y: H * 1.08, z }); else { k.cyl(0.55, 0.55, 0.9, '#7c4f35', { x, y: H + 0.8, z }, 7); k.cone(0.7, 0.5, '#4d3a35', { x, y: H + 1.5, z }, 7); } const n = Math.floor(H / 1.15), cl2 = rnd() < 0.3 ? '#bfe0ff' : WARM; for (let f = 0; f < n; f++) for (let q = -1; q <= 1; q++) { if (rnd() < 0.55) k.box(w * 0.18, 0.5, w + 0.05, cl2, { x: x + q * w * 0.29, y: 0.8 + f * 1.1, z, glow: 1.4 }); if (rnd() < 0.55) k.box(w + 0.05, 0.5, w * 0.18, cl2, { x, y: 0.8 + f * 1.1, z: z + q * w * 0.29, glow: 1.4 }); } }
  function eiffel(k, x, z, s) {
    const G = '#d9912c', o = { glow: 0.55 }; k.push(x, 0, z, 0.5, s); const prof = y => 0.42 + 3.1 * Math.pow(1 - clamp(y / 14), 2.1), lv = [0, 1.3, 2.6, 4, 5.4, 6.8, 8.4, 10, 11.8, 13.6];
    const bar = (a, b, r) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); k.add(g, G, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, ...o }); };
    for (let i = 0; i < lv.length - 1; i++) { const a = prof(lv[i]), b = prof(lv[i + 1]), y0 = lv[i], y1 = lv[i + 1]; for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const nx = sz, nz = -sx; bar([sx * a, y0, sz * a], [sx * b, y1, sz * b], 0.13 - i * 0.006); bar([sx * a, y0, sz * a], [nx * b, y1, nz * b], 0.05); bar([nx * a, y0, nz * a], [sx * b, y1, sz * b], 0.05); bar([sx * b, y1, sz * b], [nx * b, y1, nz * b], 0.06); } }
    for (const y of [2.6, 6.8]) { const w = prof(y) * 2 + 0.7; k.box(w, 0.4, w, '#e9a53a', { y, glow: 0.8 }); } k.cyl(0.08, 0.3, 2, G, { y: 14.4, ...o }, 6); k.ball(0.24, '#fff3c4', { y: 15.5, glow: 3.4 }, 8);
    for (let i = 0; i < 70; i++) { const y = 0.4 + (i / 70) * 13, w = prof(y), a = i * 2.4, sx = Math.sign(Math.sin(a)) || 1, sz = Math.sign(Math.cos(a)), t = ((i * 7) % 10) / 10 * 2 - 1; k.ball(0.075, '#fff0c0', { x: i % 2 ? sx * w : t * w, y, z: i % 2 ? t * w : sz * w, glow: 3.6, tw: 0.05 + (i % 11) * 0.09 }, 4); } k.pop();
  }

  // ---------- places, built flat in route space (-z is forward) and bent on to the globe ----------
  const targets = [], builders = {
    japan(k, h) {
      h.mount(-26, 14, 21, 26, '#54628f', 0.5); h.water(14, -3, 7, 14); torii(k, 13, 0.3, 4, 1.7); torii(k, 0, 0, 34, 1.3);
      k.push(19, 0, -23); for (let i = 0; i < 5; i++) { const w = 5.2 - i * 0.72, y = i * 2.3; k.box(w * 0.68, 1.6, w * 0.68, '#c9352c', { y: y + 0.9 }); k.box(w * 0.7, 0.8, w * 0.52, WARM, { y: y + 0.95, glow: 1.3 }); k.add(new THREE.ConeGeometry(w * 0.86, 1.0, 4).rotateY(Math.PI / 4), '#26355c', { y: y + 2.1, top: '#5c74a8' }); k.add(new THREE.ConeGeometry(w * 0.8, 0.55, 4).rotateY(Math.PI / 4), SNOW, { y: y + 2.5 }); } k.cyl(0.08, 0.14, 2.6, GOLD, { y: 13.4, glow: 0.8 }, 6); k.pop(); h.keep(19, -23, 4); light(19, 4, -18, '#ff9a50', 3, 10);
      for (let i = 0; i < 18; i++) { const [x, z] = h.free(2, 24); cherry(k, x, z, 0.9 + rnd() * 0.7); } for (let i = 0; i < 9; i++) { const [x, z] = h.free(2.6, 20); k.push(x, 0, z, rnd() * 3); k.box(2.6, 1.6, 2, '#f1e3cd', { y: 0.8 }); k.box(2.62, 0.7, 1.2, WARM, { y: 0.8, glow: 1.4 }); k.prism(3.5, 1.3, 2.9, '#39507f', { y: 1.6 }); k.pop(); }
    },
    egypt(k, h) {
      for (const [x, z, s] of [[-24, 8, 15], [-19, -14, 11], [-31, -28, 8]]) { k.add(new THREE.ConeGeometry(s, s * 1.05, 4, 7).rotateY(Math.PI / 4), '#d9994f', { x, y: s * 0.5, z, top: '#ffd488', shade: 0.1 }); k.add(new THREE.ConeGeometry(s * 0.17, s * 0.18, 4).rotateY(Math.PI / 4), GOLD, { x, y: s * 0.945, z, glow: 1.4 }); light(x + s * 0.8, 1.2, z + s * 0.7, '#ff9a40', 2.6, s * 1.7); h.keep(x, z, s * 0.8); }
      k.push(17, 0, -4, 1.9, 1.45); k.box(2.2, 1.7, 5.6, '#cf9450', { y: 1 }); for (const s of [-1, 1]) k.box(0.7, 0.7, 3, '#cf9450', { x: s * 0.8, y: 0.35, z: 3.6 }); k.ball(1.05, '#d9a15c', { y: 3, z: 2.3, sy: 1.15 }, 10); k.prism(3.2, 2.1, 1.1, '#2f64a8', { y: 1.9, z: 2, sy: 1.1 }); k.box(0.4, 0.9, 0.3, '#2f64a8', { y: 1.9, z: 3.2 }); for (const s of [-1, 1]) k.ball(0.12, '#2a1a1c', { x: s * 0.36, y: 3.15, z: 3.25 }, 6); k.pop(); h.keep(17, -4, 6); light(13, 2, -8, '#ff9a40', 2.4, 10);
      for (const x of [11, 15]) { k.cyl(0.35, 0.75, 8, '#c98f55', { x, y: 4, z: 20, ry: 0.78 }, 4); k.cone(0.52, 0.8, GOLD, { x, y: 8.4, z: 20, glow: 1.2, ry: 0.78 }, 4); h.keep(x, 20, 1.5); } h.water(29, 4, 6, 34);
      for (let i = 0; i < 16; i++) { const [x, z] = h.free(1.6, 24); palm(k, x, z, 0.9 + rnd() * 0.6); } for (let i = 0; i < 9; i++) { const [x, z] = h.free(2.4, 19), H = 1.4 + rnd() * 1.6; k.box(2.6, H, 2.4, '#d6a064', { x, y: H / 2, z }); k.box(0.5, 0.6, 2.5, WARM, { x, y: H * 0.6, z, glow: 1.6 }); }
    },
    alps(k, h) {
      for (const [x, z, s, H] of [[-32, -22, 15, 25], [-38, 8, 14, 21], [-28, 30, 11, 16], [31, -26, 15, 23], [36, 2, 13, 19], [30, 26, 12, 16]]) h.mount(x, z, s, H, '#4d5c8c', 0.28);
      h.water(-17, 4, 9, 14, '#1c9fb5'); k.push(-16, 0, 6); k.cyl(3.1, 3.9, 0.9, '#5b6a7c', { y: 0.35 }, 14); k.cyl(3, 3.2, 0.3, SNOW, { y: 0.85 }, 14); k.box(1.5, 1.5, 2.9, '#f7eedd', { y: 1.6, z: -0.3 }); k.prism(1.9, 1.1, 3.2, '#b5452f', { y: 2.35, z: -0.3 }); k.box(1.05, 3.6, 1.05, '#fbf3e4', { y: 2.6, z: 1.5 }); k.box(0.5, 0.7, 1.1, WARM, { y: 3.4, z: 1.5, glow: 2 }); k.cone(0.85, 2.4, '#8a3527', { y: 5.6, z: 1.5 }, 8); k.ball(0.14, GOLD, { y: 6.95, z: 1.5, glow: 2 }, 6); for (let i = 0; i < 7; i++) fir(k, Math.sin(i * 0.9 + 1) * 2.5, Math.cos(i * 0.9 + 1) * 2.4, 0.55, 0.9); k.pop(); light(-16, 3, 9, '#ffb050', 3, 9);
      k.push(-18, 0, -14); k.add(new THREE.CylinderGeometry(3.4, 5.4, 7.5, 9, 3), '#56648f', { y: 3.6, wob: 0.14, top: '#8b9cc8' }); k.box(5, 1.8, 3, '#efe3cb', { y: 8.2 }); k.prism(5.4, 1.4, 3.4, '#a33c2a', { y: 9.1 }); for (const [x, q] of [[-2.4, 2], [2.4, 1.5]]) { k.cyl(0.9, 0.95, 3.6, '#efe3cb', { x, y: 9, z: 0.8 }, 9); k.cone(1.2, q, '#a33c2a', { x, y: 11.6, z: 0.8 }, 9); } for (let i = 0; i < 3; i++) k.box(0.5, 0.7, 3.06, WARM, { x: (i - 1) * 1.3, y: 8.3, glow: 1.9 }); k.pop(); h.keep(-18, -14, 5); // the castle on its cliff
      for (let i = 0; i < 46; i++) { const [x, z] = h.free(1.6, 30); fir(k, x, z, 1 + rnd() * 1.1); } for (let i = 0; i < 8; i++) { const [x, z] = h.free(2.6, 17); cottage(k, x, z, rnd() * 6, '#9a5a36', SNOW); light(x, 1.5, z + 2, '#ff9a40', 1.4, 6); }
    },
    paris(k, h) {
      eiffel(k, -16, -10, 1.5); h.keep(-16, -10, 6); light(-16, 3, -4, '#ffb23e', 5, 15); h.water(15, 0, 4, 40);
      k.push(17, 1, 20, 1.2, 1.3); for (const s of [-1, 1]) k.box(1.7, 4.4, 2.2, '#ead9b8', { x: s * 1.75, y: 2.2 }); k.box(5.3, 1.8, 2.4, '#f2e4c8', { y: 5.1 }); k.box(5.7, 0.35, 2.7, SNOW, { y: 6.1 }); k.box(1.8, 0.3, 2.24, WARM, { y: 4.1, glow: 1.5 }); k.pop(); k.box(9, 1, 7, '#cbb68f', { x: 17, y: 0.5, z: 20 });
      for (const [x, z, n] of [[-24, 14, 5], [24, -12, 5], [-28, -26, 4], [26, 30, 4], [-15, 30, 4], [26, -32, 4]]) for (let i = 0; i < n; i++) { hauss(k, x, z + (i - n / 2) * 4.1); h.keep(x, z + (i - n / 2) * 4.1, 3); light(x + (x < 0 ? 4 : -4), 1.5, z + (i - n / 2) * 4.1, '#ff9a40', 1.4, 6); }
      k.box(11, 0.5, 2.6, '#cbb68f', { x: 15, y: 1.15, z: 4 }); for (let i = 0; i < 4; i++) k.ball(0.22, WARM, { x: 11 + i * 2.6, y: 2, z: 5.2, glow: 2.6 }, 6);
      k.push(27, 0, 8, 0.4); k.box(3.4, 3.4, 3.4, '#f4ecdc', { y: 1.7 }); for (const [a, b, s] of [[0, 0, 1.5], [-1.4, 1.4, 0.65], [1.4, 1.4, 0.65], [-1.4, -1.4, 0.65], [1.4, -1.4, 0.65]]) k.add(new THREE.SphereGeometry(s, 12, 9), '#fbf6ea', { x: a, y: s > 1 ? 4.4 : 3.9, z: b, sy: 1.6 }); k.pop();
      for (let i = 0; i < 22; i++) { const [x, z] = h.free(1.5, 22); lollipop(k, x, z); }
    },
    newyork(k, h) {
      h.water(-22, 14, 9, 22); h.keep(20, -10, 4.4); for (let gx = 0; gx < 5; gx++) for (let gz = -6; gz < 7; gz++) { const x = 13.5 + gx * 5.4, z = gz * 5.6; if (h.near(x, z, 1.6)) continue; const t = Math.max(0, 1 - Math.hypot(x - 28, z + 8) / 32); tower(k, x, z, 3.1 + rnd() * 0.8, 5 + rnd() * 6 + t * 15); if (!gx) light(x - 3, 1, z, '#ff9a40', 1.5, 7); }
      for (let gz = -5; gz < -1; gz++) for (let gx = 0; gx < 3; gx++) { const x = -14.5 - gx * 5.6, z = gz * 6 - 2; if (!h.near(x, z, 1.6)) tower(k, x, z, 3.4, 4 + rnd() * 12); }
      k.push(20, 0, -10); k.box(6, 14, 6, '#8d8ba6', { y: 7 }); k.box(4.4, 6, 4.4, '#a09eb8', { y: 17 }); k.box(2.6, 3.4, 2.6, '#b4b2cb', { y: 21.5 }); k.cyl(0.12, 0.7, 5.5, '#ff6a50', { y: 25.8, glow: 1.3 }, 8); for (let r = 0; r < 14; r++) for (let q = -2; q <= 2; q++) if (rnd() < 0.72) { k.box(0.5, 0.6, 6.06, WARM, { x: q * 1.12, y: 1.4 + r * 0.92, glow: 1.4 }); k.box(6.06, 0.6, 0.5, WARM, { z: q * 1.12, y: 1.4 + r * 0.92, glow: 1.4 }); } k.pop();
      k.push(-18, 0, 12, 0.5, 1.3); k.cyl(3, 3.5, 0.9, '#7c7f97', { y: 0.4 }, 10); k.box(2.6, 3, 2.6, '#c9b697', { y: 2.2 }); const G = '#57b79a'; k.add(new THREE.CylinderGeometry(0.62, 1.15, 4.4, 10), G, { y: 5.9, top: '#8fe0c4' }); k.ball(0.55, G, { y: 8.6 }, 10); for (let i = 0; i < 7; i++) k.cone(0.09, 0.75, '#8fe0c4', { x: Math.sin((i - 3) * 0.42) * 0.65, y: 9.15 + Math.cos((i - 3) * 0.42) * 0.25, rz: -(i - 3) * 0.42 }, 4); k.tube([[0.5, 7.7, 0], [0.95, 8.7, 0.1], [0.95, 10, 0.1]], 0.2, G); k.cyl(0.3, 0.16, 0.5, GOLD, { x: 0.95, y: 10.2, z: 0.1 }, 8); k.ball(0.36, '#ffcf5a', { x: 0.95, y: 10.75, z: 0.1, glow: 3, sy: 1.4 }, 8); k.box(0.8, 1.1, 0.2, G, { x: -0.7, y: 6.9, z: 0.6, rz: 0.3 }); k.pop(); light(-16, 5, 17, '#fff0c0', 4, 14);
      k.push(-23, 0, 33, 1.5); for (const x of [-7, 7]) { for (const s of [-1, 1]) k.box(0.9, 8, 1, '#a8765a', { x, y: 4, z: s * 1.1 }); k.box(1, 1, 3.4, '#a8765a', { x, y: 8 }); } k.box(27, 0.4, 2.6, '#6a6f8c', { y: 2.4 }); for (const s of [-1, 1]) for (let i = 0; i < 25; i++) { const x = i - 12, y = 2.8 + 5.2 * (Math.abs(x) < 7 ? (x / 7) ** 2 : Math.max(0, 1 - (Math.abs(x) - 7) / 5.5)); k.ball(0.13, '#ffe0a0', { x, y, z: s * 1.25, glow: 2.4 }, 5); } k.pop(); // the harbour bridge
      for (let i = 0; i < 12; i++) { const [x, z] = h.free(1.5, 10); fir(k, x, z, 0.9); }
    },
    rio(k, h) {
      h.water(28, 2, 13, 32, '#14a0a8'); for (const [x, z, s, H] of [[25, -14, 5.5, 13], [31, -7, 4, 6.5], [-34, 18, 11, 12], [-36, -12, 10, 11]]) k.add(new THREE.SphereGeometry(1, 16, 12), '#28604f', { x, z, sx: s, sy: H, sz: s, top: '#5fae7a', wob: 0.05 });
      k.add(new THREE.ConeGeometry(11, 16, 12, 5), '#245a48', { x: -23, y: 7, z: -14, wob: 0.13, top: '#5fae7a' }); h.keep(-23, -14, 9); k.push(-23, 14.6, -14, 0.9, 1.35); k.box(1.5, 1, 1.5, '#b9bccd', { y: 0.4 }); k.add(new THREE.CylinderGeometry(0.42, 0.72, 4, 9), '#f4f1ea', { y: 2.8, glow: 0.18 }); k.box(5.4, 0.62, 0.62, '#f4f1ea', { y: 4.1, glow: 0.18 }); for (const s of [-1, 1]) k.box(1.8, 0.9, 0.3, '#f4f1ea', { x: s * 1.1, y: 3.6, glow: 0.15 }); k.ball(0.46, '#f4f1ea', { y: 5.15, glow: 0.18 }, 10); k.pop(); light(-19, 15, -8, '#fff2d0', 6, 16); // statue on the hill
      for (let i = 0; i < 22; i++) { const t = i / 21, z = -30 + t * 60, x = 13.2 + Math.sin(t * 5) * 1.5; k.box(3.4, 0.18, 3.4, '#f2d59b', { x, y: 0.1, z, ry: Math.sin(t * 5) }); if (i % 2) palm(k, x - 2.2, z, 1.1); if (i % 3 === 0) { k.cyl(0.05, 0.05, 1.4, '#fff', { x: x + 0.6, y: 0.8, z }, 5); k.cone(1, 0.5, ['#ff5a5a', '#ffd04a', '#4fb8ff'][(i / 3) % 3], { x: x + 0.6, y: 1.6, z }, 9); } }
      const col = ['#f4c553', '#ef6f5a', '#4fb4c8', '#f49ab4', '#8bd08a', '#f7efe0']; for (let i = 0; i < 40; i++) { const x = -13 - rnd() * 12, z = 10 + rnd() * 27, H = 1.5 + rnd(), y = (-x - 12) * 0.45; if (h.near(x, z, 1.6)) continue; k.push(x, y, z, rnd() * 0.5); k.box(2.1, H + 1.4, 2.1, col[i % 6], { y: H / 2 - 0.5 }); k.box(0.5, 0.55, 2.16, WARM, { x: 0.4, y: H * 0.55, glow: 1.7 }); k.box(2.16, 0.55, 0.5, WARM, { y: H * 0.55, z: 0.4, glow: 1.7 }); k.box(2.3, 0.14, 2.3, '#d0593a', { y: H + 0.25 }); k.pop(); }
      for (let i = 0; i < 18; i++) { const [x, z] = h.free(1.6, 22); if (x < 11) (i % 2 ? palm : lollipop)(k, x, z, 1.2); }
    },
  };
  PLACES.forEach((p, pi) => {
    lamps = []; const k = new Kit(), busy = [], h = { keep: (x, z, r) => busy.push([x, z, r]), near: (x, z, r) => busy.some(b => Math.hypot((x - b[0]) / (b[3] || 1), z - b[1]) < b[2] + r),
      free(r, spread) { for (let i = 0; i < 120; i++) { const x = (rnd() * 2 - 1) * spread * 1.15, z = (rnd() * 2 - 1) * 36; if (!h.near(x, z, r)) { busy.push([x, z, r]); return [x, z]; } } return [38 + rnd() * 5, rnd() * 60 - 30]; },
      mount(x, z, s, H, color, snow) {
        const fuji = snow === 0.5, g = new THREE.ConeGeometry(s, H, 17, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), t = Y / H + 0.5, n = (fbm(X * 0.22 + x + 60, Z * 0.22 + z + 60) - 0.5) * (fuji ? 0.12 : 0.8), q = (1 + n * (1 - t * 0.6)) * (fuji ? 0.62 + 0.38 * Math.abs(t * 2 - 1) : 1); P.setXYZ(i, X * q, Y + (t < 0.95 && t > 0.05 ? n * H * 0.16 : 0), Z * q); } g.computeVertexNormals();
        const n0 = k.p.length / 3; k.add(g, color, { x, y: H / 2 - 0.5, z, shade: 0.3 }); const s1 = C(SNOW).toArray(); for (let i = n0; i < k.p.length / 3; i++) { const m = smooth(snow - 0.05, snow + 0.12, k.p[i * 3 + 1] / H + (noise(k.p[i * 3] * 0.5 + 99, k.p[i * 3 + 2] * 0.5 + 99) - 0.5) * 0.3); for (let q = 0; q < 3; q++) k.c[i * 3 + q] = lerp(k.c[i * 3 + q], s1[q], m); } busy.push([x, z, s * 0.75]);
      },
      water(x, z, w, d, color = '#175f9a') { k.add(new THREE.CylinderGeometry(1, 1, 0.3, 30), color, { x, y: 0.16, z, sx: w, sz: d, vary: 0, shade: 0 }); k.add(new THREE.CylinderGeometry(1, 1, 0.24, 30), p.id === 'egypt' || p.id === 'rio' ? '#e7c184' : '#c6d8f4', { x, y: 0.1, z, sx: w + 0.8, sz: d + 0.8 }); busy.push([x, z, d, w / d]); } };
    // five homes with a glowing chimney along the way
    [[-6, 26], [6.5, 13], [-3, 0], [6.5, -13], [-6.5, -26]].forEach(([x, z], i) => {
      const flat = p.id === 'egypt', brick = p.id === 'newyork', H = brick ? 3.4 : 2.1; k.push(x, 0, z, 0.25 - (i % 3) * 0.25, 1.15); k.box(3.8, H, 3.4, p.wall, { y: H / 2, shade: 0.35 }); for (const q of [-1, 1]) { k.box(0.8, 0.85, 3.48, WARM, { x: q * 1.05, y: 1.25, glow: 1.7 }); k.box(3.88, 0.85, 0.8, WARM, { z: q * 0.9, y: 1.25, glow: 1.7 }); if (brick) k.box(0.8, 0.8, 3.48, WARM, { x: q * 1.05, y: 2.6, glow: 1.5 }); }
      if (flat || brick) k.box(4.1, 0.3, 3.7, p.roof, { y: H + 0.1 }); else k.prism(4.9, 1.9, 4.2, p.roof, { y: H }); k.box(1.15, 2.0, 1.15, '#a4513f', { y: H + 1.35 }); k.box(1.45, 0.3, 1.45, SNOW, { y: H + 2.4 }); k.pop(); busy.push([x, z, 3.2]); light(x, 2, z + 3, '#ff9a40', 2, 8); targets.push({ place: pi, i, s: p.s - z, x, y: (H + 2.5) * 1.15, done: false });
    });
    builders[p.id](k, h); p.lamps = lamps; const g = k.build(lamps), P = g.attributes.position, N = g.attributes.normal, f = frameAt(p.s), X = f.rt.clone(), Y = f.up.clone(), Z = f.tan.clone().negate(), nq = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); v.copy(Y).multiplyScalar(R).addScaledVector(X, x).addScaledVector(Z, z).normalize().multiplyScalar(R + y); nq.copy(Y).multiplyScalar(N.getY(i)).addScaledVector(X, N.getX(i)).addScaledVector(Z, N.getZ(i)); P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, nq.x, nq.y, nq.z); }
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; globe.add(m); p.mesh = m;
  });

  // ---------- the globe ----------
  { const WS = QUALITY ? 280 : 230, HS = QUALITY ? 170 : 140, g = new THREE.SphereGeometry(R, WS, HS), P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), la = new Float32Array(n), warm = new Float32Array(n * 3), t = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i).normalize(); const lat = Math.asin(clamp(v.y, -1, 1)) / D, lon = Math.atan2(v.x, v.z) / D; let near = null, pd = 1e9; for (const p of PLACES) { const d = v.distanceTo(p.dir) * R; if (d < pd) { pd = d; near = p; } }
      const L0 = Math.max(landAt(lat, lon), 0.5 * smooth(64, 42, pd) - 0.02), cold = smooth(44, 56, Math.abs(lat) + (fbm(lon * 0.15 + 40, lat * 0.15 + 40) - 0.5) * 12), dry = smooth(17, 6, Math.abs(lat - 23)) * (lon > -20 && lon < 62 ? 1 : lon >= 62 && lon < 110 && lat > 26 ? 0.5 : 0);
      c.copy(CL.grass).lerp(CL.wood, smooth(0.35, 0.65, fbm(lon * 0.4 + 99, lat * 0.4 + 99))); c.lerp(CL.sand, dry).lerp(CL.dune, dry * smooth(0.4, 0.7, fbm(lon * 0.7 + 200, lat * 0.9 + 200)) * 0.7); c.lerp(CL.snow, cold); if (near.id === 'egypt') c.lerp(CL.sand, smooth(60, 38, pd) * 0.85); else if (near.id !== 'rio') c.lerp(CL.snow, smooth(62, 36, pd) * 0.92); else c.lerp(CL.grass, smooth(60, 36, pd) * 0.6);
      const hg = pd > 46 ? smooth(0.12, 0.6, L0) * noise(lon * 0.8 + 200, lat * 0.9 + 200) * 3.4 * smooth(46, 70, pd) : 0; c.toArray(col, i * 3); la[i] = L0;
      if (pd < 60) { const f = frameAt(near.s); t.copy(v).multiplyScalar(R); lampAt(near.lamps, t.dot(f.rt), 0.1, -t.dot(f.tan), 0, 1, 0, warm, i * 3); }
      P.setXYZ(i, v.x * (R + hg), v.y * (R + hg), v.z * (R + hg));
    }
    g.deleteAttribute('uv'); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= HS; j++) { const a = j * (WS + 1), b = a + WS; t.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, t.x, t.y, t.z); N.setXYZ(b, t.x, t.y, t.z); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aLand', new THREE.BufferAttribute(la, 1)); g.setAttribute('aWarm', new THREE.BufferAttribute(warm, 3));
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.uTime, uDawn: U.uDawn, uDet: { value: detailTexture() } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLand; attribute vec3 aWarm; varying float vL; varying vec3 vO; varying vec3 vWarm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aLand; vO=position; vWarm=aWarm;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vL; varying vec3 vO,vWarm; uniform float uTime,uDawn; uniform sampler2D uDet; float sea; ${HASH}
        vec3 tri(float k){ vec3 w=pow(abs(normalize(vO)),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uDet,vO.yz*k).rgb*w.x+texture2D(uDet,vO.zx*k).rgb*w.y+texture2D(uDet,vO.xy*k).rgb*w.z; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 dt=tri(.018),df=tri(.09); float ld=vL+(dt.r-.5)*.10+(df.r-.5)*.05; sea=smoothstep(.10,.07,ld); vec3 lc=diffuseColor.rgb*(.72+.36*dt.r+.24*(df.r-.3)); lc=mix(vec3(.62,.54,.42),lc,smoothstep(.09,.17,ld));
        vec3 sc=mix(vec3(.020,.10,.30),vec3(.05,.36,.52),smoothstep(-.18,.08,ld)); float foam=smoothstep(.7,.95,sin((ld*70.)-uTime*1.1+dt.g*4.)*.5+.5)*smoothstep(-.02,.07,ld); sc+=foam*.30; diffuseColor.rgb=mix(lc,sc,sea);`)
        .replace('#include <emissivemap_fragment>', `vec3 V=normalize(vViewPosition); totalEmissiveRadiance+=diffuseColor.rgb*vWarm*(1.-.7*uDawn);
        if(sea>.01){ vec3 n=normalize(normal+(texture2D(uDet,vO.xz*.06+uTime*.01).rgb-.5)*.35); vec3 H=normalize(V+directionalLights[0].direction); totalEmissiveRadiance+=sea*directionalLights[0].color*pow(max(0.,dot(n,H)),110.)*.55; totalEmissiveRadiance+=sea*mix(vec3(.10,.16,.42),vec3(.75,.38,.24),uDawn)*pow(1.-clamp(dot(normal,V),0.,1.),3.)*.7; }`); };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; globe.add(mesh); }

  // ---------- things on the way ----------
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(), basis = new THREE.Matrix4(), YAX = new THREE.Vector3(0, 1, 0);
  const inst = (geo, n, mt, sh) => { const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = !!sh; globe.add(m); return m; };
  const place = (m, i, o, k = 1, spin = 0) => { toGlobe(o.s, o.x, o.y, v); basis.makeBasis(rt, up, _a.copy(tan).negate()); q0.setFromRotationMatrix(basis); if (spin) q0.multiply(_q.setFromAxisAngle(YAX, spin)); m.setMatrixAt(i, m4.compose(v, q0, sc.setScalar(Math.max(k, 1e-4)))); };
  const stars = [], storms = [], fogs = [], r2 = mulberry(12);
  const legs = PLACES.map((p, i) => [i ? PLACES[i - 1].b + 12 : 34, p.a - 10]); legs.push([PLACES[5].b + 14, ROUTE - 70]);
  legs.forEach(([a, b], li) => { const L0 = b - a, rows = Math.max(0, Math.floor(L0 / 26)); let x = 0, y = 12; for (let i = 0; i < rows; i++) { const s = a + (i + 0.5) * L0 / rows, nx = (r2() * 2 - 1) * 9, ny = 9 + r2() * 7; if (li && i % 3 === 1) { storms.push({ s, x: x + (r2() < 0.5 ? -5.5 : 5.5), y: y + 0.5 }); if (L0 > 120 && i % 2) storms.push({ s: s + 4, x: x > 0 ? -7 : 8, y: y - 1.5 }); } for (let q = 0; q < 6; q++) { const t = q / 6; stars.push({ s: s + (t - 0.5) * 20, x: lerp(x, nx, smooth(0, 1, t)), y: lerp(y, ny, t) + Math.sin(t * Math.PI) * 1.2, on: true, t: 0 }); } x = nx; y = ny; } });
  for (const [li, a, b] of [[1, 0.28, 0.74], [4, 0.22, 0.8], [5, 0.3, 0.78]]) { const [p, q] = legs[li]; fogs.push({ a: lerp(p, q, a), b: lerp(p, q, b) }); }
  const SK = new Kit(); for (let i = 0; i < 5; i++) SK.cone(0.27, 0.78, '#ffd84a', { x: Math.sin(i * 1.2566) * 0.34, y: Math.cos(i * 1.2566) * 0.34, rz: -i * 1.2566, sz: 0.55, glow: 1.9 }, 4); SK.ball(0.3, '#ffe88a', { glow: 1.9, sz: 0.7 }, 8); const sm = inst(SK.build(), stars.length, mat);
  const CK = new Kit(); for (const [a, b, c2, r] of [[0, 0, 0, 2.1], [1.9, -0.2, 0.3, 1.5], [-1.9, -0.1, -0.2, 1.6], [0.8, 1, 0, 1.4], [-0.9, 0.9, 0.3, 1.3], [0.2, -0.5, 1.1, 1.4]]) CK.ball(r, '#2a2c4e', { x: a, y: b, z: c2, sy: 0.82, top: '#8a8fc0', shade: 0.3 }, 11); CK.tube([[0.2, -1.4, 0.6], [0.7, -2.2, 0.6], [0.1, -2.5, 0.6], [0.6, -3.8, 0.6]], 0.12, '#cfe0ff', { glow: 3.2, tw: 0.33 }, 5, 4); CK.tube([[-1.4, -1.2, 0], [-1.0, -2, 0], [-1.6, -2.3, 0], [-1.1, -3.1, 0]], 0.09, '#cfe0ff', { glow: 3.2, tw: 0.71 }, 5, 4);
  const cm = inst(CK.build(), storms.length, mat, true); storms.forEach((o, i) => place(cm, i, o, 1.15));
  const WK = new Kit(); for (const [a, b, c2, r] of [[0, 0, 0, 2.2], [2.3, -0.3, 0, 1.6], [-2.2, -0.2, 0.2, 1.7], [0.9, 0.9, 0, 1.5], [-3.6, -0.6, 0, 1.0], [3.7, -0.6, 0, 1.0]]) WK.ball(r, '#5b72b8', { x: a, y: b, z: c2, sy: 0.7, top: '#dfe8ff', shade: 0.1 }, 9); const nW = QUALITY ? 90 : 56, wm = inst(WK.build(), nW, mat); for (let i = 0; i < nW; i++) { const s = 60 + r2() * (ROUTE - 120), side = r2() < 0.5 ? -1 : 1; place(wm, i, { s, x: side * (20 + r2() * 30), y: 7 + r2() * 14 }, 0.8 + r2() * 1.1, r2() * 3); }
  // target markers: a ring that floats over each chimney, and a soft column of light
  const tmk = inst(new THREE.TorusGeometry(1.75, 0.16, 7, 26).rotateX(Math.PI / 2), targets.length, new THREE.MeshBasicMaterial({ color: '#ffffff' })), gc = C('#ffb02a').multiplyScalar(1.9), gd = C('#3fe08a').multiplyScalar(1.5); targets.forEach((t, i) => tmk.setColorAt(i, gc));
  const bm = inst(new THREE.CylinderGeometry(1.5, 1.5, 9, 14, 1, true).translate(0, 5, 0), targets.length, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vY; void main(){ vY=clamp((position.y-.5)/9.,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying float vY; void main(){ gl_FragColor=vec4(vec3(1.,.58,.16)*pow(max(0.,1.-vY),2.)*.42,1.); }' }));

  return {
    root, globe, mat, targets, stars, storms, fogs, legs,
    reset() { stars.forEach(s => { s.on = true; s.t = 0; }); targets.forEach(t => { t.done = false; }); },
    /** turn the globe so that route position s is under the origin and forward is -Z */
    pose(s) { const f = frameAt(s); _m.makeBasis(f.rt, f.up, _a.copy(f.tan).negate()); globe.quaternion.setFromRotationMatrix(_m).invert(); },
    /** world position of something in route space (after pose) */
    world(s, x, y, o = new THREE.Vector3()) { toGlobe(s, x, y, o).applyQuaternion(globe.quaternion); o.y -= R; return o; },
    update(dt, s, t) {
      stars.forEach((o, i) => { if (Math.abs(o.s - s) > 150) { if (o.vis !== false) { o.vis = false; place(sm, i, o, 0); } return; } o.vis = true; if (!o.on) o.t += dt * 5; place(sm, i, o, o.on ? 1 + Math.sin(t * 4 + i) * 0.08 : (1 - o.t) * 1.6, t * 2.4 + i * 0.35); }); sm.instanceMatrix.needsUpdate = true;
      targets.forEach((o, i) => { const near = Math.abs(o.s - s) < 160; o.pop = lerp(o.pop || 0, 0, 1 - Math.exp(-dt * 4)); place(tmk, i, { s: o.s, x: o.x, y: o.y + 1.1 + Math.sin(t * 3 + i) * 0.25 }, near ? 1 + o.pop : 0); place(bm, i, o, near && !o.done ? 1 : 0); tmk.setColorAt(i, o.done ? gd : gc); }); tmk.instanceMatrix.needsUpdate = bm.instanceMatrix.needsUpdate = tmk.instanceColor.needsUpdate = true;
      for (const p of PLACES) p.mesh.visible = Math.abs(p.s - s) < 230;
    },
  };
}
