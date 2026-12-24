import * as THREE from 'three';
import { heightAt, cur, QUALITY, U, mulberry } from '../shared.js';
import { Kit, Kits, NIGHT_GLSL, baseUniforms, lin } from './util.js';
import { shadeSpot } from './ground.js';

const W = { wood: '#8a5230', dark: '#5a3422', plaster: '#f3e6cc', stone: '#a7a69a', red: '#c8553d', teal: '#3f8f93', straw: '#e9bd55', cream: '#fff1d6' };
let glows = []; // {x,z,r,color} light pools on the ground
const ground = (x, z) => heightAt(x, z);

function prism(w, h, d) { // gable roof, ridge along z
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
function lantern(k, x, z, yaw, pole = true) {
  const y = ground(x, z); k.push(x, y, z, yaw - Math.PI / 2);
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
function windmill(k, c) {
  const { x, z, ry } = c, y = ground(x, z); k.push(x, y, z, ry);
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
function mushroom(k, x, z, h, r, cap, dots, glow) {
  const y = ground(x, z), pts = []; for (let i = 0; i <= 7; i++) { const t = i / 7 * 1.62; pts.push(new THREE.Vector2(Math.sin(t) * r, Math.cos(t) * r * 0.72)); } pts.reverse();
  k.push(x, y, z, x * 3, 0, Math.sin(x * 5) * 0.09); const stem = new THREE.CylinderGeometry(r * 0.2, r * 0.36, h, 9, 3);
  k.add(stem, '#f1e3cf', { y: h / 2 - 0.1, glow: 0 }).add(new THREE.LatheGeometry(pts, 14), cap, { y: h - r * 0.05, glow: glow * 0.2, vary: 0.05 }).cyl(r * 0.97, r * 0.3, r * 0.16, '#ffe9d2', { y: h - r * 0.04, glow: glow * 0.7 }, 14);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, e = 0.25 + (i / 8) * 0.95; k.ball(r * (0.09 + (i % 3) * 0.035), dots, { x: Math.sin(e) * Math.cos(a) * r, z: Math.sin(e) * Math.sin(a) * r, y: h - r * 0.05 + Math.cos(e) * r * 0.72, sy: 0.55, glow }, 1); }
  k.pop();
}


function arch(k, T) { // start and finish: two carved posts, a garland and a chequered banner
  const M = T.main, x = M.X[0], z = M.Z[0], yaw = Math.atan2(M.TX[0], M.TZ[0]), y = heightAt(x, z), w = M.half + 1.5; k.push(x, y, z, yaw);
  for (const s of [-1, 1]) { k.cyl(0.34, 0.46, 6.4, W.wood, { x: s * w, y: 3 }, 9).cyl(0.6, 0.7, 0.9, W.stone, { x: s * w, y: 0.3 }, 9).ball(0.5, '#ffd27a', { x: s * w, y: 6.6, glow: 1, vary: 0 }, 1).cyl(0.5, 0.36, 0.3, W.dark, { x: s * w, y: 6.15 }, 9); for (let i = 0; i < 3; i++) k.cyl(0.42, 0.42, 0.16, ['#e8432e', W.cream, '#1f9fc4'][i], { x: s * w, y: 2.2 + i * 0.5 }, 9); }
  k.box(w * 2 + 0.6, 0.34, 0.34, W.dark, { y: 5.9 }); const n = 18, c = (w * 2 - 0.8) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) k.box(c, 0.52, 0.1, (i + j) & 1 ? '#2b2440' : '#fff8ea', { x: (i - n / 2 + 0.5) * c, y: 5.44 - j * 0.52, vary: 0, glow: (i + j) & 1 ? 0 : 0.3 });
  for (let i = 0; i < 13; i++) k.add(new THREE.ConeGeometry(0.24, 0.6, 3), ['#e8432e', '#f2b63c', '#3fa34d', '#1f9fc4', '#ee6fa8'][i % 5], { x: (i - 6) * w / 6.6, y: 4.36, rx: Math.PI, sz: 0.3, glow: 0.25 });
  k.pop(); for (const s of [-1, 1]) glows.push({ x: x + Math.cos(yaw) * s * w, z: z - Math.sin(yaw) * s * w, r: 6, c: '#ff9a3c' });
}
export function createProps(scene) {
  glows = []; const T = cur.track, D = T.def, S = T.scene, M = T.main, ks = new Kits(), r = mulberry(55), snow = !!D.snow; let sail = null;
  for (const h of S.houses) if (h.mill) sail = windmill(ks.at(h.x, h.z), h); else cottage(ks.at(h.x, h.z), h, snow ? '#eef3fb' : [W.red, W.teal, '#b8693f'][h.roof % 3]);
  for (const h of S.hay) { const k = ks.at(h.x, h.z); k.push(h.x, ground(h.x, h.z), h.z, h.ry, 0, 0, h.s); k.cyl(1.05, 1.25, 1, W.straw, { y: 0.4 }, 11).add(new THREE.ConeGeometry(1.35, 1.3, 11), '#f2cc66', { y: 1.45 }).cyl(0.05, 0.05, 1, W.dark, { y: 2.1 }, 5).pop(); shadeSpot(h.x, h.z, 2.8, 0.5); }
  for (const l of S.lamps) lantern(ks.at(l.x, l.z), l.x, l.z, l.yaw);
  const caps = [['#e8485a', '#fff3e0'], ['#5b7be8', '#b9f3ff'], ['#9a55dd', '#ffd0ff'], ['#27a7a8', '#d5fff2']];
  S.mush.forEach((m, i) => { mushroom(ks.at(m.x, m.z), m.x, m.z, m.h, m.R, caps[m.c][0], caps[m.c][1], 0.75); shadeSpot(m.x, m.z, 3.5, 0.5); glows.push({ x: m.x, z: m.z, r: 5, c: i & 1 ? '#4a7dff' : '#a04dff' }); });
  if (D.mush) for (let i = 0; i < 260; i++) { const j = r() * M.n | 0, o = (r() < 0.5 ? 1 : -1) * (M.half + 0.9 + r() * 5), x = M.X[j] - M.TZ[j] * o, z = M.Z[j] + M.TX[j] * o; if (T.edgeAt(x, z) < 0.8 || T.waterAt(x, z) > ground(x, z)) continue; const c = caps[i & 3], s = 0.13 + r() * 0.24; ks.at(x, z).cyl(s * 0.3, s * 0.4, s * 2, '#f1e3cf', { x, y: ground(x, z) + s, z }, 5).add(new THREE.SphereGeometry(s, 7, 4, 0, 6.283, 0, 1.6), c[0], { x, y: ground(x, z) + s * 1.7, z, glow: 0.6 }); }
  // kerb logs: striped so bends read from far away, softly lit at night
  const stripe = snow ? ['#d8433a', '#fff6ea'] : D.mush ? ['#48e0e8', '#8a5cf0'] : ['#e8573f', '#fff4dc'];
  for (const c of S.curbs) ks.at(c.x, c.z).push(c.x, ground(c.x, c.z), c.z, c.yaw).box(0.42, 0.34, 1.9, stripe[c.n & 1], { y: 0.06, vary: 0.05, glow: D.mush ? 0.5 : 0.2 }).pop();
  for (const s of S.signs) { const k = ks.at(s.x, s.z); k.push(s.x, ground(s.x, s.z), s.z, s.yaw).cyl(0.09, 0.1, 1.5, W.dark, { y: 0.6 }, 6).box(1.9, 1.15, 0.12, '#fff4dc', { y: 1.6, glow: 0.25, vary: 0 }).box(2.04, 1.29, 0.08, W.dark, { y: 1.6, z: -0.04 }); const q = s.left ? 1 : -1; for (const h of [-0.42, 0.28]) for (const u of [-1, 1]) k.box(0.62, 0.17, 0.06, '#e0452f', { x: -q * h * 0.9, y: 1.6 + u * 0.19, z: 0.08, rz: q * u * 0.8, glow: 0.5, vary: 0 }); k.pop(); }
  for (const o of S.rocks) if (o.r) { const s = o.r, k = ks.at(o.x, o.z), y = ground(o.x, o.z); k.ball(s, snow ? '#7d8296' : '#9da09a', { x: o.x, y: y + s * 0.15, z: o.z, sy: 0.7, sx: 1.2, ry: o.ry, vary: 0.15 }); if (s > 0.6) k.ball(s * 0.8, snow ? '#f4f7ff' : '#7ba04a', { x: o.x, y: y + s * 0.55, z: o.z, sy: 0.35, sx: 1.2, ry: o.ry }); }
  for (const c of S.crystals) { const k = ks.at(c.x, c.z); k.push(c.x, ground(c.x, c.z), c.z, c.ry, 0, 0, c.s); for (let i = 0; i < 5; i++) { const a = i * 1.26, l = i ? 1.2 + (i % 3) * 0.5 : 2.6; k.push(Math.cos(a) * (i ? 0.45 : 0), 0, Math.sin(a) * (i ? 0.45 : 0), 0, Math.sin(a) * 0.4 * (i ? 1 : 0), -Math.cos(a) * 0.4 * (i ? 1 : 0)); k.cyl(0.24, 0.3, l, i & 1 ? '#7fd8ff' : '#a9b8ff', { y: l / 2, ring: 0.3, glow: 0.8 }, 6).add(new THREE.ConeGeometry(0.24, 0.5, 6), '#d6f4ff', { y: l + 0.24, ring: 0.45, glow: 1 }).pop(); } k.pop(); }
  arch(ks.at(M.X[0], M.Z[0]), T);
  // ramps: planks on a wedge that follow the road
  for (const f of T.ramps) { const p = f.path, n = Math.ceil((f.s1 - f.s0) / 1.1); for (let i = 0; i < n; i++) { const m = lerpN(f.s0, f.s1, (i + 0.5) / n), j = Math.round(m / p.st) % p.n, t = (i + 0.5) / n, h = f.h * t * t * (1.6 - 0.6 * t), s = f.h * (3.2 * t - 1.8 * t * t) / (f.s1 - f.s0), x = p.X[j], z = p.Z[j], k = ks.at(x, z); k.push(x, p.Y[j] + h, z, Math.atan2(p.TX[j], p.TZ[j]), -Math.atan(s), 0); k.box(f.w * 2, 0.16, (f.s1 - f.s0) / n + 0.05, i & 1 ? '#a86a3c' : '#c08552', { y: 0.0, vary: 0.12 }); if (i > 0) k.box(f.w * 1.2, 0.05, 0.22, '#ffd35a', { y: 0.1, glow: 0.8, vary: 0 }); for (const q of [-1, 1]) k.box(0.3, 0.34, (f.s1 - f.s0) / n + 0.05, stripe[i & 1], { x: q * f.w, y: 0.08, glow: 0.4 }).box(0.24, h + 0.3, 0.24, W.dark, { x: q * (f.w - 0.2), y: -h / 2 - 0.1 }); k.pop(); } }
  for (const p of T.paths) if (p.deck) for (let i = 1; i < p.n - 1; i++) { const x = p.X[i], z = p.Z[i], y = p.Y[i], k = ks.at(x, z); if (ground(x, z) > y + 0.02) continue; k.push(x, y, z, Math.atan2(p.TX[i], p.TZ[i])); k.box(p.half * 2 + 0.5, 0.14, 0.9, i % 2 ? '#8f5f3c' : '#a87248', { y: -0.05, vary: 0.2 }); if (i % 5 === 0) for (const s of [-1, 1]) k.cyl(0.13, 0.15, 3, W.dark, { x: s * (p.half + 0.35), y: -0.7 }, 6).ball(0.19, '#7ff0ff', { x: s * (p.half + 0.35), y: 0.95, glow: 1, vary: 0 }, 1); k.pop(); if (i % 5 === 0) glows.push({ x, z, r: 3.4, c: '#3fd0ff', y: y + 0.08 }); }
  for (const P of D.ponds || []) { for (let i = 0; i < 90; i++) { const a = Math.floor(i / 10) * 0.75 + r() * 0.42, d = P.r - 1.6 + r() * 1.8, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, H = 1.1 + r() * 0.9, k = ks.at(x, z); if (T.edgeAt(x, z) < 1) continue; k.add(new THREE.ConeGeometry(0.05, H, 3), '#6fa548', { x, y: P.y + H / 2 - 0.2, z, rz: (r() - 0.5) * 0.3 }); if (i % 3 === 0) k.cyl(0.07, 0.07, 0.36, '#7a4526', { x, y: P.y + H - 0.15, z }, 6); }
    for (let i = 0; i < 34; i++) { const a = i * 2.4, d = 4 + r() * (P.r - 7), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, s = 0.4 + r() * 0.6, k = ks.at(x, z); if (T.edgeAt(x, z) < 1) continue; k.add(new THREE.CircleGeometry(s, 12, 0.3, 5.7), '#4f9f4a', { x, y: P.y + 0.05, z, rx: -1.571, ry: a }); if (i % 3 === 0) for (let j = 0; j < 6; j++) k.add(new THREE.ConeGeometry(0.09, 0.3, 4), '#ff9ccb', { x: x + Math.cos(j * 1.047) * 0.12, z: z + Math.sin(j * 1.047) * 0.12, y: P.y + 0.18, rz: -Math.cos(j * 1.047) * 0.7, rx: Math.sin(j * 1.047) * 0.7, glow: 0.4 }); } }
  // hot-air lanterns drifting over the finish, a landmark you can steer by
  const sky = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.5, d = 46 + i * 15, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 38 + (i % 3) * 11, c = ['#e8573f', '#f2b63c', '#1f9fc4', '#7a4fd8', '#ee6fa8', '#3fa34d', '#fff1d6'][i]; sky.push(x, y, z, a, 0, 0, 1.5 + (i % 2) * 0.6); sky.ball(3, c, { sy: 1.15, glow: 0.5 }, 2); for (let j = 0; j < 8; j++) sky.add(new THREE.TorusGeometry(3.03, 0.09, 4, 14, 2.6), '#fff4dc', { ry: j * 0.785, rz: -1.3, sy: 1.15, glow: 0.4 }); sky.cyl(1.1, 0.7, 1, '#fff4dc', { y: -3.4 }, 10).box(1.3, 0.9, 1.3, W.wood, { y: -5.6 }); for (const u of [-0.55, 0.55]) for (const v of [-0.55, 0.55]) sky.box(0.05, 1.8, 0.05, W.dark, { x: u, z: v, y: -4.5 }); sky.pop(); }

  const ring = { value: 0.8 }, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uRing = ring;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; varying vec2 vGlow; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vWP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uPlayer; varying vec2 vGlow; varying vec3 vWP; uniform float uRing;\n${NIGHT_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 raw = diffuseColor.rgb; diffuseColor.rgb = nightTone(raw, vec3(.52, .60, .98), .6);')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float hd = distance(cameraPosition, uPlayer + vec3(0., 1., 0.)), dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float keep = max(smoothstep(2.2, 4.6, length(vViewPosition.xy)), smoothstep(hd - 2.2, hd - .6, vViewPosition.z)) * smoothstep(1.5, 4., vViewPosition.z); if (dn > keep) discard; } // never hide the hero`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += raw * (vGlow.x * uNight * (1.9 + .25 * sin(uTime * 5. + vWP.x * 3. + vWP.z)) + vGlow.y * uRing * (2.6 + .8 * sin(uTime * 3. + vWP.x)));');
  };
  scene.add(...ks.meshes(mat)); const air = new THREE.Mesh(sky.build(), mat); scene.add(air); let s = null;
  if (sail) { s = new THREE.Mesh(sail.geo, mat); s.position.set(sail.x, sail.y, sail.z); s.rotation.y = sail.ry; s.scale.setScalar(1.25); s.castShadow = true; scene.add(s); }
  // Light pools: one draped additive mesh, cheaper than real point lights
  const gp = [], gc = [], gu = [], n = 6;
  for (const g of glows) { const c = lin(g.c); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const u = (i + a) / n * 2 - 1, v = (j + b) / n * 2 - 1, X = g.x + u * g.r, Z = g.z + v * g.r; gp.push(X, g.y ?? ground(X, Z) + 0.12, Z); gc.push(c.r, c.g, c.b); gu.push(u, v); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2));
  const pools = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight }, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec3 vC; varying vec2 vU; void main(){ vC = color; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uNight; varying vec3 vC; varying vec2 vU; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vC * d * d * .5 * uNight, 1.);\n#include <colorspace_fragment>\n}' }));
  pools.renderOrder = 2; scene.add(pools);
  return { mat, update(dt) { if (s) s.rotation.z += dt * 0.55; air.position.y = Math.sin(U.uTime.value * 0.35) * 1.6; air.rotation.y = U.uTime.value * 0.004; pools.visible = U.uNight.value > 0.02; } };
}
const lerpN = (a, b, t) => a + (b - a) * t;
