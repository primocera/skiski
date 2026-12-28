// What stands in the rabbit meadow: stones, Perkin's lamp, his great basket, three empty traps, a log to sit on. One mesh, built after the old things. And the net, which the game moves (game/rabbits.js).
import * as THREE from 'three';
import { Kit, stuff } from './build.js';
import { L } from './tex.js';
import { newRocks } from './map.js';
import { PEN, TRAPS, MFIRES, PERKIN } from './meadow.js';
const WOOD = '#8a5f3a', DARK = '#5e3f28', IRON = '#5d6068', WICKER = '#b98a4e', WICKER2 = '#8f6636', HAY = '#d9b45a', TAU = Math.PI * 2;
export function basket(k, x, g, z, R) { // woven rows between posts, hay in it
    const n = 18; k.at(x, g, z).cyl(0, .02, 0, R - .05, R - .05, .2, HAY, L.litter, 14, { shade: 0 });
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (t, r, h) => [Math.sin(t) * r, h, Math.cos(t) * r]; k.rod(p(a, R, -.1), p(a, R + .1, .66), .035, WICKER2, L.bark); for (let h = 0; h < 5; h++) { const o = (i + h) % 2 ? .035 : -.035; k.rod(p(a, R + h * .02 + o, .06 + h * .12), p(b, R + h * .02 - o, .06 + h * .12), .05, h % 2 ? WICKER : '#c89a5c', L.bark); } k.rod(p(a, R + .1, .66), p(b, R + .1, .66), .055, WICKER2, L.bark); }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .25 + (i * 7 % 10) / 10 * (R - .4); k.rod([Math.sin(a) * r, .2, Math.cos(a) * r], [Math.sin(a + .5) * (r + .22), .3, Math.cos(a + .5) * (r + .22)], .014, '#f0d27c', L.soft); } k.end();
}
export function buildMeadow(scene, map) {
  const k = new Kit(), y = (x, z) => map.ground(x, z);
  for (const s of newRocks) k.rock(s.x, y(s.x, s.z) + s.s * .18, s.z, s.s, .8, s.ry);
  for (const f of MFIRES) { const g = y(f.x, f.z); k.rod([f.x, g - .2, f.z], [f.x + .03, g + 1.5, f.z], .055, DARK, L.bark).cyl(f.x, g + 1.42, f.z, .08, .17, .24, IRON, L.metal, 6); }
  basket(k, PEN.x, y(PEN.x, PEN.z), PEN.z, PEN.r - .12);
  for (const [x, z, ry] of TRAPS) { // a box with its lid up on a stick. Nothing is in it
    k.at(x, y(x, z) - .04, z, ry); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(0, i * .15, s * .28, .9, .1, .05, i & 1 ? WOOD : DARK, L.plank); k.box(-.43, 0, 0, .05, .42, .56, WOOD, L.plank).box(0, -.02, 0, .9, .05, .56, DARK, L.plank); k.at(-.42, .44, 0, 0, 0, .55).box(.45, 0, 0, .94, .05, .62, WOOD, L.plank).end().rod([.2, .02, .1], [.3, .8, .1], .025, WICKER2, L.bark).end(); }
  { const x = PERKIN.x - 1.7, z = PERKIN.z - 1.5, g = y(x, z); k.rod([x - .75, g + .2, z + .1], [x + .75, g + .22, z - .15], .2, '#7a5236', L.bark); }
  const m = new THREE.Mesh(k.geo(), stuff()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
}
export function buildNet(mat = stuff('chest', 0)) { // stands along y, the hoop at the top opens to +z
  const k = new Kit(), R = .36, c = 1.62, p = (i, r, z) => { const a = i / 10 * TAU; return [Math.sin(a) * r, c + Math.cos(a) * r, z]; }; k.rod([0, 0, 0], [0, 1.28, 0], .035, WOOD, L.bark);
  for (let i = 0; i < 10; i++) { k.rod(p(i, R, 0), p(i + 1, R, 0), .032, DARK, L.bark); k.rod(p(i, R, 0), p(i + .5, R * .72, -.24), .013, '#f1e6c8', L.soft).rod(p(i + .5, R * .72, -.24), p(i, R * .3, -.44), .013, '#f1e6c8', L.soft).rod(p(i, R, 0), p(i - .5, R * .72, -.24), .013, '#e0d2ae', L.soft).rod(p(i + .5, R * .72, -.24), p(i + 1.5, R * .72, -.24), .012, '#e0d2ae', L.soft); }
  const m = new THREE.Mesh(k.geo(), mat); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; return m;
}
