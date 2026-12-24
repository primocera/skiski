// Shared ground truth: helpers, layout of the village, terrain height and the uniforms every shader reads.
import * as THREE from 'three';

const coarse = matchMedia('(pointer: coarse)').matches, forced = new URLSearchParams(location.search).get('q');
export const MOBILE = coarse;
export const QUALITY = forced === null ? (coarse ? 0 : 1) : +forced; // 0 phone, 1 desktop

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function angleDelta(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);

// ---------- village layout: metres, +Y up, north is -Z ----------
export const WORLD_R = 78;
export const L = {
  spawn: { x: 0, z: 17 }, tree: { x: -4, z: -10 }, sleigh: { x: 8.5, z: 7.5, ry: -2.5 }, santa: { x: 5.2, z: 9 },
  workshop: { x: 24, z: -5 }, pond: { x: -31, z: 15, r: 12.5 }, dig: { x: 37, z: 29, r: 12 }, grove: { x: 45, z: -28, r: 11 },
  boxes: { x: -21, z: 44 }, dasher: { x: 20, z: 44 }, tower: { x: 12, z: -47 },
};
const curve = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[2], p[1])), false, 'centripetal'); return c; };
export const SLIDE = curve([[-57, -19, 17], [-61, -34, 15.2], [-52, -50, 12.4], [-35, -55, 9.4], [-21, -46, 6.2], [-24, -32, 3.2], [-19, -21, 0.7]]);
const CLIMB = curve([[-14, -8, 0], [-26, -9, 0.6], [-38, -8, 5], [-49, -11, 11.5], [-57, -18, 17]]);
export const slideLen = SLIDE.getLength();
const sampled = (c, n) => { const o = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); o.push([p.x, p.z, p.y]); } return o; };
const SL = sampled(SLIDE, 46), CL = sampled(CLIMB, 24), RUN = [[0, 6, 0], [0, 100, 0]];
const near = [0, 0];
function poly(P, x, z) { // distance and height of the closest point on a polyline
  let best = 1e9, h = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; h = a[2] + (b[2] - a[2]) * t; }
  }
  near[0] = best; near[1] = h; return near;
}
export const PATHS = [
  [[0, 40], [0, 22], [0, 14]], [[-9, 2], [-20, 9], [-24, 13]], [[-9, -5], [-26, -9], [-38, -8], [-49, -11], [-57, -18]],
  [[9, 4], [20, 16], [30, 25]], [[6, -12], [10, -26], [12, -36]], [[13, -14], [26, -22], [37, -26]], [[0, 24], [-10, 34], [-18, 41]], [[0, 26], [10, 36], [18, 42]],
];
export function pathDist(x, z) { let b = 1e9; for (const p of PATHS) { const d = poly(p.map ? p : p, x, z)[0]; if (d < b) b = d; } return Math.min(b, Math.max(0, Math.hypot(x, z) - 11.5)); }
const flats = [[0, 0, 15, 11, 0], [24, -5, 9, 9, 0], [L.pond.x, L.pond.z, 13, 7, -0.35], [L.grove.x, L.grove.z, 11, 9, 1.4], [L.boxes.x, L.boxes.z, 7, 8, 0.4], [L.tower.x, L.tower.z, 6, 8, 1], [L.dig.x, L.dig.z, 5, 14, 0.7]];
export function heightAt(x, z) {
  const r = Math.hypot(x, z);
  let h = Math.sin(x * 0.075 + 1.1) * Math.cos(z * 0.068) * 1.5 + Math.sin(x * 0.034 - z * 0.041) * 1.7 + Math.sin(x * 0.19 + z * 0.13) * 0.28 + 0.6;
  h += 14 * Math.exp(-((x + 55) ** 2 + (z + 27) ** 2) / 420);
  h += smooth(62, 100, r) * 20;
  for (const f of flats) { const d = Math.hypot(x - f[0], z - f[1]); if (d < f[2] + f[3]) h = lerp(f[4], h, smooth(f[2], f[2] + f[3], d)); }
  let n = poly(RUN, x, z); if (n[0] < 15) h = lerp(n[1], h, smooth(5, 15, n[0]));
  if (x < -8 && z < 6) {
    n = poly(CL, x, z); if (n[0] < 9) h = lerp(n[1], h, smooth(2.4, 9, n[0]));
    n = poly(SL, x, z); if (n[0] < 10) h = lerp(n[1] + smooth(1.9, 4.4, n[0]) * 1.5 - 0.15, h, smooth(4.2, 10, n[0]));
  }
  return h;
}
export function slideDist(x, z) { return x < -8 && z < 0 ? poly(SL, x, z)[0] : 99; }
export function normalAt(x, z, out = new THREE.Vector3()) { const e = 0.5; return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); }

// one set of uniform objects shared by reference between all custom shaders
export const U = {
  uTime: { value: 0 }, uNight: { value: 1 }, uDawn: { value: 0 }, uDip: { value: 0 }, uStorm: { value: 0 }, uAurora: { value: 1 },
  uNose: { value: new THREE.Vector3() }, uNoseK: { value: 1 }, uSee: { value: new THREE.Vector4(0, 0, -1, 0) }, // see-through: view-space hero position, w = on
  uKey: { value: new THREE.Vector3(-0.6, 0.6, 0.5) }, uHaze: { value: new THREE.Color() }, uWind: { value: new THREE.Vector3(1, 0, 0) },
};
