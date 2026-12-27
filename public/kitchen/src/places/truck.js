// The food truck of Lark & Ladle and the two first places it drives to: the snowy village square and the beach.
import { THREE, Kit3, S, C, PI, light, lampAt, lamp, mesh, item, geo, flower, canvasMesh } from './set.js';
import { dishGeo } from '../food.js'; import { createPerson } from '../creatures/people.js'; import { winter, summer } from './folk.js'; import * as snow from './snow.js'; import * as beach from './beach.js';
const CREAM = '#fff3dc', TEAL = '#2b9c90', DTEAL = '#1f7a72', RED = '#dd4f3e', WOODC = '#b9783f', BRASS = '#f0b84a';
const HW = 1.05, FL = .74; // half width, floor
function poly(p) { // [x, y, corner radius]
  const s = new THREE.Shape(), n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], r = b[2] || .001, u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), A = [b[0] + (a[0] - b[0]) / u * r, b[1] + (a[1] - b[1]) / u * r], B = [b[0] + (c[0] - b[0]) / v * r, b[1] + (c[1] - b[1]) / v * r]; s[i ? 'lineTo' : 'moveTo'](...A); s.quadraticCurveTo(b[0], b[1], ...B); } s.closePath(); return s;
}
const slab = (sh, d, b = .05) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 });
const hole = p => { const h = new THREE.Path(); h.setFromPoints(poly(p).getPoints(8).reverse()); return h; };
/** Draws the truck at the origin, nose to +X, hatch to +Z. */
export function truck(k, extra, lamps, where) {
  const body = [[-2.55, .62, .2], [-2.55, 3.32, .42], [1.12, 3.32, .42], [1.98, 2.02, .3], [2.6, 1.82, .34], [2.72, .62, .2]];
  const H = [-2.05, .72, 1.42, 2.98]; // the hatch
  const sideF = poly(body); sideF.holes.push(hole([[H[0], H[2], .12], [H[1], H[2], .12], [H[1], H[3], .16], [H[0], H[3], .16]])); sideF.holes.push(hole([[1.02, 2.02, .1], [1.72, 2.02, .1], [1.34, 2.72, .16], [1.02, 2.72, .12]]));
  k.add(slab(sideF, .04), CREAM, { z: HW - .08, gloss: .55, grad: .06 }); k.add(slab(poly(body), .04), CREAM, { z: -HW, gloss: .5, grad: .06 });
  { const p = poly(body).getPoints(10), P = [], N = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b.x - a.x, b.y - a.y); if (l < 1e-5) continue; const nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, z = HW, q = [[a, -z], [a, z], [b, -z], [b, -z], [a, z], [b, z]]; for (const [v, w] of q) { P.push(v.x + nx * .05, v.y + ny * .05, w); N.push(nx, ny, 0); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); k.add(g, CREAM, { gloss: .5, grad: .06 }); }
  // teal lower half with wheel arches, a brass line between the colours
  const low = poly([[-2.6, .5, .18], [-2.6, 1.3, .06], [2.7, 1.3, .1], [2.78, .5, .18]]); k.add(slab(low, HW * 2 + .04, .05), TEAL, { z: -HW - .02, gloss: .6, grad: .14 }); k.rbox(5.36, .07, HW * 2 + .2, BRASS, { x: .05, y: 1.32, gloss: 1.35, r: .03 }); k.rbox(5.3, .16, HW * 2 + .06, '#3b3040', { x: .08, y: .46, r: .06 });
  for (const x of [-1.62, 1.72]) for (const s of [-1, 1]) { k.push(x, .46, s * (HW + .02), s < 0 ? PI : 0); k.cyl(.6, .6, .08, DTEAL, { rx: PI / 2, y: .06, z: .02, seg: 36 }); k.tor(.58, .07, TEAL, { y: .06, z: .06, seg: 36, gloss: .6 }); k.cyl(.53, .53, .04, '#2a2230', { rx: PI / 2, y: .04, z: .05, seg: 32 }); k.tor(.34, .13, '#37303c', { z: .1, seg: 32, tseg: 14 }); k.cyl(.3, .3, .1, CREAM, { rx: PI / 2, z: .13, seg: 28, gloss: .6 }); k.cyl(.2, .22, .06, RED, { rx: PI / 2, z: .2, seg: 24, gloss: .7 }); k.ball(.09, BRASS, { z: .23, sz: .6, gloss: 1.5 }); k.pop(); }
  // inside: warm wall, shelves, pans, the soup stove
  k.box(3.5, 2.1, .04, '#ffe3b0', { x: -.75, y: 2.2, z: -HW + .1, glow: .12, grad: .1 }); k.box(.04, 2.1, 1.9, '#f3cf97', { x: .98, y: 2.2, glow: .08 }); k.box(.04, 2.1, 1.9, '#f3cf97', { x: -2.4, y: 2.2, glow: .08 }); k.box(3.5, .04, 2, WOODC, { x: -.75, y: FL });
  item(k, 'pot', -.2, FL, -.5); item(k, 'stove', -1.2, FL, -.5); item(k, 'oven', -2.0, FL, -.5, 0, .8); item(k, 'w_shelf', .35, FL + .42, -HW + .13); item(k, 'w_pans', -.75, FL + .32, -HW + .13); item(k, 'w_shelf', -1.6, FL + .55, -HW + .13);
  for (const x of [-1.5, -.1]) { k.cyl(.008, .008, .2, '#4a3226', { x, y: 2.95, z: .3 }); k.lathe([[.02, .16], [.1, .1], [.17, 0], [.15, 0]], TEAL, { x, y: 2.72, z: .3, gloss: .6 }); k.ball(.07, '#fff0c4', { x, y: 2.73, z: .3, glow: 1.8 }); }
  // serving board, laid with today's dishes
  k.rbox(3.0, .08, .62, '#d79a5a', { x: -.66, y: 1.44, z: HW + .22, r: .035, gloss: .4 }); for (const x of [-1.9, -.66, .58]) k.rbox(.07, .34, .3, '#8a5230', { x, y: 1.24, z: HW + .16, rx: .5, r: .02 });
  geo(k, dishGeo('pie'), -1.72, 1.485, HW + .24, .3, 1.15); item(k, 'd_cake', .44, 1.485, HW + .16, 0, 1.25); item(k, 'p_vase', -2.05, 1.485, HW + .12, 0, 1.05); k.dome(.075, BRASS, { x: .74, y: 1.5, z: HW + .36, gloss: 1.6 }); k.ball(.018, BRASS, { x: .74, y: 1.585, z: HW + .36, gloss: 1.6 });
  // awning like the one over the restaurant's door
  { const n = 14, x0 = H[0] - .14, w = (H[1] - H[0] + .28) / n; k.push(0, 3.06, HW + .02, 0, .3); for (let i = 0; i < n; i++) { const c = i % 2 ? CREAM : RED, x = x0 + (i + .5) * w; k.box(w + .002, .035, .78, c, { x, z: .39, grad: 0 }); k.cyl(w / 2, w / 2, .035, c, { x, y: -.05, z: .77, rx: PI / 2, seg: 14, grad: 0 }); k.box(w, .1, .035, c, { x, y: -.005, z: .77, grad: 0 }); } k.pop(); for (let i = 0; i <= 12; i++) k.ball(.045, '#fff0c4', { x: H[0] + (H[1] - H[0]) * i / 12, y: 2.68, z: HW + .72, glow: 1.9, seg: 8 }); }
  // cab: glass, door, handle, a little lark, headlights, nose
  const glass = '#bfe3ec'; k.add(slab(poly([[1.02, 2.02, .1], [1.72, 2.02, .1], [1.34, 2.72, .16], [1.02, 2.72, .12]]), .01, .01), glass, { z: HW - .06, gloss: .92, glow: where === 'snow' ? .22 : 0 }); { const a = Math.atan2(1.3, .86); k.rbox(1.12, .05, 1.62, '#8b5a3a', { x: 1.6, y: 2.72, rz: -a, r: .04 }); k.rbox(1.0, .06, 1.5, glass, { x: 1.62, y: 2.735, rz: -a, r: .05, gloss: .93, glow: where === 'snow' ? .2 : 0 }); k.rbox(1.0, .075, .05, CREAM, { x: 1.62, y: 2.735, rz: -a }); for (const z of [-.36, .4]) k.tube([[2.0, 2.18, z], [1.82, 2.52, z + .1], [1.7, 2.75, z + .3]], .012, '#3b3040', { seg: 5 }); }
  { const d = poly([[.92, .72, .1], [1.98, .72, .3], [1.98, 1.9, .2], [1.38, 2.86, .18], [.92, 2.86, .14]]).getPoints(6); k.tube([...d.map(p => [p.x, p.y, HW + .045]), [d[0].x, d[0].y, HW + .045]], .012, '#c9b48c', { tub: 90, seg: 5 }); } k.rbox(.2, .05, .06, BRASS, { x: 1.12, y: 1.58, z: HW + .06, gloss: 1.5, r: .02 });
  for (const s of [-1, 1]) { k.push(2.72, 1.42, s * .68, PI / 2); k.cyl(.23, .2, .14, CREAM, { rx: PI / 2, z: -.03, gloss: .6, seg: 26 }); k.tor(.2, .035, BRASS, { z: .05, gloss: 1.5, seg: 26 }); k.ball(.185, '#fff2c8', { z: .03, sz: .45, glow: where === 'snow' ? 1.6 : .1, gloss: .8, seg: 20 }); k.pop(); k.push(2.76, .9, s * .72, PI / 2); k.ball(.08, '#ffa23a', { sz: .5, gloss: .8, glow: .3 }); k.pop(); }
  k.push(2.8, 1.08, 0, PI / 2); for (let i = 0; i < 4; i++) k.rbox(.86 - Math.abs(i - 1.5) * .1, .05, .06, BRASS, { y: -.14 + i * .1, gloss: 1.4, r: .02 }); k.pop(); k.rbox(.18, .2, 2.34, CREAM, { x: 2.84, y: .56, r: .08, gloss: .7 }); k.rbox(.03, .16, .56, '#fff8e8', { x: 2.95, y: .6 }); k.rbox(.18, .2, 2.34, CREAM, { x: -2.66, y: .56, r: .08, gloss: .7 });
  for (const s of [-1, 1]) { k.tube([[1.86, 1.95, s * (HW)], [1.98, 2.1, s * (HW + .22)]], .018, '#3b3040', { seg: 6 }); k.rbox(.07, .28, .2, TEAL, { x: 2.0, y: 2.18, z: s * (HW + .25), r: .035, gloss: .6 }); }
  { k.push(1.5, 1.28, HW + .1); k.ball(.0, CREAM); k.pop(); } // the lark on the door
  k.push(1.32, 1.02, HW + .075); k.cyl(.23, .23, .02, CREAM, { rx: PI / 2, seg: 28, gloss: .5 }); k.ball(.105, '#e9a24a', { y: -.02, x: -.01, z: .02, sz: .3 }); k.ball(.066, '#e9a24a', { x: .09, y: .07, z: .025, sz: .35 }); k.ball(.07, '#8a5230', { x: -.05, y: -.01, z: .05, sx: 1.2, sy: .6, sz: .3 }); k.cone(.022, .07, '#6b3f28', { x: .17, y: .07, z: .03, rz: -PI / 2 }); k.ball(.012, '#2a1a20', { x: .105, y: .085, z: .052 }); k.pop();
  // painted meadow along the side
  for (let i = 0; i < 26; i++) { const x = -2.42 + i * .15 + S(i * 5) * .04; if (Math.abs(x + 1.62) < .68 || x > .85) continue; const h = .1 + (i * 7 % 5) * .045; k.box(.014, h, .012, '#bfe3b0', { x, y: .64 + h / 2, z: HW + .078 }); flower(k, x, .66 + h, HW + .085, ['#ffffff', '#ffd05a', '#ff9ab4', '#ffffff', '#c9a6ff'][i % 5], .75, PI / 2); }
  // on the roof: the name, a pot with a ladle, a chimney
  k.rbox(2.9, .86, .12, '#6b3f28', { x: -.72, y: 3.95, z: .52, r: .1 }); for (const x of [-1.9, .46]) k.rbox(.09, .4, .09, '#6b3f28', { x, y: 3.48, z: .5 }); for (let i = 0; i < 26; i++) { const u = i / 26 * 7.2; const p = u < 2.8 ? [-1.4 + u, .4] : u < 3.6 ? [1.4, .4 - (u - 2.8)] : u < 6.4 ? [1.4 - (u - 3.6), -.4] : [-1.4, -.4 + (u - 6.4)]; k.ball(.036, '#fff0c4', { x: -.72 + p[0], y: 3.95 + p[1], z: .6, glow: 1.9, seg: 7 }); }
  { const s = canvasMesh(2.66, .68, 1024, 262, g => { g.fillStyle = '#2f8f84'; g.beginPath(); g.roundRect(4, 4, 1016, 254, 90); g.fill(); g.strokeStyle = '#ffd36a'; g.lineWidth = 9; g.beginPath(); g.roundRect(24, 24, 976, 214, 76); g.stroke(); g.fillStyle = '#fff6e2'; g.font = '700 138px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Lark & Ladle', 512, 140); }, { glow: where === 'snow' ? .32 : .12 }); s.position.set(-.72, 3.95, .59); extra.add(s); }
  k.push(-2.1, 3.36, -.45); k.cyl(.12, .14, .62, '#8d8a92', { y: .3, gloss: 1.2 }); k.cone(.24, .16, '#6f6c78', { y: .74, gloss: 1.2 }); k.pop();
  lamps.push(lamp(-1.5, 2.6, .3, 1, 3.4), lamp(-.1, 2.6, .3, 1, 3.4), lamp(-.7, 2.0, HW + 1.5, .8, 5.6), lamp(3.6, 1.3, .4, .7, 4));
  k.rbox(1.0, .16, .34, WOODC, { x: 1.45, y: .22, z: HW + .28, r: .04 });
}
/** What lies on the serving board while she chops or stirs there. */
const prop = f => { const k = new Kit3(); f(k); return k.build(); };
const PROPS = {
  chop: () => prop(k => k.rbox(.66, .045, .44, '#c98a4e', { y: .022, r: .02, gloss: .25 })),
  stir: () => prop(k => { k.lathe([[0, 0], [.27, 0], [.3, .05], [.3, .27], [.325, .29], [.3, .3], [.275, .28], [.275, .06], [0, .05]], '#c8743a', { gloss: 1.65, seg: 26 }); for (const e of [-1, 1]) k.tor(.065, .018, '#e7b64c', { x: e * .33, y: .2, ry: PI / 2, gloss: 1.6, seg: 12 }); }),
};
export const PLACES = { snow: { name: 'Winter square', P: snow }, beach: { name: 'Beach', P: beach } };
/** Builds a place with the truck in it. Everything hangs on one group, so leaving it frees all of it again. */
export function openPlace(scene, where) {
  const P = PLACES[where].P, T = P.TRUCK, root = new THREE.Group(), tg = new THREE.Group(), lamps = [], people = [], stand = .42; scene.add(root); (where === 'snow' ? winter : summer)();
  tg.position.set(...T.p); tg.rotation.y = T.ry; root.add(tg); tg.updateMatrixWorld(); const out = (x, y, z) => tg.localToWorld(new THREE.Vector3(x, y, z));
  const tk = new Kit3(), tl = []; truck(tk, tg, tl, where); P.dressTruck?.(tk); for (const l of tl) { const v = out(l.x, l.y, l.z); lamps.push({ ...l, x: v.x, y: v.y, z: v.z }); }
  const person = (id, x, z, ry) => { const p = createPerson(id); p.group.position.set(x, P.h(x, z), z); p.group.rotation.y = ry; p.group.traverse(m => { if (m.isMesh) m.castShadow = true; }); root.add(p.group); lampAt(lamps, x, P.h(x, z) + 1.2, z + .3, p.lamp.value); return p; };
  const add = (id, x, z, ry, st = {}, o = {}) => { const p = person(id, x, z, ry); if (o.y !== undefined) p.group.position.y = o.y; Object.assign(p.state, st); people.push(p); if (o.hold) { const m = mesh(p.hold, o.hold); m.scale.setScalar(o.hs ?? .95); m.material.userData.u.uLampDyn.value = p.lamp.value; } return p; };
  const k = new Kit3(), far = new Kit3(), W = P.build({ k, far, root, lamps, add }), bake = (kit, o) => { const g = light(kit.build(), lamps); return mesh(root, g, o); };
  bake(k); bake(far, { cast: false }); light(W.ground, lamps); mesh(root, W.ground, { cast: false });
  { // the truck is lit where it stands, but keeps its own mesh so that it can roll
    const g = tk.build(), at = lamps.map(l => { const v = tg.worldToLocal(new THREE.Vector3(l.x, l.y, l.z)); return { ...l, x: v.x, y: v.y, z: v.z }; }); mesh(tg, light(g, at)); }
  const props = Object.fromEntries(Object.entries(PROPS).map(([id, f]) => { const m = mesh(tg, f()); m.position.set(-.55, 1.48, HW + .22); m.visible = false; const v = out(-.55, 1.9, HW + .3); lampAt(lamps, v.x, v.y, v.z, m.material.userData.u.uLampDyn.value); m.material.userData.u.uLampDyn.value.multiplyScalar(.45); return [id, m]; }));
  root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material.userData.u) o.material.shadowSide = THREE.BackSide; });
  const dir = { x: S(T.ry), z: C(T.ry) }, y0 = T.p[1] + FL, st = (kind, x, z, base, sx = x, o = {}) => { const v = out(x, 0, z), w = out(sx, 0, stand); return { kind, x: v.x, z: v.z, ry: T.ry, base, at: [w.x, w.z], dir, slot: null, van: 1, t: { u: 'v' + kind + x }, ...o }; };
  const board = T.p[1] + 1.48 - .84, stations = [st('pantry', .5, -.5, y0, .35), st('stove', -1.2, -.5, y0), st('oven', -2, -.5, y0, -1.9), ...['board', 'pot', 'plate', 'drinks'].map(q => st(q, -.55, HW + .22, board)), st('worktop', -1.14, HW + .24, board), st('worktop', .02, HW + .24, board)];
  const chim = [-2.1, 4.2, -.45], pot = [-.25, 2.0, .2]; let t = 0, puff = 0;
  return { where, root, tg, stations, props, y: y0, h: P.h, clock: P.clock, eve: where === 'snow' ? .92 : 0, view: P.VIEW, order: P.order, folk: P.folk, slots: P.slots, way: P.way, person, sky: P.sky, sun: where === 'beach',
    spot: x => { const w = out(x, 0, stand); return [w.x, w.z]; }, localX: (x, z) => tg.worldToLocal(new THREE.Vector3(x, 0, z)).x, lampAt: (x, y, z, c) => lampAt(lamps, x, y, z, c),
    /** 0 is parked, before that it rolls in, after that it rolls off. */
    roll(d) { tg.position.set(T.p[0] + d * C(T.ry), T.p[1] + (d ? Math.abs(S(d * 9)) * .02 : 0), T.p[2] - d * S(T.ry)); tg.rotation.z = -Math.sign(d) * Math.min(.012, Math.abs(d) * .02); },
    update(dt, fx) { t += dt; people.forEach(p => p.update(dt)); W.update?.(t, dt); if ((puff -= dt) < 0) { puff = .1; const a = out(...chim), b = out(...pot); fx.chimney(a.x, a.y, a.z); fx.steam(b.x, b.y, b.z, .9, .22); for (const q of W.steam || []) fx.steam(q[0], q[1], q[2], .5, .14); } },
    dispose() { scene.remove(root); people.forEach(p => p.dispose()); const keep = new Set(); root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; let n = o.parent, hand = false; while (n) { if (people.some(p => p.hold === n)) hand = true; n = n.parent; } if (!hand) o.geometry.dispose(); if (!keep.has(o.material)) { keep.add(o.material); o.material.map?.dispose(); o.material.dispose(); } }); } };
}
