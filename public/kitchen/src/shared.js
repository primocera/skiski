// Shared ground truth: every module reads the world from here so nothing floats, clips or disagrees.
import * as THREE from 'three';

const coarse = matchMedia('(pointer: coarse)').matches;
const forced = new URLSearchParams(location.search).get('q');
export const MOBILE = coarse;
export const QUALITY = forced === null ? (coarse ? 0 : 1) : +forced; // 0 phone, 1 desktop

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function angleDelta(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

// Metres. +Y up, north is -Z. The restaurant stands on flat ground at the origin, its door faces +Z.
export const WORLD_R = 74;
export const LAYOUT = {
  windmill: { x: -31, z: -33, r: 4.2 },
  cottages: [{ x: 24, z: -24, r: 3.6, ry: -0.5 }, { x: -25, z: 3, r: 3.6, ry: 1.2 }, { x: 27, z: 16, r: 3.6, ry: -1.3 }],
  pond:     { x: 38, z: -46, r: 13 },
  boarfield:{ x: -44, z: 24, r: 15 },    // tall golden grass
};
export const PATHS = [
  [[7, 80], [3, 56], [-2, 38], [2.5, 24], [0, 15], [0, 4]],
  [[1.4, 20], [-10, 15], [-18, 6], [-24, -10], [-29, -26]],
  [[2.4, 25], [14, 21], [22, 14]],
];
export function pathDist(x, z) {
  let best = 1e9;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) best = d;
  }
  return best + Math.sin(x * 0.35) * 0.35 + Math.cos(z * 0.41) * 0.35;
}
export const PATH_HALF = 1.45; // pathDist below this is bare dirt; grass fades in by PATH_HALF + 1.2

const hills = (x, z) =>
  Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) * 3.1 + Math.sin(x * 0.021 - z * 0.027) * 3.7 +
  Math.sin(x * 0.09 + z * 0.07) * 0.5;
const flats = [[0, 1, 15, 14, 0], [LAYOUT.windmill.x, LAYOUT.windmill.z, 6, 14, 2.6], [24, -24, 5, 10, 0.6], [-25, 3, 4, 8, 0.4], [27, 16, 4, 8, 0.3]];
export const POND_Y = -1.1;
export function heightAt(x, z) {
  let h = hills(x, z);
  for (const [fx, fz, r, fade, y] of flats) h = lerp(y, h, smooth(r, r + fade, Math.hypot(x - fx, z - fz)));
  const pd = Math.hypot(x - LAYOUT.pond.x, z - LAYOUT.pond.z);
  h = lerp(POND_Y - 1.6 + smooth(0, 13, pd) * 1.7, h, smooth(LAYOUT.pond.r - 1, LAYOUT.pond.r + 10, pd));
  const r = Math.hypot(x, z);
  h += smooth(WORLD_R - 6, WORLD_R + 60, r) * 9; // low rim hides the edge but leaves the sky open
  return h;
}
export function normalAt(x, z, out = new THREE.Vector3()) {
  const e = 0.6;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

// One set of uniform objects, shared by reference between every custom shader.
export const U = {
  uTime:   { value: 0 },
  uNight:  { value: 0 },  // 0 day, 1 deep moonlit night
  uDusk:   { value: 0 },  // peaks at sunrise and sunset
  uEclipse:{ value: 0 },  // 1 while the Eclipse ultimate is up
  uWind:   { value: 1 },
  uRect:   { value: new THREE.Vector4(-4.3, -5.3, 4.3, 3.3) }, // no grass under the house
  uPlot:   { value: new THREE.Vector4(4.7, -2.3, 13.5, 9.3) }, // nor in the vegetable garden, set by garden.js
  uEve:    { value: 0 },  // 0 day, 1 lamps fully lit
  uOut:    { value: 0 },  // 1 while the camera looks from the garden
  uPlayer: { value: new THREE.Vector3(0, 0, 0) }, // grass bends away from this
  uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) }, // set by world.js
};
// Clock: 0.25 sunrise, 0.5 noon, 0.75 sunset, 0 midnight. game.js advances it and sets U.uNight/uDusk.
export const env = { clock: 0.42, night: 0, dusk: 0 };
export function applyClock() {
  const c = env.clock = ((env.clock % 1) + 1) % 1;
  env.night = Math.max(1 - smooth(0.2, 0.28, c) * (1 - smooth(0.74, 0.82, c)), 0);
  env.dusk = Math.max(0, 1 - Math.min(Math.abs(c - 0.25), Math.abs(c - 0.76)) / 0.07);
  U.uNight.value = Math.max(env.night, U.uEclipse.value);
  U.uDusk.value = env.dusk * (1 - U.uEclipse.value);
}
