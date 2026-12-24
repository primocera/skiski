// Shared ground truth for everything that draws: device class, live uniforms, the clock and the current track.
import * as THREE from 'three';
import { smooth } from './math.js';
export * from './math.js';

const coarse = matchMedia('(pointer: coarse)').matches, forced = new URLSearchParams(location.search).get('q');
export const MOBILE = coarse;
export const QUALITY = forced === null ? (coarse ? 0 : 1) : +forced; // 0 phone, 1 desktop
export const cur = { track: null };
export const heightAt = (x, z) => cur.track ? cur.track.heightAt(x, z) : 0;
export function normalAt(x, z, out = new THREE.Vector3()) { const e = 0.6; return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); }
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uEclipse: { value: 0 }, uWind: { value: 1 }, uSnow: { value: 0 },
  uPlayer: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) },
};
// 0.25 sunrise, 0.5 noon, 0.75 sunset, 0 midnight
export const env = { clock: 0.42, night: 0, dusk: 0 };
export function applyClock() {
  const c = env.clock = ((env.clock % 1) + 1) % 1;
  env.night = Math.max(1 - smooth(0.2, 0.28, c) * (1 - smooth(0.74, 0.82, c)), 0); env.dusk = Math.max(0, 1 - Math.min(Math.abs(c - 0.25), Math.abs(c - 0.76)) / 0.07);
  U.uNight.value = env.night; U.uDusk.value = env.dusk;
}
