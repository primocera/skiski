// Pixel textures, all painted by code. 24 pixels to a metre, 128 px tiles in one array texture.
import * as THREE from 'three';
import { mulberry, clamp, lerp } from './map.js';
export const PXM = 24, T = 128, L = { soft: 0, brick: 1, plank: 2, rock: 3, bark: 4, metal: 5, cloth: 6, shingle: 7, flag: 8, grass: 9, dirt: 10, litter: 11, pond: 12, stone: 13 };
let arr, noiseT, leafT;
const wrapN = (r, p) => { const g = new Float32Array(p * p); for (let i = 0; i < p * p; i++) g[i] = r(); return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let a = x - ix, b = y - iy; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const m = (u, v) => g[(((v % p) + p) % p) * p + ((u % p) + p) % p]; return lerp(lerp(m(ix, iy), m(ix + 1, iy), a), lerp(m(ix, iy + 1), m(ix + 1, iy + 1), a), b); }; };
export function layers() {
  if (arr) return arr;
  const D = new Uint8Array(T * T * 4 * 14);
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
  paint(L.stone, (x, y) => { const a = f(x, y), b = n32(x / 4 + n16(x / 8, y / 8) * 3, y / 4), w = px(x, y); let t = 0.62 + step(a, 7) * 0.62; if (b > 0.66) t *= 0.74; else if (b < 0.3) t *= 1.14; if (w < 0.03) t *= 0.78; else if (w > 0.96) t *= 1.1; return t; });
  { // things under water, 4 x 4 pictures of 32 px: weeds, fish, leaves and specks (linear colour)
    const o = L.pond * T * T, dot = (x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x > 127 || y > 127) return; const i = (o + y * T + x) * 4; for (let q = 0; q < 3; q++) D[i + q] = c[q] * 255; D[i + 3] = a * 255; };
    for (let k = 0; k < 4; k++) { const X = k * 32 + 16; for (let b = 0; b < 9 + k * 2; b++) { const a = (r() - 0.5) * 2.2, len = 8 + r() * 15, ox = X + (r() - 0.5) * 11, tone = 0.6 + r() * 0.6, c = r() < 0.35 ? [0.42 * tone, 0.44 * tone, 0.12 * tone] : [0.22 * tone, 0.40 * tone, 0.16 * tone]; for (let q = 0; q < len; q++) { const s = q / len; dot(ox + a * q * 0.5 * s, 3 + q, c, 0.95 - s * 0.35); if (s < 0.45) dot(ox + a * q * 0.5 * s + 1, 3 + q, c, 0.7); } } }
    for (let k = 0; k < 4; k++) { const X = k * 32 + 16, Y = 48, c = k < 2 ? [0.05, 0.10, 0.34] : k === 2 ? [0.05, 0.08, 0.09] : [0.26, 0.13, 0.05]; for (let x = -10; x <= 10; x++) { const w = x < -6 ? (-x - 5) * 0.8 : 3.6 * Math.sqrt(Math.max(0, 1 - ((x - 1.5) / 9) ** 2)); for (let y = -w; y <= w; y++) dot(X + x, Y + y + x * 0.25, y > 0.5 ? c.map(v => v * 1.7) : c, 0.95); } }
    for (let k = 0; k < 4; k++) { const X = k * 32, Y = 64; for (let i = 0; i < 2 + k; i++) { const x = X + 5 + r() * 20, y = Y + 6 + r() * 20, a = r() * 6.28, n = 3 + r() * 5; for (let q = 0; q < n; q++) { dot(x + Math.cos(a) * q, y + Math.sin(a) * q, [0.05, 0.08, 0.07]); if (q > 0 && q < n - 1) dot(x + Math.cos(a) * q, y + Math.sin(a) * q + 1, [0.09, 0.13, 0.10], 0.8); } } }
  }
  arr = new THREE.DataArrayTexture(D, T, T, 14); arr.wrapS = arr.wrapT = THREE.RepeatWrapping; arr.magFilter = THREE.NearestFilter; arr.minFilter = THREE.LinearMipmapLinearFilter; arr.generateMipmaps = true; arr.needsUpdate = true; return arr;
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
  { // tile 0: a bunch of round leaf clumps, lit on top, dark below; the low ones lie in front
    const B = []; for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = 25 * Math.sqrt(r()); B.push([32 + Math.cos(a) * d, 32 + Math.sin(a) * d * 0.95, 4.1 + r() * 2.1, r()]); } B.sort((a, b) => b[1] - a[1]);
    for (const [cx, cy, R, k] of B) for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) { const q = Math.hypot(x, y) / R; let u = y / R * 0.8 + x / R * 0.35; if (q > 0.72 + r() * 0.42) continue; const spot = r(); u += ((Math.floor((cx + x + y) / 2) * 7 + Math.floor((cy + y) / 2) * 13) % 5 - 2) * 0.17; dot(cx + x, cy + y, clamp(122 + u * 88 + k * 30 + (spot > 0.8 ? 30 : spot < 0.2 ? -30 : 0) - (q > 0.85 && u < 0.1 ? 46 : 0), 22, 250)); }
  }
  for (let s = 0; s < 9; s++) { let x = 68 + s * 6.4 + r() * 3, k = 0; const len = 34 + r() * 30, tone = 105 + r() * 60; while (k < len) { const side = r() < 0.5 ? 1 : -1, v = tone + r() * 75, L = 3 + (r() * 3 | 0); for (let q = 0; q < L; q++) { dot(x + side * q * 0.45, 63 - k - q, v); dot(x + side * q * 0.45 + 1, 63 - k - q, v + 22); } k += 1 + r() * 2.4; x += (r() - 0.5) * 0.7; } }
  for (let i = 0; i < 60; i++) { const y = 6 + r() * 52, half = (64 - y) * 0.46, x = 160 + (r() - 0.5) * 2 * half; for (let k = 0; k < 9; k++) { const s = x > 160 ? 1 : -1; dot(x + k * s * 0.8, y - k * 0.55, 130 + r() * 100); dot(x + k * s * 0.8, y - k * 0.55 - 1, 110 + r() * 50); } }
  for (let y = 0; y < h; y++) for (let x = 192; x < 256; x++) dot(x, y, 215);
  leafT = new THREE.DataTexture(D, w, h); leafT.magFilter = THREE.NearestFilter; leafT.minFilter = THREE.LinearFilter; leafT.generateMipmaps = false; leafT.needsUpdate = true; return leafT;
}
// Grass cards, 8 tiles of 24 x 64 px. r: from dark foot to lit tip, g: 0 leaf, 1 brown head, .5 dry. 0-3 tufts and 4 a dead shrub (lower half), 5-7 reeds with cattails
let grassT; export function grassTexture() {
  if (grassT) return grassT;
  const w = 192, h = 64, D = new Uint8Array(w * h * 4), r = mulberry(12), dot = (t, x, y, v, k = 0) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x > 23 || y >= h) return; const i = (y * w + t * 24 + x) * 4; D[i] = clamp(v) * 255; D[i + 1] = k * 255; D[i + 3] = 255; };
  const blade = (t, x, bend, len, top, wide, k = 0, lo = 0.05) => { for (let q = 0; q < len; q++) { const s = q / len, X = x + bend * s * s, v = lo + (top - lo) * Math.pow(s, 0.9); dot(t, X, q, v, k); if (s < wide) dot(t, X + (bend > 0 ? -1 : 1), q, v * 0.8, k); } };
  for (let t = 0; t < 4; t++) for (const [cx, big] of t & 1 ? [[7, 0.92], [16.5, 1.05]] : [[6, 1], [12.5, 0.8], [18, 0.95]]) { // two or three fans, each from one dark foot
    const n = t & 1 ? 6 : 5; for (let q = 0; q < 2; q++) for (let b = 0; b < n - q; b++) { const u = (b + 0.5) / (n - q) * 2 - 1; blade(t, cx + u * 1.6, u * 4.2 + (r() - 0.5) * 2, (q ? 14 : 21) * big * (1 - Math.abs(u) * 0.3) * (0.82 + r() * 0.24), (q ? 0.62 : 0.98) + (r() - 0.5) * 0.26, 0.8); }
    for (let y = 0; y < 5; y++) for (let x = -2.5 + y * 0.5; x <= 2.5 - y * 0.5; x++) dot(t, cx + x, y, 0.03 + y * 0.03);
  }
  for (let b = 0; b < 15; b++) { const u = b / 14 * 2 - 1; blade(4, 12 + u * 3, u * 10, 16 * (1 - Math.abs(u) * 0.35) + r() * 5, 0.42 + r() * 0.2, 0.3, 0.5); }
  for (let t = 5; t < 8; t++) { for (let b = 0; b < 8; b++) blade(t, 5 + b * 2 + r() * 2, (r() - 0.5) * 7, 24 + r() * 16, 0.62 + r() * 0.3, 0.6); const n = t === 7 ? 0 : t === 6 ? 1 : 2; for (let b = 0; b < n; b++) { const x = Math.round(n === 1 ? 12 : 7 + b * 9 + r() * 2), H = 44 + Math.round(r() * 12); for (let y = 0; y < H; y++) { const v = 0.1 + 0.62 * y / H; dot(t, x, y, v); dot(t, x + 1, y, v * 0.75); } for (let y = 0; y < 7; y++) for (let q = 0; q <= 2; q++) if (!(q === 2 && (y === 0 || y === 6))) dot(t, x + q, H - 9 + y, q === 2 ? 0.75 : q === -1 ? 0.35 : 0.55, 1); } }
  grassT = new THREE.DataTexture(D, w, h); grassT.magFilter = THREE.NearestFilter; grassT.minFilter = THREE.NearestFilter; grassT.generateMipmaps = false; grassT.needsUpdate = true; return grassT;
}
