// The North Pole village: snow ground with real footprints, ice, houses, the tree, and the scenery of every task.
import * as THREE from 'three';
import { L, WORLD_R, SLIDE, slideLen, slideDist, heightAt, pathDist, QUALITY, U, mulberry, smooth, clamp, lerp, dist2d } from './shared.js';
import { Kit, propMat, lampAt, fbm, noise, HASH, GL, detailTexture, smat } from './kit.js';

const C = h => new THREE.Color(h), SNOW = '#eef4ff', WOOD = '#7a4a2e', DARK = '#4a2c20', GOLD = '#ffc94a', RED = '#c9242f', WARM = '#ffb350', BULBS = ['#ff4f42', '#ffd04a', '#4fe08a', '#57b4ff', '#ff86d2'];

export function createHub(scene, renderer) {
  const root = new THREE.Group(); scene.add(root);
  const lamps = [], colliders = [], K = new Kit(), rnd = mulberry(31);
  const lamp = (v, color, i, r) => lamps.push({ x: v.x, y: v.y, z: v.z, c: C(color), i, r });
  const col = (x, z, r, h = 99) => colliders.push({ x, z, r, h });

  // ---------- pieces ----------
  const snowSlab = (w, h, d, o) => K.add(new THREE.CapsuleGeometry(h / 2, 1, 3, 8).rotateZ(Math.PI / 2).scale(w / (1 + h), 1, d / h), SNOW, o);
  function windowAt(x, y, z, ry, w = 0.8, h = 0.95, lit = 1.55) { // glowing pane, frame, sill with snow
    K.push(x, y, z, ry); K.box(w, h, 0.06, WARM, { glow: lit }); K.box(w + 0.18, 0.1, 0.14, WOOD, { y: h / 2 + 0.03 }); K.box(w + 0.24, 0.12, 0.24, WOOD, { y: -h / 2 - 0.04, z: 0.04 }); K.box(w + 0.2, 0.09, 0.24, SNOW, { y: -h / 2 + 0.05, z: 0.07 });
    for (const s of [-1, 1]) K.box(0.1, h, 0.14, WOOD, { x: s * (w / 2 + 0.03) }); K.box(0.05, h, 0.1, WOOD); K.box(w, 0.05, 0.1, WOOD); lamp(K.world(0, 0, 0.7), '#ff9a3c', 0.8, 5.5); K.pop();
  }
  function bulbs(a, b, n, sag = 0.35, size = 0.075) { // a string of coloured lights
    for (let i = 0; i <= n; i++) { const t = i / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]; K.ball(size, BULBS[i % 5], { x: p[0], y: p[1] - 0.08, z: p[2], glow: 2.6, tw: 0.1 + (i % 7) * 0.13 }, 6); }
    K.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], 0.015, '#22302a', {}, 8, 3);
  }
  function house(x, z, ry, o = {}) {
    const w = o.w || 5.6, d = o.d || 5, h = o.h || 2.7, rh = o.rh || 2.7, y = heightAt(x, z) - 0.1, wall = o.wall || '#a7552f', roof = o.roof || '#5b2f34';
    K.push(x, y, z, ry); K.box(w + 0.3, 0.5, d + 0.3, '#6d6f86', { y: 0.2 }); K.box(w, h, d, wall, { y: h / 2 + 0.3, shade: 0.35 });
    for (let i = 1; i < 6; i++) K.box(w + 0.05, 0.05, d + 0.05, DARK, { y: 0.3 + i * h / 6 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.28, h, 0.28, DARK, { x: sx * w / 2, y: h / 2 + 0.3, z: sz * d / 2 });
    K.prism(w, rh, d - 0.1, wall, { y: h + 0.3 }); const sl = Math.hypot(w / 2 + 0.7, rh), an = Math.atan2(rh, w / 2);
    for (const s of [-1, 1]) { K.push(s * (w / 4 + 0.18), h + 0.3 + rh / 2 - 0.12, 0, 0, 1, 0, -s * an); K.box(sl, 0.16, d + 1.1, roof, {}); snowSlab(sl * 1.02, 0.52, d + 1.3, { y: 0.27 }); K.pop(); }
    K.add(new THREE.CapsuleGeometry(0.32, d + 0.9, 3, 9).rotateX(Math.PI / 2), SNOW, { y: h + 0.3 + rh + 0.12 });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) K.cone(0.06, 0.22 + rnd() * 0.35, '#cfe6ff', { x: s * (w / 2 + 0.62), y: h - 0.42, z: (i / 8 - 0.5) * (d + 0.9), rx: Math.PI }, 5); // icicles
    // front (+z): door, wreath, windows, lights on the gable
    const f = d / 2 + 0.02; K.box(1.25, 1.95, 0.14, DARK, { y: 1.25, z: f }); K.box(1.02, 1.8, 0.18, o.door || '#2f7a58', { y: 1.2, z: f + 0.02 }); K.ball(0.06, GOLD, { x: 0.34, y: 1.15, z: f + 0.16, glow: 0.3 }, 6); K.tor(0.24, 0.085, '#2d7a45', { y: 1.62, z: f + 0.16 }, 6, 14); K.ball(0.07, RED, { y: 1.4, z: f + 0.24, glow: 0.4 }, 6); snowSlab(1.7, 0.3, 0.8, { y: 2.42, z: f + 0.26 });
    windowAt(-w * 0.31, 1.7, f, 0); windowAt(w * 0.31, 1.7, f, 0); windowAt(0, h + 0.95, f, 0, 0.7, 0.7, 1.7); for (const s of [-1, 1]) windowAt(s * (w / 2 + 0.03), 1.75, 0.2, s * Math.PI / 2, 0.9);
    const e = d / 2 + 0.6; bulbs([-w / 2 - 0.55, h - 0.32, e], [0, h + rh + 0.1, e], 8, 0.12); bulbs([w / 2 + 0.55, h - 0.32, e], [0, h + rh + 0.1, e], 8, 0.12);
    const cy = h + rh * 0.72; K.box(0.72, 1.7, 0.72, '#8d5146', { x: w * 0.26, y: cy + 0.4, z: -d * 0.2 }); K.box(0.9, 0.18, 0.9, '#6b3b36', { x: w * 0.26, y: cy + 1.25, z: -d * 0.2 }); snowSlab(0.98, 0.26, 0.98, { x: w * 0.26, y: cy + 1.42, z: -d * 0.2 });
    smokes.push(K.world(w * 0.26, cy + 1.6, -d * 0.2)); K.pop(); const n = d > 6 ? 2 : 1, c0 = Math.cos(ry), s0 = Math.sin(ry); void n; col(x, z, Math.max(w, d) * 0.56); for (const s of [-1, 1]) col(x + c0 * s * w * 0.3, z - s0 * s * w * 0.3, d * 0.5);
  }
  const smokes = [];
  function lampPost(x, z, wreath) { const y = heightAt(x, z); K.push(x, y, z); K.cyl(0.05, 0.08, 2.7, '#2b2f45', { y: 1.35 }, 7); K.cyl(0.16, 0.2, 0.3, '#2b2f45', { y: 0.12 }, 8); K.cyl(0.19, 0.13, 0.42, WARM, { y: 2.88, glow: 2.6 }, 6); K.cone(0.3, 0.26, '#2b2f45', { y: 3.2 }, 6); K.ball(0.24, SNOW, { y: 3.27, sy: 0.55 }, 8); if (wreath) { K.tor(0.2, 0.07, '#2d7a45', { y: 2.2, z: 0.1 }, 5, 12); K.ball(0.06, RED, { y: 2.02, z: 0.18, glow: 0.5 }, 6); } lamp(K.world(0, 2.7, 0), '#ff9d42', 1.5, 9); K.pop(); col(x, z, 0.3); }
  function cane(x, z, ry, s = 1) { const y = heightAt(x, z), pts = [[0, 0, 0], [0, 1, 0], [0, 1.6, 0], [0.12, 1.95, 0], [0.42, 2.05, 0], [0.66, 1.85, 0], [0.68, 1.6, 0]], g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 30, 0.11, 8), k = K.c.length; K.push(x, y - 0.1, z, ry, s); const n0 = K.p.length / 3; K.add(g, '#fff6f2', { vary: 0, shade: 0 }); const r = C(RED), n = K.p.length / 3 - n0; for (let i = 0; i < n; i++) if ((Math.floor(i / (8 * 6)) >> 0) % 4 < 2) { K.c[k + i * 3] = r.r; K.c[k + i * 3 + 1] = r.g; K.c[k + i * 3 + 2] = r.b; } K.pop(); col(x, z, 0.25); }
  function snowman(x, z, ry, s = 1) { const y = heightAt(x, z); K.push(x, y, z, ry, s); K.ball(0.55, SNOW, { y: 0.42 }, 14); K.ball(0.4, SNOW, { y: 1.12 }, 14); K.ball(0.29, SNOW, { y: 1.66 }, 14); K.cone(0.05, 0.32, '#ff8a2c', { y: 1.66, z: 0.4, rx: Math.PI / 2 }, 7); for (const q of [-1, 1]) { K.ball(0.035, '#1c1620', { x: q * 0.1, y: 1.76, z: 0.255 }, 6); K.tube([[q * 0.35, 1.2, 0], [q * 0.6, 1.4, 0.05], [q * 0.85, 1.5, 0]], 0.025, DARK, {}, 5, 4); } for (let i = 0; i < 3; i++) K.ball(0.04, '#1c1620', { y: 1 + i * 0.15, z: 0.39 - Math.abs(i - 1) * 0.02 }, 6); K.tor(0.27, 0.07, ['#2f8fe0', RED, '#2f9a4e'][Math.floor(rnd() * 3)], { y: 1.42, rx: Math.PI / 2 }, 6, 16); K.cyl(0.2, 0.22, 0.3, '#23202e', { y: 2.02 }, 12); K.cyl(0.34, 0.34, 0.04, '#23202e', { y: 1.88 }, 14); K.cyl(0.21, 0.225, 0.08, RED, { y: 1.93 }, 12); K.pop(); col(x, z, 0.5 * s, 1.8); }
  const GIFT = [['#d8303a', GOLD], ['#2f9a5a', '#fff2d8'], ['#2f74d0', '#ffffff'], ['#8a4fd0', GOLD], ['#f0a52c', RED], ['#f06a9c', '#ffffff']];
  function gift(k, x, y, z, s, i, ry = 0, sy = 0.85) { const [a, b] = GIFT[i % 6]; k.push(x, y, z, ry, s); k.box(1, sy, 1, a, { y: sy / 2, shade: 0.3 }); k.box(1.08, 0.2, 1.08, a, { y: sy - 0.02 }); k.box(0.2, sy + 0.12, 1.1, b, { y: sy / 2 + 0.03 }); k.box(1.1, sy + 0.12, 0.2, b, { y: sy / 2 + 0.03 }); for (const q of [-1, 1]) k.tor(0.17, 0.055, b, { x: q * 0.17, y: sy + 0.2, rz: q * 0.5, ry: 0.4 }, 5, 12); k.ball(0.08, b, { y: sy + 0.12 }, 7); k.pop(); }

  // ---------- village ----------
  house(-15.5, -9, 0.95, { wall: '#a85a34', roof: '#5a2b35' }); house(-18.5, 2, 1.5, { wall: '#93462f', w: 5, d: 4.6, door: '#2f5f9a' }); house(-13.5, 12, 2.25, { wall: '#b1693c', door: '#a8323a' });
  house(9, -18, -0.35, { wall: '#9c4a31', w: 6.2, door: '#a8323a' }); house(-6.5, -21, 0.12, { wall: '#ad6238', h: 3.2 }); house(16.5, 13.5, -2.3, { wall: '#96502f', door: '#2f5f9a' });
  // workshop: big, two floors of light, a clock and the present chute
  { const x = L.workshop.x, z = L.workshop.z; K.push(x, -0.1, z, -Math.PI / 2); const w = 13, d = 8, h = 4.6, rh = 4.4, f = d / 2 + 0.02;
    K.box(w + 0.4, 0.6, d + 0.4, '#6d6f86', { y: 0.2 }); K.box(w, h, d, '#8f3230', { y: h / 2 + 0.3, shade: 0.4 }); for (let i = 1; i < 9; i++) K.box(w + 0.05, 0.05, d + 0.05, '#5f1f22', { y: 0.3 + i * h / 9 }); for (let i = 0; i < 5; i++) K.box(0.3, h, 0.2, DARK, { x: (i / 4 - 0.5) * w, y: h / 2 + 0.3, z: d / 2 });
    K.prism(w, rh, d - 0.1, '#8f3230', { y: h + 0.3 }); const sl = Math.hypot(w / 2 + 0.8, rh), an = Math.atan2(rh, w / 2); for (const s of [-1, 1]) { K.push(s * (w / 4 + 0.2), h + 0.3 + rh / 2 - 0.12, 0, 0, 1, 0, -s * an); K.box(sl, 0.2, d + 1.4, '#4a2530'); snowSlab(sl * 1.02, 0.68, d + 1.6, { y: 0.35 }); K.pop(); } K.add(new THREE.CapsuleGeometry(0.42, d + 1.1, 3, 9).rotateX(Math.PI / 2), SNOW, { y: h + 0.3 + rh + 0.15 });
    K.box(3.4, 3.1, 0.16, DARK, { y: 1.8, z: f }); K.box(3, 2.8, 0.2, '#ffb55c', { y: 1.7, z: f + 0.02, glow: 1.0 }); for (const s of [-1, 1]) { K.push(s * 1.85, 1.7, f + 0.55, s * 1.0); K.box(1.5, 2.8, 0.14, '#2f7a58'); K.box(1.2, 0.1, 0.18, GOLD, { y: 0.9 }); K.box(1.2, 0.1, 0.18, GOLD, { y: -0.9 }); K.pop(); }
    for (const X of [-5, -3.35, 3.35, 5]) windowAt(X, 1.95, f, 0, 1.05, 1.35); for (const X of [-3.6, 3.6]) windowAt(X, 4.0, f, 0, 1.0, 0.9);
    // star clock and chute
    K.cyl(0.85, 0.85, 0.16, GOLD, { y: 7.4, z: f + 0.04, rx: Math.PI / 2, glow: 0.35 }, 22); K.cyl(0.72, 0.72, 0.2, '#fff3d6', { y: 7.4, z: f + 0.05, rx: Math.PI / 2, glow: 0.9 }, 22); K.box(0.06, 0.5, 0.05, DARK, { y: 7.6, z: f + 0.18 }); K.box(0.34, 0.06, 0.05, DARK, { x: 0.15, y: 7.4, z: f + 0.18 });
    K.push(0, 5.1, f + 0.2, 0, 1, 0.3); K.box(1.9, 0.16, 2.2, '#d9a441', { y: -0.5 }); for (const s of [-1, 1]) K.box(0.14, 0.7, 2.2, '#b4522c', { x: s * 0.95, y: -0.2 }); K.box(2.1, 0.18, 2.3, '#b4522c', { y: 0.75 }); K.box(1.7, 1.1, 0.1, '#ffcf7a', { z: -0.9, y: 0.1, glow: 1.2 }); K.pop();
    bulbs([-w / 2 - 0.6, h - 0.5, d / 2 + 0.75], [0, h + rh + 0.2, d / 2 + 0.75], 15, 0.15, 0.1); bulbs([w / 2 + 0.6, h - 0.5, d / 2 + 0.75], [0, h + rh + 0.2, d / 2 + 0.75], 15, 0.15, 0.1);
    K.box(1, 2.6, 1, '#7c463e', { x: -4, y: 8, z: -1 }); snowSlab(1.3, 0.34, 1.3, { x: -4, y: 9.35, z: -1 }); smokes.push(K.world(-4, 9.5, -1)); lamp(K.world(0, 2, 6), '#ff9a40', 2.4, 13); lamp(K.world(0, 5.5, 5.5), '#ffb860', 1, 9); K.pop();
    for (let i = -2; i <= 2; i++) col(x + 0.2, z + i * 2.7, 4.2); }
  // gifts stacked at the workshop, stable, stall, sign, fences, lamps, canes, snowmen
  for (const [x, y, z, s, i] of [[18.6, 0, -12.6, 1.1, 0], [19.8, 0, -13.4, 1.3, 1], [18.9, 0.95, -12.8, 0.7, 2], [18.4, 0, 2.6, 1.2, 3], [19.5, 0, 3.6, 1, 4], [18.7, 1.05, 2.9, 0.7, 5]]) gift(K, x, y, z, s, i, i * 0.4); col(19.2, -13, 1.4); col(19, 3.1, 1.4);
  { K.push(-24, heightAt(-24, -20), -20, 0.8); // stable
    for (const x of [-3, 0, 3]) for (const z of [-1.6, 1.6]) K.box(0.24, 2.7, 0.24, DARK, { x, y: 1.35, z }); K.box(6.4, 2.6, 0.14, '#7e4630', { y: 1.3, z: -1.7 }); for (const x of [-3.1, 3.1]) K.box(0.14, 2.6, 3.4, '#7e4630', { x, y: 1.3 }); K.box(7.4, 0.2, 4.8, '#5a2b35', { y: 2.95, rx: 0.16 }); snowSlab(7.6, 0.6, 5, { y: 3.28, rx: 0.16 }); K.box(6, 0.5, 2.8, '#d8a850', { y: 0.2 }); for (const x of [-1.5, 1.5]) K.box(0.12, 1.3, 3, WOOD, { x, y: 0.7 }); K.cyl(0.14, 0.1, 0.3, WARM, { y: 2.45, z: 1.5, glow: 2.4 }, 6); lamp(K.world(0, 2, 1.2), '#ff9d42', 1.8, 8); K.pop(); col(-24, -20, 3.2); }
  { K.push(3.4, 0, -13.8, -0.1); K.box(3, 0.95, 1.1, '#9a5a34', { y: 0.5 }); K.box(3.2, 0.12, 1.3, WOOD, { y: 1.02 }); for (const x of [-1.5, 1.5]) K.box(0.13, 2.6, 0.13, WOOD, { x, y: 1.3, z: -0.4 }); for (let i = 0; i < 7; i++) K.box(0.47, 0.09, 1.9, i % 2 ? '#fff4e8' : RED, { x: (i - 3) * 0.47, y: 2.6, z: 0.1, rx: 0.28 }); snowSlab(3.4, 0.3, 1.9, { y: 2.78, z: 0.05, rx: 0.28 }); for (let i = 0; i < 6; i++) K.ball(0.13, ['#ffb84d', '#e0473c', '#8a4a2a'][i % 3], { x: -1.1 + i * 0.44, y: 1.18, z: 0.2 }, 8); K.cyl(0.13, 0.1, 0.26, WARM, { y: 2.2, z: 0.6, glow: 2.4 }, 6); lamp(K.world(0, 1.9, 1.1), '#ff9d42', 1.4, 7); K.pop(); col(3.4, -13.8, 1.8); }
  { const x = -7.5, z = 8.5, y = heightAt(x, z); for (let i = 0; i < 9; i++) K.cyl(0.17, 0.17, 0.36, i % 2 ? '#fff8f2' : RED, { x, y: y + 0.18 + i * 0.36, z, vary: 0 }, 14); K.ball(0.42, GOLD, { x, y: y + 3.6, z, glow: 0.9 }, 18); K.box(1.9, 0.5, 0.12, WOOD, { x: x + 0.1, y: y + 2.4, z: z + 0.2, ry: 0.2 }); snowSlab(2, 0.16, 0.2, { x: x + 0.1, y: y + 2.7, z: z + 0.2, ry: 0.2 }); K.ball(0.4, SNOW, { x, y: y + 0.05, z, sx: 1.6, sz: 1.6, sy: 0.6 }, 10); col(x, z, 0.4); lamp({ x, y: y + 3.2, z: z + 0.5 }, '#ffc760', 0.8, 5); }
  for (const [x, z, w] of [[4.4, 13.5, 1], [-4.4, 13.5, 1], [4.4, 25, 1], [-4.4, 25, 1], [4.4, 38, 1], [-4.4, 38, 1], [4.4, 52], [-4.4, 52], [-11, -3, 1], [4, -8.5], [-10.5, 6], [-22, -7], [-34, -11.5], [-22, 12.5], [15, 9], [25, 22], [9.5, -28], [22, -21], [33.5, -26.5], [-9, 36], [12, 38.5], [29, 34], [-44, -6.5]]) lampPost(x, z, w);
  for (const [x, z, r, s] of [[2.8, 19.5, 0, 1.2], [-2.8, 19.5, Math.PI, 1.2], [2.8, 31, 0, 1.2], [-2.8, 31, Math.PI, 1.2], [13.6, 6.2, 0.5, 1.1]]) cane(x, z, r, s);
  for (const [x, z, r, s] of [[-7.6, 18, 0.7, 1.1], [7.2, 20.5, -0.6, 0.95], [-20, 22, 1.4, 1.2], [27, 14, -1.4, 1], [-12, 29, 0.9, 1], [11, -33, 0.1, 1.15]]) snowman(x, z, r, s);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = 15 + i * 4.6; if (Math.abs(z - 26) < 4 && true) continue; const y = heightAt(s * 5.2, z); K.cyl(0.07, 0.08, 0.95, WOOD, { x: s * 5.2, y: y + 0.45, z }, 6); K.ball(0.13, SNOW, { x: s * 5.2, y: y + 0.95, z, sy: 0.6 }, 7); if (i < 10 && !(Math.abs(z + 4.6 - 26) < 4)) bulbs([s * 5.2, y + 0.92, z], [s * 5.2, heightAt(s * 5.2, z + 4.6) + 0.92, z + 4.6], 8, 0.32, 0.065); }
  // strings of lights over the plaza
  bulbs([4.4, 3.3, 13.5], [-4.4, 3.3, 13.5], 14, 0.9, 0.09); bulbs([-11, 3.2, -3], [-10.5, 3.2, 6], 12, 0.9, 0.09); bulbs([4.4, 3.3, 25], [-4.4, 3.3, 25], 14, 0.9, 0.09); bulbs([4.4, 3.3, 38], [-4.4, 3.3, 38], 14, 0.9, 0.09);

  // ---------- the big tree ----------
  { const x = L.tree.x, z = L.tree.z; K.push(x, 0, z); K.cyl(0.6, 0.8, 1.6, '#5a3622', { y: 0.7 }, 12); const rows = [[4.6, 3.6, 1.2], [3.95, 3.4, 2.9], [3.3, 3.2, 4.6], [2.65, 3, 6.3], [2, 2.7, 7.9], [1.35, 2.3, 9.4]];
    for (const [r, h, y] of rows) { // scalloped skirts
      const n = 22, pos = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, p = (t, R, Y) => [Math.sin(t) * R, Y, Math.cos(t) * R], A = p(a, r * 0.9, 0.18), B = p(b, r * 0.9, 0.18), M = p(m, r * 1.08, -0.28), T = [0, h, 0], a2 = p(a, r * 0.52, h * 0.36), b2 = p(b, r * 0.52, h * 0.36), O = [0, 0.5, 0]; pos.push(...A, ...M, ...a2, ...M, ...b2, ...a2, ...M, ...B, ...b2, ...a2, ...b2, ...T, ...M, ...A, ...O, ...B, ...M, ...O); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); K.add(g, '#0d4a34', { y, top: '#2c8a5c', shade: 0.4 });
      for (let i = 0; i < n; i += 1) { const a = (i + 0.5) / n * 6.2832; K.ball(0.24 + (i % 3) * 0.06, SNOW, { x: Math.sin(a) * r * 0.93, y: y - 0.02, z: Math.cos(a) * r * 0.93, sy: 0.5 }, 7); if (i % 2 === 0) K.ball(0.17, BULBS[(i / 2 + Math.round(r * 3)) % 5], { x: Math.sin(a) * r * 1.0, y: y - 0.36, z: Math.cos(a) * r * 1.0, glow: 1.5 }, 10); }
      const m = Math.round(r * 13); for (let i = 0; i < m; i++) { const t = i / m, a = t * 6.2832 * 1.5 + y, rr = lerp(r * 0.98, r * 0.5, t); K.ball(0.075, i % 3 ? '#ffcf6a' : '#fff2cc', { x: Math.sin(a) * rr, y: y + lerp(0.12, h * 0.42, t) + 0.05, z: Math.cos(a) * rr, glow: 3.2, tw: 0.05 + (i % 9) * 0.11 }, 5); } }
    for (let i = 0; i < 5; i++) K.cone(0.24, 0.85, '#ffe27a', { y: 12.15 + Math.cos(i * 1.2566) * 0.36, x: Math.sin(i * 1.2566) * 0.36, rz: -i * 1.2566, sz: 0.5, glow: 3 }, 4); K.ball(0.3, '#fff0b0', { y: 12.15, glow: 3 }, 8);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2, r = 4.7 + (i % 3) * 0.55; gift(K, Math.sin(a) * r, 0, Math.cos(a) * r, 0.6 + (i % 4) * 0.16, i, a); }
    lamp(K.world(0, 3, 0), '#ffb860', 5.5, 17); lamp(K.world(0, 8, 0), '#ffd080', 2, 13); K.pop(); col(x, z, 4.3); }

  // ---------- task scenery ----------
  // start gate and side flags of the ice run
  { const a = SLIDE.getPointAt(0), t = SLIDE.getTangentAt(0), ry = Math.atan2(t.x, t.z); K.push(a.x, heightAt(a.x, a.z), a.z, ry); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.cyl(0.13, 0.13, 0.5, i % 2 ? '#fff8f2' : RED, { x: s * 2.4, y: 0.25 + i * 0.5, vary: 0 }, 10); K.box(5.6, 0.75, 0.2, '#2f74d0', { y: 3.2 }); snowSlab(5.8, 0.24, 0.36, { y: 3.65 }); for (let i = 0; i < 5; i++) K.cone(0.16, 0.3, GOLD, { x: -2 + i, y: 3.2, z: 0.14, glow: 1.1, rz: Math.PI }, 3); lamp(K.world(0, 3, 1), '#ffb860', 1.6, 9); K.pop(); }
  for (let i = 1; i < 22; i++) { const u = i / 22, p = SLIDE.getPointAt(u), t = SLIDE.getTangentAt(u), nx = t.z, nz = -t.x, l = Math.hypot(nx, nz), s = i % 2 ? 1 : -1, x = p.x + nx / l * s * 3.9, z = p.z + nz / l * s * 3.9, y = heightAt(x, z); K.cyl(0.035, 0.035, 1.5, '#e9e2d4', { x, y: y + 0.7, z }, 5); K.box(0.5, 0.32, 0.03, BULBS[i % 5], { x: x + 0.25, y: y + 1.28, z, glow: 0.55 }); K.ball(0.09, WARM, { x, y: y + 1.5, z, glow: 2.6 }, 6); lamp({ x, y: y + 1.5, z }, '#ffb050', 0.7, 6); }
  // crystal grove: a ring of ice crystals
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.12, gap = Math.abs(((a - 5.08 + 9.42) % 6.283) - 3.14); if (gap < 0.5) continue; const r = L.grove.r - 0.6 + (i % 3) * 0.9, x = L.grove.x + Math.sin(a) * r, z = L.grove.z + Math.cos(a) * r, h = 1.8 + (i * 37 % 11) / 11 * 3.2; for (let k = 0; k < 3; k++) K.cone(0.34 - k * 0.08, h * (1 - k * 0.28), ['#4fc3ff', '#7ad8ff', '#8f9dff'][k], { x: x + Math.sin(k * 2.2) * 0.4, y: heightAt(x, z) + h * (1 - k * 0.28) / 2 - 0.15, z: z + Math.cos(k * 2.2) * 0.4, rx: 0.13 * (k - 1), rz: 0.2 * (k - 1), top: '#e8fbff', glow: 0.22 }, 5); col(x, z, 0.75); if (i % 4 === 0) lamp({ x, y: heightAt(x, z) + 1.5, z }, '#49b6ff', 1.2, 7); }
  // dig field: broken crates, a sign with a bell
  { const { x, z } = L.dig; for (const [a, b, s, r] of [[-4, -5, 1, 0.3], [6, 3, 0.8, 1], [-6, 4, 0.9, 2]]) { const Y = heightAt(x + a, z + b); K.box(1.3, 1, 1.3, '#94582f', { x: x + a, y: Y + 0.25, z: z + b, ry: r, rx: 0.3, rz: 0.2 }); K.box(1.36, 0.14, 1.36, DARK, { x: x + a, y: Y + 0.45, z: z + b, ry: r, rx: 0.3, rz: 0.2 }); snowSlab(1.3, 0.3, 1.3, { x: x + a, y: Y + 0.75, z: z + b, ry: r, rz: 0.2 }); col(x + a, z + b, 0.9, 1.2); } }
  // Comet's lookout: climbing pillars of rock and ice
  const plats = []; const T = L.tower;
  const pf = [[12.6, -36, 2.1, 1.3], [17.6, -38.6, 2, 2.7], [16.4, -43.6, 1.9, 4.1], [11.4, -42.6, 1.9, 5.6], [6.8, -46, 1.9, 7.1], [7.4, -51.6, 1.9, 8.6], [12.6, -53.6, 1.9, 9.9], [T.x + 1.5, T.z - 0.6, 3.1, 11.2]];
  pf.forEach(([x, z, r, top], i) => { const y0 = heightAt(x, z) - 1, h = top - y0; K.push(x, y0, z, i); K.add(new THREE.CylinderGeometry(r * 0.96, r * (1.05 + h * 0.035), h, 11, Math.max(2, h / 1.6 | 0)), '#4a5c94', { y: h / 2, wob: 0.07, top: '#8fb2ea', shade: 0.4 }); K.cyl(r * 1.06, r * 1.0, 0.34, SNOW, { y: h - 0.17, vary: 0 }, 16); for (let k = 0; k < 7; k++) K.cone(0.09, 0.4 + (k % 3) * 0.25, '#bfe2ff', { x: Math.sin(k * 0.9) * r, y: h - 0.5, z: Math.cos(k * 0.9) * r, rx: Math.PI }, 5); K.pop(); plats.push({ x, z, r: r * 1.05, top }); });
  { K.push(T.x + 1.5, 11.2, T.z - 0.6, 0.6); K.cyl(0.07, 0.07, 1, '#caa24a', { x: 1.6, y: 0.5, z: -1.2 }, 6); K.cyl(0.12, 0.17, 1.3, '#caa24a', { x: 1.6, y: 1.25, z: -1.2, rx: -0.9 }, 10); K.cyl(0.05, 0.06, 1.8, '#2b2f45', { x: -2, y: 0.9, z: -1 }, 6); K.cyl(0.17, 0.12, 0.34, WARM, { x: -2, y: 1.95, z: -1, glow: 2.6 }, 6); lamp(K.world(-2, 1.9, -1), '#ff9d42', 1.6, 8); K.pop(); }
  // Vixen's clearing
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.6; if (i === 1) continue; const x = L.boxes.x + Math.sin(a) * 7.4, z = L.boxes.z + Math.cos(a) * 7.4; cane(x, z, a + Math.PI / 2, 0.9); }
  lamp({ x: L.boxes.x, y: 4, z: L.boxes.z }, '#ffb060', 1.6, 11);

  // ---------- forest ----------
  const trees = [], big = [[-4, -10, 7], [24, -5, 12], [L.pond.x, L.pond.z, 15.5], [L.dig.x, L.dig.z, 12], [L.grove.x, L.grove.z, 14], [L.boxes.x, L.boxes.z, 9.5], [12, -46, 12], [-24, -20, 6], [0, 0, 17], [L.dasher.x, L.dasher.z, 6]];
  const want = QUALITY ? 330 : 250; for (let g = 0; trees.length < want && g < 9000; g++) {
    const a = rnd() * 6.283, r = 17 + Math.sqrt(rnd()) * 73, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.75 + rnd() * 0.85; if (Math.abs(x) < 8.5 && z > 8) continue; if (big.some(b => dist2d(x, z, b[0], b[1]) < b[2])) continue; if (pathDist(x, z) < 3.4 || slideDist(x, z) < 6.4) continue;
    if (fbm(x * 0.05 + 5, z * 0.05) < 0.40 && r < 66) continue; if (trees.some(t => dist2d(x, z, t.x, t.z) < 1.9 * (t.s + s) * (r > 66 ? 0.8 : 1))) continue; trees.push({ x, z, s, ry: rnd() * 6.283, y: heightAt(x, z) }); if (r < WORLD_R + 4) col(x, z, 0.5 * s + 0.15);
  }
  const TK = new Kit(); TK.cyl(0.17, 0.24, 0.8, '#5a3a2a', { y: 0.35 }, 6); [[1.62, 1.75, 0.75], [1.28, 1.6, 1.7], [0.94, 1.45, 2.65], [0.6, 1.2, 3.55]].forEach(([r, h, y], l) => { const n = 9, pos = [], sn = [];
    for (let i = 0; i < n; i++) { const a = (i + l * 0.4) / n * 6.2832, b = (i + 1 + l * 0.4) / n * 6.2832, m = (a + b) / 2, p = (t, R, Y) => [Math.sin(t) * R, Y, Math.cos(t) * R], A = p(a, r * 0.86, 0.1), B = p(b, r * 0.86, 0.1), M = p(m, r * 1.1, -0.24), T0 = [0, h, 0], O = [0, 0.35, 0]; pos.push(...A, ...M, ...T0, ...M, ...B, ...T0, ...M, ...A, ...O, ...B, ...M, ...O); const q = (v, k) => [v[0] * k, lerp(h, v[1], k) + 0.06, v[2] * k]; sn.push(...q(A, 0.72), ...q(M, 0.8), ...q(T0, 0).map((v, j) => j === 1 ? h + 0.06 : 0), ...q(M, 0.8), ...q(B, 0.72), 0, h + 0.06, 0); }
    const mk = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }; TK.add(mk(pos), '#0c3a38', { y, top: '#1f6a55', shade: 0.35, vary: 0.04 }); TK.add(mk(sn), SNOW, { y, vary: 0.02, shade: 0.1 }); });
  const tg = TK.build(); tg.deleteAttribute('aWarm'); const tw = new Float32Array(trees.length * 3), tm = new THREE.InstancedMesh(tg, propMat({ key: 't', sway: 1 }), trees.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), cc = new THREE.Color();
  trees.forEach((t, i) => { tm.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, t.y - 0.15, t.z), q4.setFromEuler(e4.set(0, t.ry, 0)), new THREE.Vector3(t.s, t.s * (0.92 + (i % 5) * 0.07), t.s))); lampAt(lamps, t.x, t.y + 1.6, t.z, 0, 0.3, 0, tw, i * 3); const k = 0.85 + (i * 13 % 10) / 32; tm.setColorAt(i, cc.setRGB(k, k, k)); });
  for (let i = 0; i < tw.length; i++) tw[i] = Math.min(tw[i] * 1.4, 0.9); tg.setAttribute('aWarm', new THREE.InstancedBufferAttribute(tw, 3)); tm.castShadow = true; tm.receiveShadow = true; tm.frustumCulled = false; root.add(tm);
  // rocks half buried
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 22 + rnd() * 54, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.4 + rnd() * 0.9; if (pathDist(x, z) < 3 || slideDist(x, z) < 6 || Math.abs(x) < 8 || dist2d(x, z, L.pond.x, L.pond.z) < 14 || dist2d(x, z, L.dig.x, L.dig.z) < 11 || dist2d(x, z, L.boxes.x, L.boxes.z) < 8 || dist2d(x, z, L.grove.x, L.grove.z) < 12) continue; const y = heightAt(x, z); K.rock(s, '#4d5a82', { x, y: y + s * 0.2, z, ry: a * 7 }); K.ball(s * 0.92, SNOW, { x, y: y + s * 0.62, z, sy: 0.42 }, 8); col(x, z, s * 0.85, s * 1.1); }

  const mat = propMat(), stat = new THREE.Mesh(K.build(lamps), mat); stat.castShadow = stat.receiveShadow = true; root.add(stat);

  // ---------- snow ground ----------
  const TS = 1024, TW = 170, trailRT = new THREE.WebGLRenderTarget(TS, TS, { depthBuffer: false, generateMipmaps: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); // footprints live in this texture
  const n = QUALITY ? 190 : 168, span = 190, gp = new Float32Array((n + 1) ** 2 * 3), gw = new Float32Array(gp.length), gc = new Float32Array((n + 1) ** 2 * 2), nn = new THREE.Vector3(), ix = [];
  const H = new Float32Array((n + 1) ** 2); for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) H[k] = heightAt((i / n - 0.5) * span, (j / n - 0.5) * span);
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) { const x = (i / n - 0.5) * span, z = (j / n - 0.5) * span; gp.set([x, H[k], z], k * 3); const g = (a, b) => H[clamp(b, 0, n) * (n + 1) + clamp(a, 0, n)]; nn.set(g(i - 1, j) - g(i + 1, j), 2 * span / n, g(i, j - 1) - g(i, j + 1)).normalize(); lampAt(lamps, x, H[k] + 0.05, z, nn.x, nn.y, nn.z, gw, k * 3); gc[k * 2] = smooth(2.4, 0.9, pathDist(x, z)) * smooth(74, 60, Math.hypot(x, z)); gc[k * 2 + 1] = Math.max(smooth(2.7, 1.7, slideDist(x, z)), 0); if (i < n && j < n) { const q = k; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('aWarm', new THREE.BufferAttribute(gw, 3)); gg.setAttribute('aM', new THREE.BufferAttribute(gc, 2)); gg.setIndex(ix); gg.computeVertexNormals();
  const gm = new THREE.MeshLambertMaterial({ color: '#dce7fb' }); gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uDawn: U.uDawn, uTrail: { value: trailRT.texture }, uDet: { value: detailTexture() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWarm; attribute vec2 aM; varying vec3 vWarm; varying vec3 vW; varying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWarm=aWarm; vW=position; vM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWarm; varying vec3 vW; varying vec2 vM; uniform float uTime,uDawn; uniform sampler2D uTrail,uDet; float tr; ${HASH}${GL.SPARK}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 tuv=vec2(vW.x,-vW.z)/${TW.toFixed(1)}+.5; tr=texture2D(uTrail,tuv).r; float big=texture2D(uDet,vW.xz*.021).r, fine=texture2D(uDet,vW.xz*.16).g;
      diffuseColor.rgb*=.86+.20*big; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.56,.76)*(.8+.4*fine),vM.x*.42);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.46,.80)*(.85+.3*fine),vM.y*.9); diffuseColor.rgb*=1.-.34*tr;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e=1.2/${TS}.; vec2 g=vec2(texture2D(uTrail,tuv+vec2(e,0.)).r-texture2D(uTrail,tuv-vec2(e,0.)).r,-(texture2D(uTrail,tuv+vec2(0.,e)).r-texture2D(uTrail,tuv-vec2(0.,e)).r));
        float dx=texture2D(uDet,vW.xz*.05+.004).r-texture2D(uDet,vW.xz*.05-.004).r, dz=texture2D(uDet,vW.xz*.05+vec2(0.,.006)).r-texture2D(uDet,vW.xz*.05-vec2(0.,.006)).r; // wind ripples
        vec3 wn=vec3(g.x*1.5-dx*1.3,0.,g.y*1.5-dz*2.); normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `vec3 V=normalize(cameraPosition-vW); float ds=length(cameraPosition-vW);
      totalEmissiveRadiance+=diffuseColor.rgb*vWarm*(1.-.8*uDawn)*(1.-.35*tr);
      totalEmissiveRadiance+=vec3(.10,.17,.42)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.)*.8*(1.-uDawn);
      float gl=glitter(vW,V,uTime)*smoothstep(26.,5.,ds)*(1.-vM.y); totalEmissiveRadiance+=gl*(mix(vec3(1.1,1.5,2.4),vec3(2.2,1.6,1.),uDawn)+vWarm*3.)*.8;`);
  };
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.frustumCulled = false; root.add(ground);

  // ---------- ice ----------
  const iceMat = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uDawn: U.uDawn, uNose: U.uNose, uNoseK: U.uNoseK, uDet: { value: detailTexture() } },
    vertexShader: 'attribute float aE; varying float vE; varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vE=aE; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform float uTime,uDawn,uNoseK; uniform vec3 uNose; uniform sampler2D uDet; varying float vE; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>
      ${HASH}${GL.SPARK}
      void main(){ vec3 V=normalize(cameraPosition-vW); float a=texture2D(uDet,vW.xz*.07).r,b=texture2D(uDet,vW.zx*.23).g; vec3 n=normalize(vec3((a-.5)*.10,1.,(b-.5)*.07)); vec3 R=reflect(-V,n); float f=.10+.75*pow(1.-max(dot(V,n),0.),3.);
        vec3 c=mix(vec3(.035,.17,.40),vec3(.10,.42,.66),smoothstep(.35,.75,a)); float cr=smoothstep(.035,.0,abs(a-.5))+.7*smoothstep(.03,0.,abs(texture2D(uDet,vW.xz*.041+.3).r-.52)); c+=vec3(.35,.55,.75)*cr*.4;
        vec3 sky=mix(mix(vec3(.16,.22,.62),vec3(.04,.10,.36),smoothstep(0.,.8,R.y)),mix(vec3(1.1,.55,.3),vec3(.3,.45,.9),smoothstep(0.,.8,R.y)),uDawn); sky+=vec3(.05,.55,.36)*smoothstep(.45,.95,vn(R.xz*2.6+uTime*.04))*(1.-uDawn)*smoothstep(.1,.5,R.y);
        c=mix(c,sky,f); float dn=length(vW-uNose); c+=vec3(1.,.16,.07)*uNoseK*2.2/(1.2+dn*dn*.9); vec3 rn=normalize(uNose-vW); c+=vec3(1.,.35,.2)*uNoseK*pow(max(0.,dot(R,rn)),60.)*2.;
        c+=glitter(vW*vec3(.7,1.,.7),V,uTime)*vec3(1.,1.5,2.2)*.7; c=mix(c,vec3(.72,.82,1.)*.8,smoothstep(.72,1.,vE+(b-.5)*.35)*.9); gl_FragColor=vec4(c,smoothstep(1.02,.9,vE+(b-.5)*.2));
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const pondG = new THREE.CircleGeometry(L.pond.r, 48, 0, 6.2832).rotateX(-Math.PI / 2); { const g = new THREE.RingGeometry(0.01, L.pond.r, 48, 6).rotateX(-Math.PI / 2), p = g.attributes.position, e = new Float32Array(p.count); for (let i = 0; i < p.count; i++) e[i] = Math.hypot(p.getX(i), p.getZ(i)) / L.pond.r; g.setAttribute('aE', new THREE.BufferAttribute(e, 1)); const m = new THREE.Mesh(g, iceMat); m.position.set(L.pond.x, -0.35 + 0.1, L.pond.z); m.renderOrder = 1; root.add(m); } pondG.dispose();
  { const N = 110, P = [], E = [], I = []; for (let i = 0; i <= N; i++) { const u = i / N, p = SLIDE.getPointAt(u), t = SLIDE.getTangentAt(u), l = Math.hypot(t.x, t.z), nx = -t.z / l, nz = t.x / l; for (let k = 0; k <= 4; k++) { const o = (k / 4 - 0.5) * 4.2, x = p.x + nx * o, z = p.z + nz * o; P.push(x, Math.max(heightAt(x, z), heightAt(p.x, p.z) - 0.05) + 0.09, z); E.push(Math.abs(k / 2 - 1) * (u > 0.97 ? 1.1 : 0.93)); if (i < N && k < 4) { const q = i * 5 + k; I.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); const m = iceMat.clone(); m.side = THREE.DoubleSide; Object.assign(m.uniforms, { uTime: U.uTime, uDawn: U.uDawn, uNose: U.uNose, uNoseK: U.uNoseK }); m.uniforms.uDet.value = detailTexture(); const s = new THREE.Mesh(g, m); s.renderOrder = 1; root.add(s); }

  // ---------- footprint painter ----------
  const os = new THREE.Scene(), oc = new THREE.OrthographicCamera(-TW / 2, TW / 2, TW / 2, -TW / 2, -5, 5), MAXS = 24;
  const sm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'varying vec2 vUv; varying float vK; attribute float aK; void main(){ vUv=uv*2.-1.; vK=aK; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; varying float vK; void main(){ float d=length(vUv); gl_FragColor=vec4(vec3(smoothstep(1.,.35,d)*vK),1.); }' });
  const sq = new THREE.PlaneGeometry(1, 1), sk = new THREE.InstancedBufferAttribute(new Float32Array(MAXS), 1); sq.setAttribute('aK', sk); const stamps = new THREE.InstancedMesh(sq, sm, MAXS); stamps.frustumCulled = false; os.add(stamps); let sn2 = 0, fadeT = 0;
  const fs = new THREE.Scene(), fq = new THREE.Mesh(new THREE.PlaneGeometry(TW, TW), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.02, depthTest: false })); fs.add(fq);
  let cleared = false; const _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function stamp(x, z, r, k = 1, len = 1, ry = 0) { if (sn2 >= MAXS) return; stamps.setMatrixAt(sn2, m4.compose(_p.set(x, -z, 0), q4.setFromEuler(e4.set(0, 0, ry)), _s.set(r * 2, r * 2 * len, 1))); sk.array[sn2++] = k; }
  function flushTrail(dt) {
    fadeT += dt; if (!sn2 && fadeT < 0.7 && cleared) return; const rt = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(trailRT); if (!cleared) { const cl = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(cl, al); cleared = true; } renderer.autoClear = false;
    if (fadeT >= 0.7) { fadeT = 0; renderer.render(fs, oc); } if (sn2) { stamps.count = sn2; stamps.instanceMatrix.needsUpdate = true; sk.needsUpdate = true; renderer.render(os, oc); sn2 = 0; } renderer.autoClear = ac; renderer.setRenderTarget(rt);
  }

  // ---------- movable set pieces ----------
  const mk = (f, o) => { const k = new Kit(); f(k); const m = new THREE.Mesh(k.build(), o || mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const mounds = []; for (const [a, b] of [[-1.5, 1], [5, -3.5], [-3.5, 7], [3.2, 6.2], [-7, -1.5], [8, 1.5]]) { const x = L.dig.x + a, z = L.dig.z + b, m = mk(k => { k.ball(0.95, SNOW, { sy: 0.5 }, 14); k.ball(0.5, SNOW, { x: 0.5, z: 0.3, sy: 0.6 }, 10); k.ball(0.4, SNOW, { x: -0.55, z: -0.2, sy: 0.6 }, 9); }); m.position.set(x, heightAt(x, z), z); root.add(m); mounds.push({ m, x, z }); }
  // light puzzle: nodes on the grove floor
  const GR = L.grove, gy = 1.4, nodes = [[-6.5, 4.5], [0.5, 4.5], [0.5, -2.5], [7, -2.5]].map(([a, b]) => ({ x: GR.x + a, z: GR.z + b }));
  const lampMesh = mk(k => { k.cyl(0.5, 0.65, 0.5, '#5d6b98', { y: 0.2 }, 8); k.cyl(0.32, 0.24, 0.62, '#ffd278', { y: 0.95, glow: 3 }, 7); k.cone(0.46, 0.4, '#3a4268', { y: 1.45 }, 7); }); lampMesh.position.set(nodes[0].x, gy, nodes[0].z); root.add(lampMesh);
  const crystals = [1, 2].map(i => { const m = mk(k => { k.cyl(0.55, 0.75, 0.45, '#5d6b98', { y: 0.2 }, 8); k.box(0.13, 1.5, 1.05, '#8fe0ff', { y: 1.25, glow: 0.55, x: -0.12 }); k.box(0.1, 1.7, 1.25, '#caa24a', { y: 1.25, x: -0.2, glow: 0.12 }); k.cone(0.2, 0.42, GOLD, { x: 0.62, y: 0.52, rz: -Math.PI / 2, glow: 0.9 }, 4); }); m.position.set(nodes[i].x, gy, nodes[i].z); root.add(m); return m; });
  const engineDock = mk(k => { k.cyl(1, 1.2, 0.5, '#5d6b98', { y: 0.2 }, 9); for (let i = 0; i < 5; i++) k.cone(0.13, 1, '#7ad8ff', { x: Math.sin(i * 1.257) * 0.95, z: Math.cos(i * 1.257) * 0.95, y: 0.7, glow: 0.4 }, 5); }); engineDock.position.set(nodes[3].x, gy, nodes[3].z); root.add(engineDock);
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uTime; varying vec3 vP,vN,vV; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6); gl_FragColor=vec4(vec3(1.6,.95,.34)*f*(.75+.25*sin(vP.y*30.-uTime*12.)),1.); }' });
  const rays = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 10, 1, true).translate(0, 0.5, 0), beamM); m.visible = false; m.renderOrder = 5; root.add(m); return m; });
  // dancer's four pads
  const pads = [[0, -4.6, '#ff5a5a'], [4.6, 0, '#ffd04a'], [0, 4.6, '#4fe08a'], [-4.6, 0, '#57b4ff']].map(([a, b, c]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32).rotateX(-Math.PI / 2), smat({ blending: THREE.AdditiveBlending, uniforms: { uC: { value: C(c) }, uK: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK,uTime; varying vec2 vU; void main(){ float r=length(vU),a=atan(vU.y,vU.x); float ring=smoothstep(.07,0.,abs(r-.9)); float fl=smoothstep(.12,0.,abs(r-.32-.28*abs(cos(a*3.)))); float v=ring*(.7+uK*1.4)+fl*(.35+uK*1.2)+smoothstep(1.,.2,r)*uK*.9; gl_FragColor=vec4(uC*v*1.1,1.); }' })); m.position.set(L.pond.x + a, -0.2, L.pond.z + b); m.renderOrder = 3; m.visible = false; root.add(m); return { m, x: L.pond.x + a, z: L.pond.z + b, u: m.material.uniforms, color: c }; });
  // vixen's boxes
  const boxes = [-3.1, 0, 3.1].map((a, i) => { const g = new THREE.Group(), k = [['#d8303a', GOLD], ['#2f9a5a', '#fff2d8'], ['#2f74d0', '#ffffff']][1]; const b = mk(q => { q.box(1.7, 1.35, 1.7, k[0], { y: 0.68, shade: 0.35 }); q.box(0.34, 1.37, 1.76, k[1], { y: 0.68 }); q.box(1.76, 1.37, 0.34, k[1], { y: 0.68 }); }), lid = mk(q => { q.box(1.9, 0.36, 1.9, k[0], { y: 0.18 }); q.box(0.36, 0.4, 1.94, k[1], { y: 0.18 }); q.box(1.94, 0.4, 0.36, k[1], { y: 0.18 }); for (const s of [-1, 1]) q.tor(0.28, 0.09, k[1], { x: s * 0.28, y: 0.6, rz: s * 0.5 }, 6, 14); q.ball(0.13, k[1], { y: 0.45 }, 8); }); lid.position.y = 1.3; g.add(b, lid); g.position.set(L.boxes.x + a, 0.4, L.boxes.z); root.add(g); return { g, lid, slot: i }; });

  const wrap = {
    root, colliders, plats, lamps, mounds, nodes, crystals, rays, pads, boxes, gift, GIFT, mat, trees: tm, smokes, stamp, mk,
    /** highest thing to stand on at x,z when the feet are at y */
    floor(x, z, y) { let h = heightAt(x, z); if (dist2d(x, z, L.pond.x, L.pond.z) < L.pond.r) h = Math.max(h, -0.25); for (const p of plats) if (y > p.top - 0.55 && dist2d(x, z, p.x, p.z) < p.r) h = Math.max(h, p.top); return h; },
    update(dt, fx, cam) {
      flushTrail(dt); for (const s of smokes) if (Math.random() < dt * 2.2 && dist2d(s.x, s.z, cam.position.x, cam.position.z) < 55) fx.spark(s.x, s.y, s.z, -0.35 + Math.random() * 0.2, 0.9 + Math.random() * 0.4, 0.15, '#8fa3d8', 0.5, 3.4, 0.5, 2.2, { shape: 2, drag: 0.15 });
    },
  };
  return wrap;
}

/** Santa's sleigh, forward is +Z. Parts can be hidden until they are fitted. */
export function createSleigh(mat) {
  const g = new THREE.Group(), mk = f => { const k = new Kit(); f(k); const m = new THREE.Mesh(k.build(), mat); m.castShadow = m.receiveShadow = true; return m; }, R1 = '#c41f2b', R2 = '#8e1220', G = '#ffc23a';
  const side = new THREE.Shape([[-1.35, 0.52], [-1.5, 1.0], [-1.72, 1.75], [-1.5, 1.95], [-1.2, 1.72], [-0.75, 1.22], [-0.1, 1.08], [0.55, 1.12], [1.0, 1.42], [1.42, 1.8], [1.72, 1.62], [1.66, 1.15], [1.3, 0.7], [0.95, 0.5]].map(p => new THREE.Vector2(...p)));
  const body = mk(k => { const e = new THREE.ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(0.75, 0, 0); k.add(e, R2, { top: R1, shade: 0.3 }); // extrude runs along x, profile along z
    k.box(1.2, 0.5, 1.9, '#5b1a1f', { y: 1.02, z: -0.2 }); k.box(1.3, 0.16, 0.7, '#e8d9c4', { y: 1.16, z: -0.62 }); k.box(1.3, 0.75, 0.16, '#e8d9c4', { y: 1.55, z: -1.0, rx: -0.2 });
    for (const s of [-1, 1]) { k.tube([[s * 0.83, 1.75, -1.7], [s * 0.83, 1.66, -1.2], [s * 0.83, 1.2, -0.7], [s * 0.83, 1.09, -0.1], [s * 0.83, 1.14, 0.55], [s * 0.83, 1.46, 1.05], [s * 0.83, 1.82, 1.42]], 0.05, G, { glow: 0.3 }, 24, 6); k.tor(0.17, 0.05, G, { x: s * 0.83, y: 1.72, z: 1.52, ry: Math.PI / 2, glow: 0.3 }); for (let i = 0; i < 3; i++) k.cone(0.12, 0.3, G, { x: s * 0.84, y: 0.86, z: -0.75 + i * 0.75, glow: 0.25, sx: 0.3 }, 4); for (const z of [-0.8, 0.8]) k.cyl(0.045, 0.045, 0.42, G, { x: s * 0.68, y: 0.35, z }, 6); }
    k.cyl(0.13, 0.1, 0.28, '#ffcf7a', { x: 0, y: 1.98, z: 1.52, glow: 2.4 }, 6); k.cone(0.17, 0.16, G, { y: 2.2, z: 1.52 }, 6); });
  const runner = s => mk(k => k.tube([[s * 0.7, 0.13, -1.75], [s * 0.7, 0.1, -0.8], [s * 0.7, 0.1, 0.8], [s * 0.7, 0.18, 1.5], [s * 0.7, 0.55, 2.0], [s * 0.7, 0.98, 1.98], [s * 0.7, 1.02, 1.66]], 0.065, '#ffd35e', { glow: 0.22 }, 30, 7));
  const r1 = runner(1), r2 = runner(-1), bells = mk(k => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -1.1 + i * 0.36, y = 1.0 + (i > 4 ? (i - 4) * 0.13 : i < 2 ? (2 - i) * 0.12 : 0) - 0.12; k.ball(0.095, '#ffd45a', { x: s * 0.87, y, z, glow: 0.55 }, 10); k.box(0.02, 0.02, 0.12, '#6b3a10', { x: s * 0.955, y: y - 0.04, z }); } });
  const engine = mk(k => { k.cyl(0.36, 0.44, 0.5, G, { y: 0.98, z: -1.78, rx: Math.PI / 2, glow: 0.2 }, 14); for (let i = 0; i < 5; i++) k.cone(0.17, 0.52, '#ffe680', { x: Math.sin(i * 1.2566) * 0.24, y: 0.98 + Math.cos(i * 1.2566) * 0.24, z: -2.1, rz: -i * 1.2566, sz: 0.5, glow: 3 }, 4); k.ball(0.2, '#fff6c8', { y: 0.98, z: -2.1, glow: 3 }, 8); });
  const sack = mk(k => { k.ball(0.72, '#7a4fae', { y: 1.62, z: -1.0, sy: 1.05, sz: 0.8, shade: 0.35 }, 16); k.tor(0.34, 0.08, G, { y: 2.2, z: -0.98, rx: Math.PI / 2 }); const q = [['#d8303a', G], ['#2f9a5a', '#fff2d8'], ['#2f74d0', '#fff'], ['#f0a52c', '#c9242f']]; [[0.2, 2.25, -0.85, 0.42], [-0.24, 2.25, -1.05, 0.46], [0.02, 2.5, -1.08, 0.36], [0.5, 1.85, -0.6, 0.34]].forEach(([x, y, z, s], i) => { k.push(x, y, z, i * 0.8, s, 0.2, i * 0.2); k.box(1, 1, 1, q[i][0]); k.box(0.24, 1.06, 1.06, q[i][1]); k.box(1.06, 1.06, 0.24, q[i][1]); k.pop(); }); });
  g.add(body, r1, r2, bells, engine, sack); return { g, body, runner: r2, bells, engine, sack, set(p) { r2.visible = !!p.runner; bells.visible = !!p.bells; engine.visible = !!p.engine; sack.visible = !!p.sack; g.rotation.z = p.runner ? 0 : -0.14; } };
}
/** The three loose parts as small floating models. */
export function partMesh(id, mat) {
  const k = new Kit(); if (id === 'runner') k.tube([[0, 0, -1.4], [0, -0.03, 0], [0, 0.05, 0.9], [0, 0.4, 1.35], [0, 0.8, 1.3], [0, 0.82, 1.02]], 0.08, '#ffd35e', { glow: 0.45 }, 26, 8);
  if (id === 'bells') { k.tor(0.42, 0.05, '#8a2a22', { rx: Math.PI / 2 }); for (let i = 0; i < 7; i++) k.ball(0.13, '#ffd45a', { x: Math.sin(i * 0.8976) * 0.42, z: Math.cos(i * 0.8976) * 0.42, y: -0.08, glow: 0.7 }, 10); }
  if (id === 'engine') { for (let i = 0; i < 5; i++) k.cone(0.26, 0.8, '#ffe680', { x: Math.sin(i * 1.2566) * 0.36, y: Math.cos(i * 1.2566) * 0.36, rz: -i * 1.2566, sz: 0.5, glow: 2.6 }, 4); k.ball(0.3, '#fff6c8', { glow: 2.6 }, 10); }
  const m = new THREE.Mesh(k.build(), mat); m.castShadow = true; return m;
}
export { slideLen };
