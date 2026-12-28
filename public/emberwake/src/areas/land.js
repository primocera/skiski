// Turns a drawn area into a land one can walk in: where the ground carries, chests, a small map, and the same functions the valley and the east answer to.
import * as THREE from 'three';
import { areaSteps, finish, Kit, clamp, smooth } from './engine.js';
import { edt } from '../world/map.js';
import { L } from '../world/tex.js';
const N = 4;
export const createLand = (...a) => finish(landSteps(...a));
export function* landSteps(scene, def, opts) {
  const area = yield* areaSteps(scene, def, opts), { map, U, stuff } = area, { spots, camps } = def, [X0, Z0, W, H] = def.box, GW = W * N + 1, GH = H * N + 1, n = GW * GH;
  for (const w of spots.wheels || []) map.solids.push({ x: w.x, z: w.z, r: .42 }); for (const c of spots.chests) for (const o of [-.28, .28]) map.solids.push({ x: c.x + o, z: c.z, r: .34 });
  // blocked cells, then how far the next blocked cell is
  const blocked = new Uint8Array(n); for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) if ((k % 64 !== 63 || (yield, true))) blocked[i] = def.roomD(X0 + k / N, Z0 + j / N) > -.05 || (!def.dry && map.water[i] < .05 && map.deck[i] < -90) ? 1 : 0;
  for (const s of map.solids) for (let j = Math.max(0, Math.floor((s.z - s.r - Z0) * N)); j <= Math.min(GH - 1, Math.ceil((s.z + s.r - Z0) * N)); j++) for (let k = Math.max(0, Math.floor((s.x - s.r - X0) * N)); k <= Math.min(GW - 1, Math.ceil((s.x + s.r - X0) * N)); k++) if (Math.hypot(X0 + k / N - s.x, Z0 + j / N - s.z) < s.r + .02) blocked[j * GW + k] = 1;
  yield; const D = edt(blocked, GW, GH, 1 / N); yield; const out = edt(blocked.map(v => 1 - v), GW, GH, 1 / N); for (let i = 0; i < n; i++) D[i] += (blocked[i] ? .12 : -.12) - out[i];
  const dist = (x, z) => map.sample(D, x, z), decked = (x, z) => map.deck[Math.round((clamp(z, Z0, Z0 + H) - Z0) * N) * GW + Math.round((clamp(x, X0, X0 + W) - X0) * N)] > -90;
  const collide = (p, r = .35) => { for (let q = 0; q < 6; q++) { const d = dist(p.x, p.z), h = .3; if (d >= r) break; let gx = dist(p.x + h, p.z) - dist(p.x - h, p.z), gz = dist(p.x, p.z + h) - dist(p.x, p.z - h), l = Math.hypot(gx, gz); if (l < 1e-3) { gx = 1; gz = .3; l = 1.05; } const m = Math.min(r - d, .6); p.x += gx / l * m; p.z += gz / l * m; } return p; };
  const heightAt = (x, z) => decked(x, z) ? area.heightAt(x, z) : def.tall ? map.ground(x, z) : map.ground(x, z) > 3 ? 0 : map.ground(x, z);

  yield;
  const base = new Kit(), lid = new Kit(), RED = '#a8552e', GOLD = '#d9a544', DARK = '#4a3226'; base.box(0, 0, 0, .92, .42, .6, RED, L.plank, { turn: 1 }).box(0, 0, 0, .98, .09, .66, DARK, L.plank); for (const s of [-.38, .38]) base.box(s, 0, 0, .1, .44, .64, GOLD, L.metal); base.box(0, .36, 0, .8, .07, .48, '#ffc45a', L.soft, { e: .8 });
  lid.box(0, 0, .3, .94, .16, .62, RED, L.plank, { turn: 1 }).box(0, .16, .3, .94, .1, .44, RED, L.plank, { turn: 1 }); for (const s of [-.38, .38]) lid.box(s, 0, .3, .1, .18, .66, GOLD, L.metal).box(s, .16, .3, .1, .12, .47, GOLD, L.metal); lid.box(0, -.1, .62, .16, .2, .06, GOLD, L.metal, { e: .25 });
  const mat = stuff('chest', 0), bg = base.geo(), lg = lid.geo(), chests = spots.chests.map(c => { const g = new THREE.Group(), a = new THREE.Mesh(bg, mat), b = new THREE.Mesh(lg, mat); b.position.set(0, .44, -.3); for (const m of [a, b]) m.castShadow = m.receiveShadow = true; g.add(a, b); g.position.set(c.x, c.y ?? heightAt(c.x, c.z), c.z); scene.add(g); return { b, t: 0, open: false }; });

  const mc = document.createElement('canvas'); mc.width = W * 2; mc.height = H * 2; { const g = mc.getContext('2d'), im = g.createImageData(mc.width, mc.height); for (let j = 0; j < mc.height; j++) for (let k = 0; k < mc.width; k++) { if (k % 64 === 63) yield; const x = X0 + k / 2, z = Z0 + j / 2, d = (def.mapD || def.roomD)(x, z), i = (j * mc.width + k) * 4, q = ((k + j) & 1) * 4, c = d > .5 ? [16, 18, 24] : d > -.3 ? [78, 66, 62] : !def.dry && map.sample(map.water, x, z) < 0 && !decked(x, z) ? [34, 86, 88] : def.dry ? (map.sample(map.path, x, z) > .5 ? [150, 128, 104] : [62, 84, 58]) : [140, 112, 92]; im.data.set([c[0] + q, c[1] + q, c[2] + q, 255], i); } g.putImageData(im, 0, 0); } mc.bounds = { x0: X0, z0: Z0, x1: X0 + W, z1: Z0 + H };
  const P = def.parts?.(scene, { Kit, stuff, U, map }); let pulse = 0; const none = () => {};
  return { ...P, U, heave: area.heave, cull: area.cull, night: def.night ?? 1, spots, camps, minimap: mc, heightAt, collide, stats: area.stats, dark: true, waterAt: (x, z) => !def.dry && map.sample(map.water, x, z) < 0 && !decked(x, z), areaAt: def.areaAt || (() => ({ id: def.id, name: def.name })), setTime: none, setGate: none,
    lightBeacon(i, on = true, instant) { const f = area.late[i]; if (!f) return; f.on = !!on; f.v = instant ? 1 : 0; for (const m of f.m) m.visible = f.on; if (!f.on) U.uDynC.value[i].setRGB(0, 0, 0); }, feed(i, v) { const f = area.late[i]; if (f) f.goal = v; }, // how high the fire stands, 0 to 1
    openChest(i, instant) { const c = chests[i]; if (!c) return; c.open = true; if (instant) c.t = 1; },
    pulse(x, y, z, hex = '#ffb060', power = 1.5, r = 8) { U.uDyn.value[4].set(x, y, z, r); U.uDynC.value[4].set(hex).multiplyScalar(power); pulse = 1; },
    update(dt, p, camera, viewH) {
      area.update(dt, p, camera, viewH); dt = Math.min(dt, .1); P?.update(dt); if (pulse > 0) { pulse = Math.max(0, pulse - dt * 4); if (pulse) U.uDynC.value[4].multiplyScalar(Math.max(0, 1 - dt * 6)); else U.uDynC.value[4].setRGB(0, 0, 0); }
      area.late.forEach((f, i) => { if (!f.on) return; const g = f.goal ?? 1; f.v += Math.max(-dt * .5, Math.min(dt * .5, g - f.v)); for (const m of f.m) { const s = .35 + .65 * f.v; m.scale.setScalar(s); m.position.set(f.x * (1 - s), (f.y - .5) * (1 - s), f.z * (1 - s)); } U.uDyn.value[i].set(f.x, f.y, f.z, f.r); U.uDynC.value[i].setRGB(1.5, .72, .27).multiplyScalar(f.k * f.v * (.95 + .05 * Math.sin(U.uTime.value * 11))); });
      for (const c of chests) if (c.open && c.t < 1 || c.b.rotation.x !== -1.9 * smooth(0, 1, c.t)) { c.t = Math.min(1, c.t + dt * 2.2); c.b.rotation.x = -1.9 * smooth(0, 1, c.t); }
    } };
}
