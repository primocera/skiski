// Under the ruined town: one old canal hall. A black tunnel, a slow canal, a big quiet floor, and Wren's lantern.
import { smooth, noise, fbm, clamp, lerp, mulberry } from './engine.js';
import * as THREE from 'three';
import { L } from '../world/tex.js';
const WL = -1.0, NW = -8.6, WW = -8.6, BANK = -3.7, TOP = 7, TX = (WW + BANK) / 2; // water, north wall, west wall, the canal's bank, top of the walls, middle of the tunnel
// Three halls behind each other along one canal, joined by two short passages. Everything else is solid ground, drawn as plain black.
export const ROOMS = [[WW, 19, NW, 11], [11.65, 14.35, -18.5, NW + .5], [-18, 18, -35, -18], [-14.6, -11.4, -43.5, -34.5], [-18, 18, -61, -43], [WW, BANK, -65, NW]];
const box = (x, z, [x0, x1, z0, z1]) => { const a = Math.max(x0 - x, x - x1), b = Math.max(z0 - z, z - z1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
export const roomD = (x, z) => Math.min(...ROOMS.map(r => box(x, z, r))); // below 0 inside
const wetD = (x, z) => Math.min(Math.max(x - BANK, WW - x), box(x, z, [WW, 3.2, -56.5, -48.5])); // the canal, and the basin in the last hall
const hall = z => z > -13 ? 0 : z > -39 ? 1 : 2;
export const BRIDGES = [-27, -45.4];
function at(x, z) {
  const w = wetD(x, z), d = roomD(x, z); if (d > .6 && z < 11) return { y: TOP - .05, water: 4 }; if (z > 11) return { y: -7, water: 4, pave: 1 };
  return { y: w < 0 ? lerp(0, -2.8, smooth(0, -.25, w)) : 0, water: w, pave: 1 };
}
const WALL = '#94867e', DARK = '#6f6a68', PALE = '#9c948a', IRON = '#4d5258', RUST = '#5f463a', WOOD = '#6b5140', BLACK = '#030405';
function build(ctx) {
  const { THREE, scene, U, kit, map, fires, lamps, grass, plants, rnd: r } = ctx, inHall = n => (x, z) => hall(z) === n;
  const holesA = [{ x: TX, w: 4.5, spring: 1.35 }, { x: 13, w: 2.7, spring: 2 }];
  // a wall across the hall in one plane, with arched openings; `back` shuts an opening with darkness
  const across = (NW, X0, X1, holes) => {
    for (let x = X0; x < X1 - .01;) { const h = holes.find(h => x >= h.x - h.w / 2 - .01 && x < h.x + h.w / 2 - .01), k = kit(NW, x), Z = NW - .7, D = 1.4;
      if (h) { for (let i = 0; i < 22; i++) { const u = (i + .5) / 11 - 1, y = h.spring + Math.sqrt(1 - u * u) * h.w / 2; k.box(h.x + u * h.w / 2, y, Z, h.w / 22 + .01, TOP - y, D, WALL, L.brick, { fix: 1, shade: 0 }); } x = h.x + h.w / 2; }
      else { const e = Math.min(x + 6, ...holes.map(h => h.x - h.w / 2).filter(v => v > x + .01), X1); k.box((x + e) / 2, -2.8, Z, e - x, TOP + 2.8, D, WALL, L.brick, { fix: 1, shade: .2 }); x = e; } }
    for (const h of holes) { const k = kit(NW, h.x), R = h.w / 2 + .24, n = Math.round(R * 4.6) | 1, f = h.x === TX ? WL - .5 : 0; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; k.at(h.x - Math.cos(a) * R, h.spring + Math.sin(a) * R, NW, 0, 0, Math.PI / 2 - a).box(0, -.27, 0, Math.PI * R / n - .02, .54, .34, i % 2 ? PALE : '#90877e', L.soft).end(); } for (const s of [-1, 1]) for (let y = f, i = 0; y < h.spring - .05; y += .55, i++) k.box(h.x + s * R, y, NW, .5, Math.min(.53, h.spring - y), .34, i % 2 ? PALE : '#90877e', L.soft); }
  };
  across(NW, WW - 1, 20, holesA);
  { const k = kit(NW, 13); for (let u = -1.2; u <= 1.21; u += .3) if (u < -.45 || u > 1.1) k.rod([13 + u, 0, NW - .25], [13 + u, 2 + Math.sqrt(Math.max(0, 1.82 - u * u)), NW - .25], .04, RUST, L.metal); k.rod([12.7, .05, NW + .5], [12.95, .06, NW + 2.4], .04, RUST, L.metal); for (const h of [.6, 2]) k.box(12.15, h, NW - .25, 1, .09, .07, IRON, L.metal); }
  { const k = kit(-14, TX); k.box(BANK + .6, -2.8, -14, 1.2, TOP + 2.8, 8, DARK, L.brick, { fix: 1, shade: 0 }); }
  // round columns on square feet along the north wall
  for (const x of [-1.7, 4, 9.7, 16.4]) { const k = kit(NW, x), z = NW + .55; k.box(x, 0, z, 1.45, .34, 1.35, PALE, L.soft).box(x, .34, z, 1.18, .2, 1.12, '#90877e', L.soft).cyl(x, .5, z, .45, .40, TOP - .5, PALE, L.soft, 14); for (const h of [2.3, 4.1]) k.cyl(x, h, z, .445, .445, .045, '#6e665f', L.soft, 14); map.stamp(x, z, .6); }
  for (let x = -2.4; x < 18; x += 3) kit(NW, x).box(x + 1.5, 0, NW + .08, 2.99, .3, .3, DARK, L.soft);
  // the west wall stands in the water and carries three heavy piers
  for (let z = NW; z < 11; z += 6) kit(z, WW).box(WW - .6, -2.8, z + 3, 1.2, TOP + 2.8, 6, WALL, L.brick, { fix: 1, shade: .2 });
  for (let z = NW + .4; z < 11; z += 1.6) kit(z, WW).box(WW - .55, TOP - .02, z + .8, 1.5, .3, 1.57, '#50545a', L.soft);
  for (let z = NW + 1.5; z < 11; z += 1.5) kit(z, WW).box(WW + .06, WL + .7, z, .3, .2, 1.48, DARK, L.soft);
  for (const z of [-4.6, 1.2, 7]) { const k = kit(z, WW); k.box(WW + .3, -2.8, z, .9, 3.0, 1.7, DARK, L.brick, { fix: 1, shade: .1 }).box(WW + .32, .2, z, 1.05, .24, 1.86, PALE, L.soft).box(WW + .2, .44, z, .7, TOP - .7, 1.3, WALL, L.brick, { fix: 1, shade: .1 }).box(WW + .1, TOP - .26, z, 1.3, .32, 1.75, '#7d7a78', L.soft).box(WW + .05, TOP + .06, z, 1.6, .3, 2, '#585c62', L.soft); map.stamp(WW, z, .8); }
  // the bank: long worn kerb stones
  for (let z = NW; z < 10.6;) { const l = 1.3 + r() * 1.1, k = kit(z, BANK); k.box(BANK + .3, -.2, z + l / 2, .72, .26 + r() * .035, l - .03, r() < .4 ? '#8d857b' : PALE, L.soft).box(BANK + .2, -2.8, z + l / 2, .36, 2.65, l, DARK, L.brick, { fix: 1 }); z += l; }
  // the ladder that comes down from the town, in the one shaft of night light
  { const x = 5.9, z = NW + .35, k = kit(NW, x); for (const s of [-.3, .3]) k.rod([x + s, 0, z], [x + s, TOP + 2, z], .05, RUST, L.metal); for (let h = .32; h < TOP + 1.6; h += .36) k.rod([x - .3, h, z], [x + .3, h, z], .035, IRON, L.metal);
    const R = 1.25, zc = z + 1, g = new THREE.CylinderGeometry(R * .8, R, 10, 24, 1, true); g.translate(x, 5, zc); const vs = 'varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', M = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new THREE.Vector3(x, R, zc) } }, vertexShader: vs, ...o });
    const m = new THREE.Mesh(g, M({ fragmentShader: 'uniform vec3 uHero; varying vec3 vP, vN; void main() { if (vP.z > uHero.z + 3.) discard; float f = abs(dot(normalize(vN), normalize(cameraPosition - vP))); gl_FragColor = vec4(vec3(.16, .25, .33) * f * f * .16 * smoothstep(-.5, 3., vP.y), 1.); }' })); m.renderOrder = 5; scene.add(m); lamps.push({ x, y: .5, z: zc, size: .1, c: [0, 0, 0], k: .4, hex: '#a8ccff' }); }
  // two torches, both on the north wall
  for (const [x, y, k0] of [[1, 2.75, 1.05], [7.6, 2.75, .8]]) { const z = NW + .55, k = kit(z, x); k.rod([x, y - .55, NW], [x, y - .2, z], .05, IRON, L.metal).cyl(x, y - .2, z, .07, .17, .24, IRON, L.metal, 7); fires.push({ x, y, z, size: .72, r: 25, k: k0, seen: inHall(0) }); }
  // one fall of stones and old beams at the foot of the wall
  { const q = mulberry(12); for (let i = 0; i < 30; i++) { const d = Math.sqrt(q()), a = Math.PI * q(), x = 2.5 + Math.cos(a) * d * 2, z = NW + .45 + Math.sin(a) * d * 1.7, s = .62 - d * .30 + q() * .16; kit(z, x).at(x, Math.max(0, .34 - d * .42), z, q() * 3, (q() - .5) * .34, (q() - .5) * .34).box(0, -.06, 0, s * (.9 + q() * .7), s * .6, s * (.7 + q() * .3), i % 3 ? '#76675d' : '#8a7b70', L.soft, { shade: .3 }).end(); }
    for (const [x, z, ry, l, t] of [[1.15, NW + 1.5, -.32, 2.9, .13], [3.9, NW + 2.25, .16, 2, .02]]) kit(z, x).at(x, .32, z, ry, 0, t).box(0, 0, 0, l, .2, .24, WOOD, L.plank, { turn: 1 }).end(); map.stamp(2.4, NW + .9, 1.4); }
  // a drain in the floor
  { const x = -1.7, z = 3.4, k = kit(z, x); k.cyl(x, -.02, z, .42, .42, .045, '#3a3430', L.metal, 18).cyl(x, 0, z, .35, .35, .04, BLACK, L.soft, 18); for (let u = -.3; u <= .31; u += .15) k.box(x + u, .03, z, .05, .03, 2 * Math.sqrt(.122 - u * u), IRON, L.metal); }
  // plants only where the stone stays wet: along the kerb, thick in two places
  for (let i = 0; i < 900; i++) { const z = -7.8 + r() * 20, d = r() * r(), x = BANK + .72 + d * .75, t = smooth(.40, .62, noise(3, z * .42 + 5)); if (r() > t * (1.15 - d)) continue; const v = .8 + r() * .4; grass.push({ x, y: 0, z, w: r(), a: r() * 6.283, h: .16 + r() * .30 * (1 - d * .6), c: [112 * v, 128 * v, 72 * v, 255] }); if (r() < .09) plants[0].push({ x, y: 0, z, w: r(), a: r() * 6.283, h: .30 + r() * .14, c: [255, 255, 255, 255] }); }
  for (let i = 0; i < 90; i++) { const x = 1 + r() * 3.4, z = NW + .7 + r() * 1.7; grass.push({ x, y: 0, z, w: r(), a: r() * 6.283, h: .14 + r() * .2, c: [120, 124, 70, 255] }); }
  // ---- hall one is closed on the right, and its floor breaks off into the dark at the near side
  const side = (x, z0, z1, s) => { for (let z = z0; z < z1 - .01; z += 6) { const l = Math.min(6, z1 - z); kit(z, x, 's').box(x + s * .6, -2.8, z + l / 2, 1.2, TOP + 2.8, l, WALL, L.brick, { fix: 1, shade: .2 }).box(x + s * .55, TOP - .02, z + l / 2, 1.5, .3, l - .03, '#50545a', L.soft); } };
  const pier = (x, z, s) => { kit(z, x).box(x - s * .3, 0, z, .9, .34, 1.7, PALE, L.soft).box(x - s * .2, .34, z, .7, TOP - .6, 1.3, WALL, L.brick, { fix: 1, shade: .1 }).box(x - s * .1, TOP - .26, z, 1.3, .32, 1.75, '#7d7a78', L.soft); map.stamp(x, z, .85); };
  const lip = (x0, x1, z) => { for (let x = x0; x < x1 - .05;) { const l = Math.min(1.2 + r() * 1.1, x1 - x); kit(z, x).box(x + l / 2, -.2, z - .3, l - .03, .27 + r() * .05, .72, r() < .4 ? '#8d857b' : PALE, L.soft).box(x + l / 2, -3.4, z - .12, l, 3.3, .3, DARK, L.brick, { fix: 1 }); x += l; } };
  const kerb = (x0, z0, x1, z1, s) => { const ew = z0 === z1, n = ew ? x1 - x0 : z1 - z0; for (let t = 0; t < n - .05;) { const l = Math.min(1.3 + r() * 1.1, n - t), x = ew ? x0 + t + l / 2 : x0 + s * .3, z = ew ? z0 + s * .3 : z0 + t + l / 2; kit(z, x).box(x, -.2, z, ew ? l - .03 : .72, .26 + r() * .035, ew ? .72 : l - .03, r() < .4 ? '#8d857b' : PALE, L.soft).box(ew ? x : x0 + s * .2, -2.8, ew ? z0 + s * .2 : z, ew ? l : .36, 2.65, ew ? .36 : l, DARK, L.brick, { fix: 1 }); t += l; } };
  const columns = (z0, xs) => { for (const x of xs) { const k = kit(z0, x), z = z0 + .55; k.box(x, 0, z, 1.45, .34, 1.35, PALE, L.soft).box(x, .34, z, 1.18, .2, 1.12, '#90877e', L.soft).cyl(x, .5, z, .45, .40, TOP - .5, PALE, L.soft, 14); for (const h of [2.3, 4.1]) k.cyl(x, h, z, .445, .445, .045, '#6e665f', L.soft, 14); map.stamp(x, z, .6); } };
  const torch = (x, z0, r0, k0, n) => { const z = z0 + .55, y = 2.75, k = kit(z, x); k.rod([x, y - .55, z0], [x, y - .2, z], .05, IRON, L.metal).cyl(x, y - .2, z, .07, .17, .24, IRON, L.metal, 7); fires.push({ x, y, z, size: .72, r: r0, k: k0, seen: inHall(n) }); };
  const ladder = (x, z0) => { const z = z0 + .35, k = kit(z0, x); for (const s of [-.3, .3]) k.rod([x + s, 0, z], [x + s, TOP + 2, z], .05, RUST, L.metal); for (let h = .32; h < TOP + 1.6; h += .36) k.rod([x - .3, h, z], [x + .3, h, z], .035, IRON, L.metal); };
  const heap = (cx, z0, seed, n) => { const q = mulberry(seed); for (let i = 0; i < n; i++) { const d = Math.sqrt(q()), a = Math.PI * q(), x = cx + Math.cos(a) * d * 1.8, z = z0 + .45 + Math.sin(a) * d * 1.5, s = .62 - d * .30 + q() * .16; kit(z, x).at(x, Math.max(0, .34 - d * .42), z, q() * 3, (q() - .5) * .34, (q() - .5) * .34).box(0, -.06, 0, s * (.9 + q() * .7), s * .6, s * (.7 + q() * .3), i % 3 ? '#76675d' : '#8a7b70', L.soft, { shade: .3 }).end(); } map.stamp(cx, z0 + .8, 1.25); };
  const passage = (x0, x1, z0, z1) => { for (const [x, s] of [[x0, -1], [x1, 1]]) { const l = z1 - z0; kit(z0, x, 's').box(x + s * .3, -.4, (z0 + z1) / 2, .6, 3.4, l, DARK, L.brick, { fix: 1, shade: .1 }).box(x + s * .3, 3, (z0 + z1) / 2, .8, .2, l, '#50545a', L.soft); } };
  const bridge = z => { const k = kit(z, TX), x0 = WW - .7, x1 = BANK + .7, w = x1 - x0; for (let i = 0; i < 6; i++) k.box(x0 + (i + .5) * w / 6, -.36, z, w / 6 - .03, .5, 2.7, i % 2 ? PALE : '#90877e', L.soft); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(x0 + (i + .5) * w / 6, .1, z + s * 1.22, w / 6 - .03, .42 + (i % 5 ? 0 : .16), .34, i % 2 ? '#8d857b' : PALE, L.soft); map.putDeck(WW - .5, BANK + .5, z - 1.35, z + 1.35, .14); map.rail(x0, x1, z - 1.22, .2); map.rail(x0, x1, z + 1.22, .2); };
  const moss = (x0, z0, x1, z1, n) => { for (let i = 0; i < n; i++) { const t = r(), d = r() * r(), ew = z0 === z1, x = lerp(x0, x1, t) + (ew ? 0 : d * .75), z = lerp(z0, z1, t) + (ew ? d * .75 : 0); if (r() > smooth(.40, .62, noise(x * .42 + 3, z * .42 + 5)) * (1.15 - d) || BRIDGES.some(b => Math.abs(z - b) < 1.7)) continue; const v = .8 + r() * .4; grass.push({ x, y: 0, z, w: r(), a: r() * 6.283, h: .16 + r() * .3 * (1 - d * .6), c: [112 * v, 128 * v, 72 * v, 255] }); if (r() < .06) plants[0].push({ x, y: 0, z, w: r(), a: r() * 6.283, h: .3 + r() * .14, c: [255, 255, 255, 255] }); } };
  side(19, NW, 11, 1); lip(BANK + .7, 19, 11); passage(11.65, 14.35, -18, NW - 1.4);
  // ---- hall two: the canal runs through its middle, a bridge leads over; one torch, one camp fire
  across(-35, -19, 19, [{ x: TX, w: 4.5, spring: 1.35 }, { x: -13, w: 3, spring: 2 }]); side(-18, -35, -18, -1); side(18, -35, -18, 1); for (const x of [-18, 18]) for (const z of [-30.4, -22.6]) pier(x, z, Math.sign(x));
  columns(-35, [-16.3, -9.9, -1.7, 4, 9.7, 15.4]); torch(6.8, -35, 23, 1, 1); heap(12.6, -35, 31, 22);
  kerb(BANK, -35, BANK, -18, 1); kerb(WW, -35, WW, -18, -1); bridge(BRIDGES[0]); lip(-18, WW - .7, -18); lip(BANK + .7, 11.4, -18); lip(14.6, 18, -18); moss(BANK + .72, -34, BANK + .72, -19, 420); moss(WW - 1.4, -34, WW - 1.4, -19, 260);
  { const { x, z } = spots.campfire, k = kit(z, x); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.rock(x + Math.cos(a) * .68, .06, z + Math.sin(a) * .62, .19, .85, i + 2, '#8a7b70'); } for (let i = 0; i < 5; i++) { const a = i * 1.257; k.rod([x + Math.cos(a) * .5, .05, z + Math.sin(a) * .5], [x - Math.cos(a) * .08, .4, z - Math.sin(a) * .08], .075, WOOD, L.bark, { e: .5 }); } k.box(x + 1.9, 0, z - .5, .5, .42, 1.5, WOOD, L.plank); map.stamp(x, z, .7); map.stamp(x + 1.9, z - .5, .6); fires.push({ x, y: .25, z, size: 1.3, r: 13, k: 1.15, seen: inHall(1) }); }
  // ---- hall three: a wide black basin, the darkest place; the second ladder goes up into the valley
  passage(-14.6, -11.4, -43, -36.4); { const k = kit(-39, TX); k.box(BANK + .6, -2.8, -39.7, 1.2, TOP + 2.8, 6.6, DARK, L.brick, { fix: 1, shade: 0 }); }
  across(-61, -19, 19, [{ x: TX, w: 4.5, spring: 1.35 }, { x: 12.6, w: 2.9, spring: 2 }]); { const k = kit(-62, 12.6, 's'); for (let i = 0; i < 9; i++) k.box(12.6, -.1, -62.2 - i * .42, 2.9, .3 + i * .27, .43, i % 2 ? '#8d857b' : PALE, L.soft); for (const s of [-1, 1]) k.box(12.6 + s * 1.75, -.4, -64.4, .6, 5.6, 4, DARK, L.brick, { fix: 1, shade: 0 }); }
  { const k = kit(-62, TX); k.box(TX, -2.8, -65.2, 6, TOP + 2.8, .4, BLACK, L.soft, { shade: 0 }); } side(-18, -61, -43, -1); side(18, -61, -43, 1); for (const x of [-18, 18]) for (const z of [-56, -48.4]) pier(x, z, Math.sign(x));
  columns(-61, [-15.4, -9.9, -1.7, 4, 9.7, 15.4]); ladder(spots.up[1].x, -61); torch(spots.up[1].x + 1.6, -61, 15, .8, 2); heap(-12.6, -61, 47, 20);
  kerb(BANK, -61, BANK, -56.5, 1); kerb(BANK, -48.5, BANK, -43, 1); kerb(WW, -61, WW, -43, -1); kerb(3.2, -56.5, 3.2, -48.5, 1); kerb(BANK, -48.5, 3.2, -48.5, 1); kerb(BANK, -56.5, 3.2, -56.5, -1); bridge(BRIDGES[1]); lip(-18, -14.8, -43); lip(-11.2, WW - .7, -43); lip(BANK + .7, 18, -43);
  moss(3.92, -56, 3.92, -49, 260); moss(-3, -57.9, 3, -57.9, 200); moss(WW - 1.4, -60, WW - 1.4, -44, 220);
}
export const spots = { up: [{ x: 5.9, z: NW + 1.25 }, { x: 7, z: -61 + 1.25 }], campfire: { x: 7.4, z: -22 }, fish: [{ x: -.6, z: -47.75, dx: 0, dz: -1, y: -.8 }], wheels: [{ x: -16, z: -23.6 }, { x: 1.2, z: -58.7 }], stair: { x: 12.6, z: -60.4 }, chests: [{ x: -16, z: -33.2 }, { x: 15.6, z: -58.6 }], beacons: [], climbs: [], spawn: { x: 5.9, z: NW + 1.6 }, bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
export const camps = [{ x: 9, z: -29.4, r: 3, kinds: ['husk', 'archer'] }, { x: -13, z: -26, r: 2.4, kinds: ['husk'] }, { x: 11.6, z: -49, r: 3.2, kinds: ['husk', 'archer', 'husk'] }];
// the wheels and the gate that move, and the moonlight that falls in once the gate is up
function parts(scene, { Kit, stuff, U, map }) {
  const mat = stuff('chest', 0), mesh = (k, x, y, z) => { const m = new THREE.Mesh(k.geo(), mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); scene.add(m); return m; };
  const wheels = spots.wheels.map(w => { mesh(new Kit().box(0, 0, 0, .95, .22, .7, PALE, L.soft).box(0, .2, 0, .5, .95, .42, WALL, L.soft).rod([0, .95, 0], [0, .95, .42], .07, IRON, L.metal), w.x, 0, w.z); const k = new Kit(); for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283; k.rod([Math.cos(a) * .55, Math.sin(a) * .55, 0], [Math.cos(b) * .55, Math.sin(b) * .55, 0], .05, '#8a5a3c', L.metal); if (i % 2) k.rod([0, 0, 0], [Math.cos(a) * .55, Math.sin(a) * .55, 0], .035, '#8a5a3c', L.metal); } const m = mesh(k, w.x, .95, w.z + .4); return { m, goal: 0, t: 0 }; });
  const g = new Kit(); for (let u = -1.3; u <= 1.31; u += .325) g.rod([u, 0, 0], [u, 2 + Math.sqrt(Math.max(0, 2.1 - u * u)), 0], .045, RUST, L.metal); for (const h of [.5, 1.35, 2.2]) g.box(0, h, 0, 2.8, .1, .09, IRON, L.metal); const gate = mesh(g, 12.6, 0, -61.35); let open = 0, want = 0;
  U.uDyn.value[5].set(12.6, 3.2, -63, 8);
  return { turnWheel(i, now) { const w = wheels[i]; w.goal = 1; if (now) w.t = 1; }, openStair(now) { want = 1; if (now) open = 1; },
    update(dt) { for (const w of wheels) { w.t = Math.min(w.goal, w.t + dt * .7); w.m.rotation.z = -w.t * w.t * (3 - 2 * w.t) * 5.2; } open = Math.min(want, open + dt * .45); const o = open * open * (3 - 2 * open); gate.position.y = o * 3.55; U.uDynC.value[5].setRGB(.42, .62, 1).multiplyScalar(.25 + o * 1.7); } };
}
export const deeps = {
  id: 'deeps', name: 'The Undercroft', box: [-32, -72, 64, 96], spots, camps, roomD, deckAt: 1, seed: 33, night: 1, east: 1, pitch: 46, fire: 1.6, shadow: 21, waterGlow: [.07, .20, .20, WL], lantern: [6.5, '#ffb06a', .95], grain: .62, calm: 1,
  sun: ['#8098cc', .95, [13, 11, 7]], sky: ['#6a6f9c', '#2c2838', .78], fog: ['#04080c', 40, 78, '#020305'], cover: ['#39452f', .08, 0], wind: [.03, .02, 0, 0], leaves: ['#4f7f50'], flowers: [['#d8dcc8', '#c8b070', 3], ['#fff', '#fff', 1], ['#fff', '#fff', 1]],
  at, build, parts, void: 3, front: true,
  dim: z => lerp(lerp(.40, .62, smooth(-44, -36, z)), 1, smooth(-18, -9, z)), // every hall is darker than the one before; her lantern then counts for more
  tick(dt, p, U) { U.uEel.value = -78 + (U.uTime.value * 4.2 + 104.75) % 130; U.uDynC.value[3].multiplyScalar(1.9 - .9 * deeps.dim(p.z)); },
  // long flagstones in courses, worn almost smooth; two broad sunken damp places
  ground: /* glsl */`float yy = px.y + .22 * sin(floor(px.y / 2.9) * 5.) , row = floor(yy / .96), rh = texture2D(uNoise, (vec2(row * 7. + 9., 3.) + .5) / 256.).a, X = px.x + rh * 9., len = 1.7 + 1.5 * fract(rh * 17.3), col = floor(X / len), h1 = texture2D(uNoise, (vec2(col * 3. + row * 11., row * 5. + 40.) + .5) / 256.).a; float fx = fract(X / len) * len, fy = fract(yy / .96) * .96; float half2 = step(.80, h1); if (half2 > .5) { fx = mod(fx, len * .5); }
    float worn = smoothstep(.40, .60, texture2D(uNoise, px * .034 + .7).r * .6 + nB.b * .4), joint = max(step(fx, .042), step(fy, .042)) * mix(1., .35, worn), lip = max(step(fx, .084), step(fy, .084)); float tone = mix(.90 + .18 * fract(h1 * 23. + half2 * floor(fract(X / len) * 2.) * .37), 1., worn * .5);
    float gr = texture2D(uNoise, px * vec2(.33, .86)).b, sp = texture2D(uNoise, (floor(px * vec2(12., 24.)) + .5) / 256.).a; c = mix(vec3(.250, .196, .172), vec3(.325, .262, .230), smoothstep(.3, .7, big)) * tone * mix(vec3(1.), lay(px, 10.), .45) * (.80 + .40 * gr) * (.93 + .14 * sp);
    c *= mix(1., 1.08, lip * (1. - joint)); c *= mix(1., .50 + .3 * nB.r, joint); float cr = abs(texture2D(uNoise, px * .055 + .21).r - .5) + (nB.b - .5) * .012; c *= mix(1., .62, step(cr, .003) * step(.60, nA.b));
    float damp = smoothstep(.50, .64, nA.r * .6 + texture2D(uNoise, px * .02 + .4).r * .4 + rnd * .04); c *= mix(vec3(1.), vec3(.56, .60, .66), damp * .45);
    c = mix(c, vec3(.10, .11, .055) * lay(px, 10.), step(.985, smoothstep(2.6, .0, wd + nB.r * 1.6) + rnd * .3) * .8);
    c = mix(c, vec3(.13, .125, .12) * lay(side, 1.), step(wn.y, .75)); if (vW.y > .3 || vW.z > 11.1) discard;`,
  // the lake's slow clouds and thin veins, but black green; something long lies in it
  water: { y: WL, color: /* glsl */`
    vec2 p = px; float t = uTime; vec4 n0 = texture2D(uNoise, p * .013 + t * .001), n1 = texture2D(uNoise, p * vec2(.046, .036) + n0.rg * .06 - vec2(t * .001, t * .003)), n2 = texture2D(uNoise, p * vec2(.15, .10) + n1.rb * .10 + vec2(-t * .004, t * .006));
    float cl = n1.r * .62 + n2.r * .38; vec3 gw = mix(vec3(.013, .027, .032), vec3(.025, .046, .048), smoothstep(.36, .64, cl)); gw = mix(gw, vec3(.007, .016, .021), smoothstep(.47, .60, n0.r * .55 + n1.b * .2 + n2.r * .25) * .7);
    float w1 = texture2D(uNoise, p * vec2(.24, .17) + n2.rb * .22 + t * .007).r, vein = pow(1. - abs(w1 * 2. - 1.), 9.) * smoothstep(.45, .6, n2.b); gw += vein * vec3(.022, .042, .040);
    float bx = ${TX.toFixed(2)} + sin(p.y * .62 + .6) * .85, s = clamp((p.y - uEel) / 9.6, 0., 1.), th = .52 * sqrt(max(0., s * (1. - s) * 4.)) * mix(.55, 1.15, s); float body = smoothstep(.34, -.34, abs(p.x - bx) - th + (n2.b - .5) * .5) * step(.01, th); gw *= 1. - body * .8;
    float v = abs(abs(p.x - bx) - (.35 + max(0., uEel + 10. - p.y) * .20) - .05 * sin(p.y * 4. + t)); gw += vec3(.020, .042, .042) * smoothstep(.10, .0, v) * smoothstep(.44, .56, n2.r) * step(p.y, uEel + 9.8) * smoothstep(uEel + .4, uEel + 8.4, p.y);
    gw *= mix(.35, 1., smoothstep(0., -.6, wd)) * mix(1., .04, max(max(smoothstep(-6.6, -11.5, p.y) * smoothstep(-20.5, -16.5, p.y), smoothstep(-33.5, -37., p.y) * smoothstep(-45., -41.5, p.y)), max(smoothstep(-59.5, -63., p.y), smoothstep(8., 11., p.y)))); gw += vec3(.03, .07, .065) * smoothstep(.03, .0, abs(wd + .12)) * step(.45, n2.b);
    float gl = texture2D(uNoise, px * vec2(.16, .5) + vec2(uTime * .03, uTime * .05)).b * texture2D(uNoise, px * vec2(.21, .62) - vec2(uTime * .025, 0.)).b; vec3 rf = vec3(0.); for (int i = 1; i < 5; i++) rf += vec3(1., .45, .15) * textureLod(uGlow, mapUv(px - vec2(0., float(i) * 1.2)), 0.).b * .24; em = gw * 1.1 + rf * rf * (.02 + .30 * smoothstep(.22, .46, gl)); o = vec4(gw, 1.);`, head: 'uniform float uEel;' },
  air: [{ n: 90, size: .045, vert: 'p += vec3(sin(t * .3 + s * 40.), sin(t * .4 + s * 60.) * .5, cos(t * .23 + s * 90.)); c = vec4(vec3(.34, .24, .16) * (.6 + .4 * sin(t + s * 50.)), 1.);' }],
};
