// The two ways down as one sees them from above: the open hatch in the bell yard, and the old drain in the ruins of the valley.
import * as THREE from 'three';
import { L } from './world/tex.js';
import { Kit, stuff as valleyStuff } from './world/build.js';
import { stuff as eastStuff } from './east/build.js';
import { createHatch } from './areas/hatch.js';
export const HATCH = { x: 2.9, z: -59.1 }, DRAIN = { x: 23.1, z: -98.0, ry: .12 };
function solid(w, list) { // round things one cannot walk over, on top of what the land already knows
  const old = w.collide; w.collide = (p, r = .35) => { old(p, r); for (const [x, z, R] of list) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || .01; if (d < R + r) { p.x = x + dx / d * (R + r); p.z = z + dz / d * (R + r); old(p, r); } } return p; };
}
function mow(g, x, z, R) { g.traverse(o => { const p = o.geometry?.attributes?.iPos; if (p) { let hit = false; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < R) { p.setY(i, -9); hit = true; } if (hit) p.needsUpdate = true; } }); }
function drain(scene, w) {
  const k = new Kit(), { x, z, ry } = DRAIN, y = w.heightAt(x, z + 1) - .05, R = .92, PALE = '#b8a68c', STONE = '#a08c72', IRON = '#5a4a40'; k.at(x, y, z, ry);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * (R + .2), i * .42 - .1, .1, .42, .4, .62, i % 2 ? STONE : PALE, L.soft); const n = 9; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; k.at(-Math.cos(a) * (R + .2), 1.12 + Math.sin(a) * (R + .2), .1, 0, 0, Math.PI / 2 - a).box(0, -.2, 0, Math.PI * (R + .2) / n - .02, .42, .62, i % 2 ? PALE : STONE, L.soft).end(); }
  for (let i = 0; i < 12; i++) { const u = (i + .5) / 6 - 1; k.box(u * R, 0, .02, R / 6 + .01, 1.12 + Math.sqrt(1 - u * u) * R, .2, '#04070a', L.soft, { shade: 0 }); }
  k.box(0, -.1, .75, 2 * R + .7, .16, .8, PALE, L.flag); for (const u of [-.7, -.42, .72]) k.rod([u, 0, .3], [u + (u < -.5 ? 0 : u < 0 ? -.2 : .12), 1.12 + Math.sqrt(1 - u * u) * R * .9, .3], .035, IRON, L.metal); k.rod([-.86, 1.1, .3], [-.3, 1.05, .32], .035, IRON, L.metal); for (const s of [-.22, .22]) k.rod([s, -.05, .35], [s, .62, .5], .035, IRON, L.metal); k.rod([-.22, .42, .46], [.22, .42, .46], .03, IRON, L.metal).end();
  const m = new THREE.Mesh(k.geo(), valleyStuff()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
}
export function dressDoors(doors, all) {
  const e = all.east, v = all['']; createHatch(THREE, e.g, { Kit, stuff: eastStuff, U: e.U }, HATCH.x, e.w.heightAt(HATCH.x, HATCH.z), HATCH.z); mow(e.g, HATCH.x, HATCH.z, 1.4); solid(e.w, [[HATCH.x, HATCH.z, 1.02]]);
  drain(v.g, v.w); mow(v.g, DRAIN.x, DRAIN.z + .9, 1.5); solid(v.w, [[DRAIN.x - 1.1, DRAIN.z + .2, .3], [DRAIN.x, DRAIN.z, .3], [DRAIN.x + 1.1, DRAIN.z + .1, .3]]);
}
