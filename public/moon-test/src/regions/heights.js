// Silverpine Heights: a high valley of golden birches and dark firs, heather between cliffs, ruins and a broken observatory at the top.
import * as THREE from 'three';
import { defineRegion, heightAt, pathDist, PATH_HALF, QUALITY, mulberry, smooth, lerp, clamp, dist2d } from '../shared.js';
import { fbm, noise } from '../world/util.js';
import { mix } from '../world/ground.js';
import { W as M, prism, moonGate, campfire } from '../world/props.js';

const L = {
  spawn: { x: 0, z: 80 }, gate: { x: 0, z: 88, r: 3 }, camp: { x: 0, z: 66, r: 15 }, fire: { x: -5, z: 69, r: 3 }, lamp: { x: 3.5, z: 62, r: 2 },
  orsel: { x: -3.2, z: 60.5, r: 1 }, pip: { x: 7.5, z: 67, r: 1 }, tent: { x: -10, z: 62.5, r: 2.6 },
  hollow: { x: -54, z: 26, r: 17 }, starfield: { x: 54, z: 24, r: 20 }, choir: { x: 0, z: 10, r: 14 }, door: { x: 0, z: -7.5, r: 3 },
  court: { x: 0, z: -34, r: 21 }, west: { x: -44, z: -42, r: 10 }, east: { x: 44, z: -42, r: 10 }, garden: { x: -24, z: -70, r: 8 }, stair: { x: 0, z: -58, r: 3 },
  arena: { x: 0, z: -80, r: 18 }, nookW: { x: -88, z: -8, r: 7 }, nookE: { x: 87, z: -14, r: 7 },
  stones: [{ x: -7.5, z: 5 }, { x: 7.5, z: 5 }, { x: -6.5, z: 16 }, { x: 6.5, z: 16 }],
  seals: [{ x: -46, z: -43 }, { x: 46, z: -43 }, { x: -24, z: -71 }],
  lenses: [{ x: -13, z: -72 }, { x: 13, z: -72 }, { x: 0, z: -95 }],
  waves: [{ x: -21, z: 53 }, { x: 21, z: 53 }, { x: 0, z: 84 }],
  chests: [{ id: 'h1', x: -90, z: -10 }, { id: 'h2', x: 90, z: -16 }, { id: 'h3', x: -29, z: -75 }, { id: 'h4', x: 11, z: 75 }, { id: 'h5', x: -67, z: 35 }],
  tablets: [{ id: 't5', x: 71, z: 34 }, { id: 't6', x: 17, z: -49 }], glimmers: [],
};
const PATHS = [
  [[0, 110], [0, 88], [0, 68]], [[0, 68], [-22, 54], [-40, 40], [-54, 26], [-34, 12], [-14, 10], [0, 9]], [[0, 68], [22, 54], [40, 40], [54, 24], [34, 12], [14, 10], [0, 9]],
  [[0, 9], [0, -8], [0, -34], [0, -58], [0, -80]], [[0, -34], [-22, -36], [-44, -42], [-42, -58], [-25, -68]], [[0, -34], [22, -36], [44, -42]], [[-54, 26], [-72, 12], [-86, -6]], [[54, 24], [74, 6], [86, -12]],
];
const rooms = [[L.gate, 8], [L.camp, 15], [L.hollow, 17], [L.starfield, 20], [L.choir, 14], [L.court, 21], [L.west, 10], [L.east, 10], [L.garden, 9], [L.arena, 18.5], [L.nookW, 7], [L.nookE, 7]];
const HALF = [6, 6, 6, 4.2, 4.6, 4.6, 3, 3], SEG = [];
PATHS.forEach((p, i) => { for (let k = 0; k < p.length - 1; k++) SEG.push([p[k][0], p[k][1], p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1], HALF[i]]); });
/** Metres to the nearest open ground: negative inside clearings and lanes, positive where the cliffs begin. */
function cliff(x, z) {
  let d = 1e9; for (const [c, r] of rooms) { const q = Math.hypot(x - c.x, z - c.z) - r; if (q < d) d = q; }
  for (const s of SEG) { const t = clamp(((x - s[0]) * s[2] + (z - s[1]) * s[3]) / (s[2] * s[2] + s[3] * s[3])), q = Math.hypot(x - s[0] - s[2] * t, z - s[1] - s[3] * t) - s[4]; if (q < d) d = q; }
  return d;
}
const climb = z => 3 + 14 * clamp((72 - z) / 152);
function shape(x, z) {
  const d = cliff(x, z) + Math.sin(x * 0.23 + z * 0.11) * 0.7 + Math.sin(z * 0.31 - x * 0.07) * 0.6; let y = climb(z) + (Math.sin(x * 0.07 + 2) * Math.cos(z * 0.06) * 0.55 + Math.sin(x * 0.19 + z * 0.13) * 0.16);
  for (const [c, r] of rooms) y = lerp(climb(c.z), y, smooth(r * 0.55, r + 5, Math.hypot(x - c.x, z - c.z)));
  const n = fbm(x * 0.045 + 8, z * 0.045 + 2), tall = 6.2 + n * 6.5; // two broken steps instead of one smooth ramp, so the cliffs read as rock
  return y + tall * (0.58 * smooth(0.6, 4.6, d) + 0.42 * smooth(6.5, 12.5, d + (n - 0.5) * 5)) + smooth(9, 40, d) * (n - 0.35) * 7 - smooth(112, 190, Math.hypot(x, z)) * 7;
}
const C = { turf: [126, 150, 74], deep: [62, 104, 72], gold: [214, 164, 68], rust: [198, 108, 58], heath: [150, 82, 142], rock: [118, 122, 142], rock2: [150, 142, 142], pave: [150, 152, 164], pave2: [112, 116, 138], path: [204, 172, 132], path2: [166, 130, 102], needle: [112, 82, 60] };
const goldAt = (x, z) => clamp(Math.max(smooth(0.48, 0.64, fbm(x * 0.05 + 2, z * 0.06 + 40)), (1 - smooth(9, 18, dist2d(x, z, L.hollow.x, L.hollow.z))) * 0.85));
const heathAt = (x, z) => clamp(Math.max(smooth(0.53, 0.63, fbm(x * 0.06 + 61, z * 0.07 + 13)), (1 - smooth(12, 21, dist2d(x, z, L.starfield.x, L.starfield.z))) * 0.7));
function paint(x, z, c) {
  if (x * x + z * z > 17700) { c[0] = 70; c[1] = 98; c[2] = 82; return 0; }
  const n = fbm(x * 0.05, z * 0.05 + 7), m = fbm(x * 0.3 + 5, z * 0.3), d = cliff(x, z);
  c[0] = C.turf[0]; c[1] = C.turf[1]; c[2] = C.turf[2]; mix(c, C.deep, smooth(0.5, 0.28, n)); mix(c, m > 0.52 ? C.rust : C.gold, goldAt(x, z) * 0.7); mix(c, C.heath, heathAt(x, z) * (noise(x * 1.7, z * 1.7) > 0.4 ? 0.7 : 0.3));
  mix(c, C.needle, smooth(4, 9, d) * 0.35); mix(c, m > 0.5 ? C.rock2 : C.rock, smooth(0.4, 2.4, d) * (1 - smooth(4, 8, d)) * 0.85);
  let hard = 0; for (const [q, r] of [[L.court, 17], [L.arena, 18], [L.west, 7.5], [L.east, 7.5], [L.stair, 5], [L.door, 6]]) { const e = dist2d(x, z, q.x, q.z) + (m - 0.5) * 5; hard = Math.max(hard, 1 - smooth(r - 1.5, r + 1.5, e)); }
  if (hard > 0) { // old paving, laid in rings around the arena and in slabs elsewhere
    const a = dist2d(x, z, L.arena.x, L.arena.z), t = [C.pave[0], C.pave[1], C.pave[2]]; mix(t, C.pave2, noise(Math.floor(x / 2.2) * 3.1, Math.floor(z / 2.2) * 2.7) * 0.8);
    const e = a < 19 ? Math.abs(((a * 0.34) % 1) - 0.5) : Math.max(Math.abs(((x * 0.4546) % 1 + 1) % 1 - 0.5), Math.abs(((z * 0.4546) % 1 + 1) % 1 - 0.5)); mix(t, C.deep, smooth(0.4, 0.5, e) * 0.6); mix(t, C.turf, smooth(0.55, 0.72, m) * 0.6); mix(c, t, hard * 0.92);
  }
  let p = 1 - smooth(PATH_HALF - 0.7, PATH_HALF + 1, pathDist(x, z) + (m - 0.5) * 1.3); p = Math.max(p, (1 - smooth(5, 8, dist2d(x, z, L.fire.x, L.fire.z) + (m - 0.5) * 4)) * 0.85) * (1 - hard * 0.85) * (1 - smooth(0, 2, d));
  const q = [C.path[0], C.path[1], C.path[2]]; mix(q, C.path2, smooth(0.35, 0.75, fbm(x * 0.5, z * 0.5 + 30)) * 0.8); mix(c, q, p); return Math.max(p, hard * 0.9);
}
const flora = {
  grass(x, z, k, s, o) {
    const d = cliff(x, z); if (d > 1.8 && d < 5.4) return false; if (d > 14 && k > 0.5) return false;
    const clump = noise(x * 0.5, z * 0.5); if (clump < 0.26 && k > 0.3) return false; const gold = goldAt(x, z), he = heathAt(x, z);
    o.h = (0.22 + clump * 0.42) * (0.8 + k * 0.4) * (1 - s[3] * 0.7) + gold * 0.3;
    if (gold > 0.2 && k < gold * 0.9) { const v = noise(x * 0.2, z * 0.2); o.c[0] = 218; o.c[1] = 140 + v * 58; o.c[2] = 70; } else if (he > 0.3 && k < he * 0.5) { o.c[0] = 150; o.c[1] = 88; o.c[2] = 140; o.h *= 0.8; } else { const v = noise(x * 0.9 + 7, z * 0.9); if (v > 0.62) { o.c[0] *= 1.18; o.c[1] *= 1.08; } else if (v < 0.36) { o.c[0] *= 0.76; o.c[1] *= 0.92; o.c[2] *= 1.2; } }
    return true;
  },
  flowers({ put, patch, r, dens }) {
    for (let i = 0; i < (QUALITY ? 22000 : 8000); i++) {
      const x = (r() * 2 - 1) * 104, z = (r() * 2 - 1) * 104, d = cliff(x, z); if (d > 1.4 && d < 5.6 || d > 13) continue; const he = heathAt(x, z);
      if (he > 0.45 && r() < 0.62) put('heather', x, z, 0.95 + r() * 0.6); else if (d > 5 && r() < 0.35) put('fern', x, z, 0.8 + r() * 0.7); else if (goldAt(x, z) > 0.55 && r() < 0.2) put('goldrod', x, z, 0.8 + r() * 0.4); else if (r() < 0.045) put('bell', x, z, 0.85 + r() * 0.4);
    }
    patch('heather', 9, 60, 4, 60); patch('bell', -8, 56, 3, 40); patch('heather', -12, 72, 4, 60); patch('goldrod', 5, 77, 3, 40); patch('bell', 6, 73, 2.5, 34); patch('lavender', 13, 68, 3.4, 60); patch('lavender', -22, 56, 3.4, 50); patch('lavender', 24, 56, 3.4, 50);
    for (let i = 0; i < 26; i++) { const s = SEG[r() * SEG.length | 0], t = r(), x = s[0] + s[2] * t + (r() - 0.5) * 11, z = s[1] + s[3] * t + (r() - 0.5) * 11; if (cliff(x, z) < 0) patch(['heather', 'bell', 'lavender', 'fern'][i & 3], x, z, 2 + r() * 1.6, 34); }
  },
};
function trees() {
  const r = mulberry(909), list = [], firs = ['#2f6b52', '#39795a', '#2a5f58', '#44805a'], golds = ['#eab42c', '#f0c23a', '#e39a28', '#d8b03a'], reds = ['#e2603c', '#d84a4a'], nf = ['#1f4fb8', '#2a5fd0', '#2446a8', '#1d6ab8'], nb = ['#b04ae8', '#8a4cf0', '#d05cd0', '#5a7cf0'], pick = a => a[r() * a.length | 0];
  const put = (x, z, kind, s, o = {}) => { const fir = kind[0] === 'p'; list.push({ x, z, kind, s, ry: r() * 6.283, day: o.day || pick(fir ? firs : r() < 0.18 ? reds : golds), night: pick(fir ? nf : nb), far: o.far }); };
  const spots = [...L.stones, ...L.seals, ...L.lenses, ...L.waves, ...L.chests, ...L.tablets, L.orsel, L.pip, L.lamp, L.fire, L.tent, { x: 9, z: 58 }], near = (x, z, m) => list.some(t => dist2d(x, z, t.x, t.z) < m) || spots.some(s => dist2d(x, z, s.x, s.z) < 4.2);
  for (let i = 0, n = 0; i < 2600 && n < 42; i++) { const x = (r() * 2 - 1) * 96, z = (r() * 2 - 1) * 96, d = cliff(x, z); if (d < -4.5 && d > -9 || d > 0.6 || pathDist(x, z) < 3.6 || near(x, z, 5) || dist2d(x, z, 0, -80) < 21 || dist2d(x, z, 0, -34) < 17 || dist2d(x, z, L.choir.x, L.choir.z) < 11 || dist2d(x, z, L.starfield.x, L.starfield.z) < 15) continue; put(x, z, 'birch', 0.8 + r() * 0.4); n++; }
  for (let i = 0, n = 0; i < 3000 && n < 88; i++) { const x = (r() * 2 - 1) * 108, z = (r() * 2 - 1) * 108, d = cliff(x, z); if (d < 5.2 || d > 26 || near(x, z, 5.2)) continue; put(x, z, r() < 0.1 ? 'birch' : 'pine', 0.75 + r() * 0.6, { far: true }); n++; }
  for (let i = 0; i < 80; i++) { const a = i / 80 * 6.283 + r() * 0.07, d = 118 + r() * 60; put(Math.cos(a) * d, Math.sin(a) * d, 'pinefar', 1 + r() * 0.9, { far: true }); }
  for (let i = 0, n = 0; i < 400 && n < 16; i++) { const x = (r() * 2 - 1) * 90, z = (r() * 2 - 1) * 90; if (cliff(x, z) > -1 || pathDist(x, z) < 3.4 || near(x, z, 4) || dist2d(x, z, 0, -80) < 20 || dist2d(x, z, 0, -34) < 16) continue; put(x, z, 'bush', 0.7 + r() * 0.5); n++; }
  return list;
}

const S = '#a4a9ba', SD = '#747b96', MO = '#7f8f4a', BR = '#d9a441';
function props({ kit, r, colliders, ground, glow, shade }) {
  const solid = (x, z, R) => colliders.push({ x, z, r: R }), kz = z => kit(z > 40 ? 'low' : z > -20 ? 'mid' : z > -62 ? 'ruins' : 'top');
  const column = (x, z, h, tilt = 0) => { const k = kz(z); k.push(x, ground(x, z), z, x * 3.1, tilt, tilt * 0.6); k.box(1.6, 0.4, 1.6, SD, { y: 0.1 }).cyl(0.5, 0.6, h, S, { y: h / 2 + 0.2, vary: 0.12 }, 8); for (let i = 1.2; i < h; i += 1.5) k.cyl(0.6, 0.6, 0.12, SD, { y: i + 0.2 }, 8); k.box(1.4, 0.35, 1.4, S, { y: h + 0.3 }).ball(0.5, MO, { x: 0.3, y: h + 0.4, sy: 0.35 }).pop(); solid(x, z, 0.85); shade(x, z, 2, 0.5); };
  let k = kit('low'); moonGate(k, L.gate.x, L.gate.z, 0, colliders); campfire(k, L.fire.x, L.fire.z, colliders);
  // Orsel's star tent, telescope and tea things
  let { x, z } = L.tent, y = ground(x, z); k.push(x, y, z, 0.7); for (let i = 0; i < 10; i++) { const a = i * 0.6283; if (i === 2) continue; k.push(0, 0, 0, a); k.add(new THREE.CylinderGeometry(0.1, 2.75, 3.7, 10, 1, true, -0.315, 0.63), i & 1 ? '#3b4d9a' : '#e9dcc0', { y: 1.85, vary: 0 }); k.pop(); }
  k.cyl(0.07, 0.07, 1.2, M.dark, { y: 4 }, 5).ball(0.2, BR, { y: 4.65, glow: 0.6 }).cyl(2.4, 2.4, 0.08, '#7a4a68', { y: 0.12 }, 12).box(1, 0.4, 1.6, '#c8553d', { x: -0.8, y: 0.3, z: -0.4 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, h = 0.8 + (i % 4) * 0.55, R = 2.8 * (1 - h / 3.75) + 0.08; k.box(0.18, 0.18, 0.05, '#ffe27a', { x: Math.sin(a) * R, z: Math.cos(a) * R, y: h, ry: a, rz: 0.785, glow: 0.8, vary: 0 }); } k.pop(); solid(x, z, 2.5); shade(x, z, 4.4, 0.5); glow(x + 2, z + 1, 4, '#ff9a5c');
  x = 9; z = 58; y = ground(x, z); k.push(x, y, z, -0.6); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.cyl(0.06, 0.08, 1.9, M.dark, { x: Math.cos(a) * 0.45, z: Math.sin(a) * 0.45, y: 0.85, rz: Math.cos(a) * 0.45, rx: -Math.sin(a) * 0.45 }, 5); } k.push(0, 1.9, 0, 0, -0.75); k.cyl(0.24, 0.3, 2.3, BR, { rx: 1.571 }, 10).cyl(0.36, 0.36, 0.3, '#8a6420', { rx: 1.571, z: 1.15 }, 10).cyl(0.13, 0.13, 0.5, M.dark, { rx: 1.571, z: -1.3 }, 8).cyl(0.29, 0.29, 0.06, '#9fe8ff', { rx: 1.571, z: 1.31, glow: 0.7 }, 10); k.pop(); k.pop(); solid(x, z, 0.9);
  for (const [a, b, s] of [[12, 64, 0.8], [12.8, 65.4, 0.6], [-12, 70, 0.7]]) k.box(s, s, s, M.wood, { x: a, y: ground(a, b) + s / 2, z: b, ry: a }); k.cyl(0.34, 0.34, 0.5, '#c8553d', { x: 12, y: ground(12, 64) + 1.05, z: 64 }, 8);
  // brazier for the star lamp; the flame is a story piece
  ({ x, z } = L.lamp); y = ground(x, z); k.push(x, y, z); k.cyl(1.1, 1.3, 0.3, SD, { y: 0.1 }, 10).cyl(0.3, 0.42, 1.3, S, { y: 0.8 }, 8).cyl(0.75, 0.4, 0.4, BR, { y: 1.55 }, 10); for (let i = 0; i < 4; i++) k.box(0.08, 1.4, 0.08, BR, { x: Math.cos(i * 1.571) * 0.68, z: Math.sin(i * 1.571) * 0.68, y: 2.3 }); k.add(new THREE.ConeGeometry(0.95, 0.6, 8), '#3b4d9a', { y: 3.25 }).ball(0.13, BR, { y: 3.62 }).pop(); solid(x, z, 1.1); shade(x, z, 2.4, 0.5);
  // prayer flags over the lanes
  const flags = (x0, z0, x1, z1) => { const K = kz(z0), a = ground(x0, z0), b = ground(x1, z1), n = 11; for (const [X, Z, Y] of [[x0, z0, a], [x1, z1, b]]) { K.cyl(0.08, 0.11, 4.6, M.dark, { x: X, y: Y + 2.1, z: Z }, 6).ball(0.14, BR, { x: X, y: Y + 4.45, z: Z }); solid(X, Z, 0.35); } for (let i = 1; i < n; i++) { const t = i / n, Y = lerp(a, b, t) + 4.3 - Math.sin(t * 3.14) * 0.9; K.box(0.44, 0.56, 0.03, ['#e0574f', '#f3b13a', '#3f9a8a', '#5b7be8', '#fff1d6'][i % 5], { x: lerp(x0, x1, t), y: Y - 0.3, z: lerp(z0, z1, t), ry: -Math.atan2(z1 - z0, x1 - x0), rx: 0.12, vary: 0.05 }).box(Math.hypot(x1 - x0, z1 - z0) / n, 0.03, 0.03, M.dark, { x: lerp(x0, x1, t), y: Y, z: lerp(z0, z1, t), ry: -Math.atan2(z1 - z0, x1 - x0) }); } };
  flags(-6.5, 79, 6.5, 78); flags(-27, 58, -25, 46); flags(27, 58, 25, 46); flags(-22, 17, -24, 6); flags(23, 17, 24, 6);
  // lamps on hooks beside the lanes
  for (const [X, Z] of [[3.6, 52], [-13, 57], [13, 57], [-37, 36], [37, 36], [-40, 12.5], [40, 12.5], [3.4, 24], [-3.6, -16], [3.6, -16], [-70, 17], [71, 13]]) { const K = kz(Z), Y = ground(X, Z); K.push(X, Y, Z, X); K.cyl(0.07, 0.1, 2.5, M.dark, { y: 1.2 }, 6).box(0.75, 0.08, 0.08, M.dark, { x: 0.3, y: 2.35 }).box(0.26, 0.34, 0.26, '#bfe6ff', { x: 0.6, y: 2.02, glow: 1, vary: 0 }).add(new THREE.ConeGeometry(0.26, 0.2, 4), M.dark, { x: 0.6, y: 2.28, ry: 0.785 }); K.pop(); solid(X, Z, 0.3); glow(X, Z, 4.4, '#5a9cff'); }
  // the hollow: old stumps, honey mushrooms; the starfield: craters with crystals
  for (const [X, Z, s] of [[-60, 32, 1.2], [-47, 20, 1], [-58, 16, 1.4]]) { k = kit('mid'); y = ground(X, Z); k.push(X, y, Z, X, 0, 0, s); k.cyl(0.75, 1.05, 0.9, '#7a5a44', { y: 0.35, vary: 0.14 }, 9).cyl(0.7, 0.7, 0.06, '#d9b98a', { y: 0.82 }, 9); for (let i = 0; i < 5; i++) k.cyl(0.05, 0.07, 0.3, '#f1e3cf', { x: Math.cos(i * 1.2) * 1.05, z: Math.sin(i * 1.2) * 1.05, y: 0.2 }, 5).add(new THREE.SphereGeometry(0.16, 7, 4, 0, 6.283, 0, 1.6), '#ffb03a', { x: Math.cos(i * 1.2) * 1.05, z: Math.sin(i * 1.2) * 1.05, y: 0.32, glow: 0.7 }); k.pop(); solid(X, Z, 1.1 * s); shade(X, Z, 2.6, 0.5); }
  for (const [X, Z, s] of [[62, 34, 1.3], [44, 34, 0.9], [66, 16, 1], [46, 12, 1.2]]) { k = kit('mid'); y = ground(X, Z); k.push(X, y, Z, X); for (let i = 0; i < 9; i++) { const a = i * 0.698; k.ball(0.55 * s, SD, { x: Math.cos(a) * 1.7 * s, z: Math.sin(a) * 1.7 * s, y: 0.05, sy: 0.6, vary: 0.2 }, 0); } for (let i = 0; i < 6; i++) k.add(new THREE.ConeGeometry(0.2 * s, (1.1 + (i % 3) * 0.55) * s, 5), i & 1 ? '#8fe0ff' : '#c9a8ff', { x: Math.cos(i * 1.05) * 0.45 * s, z: Math.sin(i * 1.05) * 0.45 * s, y: 0.4 * s, rx: Math.sin(i * 1.05) * 0.4, rz: -Math.cos(i * 1.05) * 0.4, glow: 0.8, vary: 0.05 }); k.pop(); solid(X, Z, 1.9 * s); glow(X, Z, 5, '#7a7cff'); }
  // the singing door: a wall across the pass. The two leaves and the four stones are story pieces
  k = kit('mid'); ({ x, z } = L.door); y = ground(x, z); k.push(x, y - 0.2, z); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (!(i > 2 && j === 3)) k.box(1.72, 1.35, 1.7 - i * 0.1, ['#a4a9ba', '#989db0', '#8d93aa', '#a09fae'][(i * 3 + j * 5) % 4], { x: s * (3.4 + j * 1.75 + (i & 1) * 0.5), y: 0.6 + i * 1.36, vary: 0.13 }); k.box(1.3, 7.2, 2, S, { x: s * 2.75, y: 3.5, vary: 0.1 }).box(1.7, 0.5, 2.3, SD, { x: s * 2.75, y: 7.2 }).ball(0.8, MO, { x: s * 5, y: 7.2, sy: 0.4 }); for (let i = 0; i < 4; i++) k.box(0.4, 0.4, 0.08, '#9fe8ff', { x: s * 2.75, y: 1.5 + i * 1.4, z: 1.03, rz: 0.785, glow: 0.45, vary: 0 }); }
  for (let i = 0; i < 7; i++) { const a = 0.22 + i / 6 * 2.7; k.box(1.35, 1.1, 1.9, i & 1 ? S : SD, { x: Math.cos(a) * 2.7, y: 7.0 + Math.sin(a) * 1.9, rz: a + 1.571, vary: 0.12 }); } k.add(new THREE.CircleGeometry(0.8, 16), '#fff1b0', { y: 8.9, z: 1.05, glow: 1, vary: 0 }).pop(); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (i) solid(x + s * (1.7 + i * 1.35), z, 1.15);
  for (const q of L.stones) { y = ground(q.x, q.z); k.cyl(1, 1.2, 0.35, SD, { x: q.x, y: y + 0.08, z: q.z }, 9); solid(q.x, q.z, 0.8); shade(q.x, q.z, 2.2, 0.5); }
  // ruins
  for (const [X, Z, h, t] of [[-15, -24, 5.2, 0], [15, -24, 5.2, 0], [-18, -34, 3, 0.05], [18, -34, 5.2, 0], [-15, -45, 5.2, 0], [15, -45, 1.8, 0.08], [-9, -18, 2.2, 0.06], [9, -18, 5.2, 0], [-7, -52, 4.6, 0], [7, -52, 4.6, 0], [-50, -36, 4, 0], [-38, -38, 1.6, 0.1], [50, -36, 1.9, 0.08], [38, -37, 4.4, 0], [-28, -64, 2.6, 0.06]]) column(X, Z, h, t);
  k = kit('ruins'); for (const [X, Z, w, ry] of [[-15.6, -39.5, 11, 1.571], [16.5, -29, 11, 1.27], [0, -52, 14.5, 0]]) k.box(w, 0.7, 1.1, S, { x: X, y: ground(X, Z) + (w > 14 ? 5.35 : 5.95), z: Z, ry, vary: 0.1 }); for (const [X, Z, a] of [[-6, -27, 0.4], [12, -40, 1.9], [-41, -47, 2.6], [40, -48, 0.8]]) { y = ground(X, Z); k.cyl(0.5, 0.52, 2.6, S, { x: X, y: y + 0.4, z: Z, rx: 1.52, ry: a, vary: 0.12 }, 8).ball(0.5, MO, { x: X, y: y + 0.8, z: Z, sy: 0.3 }); solid(X, Z, 1); }
  // two stone moths guard the stair
  for (const s of [-1, 1]) { const X = s * 6.4, Z = -60.5; k = kit('ruins'); y = ground(X, Z); k.push(X, y, Z, s * -0.25); k.box(2, 1.4, 2, SD, { y: 0.6 }).ball(0.62, S, { y: 2.1, sy: 1.5 }).ball(0.44, S, { y: 3.2 }); for (const w of [-1, 1]) { k.add(new THREE.SphereGeometry(1, 9, 7), S, { x: w * 0.95, y: 2.9, z: -0.25, sx: 0.85, sy: 1.2, sz: 0.14, rz: -w * 0.5 }).add(new THREE.SphereGeometry(1, 9, 7), SD, { x: w * 0.72, y: 1.8, z: -0.25, sx: 0.55, sy: 0.75, sz: 0.12, rz: w * 0.3 }).ball(0.24, '#9fe8ff', { x: w * 1.05, y: 3.05, z: -0.08, sz: 0.3, glow: 0.9 }).cyl(0.03, 0.05, 0.8, S, { x: w * 0.22, y: 3.85, rz: -w * 0.5 }, 5).ball(0.09, '#ffe27a', { x: w * 0.17, y: 3.25, z: 0.38, glow: 1.2 }, 0); } k.pop(); solid(X, Z, 1.3); shade(X, Z, 3, 0.5); }
  for (let i = 0; i < 10; i++) { const Z = -56.5 - i * 1.05; k = kit('top'); k.box(6.4, 0.22, 0.7, i & 1 ? S : SD, { y: ground(0, Z) + 0.06, z: Z, vary: 0.12 }); }
  // the observatory: broken dome ribs, a paved star floor and the great armillary
  k = kit('top'); const A = L.arena; for (let i = 0; i < 9; i++) { const a = 1.571 + (i + 0.5) / 9 * 6.283, X = A.x + Math.cos(a) * 18.4, Z = A.z + Math.sin(a) * 18.4, n = [15, 9, 13, 6, 15, 11, 7, 14, 10][i]; if (Math.abs(X) < 4 && Z > A.z) continue; y = ground(X, Z); k.box(2, 1.2, 2, SD, { x: X, y: y + 0.4, z: Z, ry: -a }); solid(X, Z, 1.3); shade(X, Z, 2.6, 0.5); for (let j = 0; j < n; j++) { const t = j / 18 * 1.571, R = 18.4 * Math.cos(t), Y = 14.5 * Math.sin(t); k.box(1.7, 0.75 - j * 0.02, 0.9 - j * 0.025, j % 3 ? S : BR, { x: A.x + Math.cos(a) * R, y: y + 1 + Y, z: A.z + Math.sin(a) * R, ry: -a, rz: 1.571 + t * 0.92, vary: 0.1 }); } }
  for (const [rad, n, w] of [[4, 18, 0.22], [9.5, 40, 0.24], [15, 60, 0.26]]) for (let i = 0; i < n; i++) if (i % 5) { const a = i / n * 6.283, X = A.x + Math.cos(a) * rad, Z = A.z + Math.sin(a) * rad; k.box(rad * 6.283 / n * 0.84, 0.1, w, '#b9a6ff', { x: X, y: ground(X, Z) + 0.02, z: Z, ry: -a + 1.571, ring: 0.9, glow: 0.1, vary: 0 }); } for (let i = 0; i < 8; i++) { const a = i * 0.7854; for (let j = 0; j < 3; j++) k.box(1.3, 0.1, 0.14, '#b9a6ff', { x: A.x + Math.cos(a) * (5.6 + j * 1.6), y: ground(A.x + Math.cos(a) * (5.6 + j * 1.6), A.z + Math.sin(a) * (5.6 + j * 1.6)) + 0.02, z: A.z + Math.sin(a) * (5.6 + j * 1.6), ry: -a, ring: 0.8, glow: 0.08, vary: 0 }); }
  y = ground(0, -100.5); k.push(0, y, -100.5); k.box(5, 1.6, 3, SD, { y: 0.6 }).box(3.4, 1, 2.2, S, { y: 1.8 }).push(0, 7.2, 0, 0.35, 0.3, 0.25); for (const [R, q, a, b] of [[4.6, 0.2, 0, 0], [4.1, 0.16, 1.1, 0.4], [3.6, 0.14, 0.5, 1.3]]) k.add(new THREE.TorusGeometry(R, q, 5, 34), BR, { rx: a, ry: b, vary: 0 }); k.ball(1.05, '#fff1b0', { glow: 0.9, ring: 0.6, vary: 0 }, 2).ball(0.32, '#8fe8ff', { x: 4.1, glow: 1 }).ball(0.25, '#ff9ad0', { x: -2.4, y: 2.6, glow: 1 }).cyl(0.08, 0.08, 9.6, '#8a6420', { rz: 0.4 }, 6); k.pop(); k.pop(); glow(0, -92, 7, '#8a7cff'); solid(0, -100, 3);
  for (const q of L.lenses) { y = ground(q.x, q.z); k.push(q.x, y, q.z); k.cyl(0.85, 1.05, 0.35, SD, { y: 0.1 }, 9).cyl(0.18, 0.26, 1.5, BR, { y: 0.95 }, 7).pop(); solid(q.x, q.z, 0.6); }
  // loose rock at the foot of the cliffs
  for (let i = 0, n = 0; i < 700 && n < 64; i++) { const X = (r() * 2 - 1) * 98, Z = (r() * 2 - 1) * 98, d = cliff(X, Z); if (d > 1.5 || d < -2.6 || pathDist(X, Z) < 2.8 || colliders.some(c => dist2d(X, Z, c.x, c.z) < c.r + 1.4)) continue; const s = 0.4 + r() * r() * 1.5; k = kz(Z); k.ball(s, r() < 0.5 ? '#8c93ac' : '#9a98a6', { x: X, y: ground(X, Z) + s * 0.15, z: Z, sy: 0.75, sx: 1.2, ry: i, vary: 0.18 }).ball(s * 0.55, SD, { x: X + s, y: ground(X + s, Z) + 0.05, z: Z + s * 0.4, sy: 0.7 }); if (s > 0.7) k.ball(s * 0.7, MO, { x: X, y: ground(X, Z) + s * 0.62, z: Z, sy: 0.3, sx: 1.15 }); if (s > 0.5) colliders.push({ x: X, z: Z, r: s, soft: true }); n++; }
}
function map(g, dot, X, treeList) {
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const d = cliff(i - 128, j - 128); if (d > 1.2) { g.fillStyle = d < 4.6 ? 'rgba(66,66,92,.85)' : 'rgba(44,74,70,.62)'; g.fillRect(i * 2, j * 2, 2, 2); } }
  for (const t of treeList) { const r = t.kind === 'bush' ? 0.9 : t.kind === 'birch' ? 2 * t.s : 1.7 * t.s; dot(t.x, t.z, r, t.day); }
  dot(L.tent.x, L.tent.z, 2.6, '#3b4d9a', '#e9dcc0'); dot(L.gate.x, L.gate.z, 2.4, '#8f93a0', '#bfefff'); g.fillStyle = '#d5d9ea'; g.fillRect(X(-9), X(-8.3), 36, 4); for (let i = 0; i < 9; i++) { const a = 1.571 + (i + 0.5) / 9 * 6.283; dot(Math.cos(a) * 18.4, -80 + Math.sin(a) * 18.4, 1, '#747b96', '#dfe6f4'); }
}
defineRegion({
  id: 'heights', name: 'Silverpine Heights', R: 101, layout: L, paths: PATHS, shape, paint, flora, trees, props, map, walk: (x, z) => cliff(x, z) < 1.3, cliff,
  ground: { rim: [108, 134], rimA: [.05, .13, .10], rimB: [.16, .26, .13], night: [.16, .28, .60], rock: 1, snow: [17.5, 24] },
  sky: { zen: ['#0d5cd2', '#4a5cb4', '#0d1244'], mid: ['#4a98ee', '#e08ab4', '#1c2a68'], haze: ['#b6d8f4', '#ffc09a', '#34508e'], fog: ['#8cb8d4', '#eeb0a2', '#25356c'], fogNear: 40, fogFar: 300, aurora: 1, peaks: 1, tall: 1.35 },
  wild: { blocked: [L.tent, L.lamp, L.fire, { ...L.arena, r: 19 }, { ...L.court, r: 16 }], bunnies: [[5, 74], [-14, 66], [-62, 22], [58, 14], [10, 14], [-86, -4]], deer: [[-58, 34], [-44, 32], [62, 28], [84, -8]], flies: [0xffc23a, 0xff8a5a, 0xffe27a, 0xfff1d6, 0xb58cff] },
});
