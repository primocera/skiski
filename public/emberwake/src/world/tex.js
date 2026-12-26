// Pixel textures, all painted by code. 24 pixels to a metre, 128 px tiles in one array texture.
import * as THREE from 'three';
import { mulberry, clamp, lerp } from './map.js';
export const PXM = 24, T = 128, L = { soft: 0, brick: 1, plank: 2, rock: 3, bark: 4, metal: 5, cloth: 6, shingle: 7, flag: 8, grass: 9, dirt: 10, litter: 11 };
let arr, noiseT, leafT;
const wrapN = (r, p) => { const g = new Float32Array(p * p); for (let i = 0; i < p * p; i++) g[i] = r(); return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let a = x - ix, b = y - iy; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const m = (u, v) => g[(((v % p) + p) % p) * p + ((u % p) + p) % p]; return lerp(lerp(m(ix, iy), m(ix + 1, iy), a), lerp(m(ix, iy + 1), m(ix + 1, iy + 1), a), b); }; };
export function layers() {
  if (arr) return arr;
  const D = new Uint8Array(T * T * 4 * 12);
  const paint = (l, fn) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = fn(x, y), i = (l * T * T + y * T + x) * 4, k = Array.isArray(v) ? v : [v, v, v]; for (let c = 0; c < 3; c++) D[i + c] = clamp(k[c] / 1.4) * 255; D[i + 3] = 255; } };
  const r = mulberry(5), n8 = wrapN(r, 8), n16 = wrapN(r, 16), n32 = wrapN(r, 32), n64 = wrapN(r, 64), px = wrapN(r, 128), step = (v, n) => Math.floor(v * n) / n;
  const f = (x, y) => n8(x / 16, y / 16) * 0.4 + n16(x / 8, y / 8) * 0.35 + n32(x / 4, y / 4) * 0.25;
  paint(L.soft, (x, y) => 0.86 + step(f(x, y), 6) * 0.28);
  { // bricks 16 x 8 px
    const tone = []; for (let i = 0; i < 16 * 8; i++) tone.push(0.74 + r() * 0.42);
    paint(L.brick, (x, y) => { const row = y >> 3, X = (x + (row & 1) * 8) % T, col = X >> 4, u = X & 15, v = y & 7; if (u === 0 || v === 0) return 0.42; let t = tone[row * 8 + col]; if (v === 7 || u === 1) t *= 1.16; if (v === 1 || u === 15) t *= 0.8; const chip = n64(x / 2, y / 2); if (chip > 0.86) t *= 0.66; const m = n16(x / 8, y / 8) > 0.72 && px(x, y) > 0.4; t *= 0.92 + px(x, y) * 0.14; return m ? [t * 0.8, t * 0.98, t * 0.66] : [t * 1.02, t, t * 0.96]; });
  }
  { const tone = []; for (let i = 0; i < 16; i++) tone.push(0.82 + r() * 0.3); // boards run along v
    paint(L.plank, (x, y) => { const b = x >> 3, u = x & 7, cut = (y + b * 37) % 64; if (u === 0) return 0.38; if (cut === 0) return 0.45; let t = tone[b] * (0.86 + 0.26 * n32((x * 1.0), y / 16)); if (u === 1) t *= 1.14; if ((cut === 3 || cut === 61) && (u === 2 || u === 6)) t = 0.42; return t; }); }
  { const pts = []; for (let i = 0; i < 34; i++) pts.push([r() * T, r() * T, r()]);
    paint(L.rock, (x, y) => { let a = 1e9, b = 1e9, id = 0; pts.forEach((p, i) => { const dx = Math.abs(x + n16(x / 8, y / 8) * 8 - 4 - p[0]), dy = Math.abs(y - p[1]) * 1.5, d = Math.hypot(Math.min(dx, T - dx), Math.min(dy, T * 1.5 - dy)); if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d; }); const p = pts[id]; let t = 0.74 + p[2] * 0.3 + ((((y - p[1] + T * 1.5) % T) - T / 2) / T) * 0.9 * 0.5; if (b - a < 1.6) t *= 0.62; else if (b - a < 3) t *= 1.1; return t * (0.9 + step(f(x * 2, y * 2), 4) * 0.24); }); }
  paint(L.bark, (x, y) => { const v = n64(x / 2 + n16(x / 8, y / 8) * 3, y / 12 * 1.5 % 64); return 0.6 + step(v, 5) * 0.62; });
  paint(L.metal, (x, y) => { let t = 0.8 + step(f(x, y), 5) * 0.3; if (x % 32 < 2 || y % 32 < 2) t *= 0.75; if (x % 16 === 5 && y % 32 === 5) t = 1.3; const rust = n16(x / 8, y / 8); return rust > 0.6 ? [t * 1.12, t * 0.8, t * 0.62] : t; });
  paint(L.cloth, (x, y) => (0.84 + ((x + y) & 1) * 0.06) * (0.9 + n8(x / 16, y / 32) * 0.3));
  paint(L.shingle, (x, y) => { const row = Math.floor(y / 10.67), X = (x + (row & 1) * 5) % T, u = X % 10, v = y - row * 10.67; const t = 0.72 + n64(Math.floor(X / 10) * 1.7, row * 2.3) * 0.5; return v < 1.2 || u === 0 ? t * 0.55 : v > 8 ? t * 1.14 : t; });
  { // flagstones: random splits of the tile
    const id = new Int16Array(T * T), tone = []; const split = (x, y, w, h) => { if ((w > 34 || h > 34 || (w > 22 && h > 14 && r() < 0.6)) && Math.max(w, h) > 18) { if (w > h) { const c = Math.round(w * (0.35 + r() * 0.3)); split(x, y, c, h); split(x + c, y, w - c, h); } else { const c = Math.round(h * (0.35 + r() * 0.3)); split(x, y, w, c); split(x, y + c, w, h - c); } } else { tone.push(0.78 + r() * 0.34); for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) id[(y + b) * T + x + a] = tone.length - 1; } }; split(0, 0, T, T);
    const g = (x, y) => id[((y + T) % T) * T + (x + T) % T];
    paint(L.flag, (x, y) => { const k = g(x, y); if (g(x - 1, y) !== k || g(x, y - 1) !== k) return [0.42, 0.44, 0.36]; let t = tone[k]; if (g(x - 2, y) !== k || g(x, y - 2) !== k) t *= 1.15; if (g(x + 1, y) !== k || g(x, y + 1) !== k) t *= 0.84; const c = n16(x / 8, y / 8); if (Math.abs(c - 0.5) < 0.014 && tone[k] > 0.95) t *= 0.62; return t * (0.9 + px(x, y) * 0.16); }); }
  paint(L.grass, (x, y) => { const v = n64(x / 2, y / 4), w = px(x, y); return v > 0.66 ? 1.2 : v < 0.3 ? 0.74 : 0.92 + (w > 0.8 ? 0.16 : 0); });
  paint(L.dirt, (x, y) => { let t = 0.84 + step(f(x, y), 5) * 0.32; const w = px(x, y), v = n64(x / 2, y / 2); if (w > 0.955) t *= 1.25; else if (w < 0.03) t *= 0.7; if (v > 0.88) t *= 1.14; return t; });
  paint(L.litter, (x, y) => { const v = n64(x / 2, y / 2), w = px(x, y); return v > 0.7 ? [1.2, 0.95, 0.6] : v < 0.25 ? 0.6 : 0.85 + w * 0.2; });
  arr = new THREE.DataArrayTexture(D, T, T, 12); arr.wrapS = arr.wrapT = THREE.RepeatWrapping; arr.magFilter = THREE.NearestFilter; arr.minFilter = THREE.LinearMipmapLinearFilter; arr.generateMipmaps = true; arr.needsUpdate = true; return arr;
}
export function noiseTexture() { // r: soft clouds, g: cell edges (caustics), b: fine, a: random pixels
  if (noiseT) return noiseT;
  const n = 256, D = new Uint8Array(n * n * 4), r = mulberry(9), a8 = wrapN(r, 8), a16 = wrapN(r, 16), a32 = wrapN(r, 32), a64 = wrapN(r, 64), C = 14, pts = []; for (let i = 0; i < C * C; i++) pts.push([r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4, cx = u * C, cy = v * C; let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const ix = Math.floor(cx) + w, iy = Math.floor(cy) + q, p = pts[((iy + C) % C) * C + (ix + C) % C], d = Math.hypot(ix + p[0] - cx, iy + p[1] - cy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    D[i] = (a8(u * 8, v * 8) * 0.5 + a16(u * 16, v * 16) * 0.3 + a32(u * 32, v * 32) * 0.2) * 255; D[i + 1] = clamp(1 - (b - a) * 2.6) * 255; D[i + 2] = (a32(u * 32, v * 32) * 0.5 + a64(u * 64, v * 64) * 0.5) * 255; D[i + 3] = r() * 255;
  }
  noiseT = new THREE.DataTexture(D, n, n); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = THREE.LinearFilter; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.generateMipmaps = false;
  // the smaller copies are made here and there are only two of them: with the full set an iPhone read far too small ones, and stone and grass came out flat with a grid of dashes
  { let q = D, w = n; noiseT.mipmaps = [{ data: D, width: n, height: n }]; for (let l = 0; l < 2; l++) { const h = w / 2, o = new Uint8Array(h * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) { const i = (y * 2 * w + x * 2) * 4 + c; o[(y * h + x) * 4 + c] = (q[i] + q[i + 4] + q[i + w * 4] + q[i + w * 4 + 4] + 2) >> 2; } noiseT.mipmaps.push({ data: o, width: h, height: h }); q = o; w = h; } }
  noiseT.needsUpdate = true; return noiseT;
}
// Leaf cards, 4 tiles of 64 px: broad leaves, willow strands, pine sprays, plain
export function leafTexture() {
  if (leafT) return leafT;
  const w = 256, h = 64, D = new Uint8Array(w * h * 4), r = mulberry(77), dot = (x, y, v) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; D[i] = D[i + 1] = D[i + 2] = v; D[i + 3] = 255; };
  for (let i = 0; i < 92; i++) { const a = r() * 6.283, d = 25 * Math.sqrt(r()), x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d, dx = r() < 0.5 ? 1 : -1, v = 130 + r() * 90; for (let k = 0; k < 5; k++) for (let q = -(k === 0 || k === 4 ? 0 : 1); q <= (k === 0 || k === 4 ? 0 : 1); q++) dot(x + k * dx, y + q + k * 0.4, v + (q > 0 ? 35 : q < 0 ? -35 : 0)); }
  for (let s = 0; s < 9; s++) { let x = 68 + s * 6.4 + r() * 3, k = 0; const len = 34 + r() * 30, tone = 105 + r() * 60; while (k < len) { const side = r() < 0.5 ? 1 : -1, v = tone + r() * 75, L = 3 + (r() * 3 | 0); for (let q = 0; q < L; q++) { dot(x + side * q * 0.45, 63 - k - q, v); dot(x + side * q * 0.45 + 1, 63 - k - q, v + 22); } k += 1 + r() * 2.4; x += (r() - 0.5) * 0.7; } }
  for (let i = 0; i < 60; i++) { const y = 6 + r() * 52, half = (64 - y) * 0.46, x = 160 + (r() - 0.5) * 2 * half; for (let k = 0; k < 9; k++) { const s = x > 160 ? 1 : -1; dot(x + k * s * 0.8, y - k * 0.55, 130 + r() * 100); dot(x + k * s * 0.8, y - k * 0.55 - 1, 110 + r() * 50); } }
  for (let y = 0; y < h; y++) for (let x = 192; x < 256; x++) dot(x, y, 215);
  leafT = new THREE.DataTexture(D, w, h); leafT.magFilter = THREE.NearestFilter; leafT.minFilter = THREE.LinearFilter; leafT.generateMipmaps = false; leafT.needsUpdate = true; return leafT;
}
