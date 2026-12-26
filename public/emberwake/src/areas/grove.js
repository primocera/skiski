// The Glowing Wood, chapter 4: an enchanted forest at night. In the middle an old round floor that glows from below; from it and past it ways run to the places at both sides and behind it,
// all joined to each other, and at the top lies the clearing with the bones of a dragon. Between the ways one can walk through the wood as well.
// createGrove(group, opts) answers to the game like every other land. No fires, no chests.
import * as THREE from 'three';
import { Kit, noise, fbm, lerp, clamp, smooth, mulberry, road, roadAt, finish } from './engine.js';
import { landSteps } from './land.js';
import { MIST, dome, crowd, tree, shroom, floor, bones, TREES, BARK, CAP } from './grove-kit.js';
const { sin, cos, abs, hypot, max, min } = Math, BOX = [-64, -136, 128, 160];
const RING = { x: 0, z: -34, r: 8.6 }, LAIR = { x: 0, z: -92, r: 13 }, NEXT = { x: 7, z: -113 };
// the places. want: who lives there one day
export const camps = [{ x: -34, z: -31, r: 6.5, kinds: [], want: 'wolves' }, { x: 34, z: -36, r: 6.5, kinds: [], want: 'ghosts' }, { x: -20, z: -63, r: 6.5, kinds: [], want: 'golems' }, { x: 22, z: -65, r: 6, kinds: [], want: 'lizard' }];
const R = [
  road(1.35, [[1, 26, .4], [0, 14, .2], [0, 4, 0], [0, -10, 0], [0, -26, 0]]), // from the south to the floor
  road(1.15, [[0, 2, 0], [-10, -5, .3], [-22, -13, .7], [-30, -22, .8], [-34, -31, .7]]), road(1.15, [[0, -4, 0], [11, -10, .3], [22, -17, .8], [31, -26, .8], [34, -36, .6]]), // round it on both sides
  road(1.1, [[-7, -30, 0], [-16, -27, .2], [-25, -29, .5], [-34, -31, .7]]), road(1.1, [[7, -38, 0], [16, -42, .2], [26, -39, .5], [34, -36, .6]]), // from the floor to the sides
  road(1.35, [[0, -42, 0], [3, -51, .3], [1, -62, .8], [-2, -72, 1.1], [0, -84, 1.4]]), // from the floor to the top
  road(1.1, [[-34, -31, .7], [-37, -43, .9], [-31, -54, 1], [-20, -63, .9]]), road(1.1, [[34, -36, .6], [37, -48, .8], [32, -58, 1], [22, -65, .9]]),
  road(1.1, [[-20, -63, .9], [-10, -60, .8], [1, -61, .8], [12, -62, .8], [22, -65, .9]]), // between the two places behind the floor
  road(1.1, [[-20, -63, .9], [-24, -74, 1.2], [-17, -82, 1.4], [-8, -86, 1.4]]), road(1.1, [[22, -65, .9], [25, -77, 1.2], [18, -86, 1.4], [10, -90, 1.4]]), // and from both to the top
  road(1.35, [[6, -99, 1.4], [9, -106, 1.5], [7, -114, 1.6], [5, -126, 1.6], [5, -140, 1.6]]), // out in the north
];
const ringD = (x, z) => hypot(x - RING.x, z - RING.z) - RING.r, lairD = (x, z) => hypot(x - LAIR.x, z - LAIR.z) - LAIR.r;
// how far it is to the edge of the land, below 0: beyond it. Never a straight wall: bays and tongues of wood on both sides
const side = (x, z) => 21 + 29 * smooth(10, -22, z) - 14 * smooth(-66, -94, z) - 15 * smooth(-96, -114, z) + (noise(z * .085 + 3, x > 0 ? 5 : 30) - .5) * 11 * smooth(8, -10, z) + (noise(z * .33, x > 0 ? 9 : 40) - .5) * 3 - abs(x - sin(z * .05) * 2 - 5 * smooth(-94, -112, z));
const rim = (x, z) => min(side(x, z), 13 - z + (noise(x * .4, 3) - .5) * 1.6, z + 116 + (noise(x * .4, 8) - .5) * 1.6);
export const roomD = (x, z) => -rim(x, z);
const place = (x, z) => { let d = lairD(x, z); for (const c of camps) d = min(d, hypot(x - c.x, z - c.z) - c.r); return d; }; // below 0: in one of the places
function at(x, z) {
  const [rd, ry] = roadAt(R, x, z), o = max(0, -side(x, z)); let y = .5 + (fbm(x * .06 + 7, z * .06) - .5) * 3.2 + max(0, -z - 40) * .012; y += o * .30 + smooth(2, 7, o) * 2.4 * noise(x * .2, z * .2);
  y = lerp(y, ry, smooth(9, 1, rd) * .85); for (const c of camps) { const d = hypot(x - c.x, z - c.z) - c.r; if (d < 5) y = lerp(y, .8, smooth(5, -2, d) * .8); }
  y = lerp(y, 1.4, smooth(6, -1, lairD(x, z))); y = lerp(y, 0, smooth(5, .3, ringD(x, z)));
  return { y, path: smooth(.35, -.3, rd + (fbm(x * .7 + 30, z * .7) - .5) * 1.5 + 2.2 * smooth(-1, -7, place(x, z))) * smooth(-.4, .3, ringD(x, z)), pave: 0, water: 2.9 }; // in the places the paving is lost under the moss
}
function* build(ctx) {
  const { map, grass, lamps, rnd: r, mobile } = ctx, y = map.ground, q = mulberry(17), kits = ctx.rocks = new Map(), kit = (x, z) => { const k = Math.floor(x / 30) + ',' + Math.floor(z / 30); return kits.get(k) || kits.set(k, new Kit()).get(k); }, near = (x, z, d) => map.solids.some(o => hypot(o.x - x, o.z - z) < o.r + d); let id = 0;
  ctx.sky = dome(ctx); yield;
  ctx.floor = new Kit(); yield* floor(ctx.floor, kit, ctx, [RING.x, RING.z], q); { const X0 = BOX[0], Z0 = BOX[1], W = BOX[2] * 4 + 1; for (let z = -9; z <= 9; z += .25) for (let x = -9; x <= 9; x += .25) if (hypot(x, z) < 8.5) map.deck[(RING.z + z - Z0) * 4 * W + (RING.x + x - X0) * 4] = .14; } // she stands on the stones, not in them
  yield* bones(kit(-3, -95), map, [LAIR.x, LAIR.z], q); yield;
  // ---- trees. The camera looks down from the south: what stands close below a way or a place stays small, so that it does not hide it
  const trees = ctx.trunks = [], put = (x, z, s, gap) => { if (trees.some(t => hypot(t.x - x, t.z - z) < gap) || near(x, z, 1.8)) return 0; trees.push({ v: id % TREES, c: BARK[(id * 3 + (id++ / 5 | 0)) % 4], x, y: y(x, z), z, s, sy: .92 + q() * .2, ry: q() * 6.28 }); map.solids.push({ x, z, r: .82 * s * 1.5 }); return 1; };
  const low = (x, z) => { let d = 9; for (const k of [4, 7]) d = min(d, roadAt(R, x, z - k)[0], place(x, z - k) + 1, ringD(x, z - k)); return d < 1.2; };
  for (let i = 0, n = 0; i < 5000 && n < 130; i++) { if (i % 24 === 23) yield; const x = -60 + q() * 120, z = 22 - q() * 156, e = rim(x, z), s = .85 + q() * .5; if (e > -.9 || e < -13 || roadAt(R, x, z)[0] < 3.2) continue; n += put(x, z, z > 13 ? s * .8 : s, e > -5 ? 3.5 : 5); } // the wood all round
  yield;
  for (let i = 0, n = 0; i < 7000 && n < 125; i++) { if (i % 24 === 23) yield; const x = -52 + q() * 104, z = 11 - q() * 126, e = rim(x, z); let s = .72 + q() * .62; if (e < 1 || roadAt(R, x, z)[0] < 2.6 + s * .6 || ringD(x, z) < 2.6 || place(x, z) < 1.8 || z > -31 && z < -2 && abs(x) < 10.5 || noise(x * .11 + 11, z * .11) < .34) continue; if (low(x, z)) s *= .62; n += put(x, z, s, 4.4); } // and in it, in loose groves
  yield;
  // ---- stones. Round one of the places behind the floor they are big ones
  const rock = (x, z, s, solid) => { kit(x, z).rock(x, y(x, z) + s * .1, z, s, 1 + q() * .5, ++id, ['#3f5f9c', '#456cae', '#37548c'][id % 3]); if (solid) map.solids.push({ x, z, r: s * .85 }); };
  { const c = camps[2]; for (let i = 0; i < 9; i++) { const a = i * .698 + q() * .3, d = c.r + 1 + q() * 1.6, x = c.x + sin(a) * d, z = c.z + cos(a) * d; if (roadAt(R, x, z)[0] > 1.6 && !near(x, z, .9)) rock(x, z, .7 + q() * .8, 1); } } yield;
  for (let i = 0; i < 420; i++) { if (i % 30 === 29) yield; const x = -58 + q() * 116, z = 20 - q() * 152, s = .22 + q() * q() * 1.5, e = rim(x, z); if (roadAt(R, x, z)[0] < 1.3 + s || ringD(x, z) < 1.5 + s || place(x, z) < s * 2 || e > -1.5 && near(x, z, .8 + s) || e < -12) continue; rock(x, z, s, s > .34); }
  // ---- mushrooms, in rings and heaps
  const caps = ctx.caps = [], lights = ctx.lights = [];
  for (let i = 0, n = 0; i < 9000 && n < 330; i++) { if (i % 60 === 59) yield; const x = -56 + q() * 112, z = 15 - q() * 146, s = q() < .26 ? 1.5 + q() * 1.0 : .35 + q() * .6; if (noise(x * .13 + 7, z * .13) < .42 || rim(x, z) < -9 || roadAt(R, x, z)[0] < 1.0 + s * 1.1 || ringD(x, z) < 1.4 + s || place(x, z) < s * 1.1 - .4 || s > 1.2 && z > -30 && z < -8 && abs(x) < 6 || near(x, z, .15 + s * .55) || s > 1 && low(x, z)) continue;
    const c = q() * 4 | 0, Y = y(x, z), t = { v: c, x, y: Y, z, s, sy: .9 + q() * .25, ry: q() * 6.28 }; caps.push(t); n++; if (s > .9) map.solids.push({ x, z, r: .27 * s }); lamps.push({ x, y: Y + .75 * s, z, size: 3.6 * s, c: CAP[c][1].map(v => v * .5) }); if (s > 1.4) lights.push({ x, y: Y + 1, z, r: 7, k: .7, c: new THREE.Color(CAP[c][2]) }); }
  yield;
  // ---- grass in the wind, in patches
  const M = mobile ? 118000 : 200000; for (let i = 0; i < M; i++) { if (i % 500 === 499) yield; const x = -56 + r() * 112, z = 19 - r() * 150, n = noise(x * .16 + 5, z * .16), k = r(); if (n < .5 + k * .14 || map.sample(map.path, x, z) > .25 || ringD(x, z) < .8 || lairD(x, z) < -2 - k * 3 || rim(x, z) < -9) continue; const v = .8 + r() * .5; grass.push({ x, y: y(x, z) - .03, z, w: r(), a: r() * 6.28, h: .3 + n * .55, c: [[70, 170, 130], [84, 196, 120], [64, 130, 170]][i % 3].map(a => min(255, a * v)).concat(255) }); }
}
const NAME = { id: 'grove', name: 'The Glowing Wood' };
export const spots = { arrive: { x: 0, z: 8 }, spawn: { x: 0, z: 8 }, next: NEXT, chests: [], beacons: [], climbs: [], lair: LAIR, floor: RING, bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
const grove = { ...NAME, areaAt: () => NAME, box: BOX, spots, camps, roomD, dry: 1, tall: 1, void: 999, seed: 12, night: 1, fire: 1, shadow: 25, east: 1, pitch: 46, grain: .85, lean: 1, at, build, mist: MIST,
  sun: ['#a8dcf0', 3.6, [-6, 8, -2]], sky: ['#4a78b4', '#4a3a80', 2.3], fog: ['#0a1a20', 900, 1200, '#0a1a20'], cover: ['#2f7a62', .46, 0], wind: [.12, .2, .5, 0], leaves: ['#3c705c', '#457c5e', '#34655d'], flowers: [], uniforms: { uAir: { value: 60 } },
  ground: `c = mix(vec3(.040, .110, .115), vec3(.075, .195, .160), smoothstep(.28, .72, big + rnd * .1)); c = mix(c, vec3(.070, .075, .170), smoothstep(.52, .70, nA.b) * .7) * mix(vec3(1.), lay(px, 9.), .7);
    vec2 st = px * vec2(.95, 1.25); float row = floor(st.y); st.x += mod(row, 2.) * .5 + texture2D(uNoise, vec2(row * .131, .3)).r; vec2 f = abs(fract(st) - .5); float jn = max(smoothstep(.40, .47, f.x), smoothstep(.38, .46, f.y)); vec3 pv = mix(vec3(.095, .185, .290), vec3(.170, .300, .400), texture2D(uNoise, floor(st) * .137).b) * mix(vec3(1.), lay(px, 3.), .7); pv = mix(pv, vec3(.02, .06, .09), jn);
    float pt = smoothstep(.40, .56, m.g + rnd * .25); c = mix(c, pv, pt); float cl = step(wn.y, .74 + (nB.b - .5) * .16); c = mix(c, mix(vec3(.05, .10, .24), vec3(.12, .24, .46), nB.r) * lay(side * .8, 3.), cl);`,
  after(ctx) { grove.ctx = ctx; ctx.blades = ctx.scene.children.filter(o => o.geometry?.isInstancedBufferGeometry); },
  air: [{ n: 190, size: .10, vert: 'p += vec3(sin(t * .5 + s * 40.) * .9, sin(t * .8 + s * 30.) * .6, cos(t * .4 + s * 50.) * .9); k = .7 + s; c = vec4(mix(vec3(.25, 1., .85), vec3(.75, .45, 1.), step(.6, s)), .45 + .45 * sin(t * 2. + s * 60.));' }] };
export const createGrove = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  const w = yield* landSteps(scene, grove, opts), { ctx } = grove, { U } = w, V = new THREE.Vector3(); grove.ctx = null; let warm = false;
  const MOSS = `{ vec3 wN = inverseTransformDirection(normal, viewMatrix); vec2 q = floor(vW.xz * 24.) / 24.; float m = texture2D(uNoise, q * .16 + floor(vW.y * 24.) / 24. * .11).b * .7 + texture2D(uNoise, q * .05).r * .3, up = smoothstep(.35, .85, wN.y); if (vU.w < .01) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .170, .125), step(1. - .42 * up, m) * .85); }`;
  const mat = ctx.stuff('grove-rock', 1, { nfrag: MOSS }), flat = ctx.stuff('grove-floor', 0, { nfrag: MOSS }), add = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; };
  yield; add(ctx.floor.geo(), flat, false); for (const k of ctx.rocks.values()) if (k.p.length) { yield; add(k.geo(), mat); }
  const shapes = function* (f, n) { const o = [[], []]; for (const far of [0, 1]) for (let i = 0; i < n; i++) { yield; o[far].push(f(i, far).geo()); } return o; };
  const T = yield* shapes(tree, TREES); yield; const wood = crowd(scene, mat, T[0], T[1], ctx.trunks, 112, 9.5); yield; const C = yield* shapes(shroom, 4); yield; const caps = crowd(scene, mat, C[0], C[1], ctx.caps, 90, 1.9);
  { const c = w.minimap, g = c.getContext('2d'), m = g.createImageData(c.width, c.height); for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) { if (k % 64 === 63) yield; const x = BOX[0] + k / 2, z = BOX[1] + j / 2, d = roomD(x, z), q = ((k + j) & 1) * 4, o = d > .5 ? [16, 18, 24] : d > -.3 ? [58, 66, 96] : ringD(x, z) < 0 ? [86, 176, 214] : ctx.map.sample(ctx.map.path, x, z) > .5 ? [104, 134, 164] : [34, 78, 80]; m.data.set([o[0] + q, o[1] + q, o[2] + q, 255], i); } g.putImageData(m, 0, 0); } // the small map in the colours of this wood
  yield; const lights = [{ x: RING.x, y: 1.2, z: RING.z, r: 13, k: .85, c: new THREE.Color('#38b8ff') }, ...ctx.lights], SLOT = [0, 1, 2, 5];
  const api = { far: 260, safe: () => null, warm() { warm = true; },
    // 0..1: how far the camera of the game comes down. Once, where she steps up to the round floor: the moon, the wood and the way that goes on behind it
    vista: p => smooth(-15, -23, p.z) * smooth(-37, -30, p.z) * smooth(9, 5, abs(p.x)), view: { pitch: 37, fov: 28, up: 3.25, back: -15.8 },
    update(dt, p, camera, h) { w.update(dt, p, camera, h); const e = warm || !camera || (camera.getWorldDirection(V), Math.asin(clamp(V.y, -1, 1)) + camera.fov * Math.PI / 360 > -.42); // does she see far, or only the ground around her
      ctx.sky.visible = e; wood.update(p, camera, e, warm); caps.update(p, camera, e, warm); if (camera) for (const m of ctx.blades) { const c = m.geometry.boundingSphere.center; m.visible = warm || hypot(c.x - p.x, c.z - p.z) < (e ? 30 : 38); } warm = false;
      // the light of the floor and of the big mushrooms next to her; a light is always out before another one takes its place
      for (const l of lights) l.d = hypot(l.x - p.x, l.z - p.z + 4) - (l.r - 7); lights.sort((a, b) => a.d - b.d); const last = lights[4]?.d ?? 99; SLOT.forEach((s, i) => { const l = lights[i]; if (!l) return; U.uDyn.value[s].set(l.x, l.y, l.z, l.r); U.uDynC.value[s].copy(l.c).multiplyScalar(l.k * clamp((min(last, 30) - l.d) / 4)); }); } };
  const own = Object.getOwnPropertyDescriptors(api); return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
