// Mirrormere: a turquoise lake with a sunken shrine in the middle, reed beds, willows, shell beaches and lotus pools.
import * as THREE from 'three';
import { defineRegion, heightAt, pathDist, PATH_HALF, QUALITY, mulberry, smooth, lerp, clamp, dist2d } from '../shared.js';
import { fbm, noise } from '../world/util.js';
import { mix } from '../world/ground.js';
import { W as M, prism, moonGate, campfire } from '../world/props.js';

export const WATER = -0.6;
const L = {
  spawn: { x: 0, z: 85 }, gate: { x: 0, z: 93, r: 3 }, fire: { x: 0.5, z: 68, r: 3 },
  maren: { x: -4.5, z: 57.5, r: 1 }, bram: { x: 12, z: 62.5, r: 1 }, pip: { x: 5.5, z: 55.5, r: 1 },
  hut: { x: -14, z: 62, r: 3.6 }, forge: { x: 15.5, z: 65.5, r: 2.6 },
  camp: { x: 0, z: 64, r: 18 }, jetty: { x: 0, z: 46, r: 4 }, lake: { x: 0, z: -10, r: 52 },
  shrine: { x: 0, z: -12, r: 15 }, door: { x: 0, z: 7, r: 2 }, beach: { x: 72, z: 10, r: 19 }, den: { x: -76, z: 16, r: 12 },
  grove: { x: -80, z: -34, r: 15 }, lotus: { x: -62, z: -68, r: 15 }, king: { x: 70, z: -62, r: 12 }, well: { x: 0, z: -80, r: 6 },
  lanterns: [{ x: 22, z: 50, sign: 'heron' }, { x: -14, z: 50, sign: 'fish' }, { x: -38, z: 44, sign: 'frog' }, { x: 46, z: 37, sign: 'moon' }],
  mirrors: [{ x: 58, z: -14 }, { x: 40, z: 40 }, { x: -44, z: 34 }],
  clues: [{ x: -30, z: 50 }, { x: -62, z: 34 }, { x: -72, z: -8 }], lost: { x: -84, z: -38, r: 2 },
  race: [[6, 52], [24, 53], [42, 46], [58, 30], [66, 10], [70, -12], [62, -34], [48, -54], [28, -70], [6, -74]],
  chests: [{ id: 'm1', x: -92, z: -26 }, { id: 'm2', x: 90, z: 20 }, { id: 'm3', x: 32, z: -92 }, { id: 'm4', x: -27, z: 72 }, { id: 'm5', x: 0, z: -24 }],
  tablets: [{ id: 't3', x: 88, z: -38 }, { id: 't4', x: -34, z: -90 }],
  glimmers: [[-30, 60], [-50, 40], [-66, 28], [-84, 0], [-72, -22], [-88, -48], [-74, -58], [-48, -80], [-54, -54], [-20, -84], [22, -80], [44, -70], [34, 62], [54, 44], [-20, 80], [24, 76]],
};
const PATHS = [
  [[0, 112], [0, 93], [0, 74], [0, 50]],
  [[0, 50], [20, 54], [44, 46], [62, 26], [68, 0], [66, -26], [50, -54], [24, -73], [0, -76], [-28, -73], [-56, -52], [-69, -18], [-66, 14], [-54, 36], [-28, 53], [0, 50]],
  [[-69, -18], [-80, -32]], [[50, -54], [66, -60]],
];
const shore = a => 56 + 3.4 * Math.sin(a * 3 + 1) + 2 * Math.sin(a * 7 + 0.4);
const lakeD = (x, z) => Math.hypot(x, z + 10) - shore(Math.atan2(z + 10, x));
const pools = [[L.den, -0.98], [L.lotus, -0.92], [L.king, -0.94]];
const flats = [[0, 64, 15, 9, 0.75], [0, 93, 6, 10, 0.9], [0, -80, 9, 8, 1.1], ...L.mirrors.map(m => [m.x, m.z, 2.6, 4, 0.55]), ...L.lanterns.map(m => [m.x, m.z, 2, 4, 0.4])];
function shape(x, z) {
  const hill = Math.sin(x * 0.041 + 0.6) * Math.cos(z * 0.033 + 0.4) * 1.5 + Math.sin(x * 0.019 + z * 0.026) * 1.6 + Math.sin(x * 0.11 - z * 0.08) * 0.28;
  let h = Math.max(1.3 + hill, 0.15 + 0.15 * hill);
  for (const [p, y] of pools) h = lerp(y + 0.10 * Math.sin(x * 0.9) * Math.sin(z * 0.8), h, smooth(p.r - 5, p.r + 6, dist2d(x, z, p.x, p.z) + Math.sin(Math.atan2(z - p.z, x - p.x) * 5) * 1.2));
  for (const [fx, fz, r, f, y] of flats) h = lerp(y, h, smooth(r, r + f, dist2d(x, z, fx, fz)));
  h = lerp(-3.6, h, smooth(-17, 4, lakeD(x, z)));
  const di = dist2d(x, z, L.shrine.x, L.shrine.z); h = lerp(0.62, h, smooth(16.5, 24, di + Math.sin(Math.atan2(z + 12, x) * 6) * 0.8));
  if (z > 2 && z < 50) h = Math.max(h, lerp(WATER - 0.2, -3.6, smooth(1.7, 4.4, Math.abs(x)))); // the drowned causeway
  return h + smooth(98, 160, Math.hypot(x, z)) * 11;
}
const bank = (x, z) => heightAt(x, z) - WATER;
const C = { moss: [84, 140, 82], deep: [44, 104, 86], lite: [150, 184, 98], gold: [212, 168, 70], rust: [196, 118, 60], sand: [226, 202, 150], shell: [240, 222, 190], mud: [104, 92, 72], bed: [44, 112, 108], bed2: [74, 146, 124], path: [208, 178, 132], path2: [168, 134, 98], stone: [138, 142, 148], lav: [138, 118, 206] };
const goldAt = (x, z) => clamp(smooth(0.52, 0.66, fbm(x * 0.05 + 12, z * 0.06 + 70)));
function paint(x, z, c) {
  if (x * x + z * z > 17700) { c[0] = 74; c[1] = 124; c[2] = 76; return 0; } // past the rim the shader paints its own land
  const n = fbm(x * 0.05 + 3, z * 0.05), m = fbm(x * 0.3 + 5, z * 0.3), h = heightAt(x, z) - WATER;
  c[0] = C.moss[0]; c[1] = C.moss[1]; c[2] = C.moss[2]; mix(c, C.lite, smooth(0.5, 0.74, n)); mix(c, C.deep, smooth(0.5, 0.26, n)); mix(c, m > 0.52 ? C.rust : C.gold, goldAt(x, z) * 0.65);
  const fl = fbm(x * 0.07 + 90, z * 0.12 + 33); if (fl > 0.56 && noise(x * 1.9, z * 1.9) > 0.45) mix(c, C.lav, smooth(0.56, 0.68, fl) * 0.7);
  const bd = dist2d(x, z, L.beach.x, L.beach.z), beach = 1 - smooth(13, 23, bd + (m - 0.5) * 6); mix(c, m > 0.5 ? C.shell : C.sand, beach * 0.95);
  mix(c, C.sand, (1 - smooth(0.25, 0.95, h + (m - 0.5) * 0.4)) * (0.45 + beach * 0.5)); mix(c, C.mud, (1 - smooth(-0.1, 0.35, h)) * 0.55);
  mix(c, m > 0.55 ? C.bed2 : C.bed, 1 - smooth(-0.75, -0.12, h));
  const di = dist2d(x, z, L.shrine.x, L.shrine.z) + (m - 0.5) * 2.4; mix(c, C.stone, (1 - smooth(14, 17.5, di)) * 0.85); if (di < 15) { const w = Math.abs(((di * 0.36) % 1) - 0.5); mix(c, C.deep, smooth(0.40, 0.5, w) * 0.55); }
  if (z > 2 && z < 46) mix(c, C.stone, (1 - smooth(1.4, 2.4, Math.abs(x))) * 0.8);
  let p = (1 - smooth(PATH_HALF - 0.7, PATH_HALF + 1, pathDist(x, z) + (m - 0.5) * 1.3)) * smooth(-0.1, 0.2, h);
  p = Math.max(p, (1 - smooth(5, 9, dist2d(x, z, L.fire.x, L.fire.z) + (m - 0.5) * 4)) * 0.9, (1 - smooth(3, 5.5, dist2d(x, z, L.forge.x, L.forge.z))) * 0.8, (1 - smooth(5, 8, dist2d(x, z, L.well.x, L.well.z) + (m - 0.5) * 3)) * 0.7);
  const q = [C.path[0], C.path[1], C.path[2]]; mix(q, C.path2, smooth(0.35, 0.75, fbm(x * 0.5, z * 0.5 + 30)) * 0.8); mix(c, q, p); return Math.max(p, beach * 0.7);
}

const flora = {
  grass(x, z, k, s, o) {
    const h = bank(x, z), di = dist2d(x, z, L.shrine.x, L.shrine.z); if (h < -0.32 || (di < 16.5 && k > 0.12)) return false; if (Math.abs(x) < 2 && z > 2 && z < 48) return false;
    const clump = noise(x * 0.55, z * 0.55); if (clump < 0.24 && k > 0.35) return false; const wet = 1 - smooth(0.05, 0.7, h), gold = goldAt(x, z), g = dist2d(x, z, L.grove.x, L.grove.z), tall = 1 - smooth(9, 18, g);
    o.h = (0.27 + clump * 0.5) * (0.8 + k * 0.4) * (1 - s[3] * 0.7) + gold * 0.2 + wet * 0.32 + tall * 0.5; if (di < 18) o.h *= 0.5; if (h < 0) o.h *= 0.9;
    if ((gold > 0.25 && k < gold * 0.8) || (wet > 0.3 && k < 0.42) || (tall > 0.3 && k < 0.6)) { o.c[0] = 210; o.c[1] = 146 + noise(x * 0.2, z * 0.2) * 50; o.c[2] = 74; } else { const v = noise(x * 0.9 + 7, z * 0.9); if (wet > 0.3) { o.c[0] = 82; o.c[1] = 142; o.c[2] = 82; } if (v > 0.62) { o.c[0] *= 1.18; o.c[1] *= 1.1; } else if (v < 0.36) { o.c[0] *= 0.74; o.c[1] *= 0.93; o.c[2] *= 1.18; } }
    return true;
  },
  flowers({ put, patch, r, dens }) {
    for (let i = 0; i < 34000 * dens; i++) { // cattails hug every shoreline, irises stand just behind them
      const x = (r() * 2 - 1) * 108, z = (r() * 2 - 1) * 108, h = bank(x, z), n = fbm(x * 0.09 + 5, z * 0.09), way = (Math.abs(x) < 4 && z > -2 && z < 58) || pathDist(x, z) < 2.4 || dist2d(x, z, L.beach.x, L.beach.z) < 19 || dist2d(x, z, L.shrine.x, L.shrine.z) < 21; if (way) continue;
      if (h > -0.42 && h < 0.32 && n > 0.47) put('reed', x, z, 1.35 + r() * 0.8, true); else if (h > 0.2 && h < 1.0 && n > 0.56 && r() < 0.5) put('iris', x, z, 0.85 + r() * 0.5);
    }
    for (let i = 0; i < 620 * dens; i++) { const a = r() * 6.283, d = 14 * Math.sqrt(r()), x = L.grove.x + Math.cos(a) * d, z = L.grove.z + Math.sin(a) * d; if (pathDist(x, z) > 2) put('reed', x, z, 1.9 + r() * 0.8, true); }
    for (let i = 0; i < (QUALITY ? 15000 : 5200); i++) { const a = r() * 6.283, d = 106 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, h = bank(x, z); if (h < 0.7 || dist2d(x, z, L.shrine.x, L.shrine.z) < 17 || dist2d(x, z, L.beach.x, L.beach.z) < 20) continue; if (fbm(x * 0.07 + 90, z * 0.12 + 33) > 0.585) put('lavender', x, z, 0.7 + r() * 0.45); else if (goldAt(x, z) > 0.5 && r() < 0.35) put('goldrod', x, z, 0.8 + r() * 0.4); else if (r() < 0.05) put(r() < 0.5 ? 'daisy' : 'pink', x, z, 0.7 + r() * 0.4); }
    patch('iris', -10, 52, 3, 50); patch('lavender', 9, 72, 4, 60); patch('goldrod', -9, 76, 3.6, 50); patch('daisy', 5, 81, 3, 40); patch('iris', 8, 48, 2.6, 40); patch('lavender', -6, 84, 3.5, 50); patch('pink', 18, 58, 2.6, 34);
  },
};

function trees() {
  const r = mulberry(717), list = [], greens = ['#4f9a4e', '#6aa63c', '#3f8f5e', '#8fb23e'], golds = ['#d8a52e', '#e2b63a', '#c98f2c'], teals = ['#1fa8b8', '#2a8fd6', '#2f7ad8', '#26b8b0'], vio = ['#8a3ee0', '#a03ad8', '#6a4ae8'], pick = a => a[r() * a.length | 0];
  const put = (x, z, kind, s, o = {}) => { const gold = o.gold ?? r() < 0.2; list.push({ x, z, kind, s, ry: r() * 6.283, day: o.day || pick(gold ? golds : greens), night: o.night || pick(gold || r() < 0.25 ? vio : teals), far: o.far }); };
  const spots = [...L.lanterns, ...L.mirrors, ...L.clues, ...L.chests, ...L.tablets, L.maren, L.bram, L.pip], clear = (x, z, m) => {
    if (pathDist(x, z) < m || shape(x, z) < WATER + 0.55) return false; for (const t of list) if (dist2d(x, z, t.x, t.z) < (t.kind === 'bush' ? 3 : 8)) return false; for (const s of spots) if (dist2d(x, z, s.x, s.z) < 5) return false;
    if (dist2d(x, z, 0, -12) < 26 || (Math.abs(x) < 24 && z > 20 && z < 53)) return false; // keep the lake in view from the camp
    for (const [q, R] of [[L.camp, 17], [L.gate, 8], [L.beach, 17], [L.den, 14], [L.lotus, 16], [L.king, 14], [L.well, 12], [L.grove, 11]]) if (dist2d(x, z, q.x, q.z) < R) return false; return true;
  };
  put(-21, 57, 'willow', 1.05, { gold: false, day: '#6fae48', night: '#1fa8b8' }); put(21, 72, 'wide', 1.0, { gold: true }); put(-10, 74, 'big', 1.0, { gold: false }); put(30, 58, 'willow', 0.95, { gold: false }); put(9, 82, 'big', 0.9, { gold: true });
  for (let i = 0, n = 0; i < 700 && n < 17; i++) { const a = r() * 6.283, d = 55 + r() * 9, x = Math.cos(a) * d, z = -10 + Math.sin(a) * d; if (clear(x, z, 3.4)) { put(x, z, 'willow', 0.8 + r() * 0.35, { gold: r() < 0.12 }); n++; } }
  for (let i = 0, n = 0; i < 900 && n < 34; i++) { const a = r() * 6.283, d = 100 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z, 4.4)) { put(x, z, r() < 0.5 ? 'big' : 'wide', 0.75 + r() * 0.45); n++; } }
  for (let i = 0, n = 0; i < 300 && n < 26; i++) { const a = r() * 6.283, d = 98 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z, 3.2)) { put(x, z, 'bush', 0.8 + r() * 0.6); n++; } }
  for (let i = 0; i < 58; i++) { const a = i / 58 * 6.283 + r() * 0.07, d = 112 + r() * 48; put(Math.cos(a) * d, Math.sin(a) * d, 'far', 1 + r() * 0.7, { far: true }); }
  return list;
}

const S = '#9aa3a8', SD = '#717d86', MO = '#5f9450';
function column(k, x, z, h, tilt = 0, y = heightAt(x, z)) {
  k.push(x, y, z, x * 3.1, tilt, tilt * 0.6); k.box(1.5, 0.45, 1.5, SD, { y: 0.1 }).cyl(0.48, 0.56, h, S, { y: h / 2 + 0.2, vary: 0.12 }, 10); for (let i = 1; i < h; i += 1.25) k.cyl(0.55, 0.55, 0.1, SD, { y: i + 0.2 }, 10);
  k.box(1.35, 0.35, 1.35, S, { y: h + 0.3 }).ball(0.5, MO, { x: 0.3, y: h + 0.4, sy: 0.35 }).ball(0.55, MO, { x: -0.5, y: 0.3, sy: 0.4 }); k.pop();
}
function lotus(k, x, z, s, open, r) {
  const y = WATER + 0.05; for (let i = 0; i < 3; i++) { const a = r() * 6.283, d = i ? s * 1.5 : 0; k.add(new THREE.CircleGeometry(s * (1 - i * 0.22), 9, 0.3, 5.7), i ? '#3f9a5a' : '#58ad58', { x: x + Math.cos(a) * d, y: y + i * 0.012, z: z + Math.sin(a) * d, rx: -1.571, ry: a, glow: 0.05 }); }
  if (open) for (let q = 0; q < 2; q++) for (let j = 0; j < 6; j++) { const a = j * 1.047 + q * 0.52, l = q ? 0.55 : 0.35; k.add(new THREE.ConeGeometry(s * 0.17, s * 0.62, 3), q ? '#ff9ccf' : '#ffd6ec', { x: x + Math.cos(a) * s * l * 0.5, z: z + Math.sin(a) * s * l * 0.5, y: y + s * 0.26, rz: -Math.cos(a) * (0.35 + q * 0.5), rx: Math.sin(a) * (0.35 + q * 0.5), glow: 0.55 }); }
}
function props({ kit, r, colliders, ground, glow, shade, QUALITY: Q }) {
  const solid = (x, z, R) => colliders.push({ x, z, r: R }); let k = kit('camp');
  moonGate(k, L.gate.x, L.gate.z, 0, colliders); campfire(k, L.fire.x, L.fire.z, colliders);
  // Maren's round hut on stilts, with nets, floats and an upturned boat
  let { x, z } = L.hut, y = ground(x, z); k.push(x, y, z, 0.9); k.cyl(3.4, 3.5, 0.3, M.wood, { y: 0.95 }, 12); for (let i = 0; i < 8; i++) { const a = i * 0.785; k.cyl(0.13, 0.16, 1.5, M.dark, { x: Math.cos(a) * 3, z: Math.sin(a) * 3, y: 0.3 }, 6); }
  k.cyl(2.45, 2.6, 2.5, '#d9c7a2', { y: 2.3 }, 12); for (let i = 0; i < 12; i++) { const a = i * 0.5236; k.box(0.16, 2.6, 0.16, M.dark, { x: Math.cos(a) * 2.56, z: Math.sin(a) * 2.56, y: 2.3, ry: -a }); } k.cyl(2.62, 2.62, 0.16, M.dark, { y: 3.45 }, 12);
  for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(3.7 - i * 0.82, 1.25, 14, 1), i & 1 ? '#c98f3a' : '#dba94a', { y: 4.0 + i * 0.72, ry: i * 0.4 }); k.ball(0.24, M.straw, { y: 7.0 }).cyl(0.05, 0.05, 1, M.dark, { y: 7.4 }, 5).box(0.9, 0.5, 0.04, '#e0574f', { x: 0.45, y: 7.7 });
  k.box(1.1, 1.9, 0.14, M.wood, { y: 2.05, z: 2.5 }).box(1.5, 0.18, 1.2, M.wood, { y: 0.7, z: 3.7 }).box(1.4, 0.18, 0.7, M.wood, { y: 0.35, z: 4.3 }); for (const a of [1.1, -1.1, 2.4]) { k.push(0, 2.4, 0, a); k.box(0.95, 0.95, 0.14, M.dark, { z: 2.5 }).box(0.74, 0.74, 0.18, '#ffd98c', { z: 2.52, glow: 0.85, vary: 0 }).box(0.07, 0.8, 0.22, M.dark, { z: 2.53 }).box(0.8, 0.07, 0.22, M.dark, { z: 2.53 }); k.pop(); }
  for (let i = 0; i < 6; i++) k.ball(0.17, ['#e0574f', '#f3b13a', '#3f9a8a'][i % 3], { x: 2.3 + (i % 2) * 0.35, y: 2.9 - i * 0.26, z: 1.35 }); k.pop(); solid(x, z, 3.1); shade(x, z, 5.5, 0.6); glow(x + 3, z + 3, 4, '#ff9a3c');
  const boat = (K, X, Z, ry, yy, flip) => { K.push(X, yy, Z, ry, 0, flip ? Math.PI : 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.box(0.09, 0.26, 3.4 - i * 0.2, i === 2 ? '#c8553d' : M.wood, { x: s * (0.4 + i * 0.16), y: 0.06 + i * 0.2, rz: -s * 0.5, vary: 0.12 }); K.box(0.9, 0.08, 3, M.dark, { y: 0 }); for (const s of [-1, 1]) K.add(prism(1.35, 0.5, 0.9), M.wood, { y: 0.02, z: s * 1.75, rx: s * 0.25 }); for (const s of [-0.7, 0.6]) K.box(1.4, 0.08, 0.34, M.straw, { y: 0.4, z: s }); K.pop(); };
  boat(k, -9.5, 55.5, 0.5, ground(-9.5, 55.5) + 0.75, true); boat(k, 5.4, 42, 0.25, WATER - 0.05); boat(k, -6.2, 40, -0.5, WATER - 0.05); solid(-9.5, 55.5, 1.2);
  for (const [a, b] of [[-19, 56], [-17.5, 58.6]]) { y = ground(a, b); k.cyl(0.07, 0.09, 2.6, M.dark, { x: a, y: y + 1.2, z: b }, 6); } k.box(3, 0.06, 0.06, M.dark, { x: -18.2, y: ground(-18, 57) + 2.4, z: 57.3, ry: -1.05 }); for (let i = 0; i < 7; i++) k.box(0.05, 1.5, 0.05, '#cfe0d8', { x: -18.95 + i * 0.24, y: ground(-18, 57) + 1.6, z: 56.1 + i * 0.4, rz: (i % 3 - 1) * 0.12 });
  // Bram's forge: a stone hearth under a slate roof
  ({ x, z } = L.forge); y = ground(x, z); k.push(x, y, z, -0.75); for (const a of [-2, 2]) for (const b of [-1.5, 1.5]) k.box(0.26, 3, 0.26, M.dark, { x: a, y: 1.5, z: b }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(1.02, 0.14, 4.2, '#5b6f8f', { x: s * (2.45 - i * 0.7), y: 2.95 + i * 0.5, rz: -s * 0.62, vary: 0.18 }); k.box(0.3, 0.24, 4.3, M.dark, { y: 4.9 });
  k.box(2.2, 1.1, 1.3, S, { x: -0.6, y: 0.55, z: -0.9, vary: 0.15 }).box(1.4, 0.3, 0.8, '#ff7a2a', { x: -0.6, y: 1.08, z: -0.85, glow: 1.2, vary: 0 }).box(1.1, 3.4, 1, SD, { x: -0.8, y: 2.6, z: -1.5 }).box(1.3, 0.25, 1.2, S, { x: -0.8, y: 4.4, z: -1.5 });
  k.cyl(0.35, 0.42, 0.7, M.dark, { x: 1.1, y: 0.35, z: 0.7 }, 9).box(0.95, 0.24, 0.4, '#4a5262', { x: 1.1, y: 0.88, z: 0.7 }).add(new THREE.ConeGeometry(0.16, 0.5, 6), '#4a5262', { x: 1.72, y: 0.88, z: 0.7, rz: -1.571 }).cyl(0.42, 0.36, 0.8, M.wood, { x: -1.9, y: 0.4, z: 1 }, 10).cyl(0.36, 0.36, 0.06, '#5ab8d8', { x: -1.9, y: 0.78, z: 1 }, 10); for (let i = 0; i < 3; i++) k.box(0.08, 1.5, 0.16, ['#4fe3ff', '#ffb347', '#8dff6a'][i], { x: 1.75, y: 1.4, z: -1 + i * 0.4, rz: 0.12, glow: 0.4 }); k.pop(); solid(x, z, 2.3); shade(x, z, 4.4, 0.6); glow(x - 1.5, z - 1, 5, '#ff7a2c');
  // jetty, then the drowned causeway with runes that wake with the moonbeam
  for (let i = 0; i < 13; i++) { const Z = 52.6 - i * 0.62; k.box(2.7, 0.12, 0.54, i % 3 ? M.wood : '#9c6238', { y: Math.max(ground(0, Z), WATER + 0.22) + 0.06, z: Z, ry: (r() - 0.5) * 0.05, vary: 0.16 }); }
  for (const Z of [51, 48, 45.2]) for (const s of [-1, 1]) { const Y = Math.max(ground(s * 1.5, Z), WATER - 0.5); k.cyl(0.11, 0.13, 1.5, M.dark, { x: s * 1.5, y: Y + 0.5, z: Z }, 6); }
  k = kit('way'); for (let i = 0; i < 19; i++) for (const s of [-1, 0, 1]) { if (r() < 0.14 && s) continue; const Z = 43.4 - i * 1.9; k.box(1.05, 0.22, 1.6, i & 1 ? S : SD, { x: s * 1.1 + (r() - 0.5) * 0.12, y: WATER - 0.16 + r() * 0.05, z: Z, ry: (r() - 0.5) * 0.12, vary: 0.2 }); if (s && i % 2 === 0) k.box(0.16, 0.1, 0.9, '#7fe6ff', { x: s * 1.78, y: WATER - 0.01, z: Z, ring: 0.8, glow: 0.05, vary: 0 }); }
  // the shrine: a ring of columns, a cracked dome and the great bell frame
  k = kit('shrine'); const I = L.shrine; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283, X = I.x + Math.cos(a) * 15.6, Z = I.z + Math.sin(a) * 15.6; if (Math.abs(X) < 3 && Z > I.z) continue; const h = [5.4, 3.1, 5.4, 1.6, 5.4, 4.2][i % 6]; column(k, X, Z, h, i % 6 === 3 ? 0.1 : 0.02); solid(X, Z, 0.85); shade(X, Z, 2, 0.5); }
  for (const i of [0, 4, 10]) { const a = (i + 0.5) / 12 * 6.283, b = (i + 1.5) / 12 * 6.283, X = I.x + (Math.cos(a) + Math.cos(b)) * 7.8, Z = I.z + (Math.sin(a) + Math.sin(b)) * 7.8; if (i === 4) k.box(8.2, 0.7, 1.1, S, { x: X, y: ground(X, Z) + 5.4, z: Z, ry: -(a + b) / 2 + 1.571, rz: 0.12 }); else k.box(8.2, 0.7, 1.1, S, { x: X, y: ground(X, Z) + 6.1, z: Z, ry: -(a + b) / 2 + 1.571 }); }
  for (const [rad, n] of [[5.5, 24], [10.5, 42]]) for (let i = 0; i < n; i++) if (i % 6) { const a = i / n * 6.283; k.box(rad * 6.283 / n * 0.84, 0.1, 0.24, '#7fe6ff', { x: I.x + Math.cos(a) * rad, y: ground(I.x + Math.cos(a) * rad, I.z + Math.sin(a) * rad) + 0.02, z: I.z + Math.sin(a) * rad, ry: -a + 1.571, ring: 0.9, glow: 0.08, vary: 0 }); }
  k.push(0, ground(0, I.z - 18.6), I.z - 18.6); for (const s of [-1, 1]) k.box(0.9, 7.4, 0.9, SD, { x: s * 2.8, y: 3.5, vary: 0.14 }).box(1.3, 0.6, 1.3, S, { x: s * 2.8, y: 7.2 }); k.box(7.4, 0.8, 1.1, S, { y: 7.8 }).add(prism(7.6, 1.5, 1.4), '#4f8f93', { y: 8.2 }).cyl(0.07, 0.07, 1.1, M.dark, { y: 7 }, 5).cyl(0.5, 0.95, 1.5, '#d9a441', { y: 5.9, vary: 0 }, 14).cyl(1.08, 1.08, 0.18, '#e8bd5a', { y: 5.15 }, 14).ball(0.2, '#8a6420', { y: 5 }).pop(); solid(-2.8, I.z - 18.6, 0.8); solid(2.8, I.z - 18.6, 0.8);
  for (const [X, Z, h, t] of [[-24, 8, 3.4, 0.24], [-30, -4, 2.2, -0.2], [27, 2, 4, 0.16], [23, -30, 3, -0.26], [-20, -38, 3.8, 0.2], [32, -14, 1.8, 0.3], [-12, 24, 2.6, -0.3], [13, 20, 3.4, 0.22]]) column(k, X, Z, h, t, WATER - 1.1);
  // moon well
  k = kit('well'); ({ x, z } = L.well); y = ground(x, z); k.push(x, y, z); k.cyl(2.4, 2.7, 0.9, S, { y: 0.3, vary: 0.14 }, 14).cyl(2, 2, 0.1, '#8ff3ff', { y: 0.78, glow: 0.7, ring: 0.8, vary: 0 }, 16); for (let i = 0; i < 14; i++) k.box(0.95, 0.24, 0.5, i & 1 ? SD : S, { x: Math.cos(i * 0.4488) * 2.25, z: Math.sin(i * 0.4488) * 2.25, y: 0.86, ry: -i * 0.4488 + 1.571, vary: 0.15 });
  k.push(0, 0.6, -2.7); for (let i = 0; i < 15; i++) { const a = -0.5 + i / 14 * 4.14, w = 0.16 + 0.52 * Math.sin(i / 14 * Math.PI); k.box(0.8, w * 1.5, 0.5, i & 1 ? '#c9d6e2' : '#b4c4d4', { x: Math.cos(a) * 2.5, y: 2.7 + Math.sin(a) * 2.5, rz: a + 1.571 }).box(0.6, 0.08, 0.06, '#9fe8ff', { x: Math.cos(a) * 2.5, y: 2.7 + Math.sin(a) * 2.5, z: 0.28, rz: a + 1.571, glow: 0.5, ring: 0.6, vary: 0 }); } k.pop(); k.pop(); solid(x, z, 2.7); solid(x, z - 2.7, 1.2); shade(x, z, 5, 0.5); glow(x, z, 7, '#4a9dff');
  // mirror pedestals and lantern posts; the parts that move or light up are made by the story
  for (const m of L.mirrors) { k = kit(m.x > 0 ? 'east' : 'west'); y = ground(m.x, m.z); k.push(m.x, y, m.z); k.cyl(1.3, 1.5, 0.4, SD, { y: 0.1 }, 10).cyl(0.42, 0.6, 1.1, S, { y: 0.8 }, 8).cyl(0.7, 0.5, 0.2, SD, { y: 1.4 }, 10).pop(); solid(m.x, m.z, 1.1); shade(m.x, m.z, 2.6, 0.5); }
  const sign = { heron: K => { K.box(0.07, 0.42, 0.05, '#dff3ff', { y: 0, rz: 0.2 }).box(0.34, 0.16, 0.05, '#dff3ff', { x: 0.12, y: -0.12 }).box(0.2, 0.05, 0.05, '#ffb03a', { x: -0.16, y: 0.2 }).box(0.03, 0.24, 0.05, '#dff3ff', { x: 0.1, y: -0.3 }); }, fish: K => { K.ball(0.2, '#7fd8ff', { sx: 1.25, sy: 0.7, sz: 0.2 }).add(new THREE.ConeGeometry(0.15, 0.2, 3), '#7fd8ff', { x: 0.3, rz: 1.571, sz: 0.3 }); }, frog: K => { K.ball(0.21, '#7fdc5a', { y: -0.05, sy: 0.75, sz: 0.25 }); for (const s of [-1, 1]) K.ball(0.08, '#b8f59a', { x: s * 0.12, y: 0.13, sz: 0.4 }); }, moon: K => { for (let i = 0; i < 7; i++) { const a = 0.9 + i * 0.6; K.box(0.13, 0.03 + 0.07 * Math.sin(i / 6 * 3.14), 0.05, '#fff1b0', { x: Math.cos(a) * 0.2, y: Math.sin(a) * 0.2, rz: a + 1.571 }); } } };
  for (const l of L.lanterns) { k = kit(l.x > 0 ? 'east' : 'west'); y = ground(l.x, l.z); k.push(l.x, y, l.z, Math.atan2(-l.x, 62 - l.z)); k.cyl(0.55, 0.7, 0.4, SD, { y: 0.1 }, 8).box(0.34, 2.1, 0.34, S, { y: 1.2, vary: 0.14 }).box(0.95, 0.85, 0.16, M.dark, { y: 1.35, z: 0.2 }).push(0, 1.35, 0.31); sign[l.sign](k); k.pop(); k.box(0.8, 0.12, 0.8, SD, { y: 2.3 }); for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) k.box(0.07, 0.62, 0.07, M.dark, { x: a, y: 2.65, z: b }); k.add(new THREE.ConeGeometry(0.7, 0.45, 4), '#4f8f93', { y: 3.18, ry: 0.785 }).pop(); solid(l.x, l.z, 0.6); shade(l.x, l.z, 1.8, 0.5); }
  // lotus, stones, driftwood and shells
  k = kit('lotusW'); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 13 * Math.sqrt(r()), X = L.lotus.x + Math.cos(a) * d, Z = L.lotus.z + Math.sin(a) * d; if (ground(X, Z) < WATER - 0.12) lotus(k, X, Z, 0.5 + r() * 0.5, i % 2 === 0, r); }
  for (let i = 0; i < 26; i++) { const p = i % 2 ? L.den : L.king, a = r() * 6.283, d = p.r * Math.sqrt(r()), X = p.x + Math.cos(a) * d, Z = p.z + Math.sin(a) * d; if (ground(X, Z) < WATER - 0.12) lotus(kit(i % 2 ? 'west' : 'east'), X, Z, 0.45 + r() * 0.4, i % 5 === 0, r); }
  k = kit('lakeL'); for (let i = 0, n = 0; i < 400 && n < (Q ? 60 : 44); i++) { const a = r() * 6.283, d = 24 + r() * 26, X = Math.cos(a) * d, Z = -10 + Math.sin(a) * d; if (ground(X, Z) > WATER - 0.5 || Math.abs(X) < 4 && Z > 0 || fbm(X * 0.08, Z * 0.08 + 9) < 0.5) continue; lotus(k, X, Z, 0.55 + r() * 0.6, r() < 0.4, r); n++; }
  for (let i = 0, n = 0; i < 260 && n < 40; i++) { const a = r() * 6.283, d = 100 * Math.sqrt(r()), X = Math.cos(a) * d, Z = Math.sin(a) * d; if (pathDist(X, Z) < 3 || ground(X, Z) < WATER - 0.3 || dist2d(X, Z, 0, -12) < 25 || dist2d(X, Z, 0, 64) < 17 || colliders.some(c => dist2d(X, Z, c.x, c.z) < c.r + 1.5)) continue; const s = 0.35 + r() * r() * 1.2; k = kit(X > 0 ? 'east' : 'west'); k.ball(s, '#8f9aa0', { x: X, y: ground(X, Z) + s * 0.15, z: Z, sy: 0.7, sx: 1.2, ry: a, vary: 0.15 }).ball(s * 0.55, '#7d8990', { x: X + s, y: ground(X + s, Z) + 0.05, z: Z + s * 0.4, sy: 0.7 }); if (s > 0.55) k.ball(s * 0.72, MO, { x: X, y: ground(X, Z) + s * 0.6, z: Z, sy: 0.3, sx: 1.15, ry: a }); if (s > 0.45) colliders.push({ x: X, z: Z, r: s * 1.05, soft: true }); n++; }
  k = kit('east'); const B = L.beach; for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = 18 * Math.sqrt(r()), X = B.x + Math.cos(a) * d, Z = B.z + Math.sin(a) * d, s = 0.14 + r() * 0.2; if (ground(X, Z) < WATER) continue; if (i % 3) k.add(new THREE.ConeGeometry(s, s * 1.7, 6), ['#ffd9c0', '#f7b8a8', '#fff3dc'][i % 3], { x: X, y: ground(X, Z) + s * 0.4, z: Z, rx: 1.2, ry: a, vary: 0.1 }); else k.ball(s, '#ffe6cf', { x: X, y: ground(X, Z) + 0.05, z: Z, sy: 0.5 }, 0); }
  for (const [X, Z, a] of [[84, 2, 0.5], [70, 22, 2.2], [-64, 0, 1.1]]) { y = ground(X, Z); k = kit(X > 0 ? 'east' : 'west'); k.cyl(0.22, 0.34, 3.6, '#b59a7c', { x: X, y: y + 0.25, z: Z, rx: 1.5, ry: a, vary: 0.12 }, 7).cyl(0.08, 0.15, 1.5, '#b59a7c', { x: X + Math.sin(a) * 0.8, y: y + 0.8, z: Z + Math.cos(a) * 0.8, rz: 0.7, ry: a }, 5); solid(X, Z, 0.9); }
  for (const s of [[80, -4, 2.3], [62, 24, 1.6], [-78, 34, 2.1], [-52, -34, 1.8]]) { const [X, Z, h] = s; if (ground(X, Z) > WATER) { kit(X > 0 ? 'east' : 'west').add(new THREE.SphereGeometry(h * 0.62, 9, 7), '#e8c9b0', { x: X, y: ground(X, Z) + h * 0.2, z: Z, sy: 0.72, sx: 1.15 }).add(new THREE.TorusGeometry(h * 0.44, h * 0.11, 5, 12), '#d99a86', { x: X, y: ground(X, Z) + h * 0.42, z: Z, rx: 1.2 }).add(new THREE.ConeGeometry(h * 0.22, h * 0.6, 6), '#fff0dc', { x: X, y: ground(X, Z) + h * 0.75, z: Z, rz: 0.3 }); solid(X, Z, h * 0.62); } }
}
function map(g, dot, X, treeList) {
  g.fillStyle = '#3fb0cc'; for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const h = heightAt(i - 128, j - 128) - WATER; if (h < -0.02 && !(Math.abs(i - 128) < 2 && j > 128 && j < 174)) { g.fillStyle = h < -0.9 ? '#2b8fb8' : h < -0.3 ? '#3fa9c6' : '#74c8c4'; g.fillRect(i * 2, j * 2, 2, 2); } }
  for (const t of treeList) { const r = t.kind === 'bush' ? 0.9 : 2.6 * t.s; dot(t.x + 0.6, t.z + 0.6, r, 'rgba(20,50,30,.35)'); dot(t.x, t.z, r, t.day); dot(t.x - r * 0.25, t.z - r * 0.25, r * 0.5, 'rgba(255,255,200,.22)'); }
  dot(L.hut.x, L.hut.z, 3.4, '#dba94a', '#5a3422'); dot(L.forge.x, L.forge.z, 2.6, '#5b6f8f', '#2c2326'); dot(L.gate.x, L.gate.z, 2.4, '#8f93a0', '#bfefff'); dot(L.well.x, L.well.z, 2.6, '#8ff3ff', '#717d86'); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283; dot(Math.cos(a) * 15.6, -12 + Math.sin(a) * 15.6, 1, '#717d86', '#dfe6e4'); }
}
defineRegion({
  id: 'mere', name: 'Mirrormere', R: 102, layout: L, paths: PATHS, shape, paint, flora, trees, props, map, water: WATER, walk: (x, z) => heightAt(x, z) > WATER - 0.62,
  ground: { rim: [106, 130], rimA: [.05, .19, .08], rimB: [.18, .36, .10], night: [.10, .32, .56] },
  sky: { mid: ['#46a4ee', '#e08fae', '#17305f'], haze: ['#a8e8ec', '#ffc48e', '#2a5a8c'], fog: ['#7cc8c6', '#f2b898', '#1d3c68'], fogNear: 30, fogFar: 280 },
  wild: { blocked: [L.hut, L.forge, L.well, { ...L.shrine, r: 16 }, L.fire], bunnies: [[-8, 80], [12, 78], [26, 64], [-24, 66], [-84, 44], [40, -84], [-88, -60], [84, 36]], deer: [[-40, 74], [-44, 72], [60, 58], [-20, -96], [92, -20], [-90, 40]], flies: [0x5fe0ff, 0x7a8cff, 0x4ff0c0, 0xffe27a, 0xb58cff] },
});
